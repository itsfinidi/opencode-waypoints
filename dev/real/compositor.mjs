// A private headless gnome-shell for the profile: its own Wayland display and session bus,
// so the app draws, takes input and is captured without a window on the real screen.
import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export const SIZE = "1400x900"

/** Starts the compositor. Resolves once its display socket exists and the Shell's screenshot service answers. */
export async function startCompositor(profile, { size = SIZE } = {}) {
  const display = `wp-real-${process.pid}`
  const busFile = join(profile.root, "run", "bus-address")
  const script = 'printf %s "$DBUS_SESSION_BUS_ADDRESS" > "$0"; exec gnome-shell --headless --wayland --no-x11 --virtual-monitor "$1" --wayland-display "$2"'
  const { child, stop } = profile.spawn("compositor", "dbus-run-session", ["--", "sh", "-c", script, busFile, size, display])
  const socket = join(profile.env.XDG_RUNTIME_DIR, display)
  let bus = ""
  try {
    for (let i = 0; i < 300; i++) {
      if (child.exitCode !== null) throw new Error(`gnome-shell exited (${child.exitCode}); see ${join(profile.root, "logs/compositor.log")}`)
      if (!bus && existsSync(busFile)) bus = readFileSync(busFile, "utf8")
      if (bus && existsSync(socket) && (await screenshotReady(profile, bus))) {
        const env = { WAYLAND_DISPLAY: display, DBUS_SESSION_BUS_ADDRESS: bus, XDG_SESSION_TYPE: "wayland" }
        // input.py pushes the pointer into the top-left corner before each move; with hot corners
        // on, that opens the overview. The setting lands in the profile's own dconf database.
        await profile.exec("gsettings", ["set", "org.gnome.desktop.interface", "enable-hot-corners", "false"], { env, timeout: 10_000 })
        return { display, bus, env, stop }
      }
      await sleep(200)
    }
    throw new Error("gnome-shell did not come up within 60 s")
  } catch (error) {
    await stop()
    throw error
  }
}

async function screenshotReady(profile, bus) {
  try {
    const { stdout } = await profile.exec("gdbus", ["call", "--session", "--dest", "org.freedesktop.DBus", "--object-path", "/org/freedesktop/DBus", "--method", "org.freedesktop.DBus.NameHasOwner", "org.gnome.Shell.Screenshot"], { env: { DBUS_SESSION_BUS_ADDRESS: bus }, timeout: 5000 })
    return stdout.includes("true")
  } catch {
    return false
  }
}
