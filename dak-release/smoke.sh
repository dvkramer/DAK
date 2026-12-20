#!/usr/bin/env bash
# Exercise the installed package as the ordinary runner user, not root.
set -euo pipefail
package=$(realpath "${1:?package path}")
version=${2:?upstream version}
sudo apt-get install -y "$package"
[[ $(dpkg-query -W -f='${Package}' dak-desktop) == dak-desktop ]]
test -f /usr/share/applications/ai.dak.desktop.desktop
test -x /usr/share/dak-desktop/opencode-cli
test "$(readlink -f /usr/bin/dak)" = /usr/share/dak-desktop/opencode-cli
home=$(mktemp -d)
server_pid=''
cleanup() {
  if [[ -n $server_pid ]]; then kill "$server_pid" 2>/dev/null || true; wait "$server_pid" 2>/dev/null || true; fi
  rm -rf "$home"
}
trap cleanup EXIT
export HOME="$home" XDG_CONFIG_HOME="$home/config" XDG_DATA_HOME="$home/data" XDG_STATE_HOME="$home/state" XDG_CACHE_HOME="$home/cache"
mkdir -p "$XDG_CONFIG_HOME" "$XDG_DATA_HOME" "$XDG_STATE_HOME" "$XDG_CACHE_HOME"
export OPENCODE_DISABLE_AUTOUPDATE=1
dak --version | grep -F "$version"
dak --help > "$home/help"
grep -F 'DAK command line interface' "$home/help"
dak-desktop --version | grep -F "dak $version"
if dak upgrade > "$home/upgrade" 2>&1; then echo 'Unexpected success from self-upgrade' >&2; exit 1; fi
grep -F 'managed by APT' "$home/upgrade"
dak serve --hostname 127.0.0.1 --port 41991 > "$home/server.log" 2>&1 &
server_pid=$!
for _ in $(seq 1 60); do
  if curl --silent --fail http://127.0.0.1:41991/ -o "$home/index.html"; then break; fi
  kill -0 "$server_pid" || { cat "$home/server.log"; exit 1; }
  sleep 1
done
test -s "$home/index.html" || { cat "$home/server.log"; exit 1; }
grep -Ei '<!doctype|<html' "$home/index.html"
curl --silent --fail http://127.0.0.1:41991/app.js -o "$home/app.js"
test -s "$home/app.js"
test -d "$XDG_DATA_HOME/dak"
test ! -d "$XDG_DATA_HOME/opencode"
# Native rendering smoke using Mesa software Vulkan (no credentials needed).
timeout 180 dak-desktop --server http://127.0.0.1:9 --scene no-server --snap "$home/no-server.png" > "$home/desktop.log" 2>&1 || { cat "$home/desktop.log"; exit 1; }
test -s "$home/no-server.png"
echo 'Installed DAK CLI, embedded web UI and native desktop render verified.'
