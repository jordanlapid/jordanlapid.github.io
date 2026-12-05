// Browser platform layer for doomgeneric (https://github.com/ozkl/doomgeneric).
// Video goes to a <canvas>, keys come from the page, and sound effects are
// played through Web Audio. Music is not implemented.
//
// This file is distributed under the GNU General Public License, version 2,
// the same licence as the DOOM source it links against.

#include <stdint.h>
#include <stdio.h>
#include <string.h>
#include <emscripten.h>

#include "doomgeneric.h"
#include "doomtype.h"
#include "i_sound.h"
#include "w_wad.h"
#include "z_zone.h"

// ---------------------------------------------------------------- video

static uint8_t rgba[DOOMGENERIC_RESX * DOOMGENERIC_RESY * 4];

EM_JS(void, js_init, (int w, int h), {
  var c = Module.canvas;
  c.width = w; c.height = h;
  Module.ctx2d = c.getContext('2d');
  Module.frame = Module.ctx2d.createImageData(w, h);
});

EM_JS(void, js_draw, (const uint8_t *ptr, int len), {
  Module.frame.data.set(HEAPU8.subarray(ptr, ptr + len));
  Module.ctx2d.putImageData(Module.frame, 0, 0);
});

void DG_Init(void)
{
    js_init(DOOMGENERIC_RESX, DOOMGENERIC_RESY);
}

void DG_DrawFrame(void)
{
    const uint32_t *src = (const uint32_t *) DG_ScreenBuffer;
    int n = DOOMGENERIC_RESX * DOOMGENERIC_RESY;

    for (int i = 0; i < n; ++i)
    {
        uint32_t p = src[i];
        rgba[i * 4 + 0] = (p >> 16) & 0xff;
        rgba[i * 4 + 1] = (p >> 8) & 0xff;
        rgba[i * 4 + 2] = p & 0xff;
        rgba[i * 4 + 3] = 0xff;
    }
    js_draw(rgba, n * 4);
}

void DG_SleepMs(uint32_t ms)
{
    // The browser drives the loop; there is nothing to block on.
    (void) ms;
}

uint32_t DG_GetTicksMs(void)
{
    return (uint32_t) emscripten_get_now();
}

void DG_SetWindowTitle(const char *title)
{
    (void) title;
}

// ----------------------------------------------------------------- keys

#define KEYQUEUE_SIZE 64

static unsigned short key_queue[KEYQUEUE_SIZE];
static unsigned int key_write = 0;
static unsigned int key_read = 0;

// Called by the page with a DOOM key code (see doomkeys.h).
EMSCRIPTEN_KEEPALIVE
void web_key(int pressed, int doom_key)
{
    key_queue[key_write] = (unsigned short) ((pressed << 8) | (doom_key & 0xff));
    key_write = (key_write + 1) % KEYQUEUE_SIZE;
}

int DG_GetKey(int *pressed, unsigned char *doom_key)
{
    if (key_read == key_write)
    {
        return 0;
    }

    unsigned short data = key_queue[key_read];
    key_read = (key_read + 1) % KEYQUEUE_SIZE;
    *pressed = data >> 8;
    *doom_key = data & 0xff;
    return 1;
}

// ---------------------------------------------------------------- sound

int use_libsamplerate = 0;
float libsamplerate_scale = 0.65f;

static boolean sfx_prefix = false;

EM_JS(void, js_snd_start, (int channel, int lump, const uint8_t *ptr, int len,
                           int rate, int vol, int sep), {
  var s = Module.snd;
  if (!s) {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    s = Module.snd = { ctx: new AC(), buffers: {}, channels: {} };
  }
  if (s.ctx.state === 'suspended') s.ctx.resume();
  var buf = s.buffers[lump];
  if (!buf) {
    buf = s.ctx.createBuffer(1, len, rate);
    var out = buf.getChannelData(0);
    for (var i = 0; i < len; i++) out[i] = (HEAPU8[ptr + i] - 128) / 128;
    s.buffers[lump] = buf;
  }
  var old = s.channels[channel];
  if (old) { try { old.src.stop(); } catch (e) {} }
  var src = s.ctx.createBufferSource();
  var gain = s.ctx.createGain();
  var pan = s.ctx.createStereoPanner ? s.ctx.createStereoPanner() : null;
  src.buffer = buf;
  gain.gain.value = vol / 127;
  src.connect(gain);
  if (pan) {
    pan.pan.value = Math.max(-1, Math.min(1, (sep - 128) / 127));
    gain.connect(pan); pan.connect(s.ctx.destination);
  } else {
    gain.connect(s.ctx.destination);
  }
  var entry = { src: src, gain: gain, pan: pan, playing: true };
  src.onended = function () { entry.playing = false; };
  s.channels[channel] = entry;
  src.start();
});

EM_JS(void, js_snd_stop, (int channel), {
  var c = Module.snd && Module.snd.channels[channel];
  if (c) { try { c.src.stop(); } catch (e) {} c.playing = false; }
});

EM_JS(int, js_snd_playing, (int channel), {
  var c = Module.snd && Module.snd.channels[channel];
  return c && c.playing ? 1 : 0;
});

EM_JS(void, js_snd_params, (int channel, int vol, int sep), {
  var c = Module.snd && Module.snd.channels[channel];
  if (!c) return;
  c.gain.gain.value = vol / 127;
  if (c.pan) c.pan.pan.value = Math.max(-1, Math.min(1, (sep - 128) / 127));
});

static boolean Snd_Init(boolean use_sfx_prefix)
{
    sfx_prefix = use_sfx_prefix;
    return true;
}

static void Snd_Shutdown(void)
{
}

static int Snd_GetSfxLumpNum(sfxinfo_t *sfx)
{
    char name[16];

    if (sfx->link != NULL)
    {
        sfx = sfx->link;
    }
    snprintf(name, sizeof(name), "%s%s", sfx_prefix ? "ds" : "", sfx->name);
    return W_GetNumForName(name);
}

static void Snd_Update(void)
{
}

static void Snd_UpdateParams(int channel, int vol, int sep)
{
    js_snd_params(channel, vol, sep);
}

static int Snd_Start(sfxinfo_t *sfx, int channel, int vol, int sep)
{
    int lump = sfx->lumpnum;
    int lumplen = W_LumpLength(lump);
    const uint8_t *data = W_CacheLumpNum(lump, PU_STATIC);

    // DMX sound header: format (3), sample rate, sample count, then 8-bit PCM.
    if (lumplen < 8 || data[0] != 0x03 || data[1] != 0x00)
    {
        W_ReleaseLumpNum(lump);
        return -1;
    }

    int rate = data[2] | (data[3] << 8);
    int len = data[4] | (data[5] << 8) | (data[6] << 16) | (data[7] << 24);

    if (len > lumplen - 8 || len <= 48)
    {
        W_ReleaseLumpNum(lump);
        return -1;
    }

    // The first and last 16 bytes are padding.
    js_snd_start(channel, lump, data + 8 + 16, len - 32, rate, vol, sep);
    W_ReleaseLumpNum(lump);
    return channel;
}

static void Snd_Stop(int channel)
{
    js_snd_stop(channel);
}

static boolean Snd_IsPlaying(int channel)
{
    return js_snd_playing(channel) != 0;
}

static void Snd_Cache(sfxinfo_t *sounds, int num_sounds)
{
    (void) sounds;
    (void) num_sounds;
}

static snddevice_t sound_devices[] =
{
    SNDDEVICE_SB,
    SNDDEVICE_PAS,
    SNDDEVICE_GUS,
    SNDDEVICE_WAVEBLASTER,
    SNDDEVICE_SOUNDCANVAS,
    SNDDEVICE_AWE32,
};

sound_module_t DG_sound_module =
{
    sound_devices,
    sizeof(sound_devices) / sizeof(*sound_devices),
    Snd_Init,
    Snd_Shutdown,
    Snd_GetSfxLumpNum,
    Snd_Update,
    Snd_UpdateParams,
    Snd_Start,
    Snd_Stop,
    Snd_IsPlaying,
    Snd_Cache,
};

// ---------------------------------------------------------------- music

static boolean Mus_Init(void) { return true; }
static void Mus_Shutdown(void) { }
static void Mus_SetVolume(int volume) { (void) volume; }
static void Mus_Pause(void) { }
static void Mus_Resume(void) { }
static void *Mus_Register(void *data, int len) { (void) len; return data; }
static void Mus_Unregister(void *handle) { (void) handle; }
static void Mus_Play(void *handle, boolean looping) { (void) handle; (void) looping; }
static void Mus_Stop(void) { }
static boolean Mus_IsPlaying(void) { return false; }

music_module_t DG_music_module =
{
    NULL,
    0,
    Mus_Init,
    Mus_Shutdown,
    Mus_SetVolume,
    Mus_Pause,
    Mus_Resume,
    Mus_Register,
    Mus_Unregister,
    Mus_Play,
    Mus_Stop,
    Mus_IsPlaying,
    NULL,
};

// ----------------------------------------------------------------- main

int main(void)
{
    static char *argv[] = { "doom", NULL };

    doomgeneric_Create(1, argv);
    emscripten_set_main_loop(doomgeneric_Tick, 0, 1);
    return 0;
}
