# Sets the scale of the private headless gnome-shell's only monitor (dev/real/compositor.mjs)
# through Mutter's DisplayConfig, for the session (not stored). A virtual monitor of 2800x1800 at
# scale 2 is 1400x900 points: windows, element rects and input.py keep points, and the app draws
# and snaps twice as many pixels.
# TRANSFORM 1 turns the monitor a quarter: one of 1400x700 becomes 700x1400, which makes the app's
# window narrow while it runs; 0 turns it back.
# Usage: display.py SCALE [TRANSFORM]   (prints the logical monitors after the change)
import sys

from gi.repository import Gio, GLib

bus = Gio.bus_get_sync(Gio.BusType.SESSION, None)


def call(method, sig=None, args=None):
    value = GLib.Variant(sig, args) if sig else None
    return bus.call_sync("org.gnome.Mutter.DisplayConfig", "/org/gnome/Mutter/DisplayConfig", "org.gnome.Mutter.DisplayConfig",
                         method, value, None, 0, 10000, None).unpack()


scale = float(sys.argv[1])
transform = int(sys.argv[2]) if len(sys.argv) > 2 else 0
serial, monitors, _, _ = call("GetCurrentState")
(connector, *_), modes, _ = monitors[0]
mode = next((each for each in modes if each[6].get("is-current")), modes[0])
if scale not in mode[5]:
    sys.exit(f"scale {scale} is not offered for {mode[0]}: {list(mode[5])}")
# method 1: temporary; one logical monitor at 0,0, primary.
call("ApplyMonitorsConfig", "(uua(iiduba(ssa{sv}))a{sv})", (serial, 1, [(0, 0, scale, transform, True, [(connector, mode[0], {})])], {}))
print(call("GetCurrentState")[2])
