#!/bin/sh
# Builds the DOOM engine to WebAssembly.
#
#   ./build.sh <doomgeneric checkout> <doom1.wad> <output directory>
#
# Engine: https://github.com/ozkl/doomgeneric (GPL-2.0), built from commit
# e257a09527062bfb986b6e5e0780839b6cbd5b71 with doom_web.c as the platform
# layer in place of the SDL one. Needs Emscripten (emcc) on the PATH.
set -eu

SRC="$1/doomgeneric"
WAD="$2"
OUT="$3"
HERE="$(cd "$(dirname "$0")" && pwd)"

FILES="dummy am_map doomdef doomstat dstrings d_event d_items d_iwad d_loop
d_main d_mode d_net f_finale f_wipe g_game hu_lib hu_stuff info i_cdmus
i_endoom i_joystick i_scale i_sound i_system i_timer memio m_argv m_bbox
m_cheat m_config m_controls m_fixed m_menu m_misc m_random p_ceilng p_doors
p_enemy p_floor p_inter p_lights p_map p_maputl p_mobj p_plats p_pspr p_saveg
p_setup p_sight p_spec p_switch p_telept p_tick p_user r_bsp r_data r_draw
r_main r_plane r_segs r_sky r_things sha1 sounds statdump st_lib st_stuff
s_sound tables v_video wi_stuff w_checksum w_file w_main w_wad z_zone
w_file_stdc i_input i_video doomgeneric"

SRCS=""
for f in $FILES; do SRCS="$SRCS $SRC/$f.c"; done

WORK="$(mktemp -d)"
cp "$WAD" "$WORK/doom1.wad"
cd "$WORK"

emcc -O2 -DFEATURE_SOUND -I"$SRC" $SRCS "$HERE/doom_web.c" \
  -o doom.js --preload-file doom1.wad \
  -s ALLOW_MEMORY_GROWTH=1 -s INITIAL_MEMORY=67108864 \
  -lm

mkdir -p "$OUT"
cp doom.js doom.wasm doom.data "$OUT/"
