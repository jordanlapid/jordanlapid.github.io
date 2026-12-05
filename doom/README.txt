DOOM in the browser
===================

This directory holds a WebAssembly build of the DOOM engine and the
shareware episode it plays.

Engine
------
doom.js and doom.wasm are compiled from doomgeneric
(https://github.com/ozkl/doomgeneric, commit
e257a09527062bfb986b6e5e0780839b6cbd5b71), a portable version of the DOOM
source code that id Software released under the GNU General Public License,
version 2. The complete corresponding source is that repository at that
commit plus the two files in port/:

  port/doom_web.c   the browser platform layer (video, keys, sound effects)
  port/build.sh     the exact build commands

Both the engine and port/doom_web.c are licensed under the GNU GPL v2; the
licence text is at https://www.gnu.org/licenses/old-licenses/gpl-2.0.txt and
in the LICENSE file of the doomgeneric repository.

Game data
---------
doom.data contains DOOM1.WAD, the shareware version 1.9 of DOOM, copyright
id Software. It is the freely distributable shareware episode, unmodified,
and is not covered by the GPL. The registered and commercial versions of the
game are not included.

Rebuilding
----------
With Emscripten installed:

  git clone https://github.com/ozkl/doomgeneric
  ./port/build.sh doomgeneric /path/to/doom1.wad .
