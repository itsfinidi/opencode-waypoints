#!/usr/bin/env bash
# Creates a disposable OpenCode profile to try Waypoints by hand or from a script.
# It never touches your real profile: everything lives under one temporary folder
# with its own HOME, configuration, database and background service.
#
# Usage:  bash dev/profile.sh [--plugin <dir>]...  # creates the profile, prints its folder
#         source <folder>/env.sh                   # enters it
#         bash dev/profile.sh --remove <folder>    # stops its service and deletes it
set -euo pipefail
repo="$(cd "$(dirname "$0")/.." && pwd)"
marker=".waypoints-test-profile"

if [[ "${1:-}" == "--remove" ]]; then
  target="${2:?Give the profile folder}"
  [[ -f "$target/env.sh" && -f "$target/$marker" ]] || { echo "Not a Waypoints test profile: $target" >&2; exit 1; }
  # shellcheck disable=SC1091
  ( source "$target/env.sh" && opencode service stop >/dev/null 2>&1 || true )
  rm -rf -- "$target"
  echo "Profile removed: $target"
  exit 0
fi

# Plugins to load, as local folders. Default: this checkout. Repeat --plugin for more than one.
plugins=()
while [[ "${1:-}" == "--plugin" ]]; do
  plugins+=("$(cd "${2:?Give the plugin folder}" && pwd)")
  shift 2
done
[[ ${#plugins[@]} -gt 0 ]] || plugins=("$repo")
plugin_list="$(printf '"%s", ' "${plugins[@]}")"
plugin_list="${plugin_list%, }"

free_port() { node -e 'const s=require("net").createServer().listen(0,"127.0.0.1",()=>{console.log(s.address().port);s.close()})'; }

mkdir -p /tmp/opencode
base="$(mktemp -d /tmp/opencode/waypoints-profile.XXXXXX)"
touch "$base/$marker"
mock_port="$(free_port)"
cat > "$base/env.sh" <<ENV
export WAYPOINTS_PROFILE="$base"
export WAYPOINTS_MOCK_PORT="$mock_port"
export HOME="$base"
export XDG_CONFIG_HOME="$base/.config"
export XDG_DATA_HOME="$base/.local/share"
export XDG_STATE_HOME="$base/.local/state"
export XDG_CACHE_HOME="$base/.cache"
export OPENCODE_DB="$base/.local/share/opencode/opencode.db"
ENV
# shellcheck disable=SC1091
source "$base/env.sh"
mkdir -p "$XDG_DATA_HOME/opencode" "$XDG_CONFIG_HOME/opencode"

# The background service has a fixed default port. Give this profile a free one
# so it cannot collide with the real OpenCode; it is stored in the temporary config only.
opencode service set port "$(free_port)" >/dev/null

# One sample project with its own git repository, so OpenCode gives it its own project.
mkdir -p "$base/work/sandbox"
printf '# sandbox\n\nSample project for trying Waypoints.\n' > "$base/work/sandbox/README.md"
git -C "$base/work/sandbox" init -q
git -C "$base/work/sandbox" -c user.name="Waypoints test" -c user.email="test@example.invalid" add README.md
git -C "$base/work/sandbox" -c user.name="Waypoints test" -c user.email="test@example.invalid" commit -qm "Sample project"

# Global config: the plugin from a local folder and a fake model provider on loopback.
cat > "$XDG_CONFIG_HOME/opencode/opencode.json" <<JSON
{
  "\$schema": "https://opencode.ai/config.json",
  "model": "mock/echo",
  "plugins": [$plugin_list],
  "providers": {
    "mock": {
      "name": "Mock",
      "package": "@opencode/ai/providers/openai-compatible",
      "settings": { "baseURL": "http://127.0.0.1:$mock_port/v1", "apiKey": "test" },
      "models": { "echo": { "name": "Echo", "limit": { "context": 200000, "output": 8000 } } }
    }
  }
}
JSON

echo "Profile ready. Enter it with:  source $base/env.sh" >&2
echo "Remove it with:                bash $repo/dev/profile.sh --remove $base" >&2
echo "$base"
