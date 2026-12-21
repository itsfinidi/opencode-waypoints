// A private headless gnome-shell for the profile: its own Wayland display and session bus,
// so the app draws, takes input and is captured without a window on the real screen.
import { existsSync, readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export const SIZE = "1400x900"
const here = dirname(fileURLToPath(import.meta.url))

/**
 * Starts the compositor. Resolves once its display socket exists and the Shell's screenshot
 * service answers. `size` is the virtual monitor in pixels; with `scale` (2) the monitor is that
 * many pixels per point (display.py), so "2800x1800" at scale 2 is 1400x900 points. A profile can
 * run a second compositor after stopping the first: give it another `name`.
 */
export async function startCompositor(profile, { size = SIZE, scale = 1, name = "" } = {}) {
  const display = `wp-real-${process.pid}${name ? `-${name}` : ""}`
  const busFile = join(profile.root, "run", `bus-address${name ? `-${name}` : ""}`)
  const script = 'printf %s "$DBUS_SESSION_BUS_ADDRESS" > "$0"; exec gnome-shell --headless --wayland --no-x11 --virtual-monitor "$1" --wayland-display "$2"'
  const { child, stop } = profile.spawn(name ? `compositor-${name}` : "compositor", "dbus-run-session", ["--", "sh", "-c", script, busFile, size, display])
  const socket = join(profile.env.XDG_RUNTIME_DIR, display)
  let bus = ""
  try {
    for (let i = 0; i < 300; i++) {
      if (child.exitCode !== null) throw new Error(`gnome-shell exited (${child.exitCode}); see ${join(profile.root, "logs", `${name ? `compositor-${name}` : "compositor"}.log`)}`)
      if (!bus && existsSync(busFile)) bus = readFileSync(busFile, "utf8")
      if (bus && existsSync(socket) && (await screenshotReady(profile, bus))) {
        const env = { WAYLAND_DISPLAY: display, DBUS_SESSION_BUS_ADDRESS: bus, XDG_SESSION_TYPE: "wayland" }
        // input.py pushes the pointer into the top-left corner before each move; with hot corners
        // on, that opens the overview. The setting lands in the profile's own dconf database.
        await profile.exec("gsettings", ["set", "org.gnome.desktop.interface", "enable-hot-corners", "false"], { env, timeout: 10_000 })
        if (scale !== 1) await profile.exec("python3", ["-I", join(here, "display.py"), String(scale)], { env, timeout: 30_000 })
        // Where a click gives the app's window focus: inside the conversation, also on a narrow monitor.
        const points = size.split("x").map((pixels) => Number(pixels) / scale)
        return { display, bus, env, stop, scale, focus: [Math.min(700, Math.round(points[0] / 2)), 300] }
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
