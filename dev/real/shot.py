# Screenshot of the private headless gnome-shell (dev/real/compositor.mjs).
# Run it with the compositor's DBUS_SESSION_BUS_ADDRESS, for example through
# `node dev/real/app.mjs exec <profile> -- python3 -I dev/real/shot.py out.png`.
# The Shell only answers callers that own an allowlisted bus name, so it takes one first.
# Usage: shot.py OUT.png
import os
import sys

from gi.repository import Gio, GLib

out = os.path.abspath(sys.argv[1])
bus = Gio.bus_get_sync(Gio.BusType.SESSION, None)
for name in ["org.gnome.SettingsDaemon.MediaKeys", "org.gnome.Screenshot"]:
    bus.call_sync("org.freedesktop.DBus", "/org/freedesktop/DBus", "org.freedesktop.DBus", "RequestName",
                  GLib.Variant("(su)", (name, 4)), None, 0, -1, None)
ctx = GLib.MainContext.default()
for _ in range(20):
    ctx.iteration(False)
ok, written = bus.call_sync("org.gnome.Shell.Screenshot", "/org/gnome/Shell/Screenshot", "org.gnome.Shell.Screenshot",
                            "Screenshot", GLib.Variant("(bbs)", (False, False, out)), None, 0, 20000, None).unpack()
if not ok:
    sys.exit("screenshot failed")
print(written)
