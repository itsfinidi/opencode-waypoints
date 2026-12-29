# Pointer and keyboard input into the private headless gnome-shell (dev/real/compositor.mjs),
# through Mutter's RemoteDesktop API on the compositor's session bus. Run it with the
# compositor's DBUS_SESSION_BUS_ADDRESS, for example through
# `node dev/real/app.mjs exec <profile> -- python3 -I dev/real/input.py click 700 450`.
#
# Usage: input.py click X Y | rclick X Y | move X Y | scroll X Y STEPS | pan X Y AMOUNT | hover X Y SECONDS [OUT.png]
#        input.py clicks X Y COUNT SECONDS (without moving, SECONDS after each)
#        input.py path SECONDS X Y [X Y...] (one pointer goes to each point and rests there)
#        input.py hover-menu X Y NEXT_X NEXT_Y SECONDS (pause on each, right-click the second)
#        input.py key KEYSYM_HEX [KEYSYM_HEX...]   (pressed together, released in reverse)
# Coordinates are logical points of the virtual monitor. The pointer moves relatively, so it is
# first pushed to the top-left corner and then moved by (X, Y).
import os
import sys
import time

from gi.repository import Gio, GLib

bus = Gio.bus_get_sync(Gio.BusType.SESSION, None)


def call(path, iface, method, sig=None, args=None, dest="org.gnome.Mutter.RemoteDesktop"):
    value = GLib.Variant(sig, args) if sig else None
    return bus.call_sync(dest, path, iface, method, value, None, 0, 5000, None)


def screenshot(out):
    for name in ["org.gnome.SettingsDaemon.MediaKeys", "org.gnome.Screenshot"]:
        bus.call_sync("org.freedesktop.DBus", "/org/freedesktop/DBus", "org.freedesktop.DBus", "RequestName",
                      GLib.Variant("(su)", (name, 4)), None, 0, -1, None)
    # Include the pointer, so a shot shows where the hover is.
    bus.call_sync("org.gnome.Shell.Screenshot", "/org/gnome/Shell/Screenshot", "org.gnome.Shell.Screenshot", "Screenshot",
                  GLib.Variant("(bbs)", (False, True, os.path.abspath(out))), None, 0, 20000, None)


session = call("/org/gnome/Mutter/RemoteDesktop", "org.gnome.Mutter.RemoteDesktop", "CreateSession").unpack()[0]
S = "org.gnome.Mutter.RemoteDesktop.Session"
call(session, S, "Start")
time.sleep(0.2)


def move_to(x, y):
    for _ in range(4):
        call(session, S, "NotifyPointerMotionRelative", "(dd)", (-5000.0, -5000.0))
    time.sleep(0.05)
    call(session, S, "NotifyPointerMotionRelative", "(dd)", (float(x), float(y)))
    time.sleep(0.15)


def button(code):
    call(session, S, "NotifyPointerButton", "(ib)", (code, True))
    time.sleep(0.08)
    call(session, S, "NotifyPointerButton", "(ib)", (code, False))


BTN_LEFT, BTN_RIGHT = 0x110, 0x111
command = sys.argv[1]
try:
    if command in ("click", "rclick", "move", "scroll", "pan", "hover", "hover-menu", "clicks"):
        move_to(sys.argv[2], sys.argv[3])
    if command == "click":
        button(BTN_LEFT)
    elif command == "clicks":
        # The pointer rests where it is, as a person's does; a click of its own would take it away after.
        time.sleep(0.8)
        for _ in range(int(sys.argv[4])):
            button(BTN_LEFT)
            time.sleep(float(sys.argv[5]))
    elif command == "path":
        points = [(float(sys.argv[i]), float(sys.argv[i + 1])) for i in range(3, len(sys.argv) - 1, 2)]
        move_to(*points[0])
        time.sleep(float(sys.argv[2]))
        for (x0, y0), (x1, y1) in zip(points, points[1:]):
            for _ in range(8):
                call(session, S, "NotifyPointerMotionRelative", "(dd)", ((x1 - x0) / 8, (y1 - y0) / 8))
                time.sleep(0.015)
            time.sleep(float(sys.argv[2]))
    elif command == "rclick":
        button(BTN_RIGHT)
    elif command == "scroll":
        steps = int(sys.argv[4])
        for _ in range(abs(steps)):
            call(session, S, "NotifyPointerAxisDiscrete", "(ui)", (0, 1 if steps > 0 else -1))
            time.sleep(0.03)
    elif command == "pan":
        # Two fingers on a touchpad: continuous scrolling by AMOUNT axis units (Mutter's units;
        # the caller measures what the window did), in small pieces at a slow pace so nothing
        # flings, then the fingers lift. Positive moves the content down (towards its start).
        amount = float(sys.argv[4])
        pieces = max(1, int(abs(amount) / 0.5 + 0.5))
        for _ in range(pieces):
            call(session, S, "NotifyPointerAxis", "(ddu)", (0.0, -amount / pieces, 0))
            time.sleep(0.03)
        time.sleep(0.1)
        call(session, S, "NotifyPointerAxis", "(ddu)", (0.0, 0.0, 1))
    elif command == "hover-menu":
        # Keep one pointer on the strip: move_to would first leave through the top left.
        delay = float(sys.argv[6])
        time.sleep(delay)
        dx = float(sys.argv[4]) - float(sys.argv[2])
        dy = float(sys.argv[5]) - float(sys.argv[3])
        call(session, S, "NotifyPointerMotionRelative", "(dd)", (dx, dy))
        time.sleep(delay)
        button(BTN_RIGHT)
    elif command == "hover":
        # The virtual pointer goes away with the session, so wait and take the shot before stopping it.
        time.sleep(float(sys.argv[4]))
        if len(sys.argv) > 5:
            screenshot(sys.argv[5])
    elif command == "key":
        keys = [int(k, 16) for k in sys.argv[2:]]
        # The first key of a new session is dropped while its virtual keyboard comes up: wait, and spend it on Shift.
        time.sleep(1.0)
        call(session, S, "NotifyKeyboardKeysym", "(ub)", (0xFFE1, True))
        call(session, S, "NotifyKeyboardKeysym", "(ub)", (0xFFE1, False))
        time.sleep(0.2)
        for k in keys:
            call(session, S, "NotifyKeyboardKeysym", "(ub)", (k, True))
            time.sleep(0.05)
        for k in reversed(keys):
            call(session, S, "NotifyKeyboardKeysym", "(ub)", (k, False))
            time.sleep(0.05)
    elif command != "move":
        sys.exit(f"unknown command {command}")
    time.sleep(0.3)
finally:
    call(session, S, "Stop")
print("ok", command, *sys.argv[2:])
