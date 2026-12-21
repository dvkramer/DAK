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
  local status=$?
  if (( status != 0 )); then
    echo 'Installed-package smoke failed; synthetic test diagnostics:' >&2
    for file in models-before declined accepted models-after default-model.json free-response.jsonl response-message.json follow-up-response.jsonl tool-response.jsonl controls.log dak-free-controls.json; do
      if [[ -s "$home/$file" ]]; then
        printf '\n--- %s ---\n' "$file" >&2
        if [[ "$file" == dak-free-controls.json ]]; then
          jq -c '[.elements[]? | select(.key | strings | startswith("dak-free-")) | {key,text}]' "$home/$file" >&2 || true
        else
          tail -n 15 "$home/$file" >&2
        fi
      fi
    done
  fi
  if [[ -n $server_pid ]]; then kill "$server_pid" 2>/dev/null || true; wait "$server_pid" 2>/dev/null || true; fi
  rm -rf "$home"
}
trap cleanup EXIT
trap 'echo "Package smoke failed at line $LINENO" >&2' ERR
# Verify the archive trust files actually installed by this package.
release_dir=$(cd "$(dirname "$0")" && pwd)
# Installed desktop launcher must use the committed independent DAK mark.
icon_dir="$release_dir/../packages/desktop/apps/desktop/assets/icon-prod"
grep -Fx 'Icon=dak' /usr/share/applications/ai.dak.desktop.desktop
cmp "$icon_dir/art-512.png" /usr/share/icons/hicolor/512x512/apps/dak.png
for size in 16 22 24 32 48 64 128 256; do
  cmp "$icon_dir/linux/$size.png" "/usr/share/icons/hicolor/${size}x${size}/apps/dak.png"
done
if [[ -f "$release_dir/archive-fingerprint" ]]; then
  expected=$(tr -d '[:space:]' < "$release_dir/archive-fingerprint")
  keyring=/usr/share/keyrings/dak-archive-keyring.gpg
  [[ -r "$keyring" && $expected =~ ^[0-9A-F]{40}$ ]]
  mkdir -m 700 "$home/gnupg"
  actual=$(gpg --homedir "$home/gnupg" --batch --no-options --with-colons --show-keys "$keyring" |
    awk -F: '$1=="pub"{n++} $1=="fpr"&&!seen{print $10;seen=1} END{if(n!=1)exit 1}')
  [[ $actual == "$expected" ]]
  grep -Fx 'URIs: https://dvkramer.github.io/DAK/apt' /etc/apt/sources.list.d/dak.sources
  grep -Fx "Signed-By: $keyring" /etc/apt/sources.list.d/dak.sources
  grep -Fx 'Package: dak-desktop' /etc/apt/preferences.d/dak
  grep -Fx 'Pin-Priority: -1' /etc/apt/preferences.d/dak
  grep -F 'origin=Kramer OS,label=DAK,site=dvkramer.github.io' /etc/apt/apt.conf.d/53dak-unattended-upgrades
fi
export HOME="$home" XDG_CONFIG_HOME="$home/config" XDG_DATA_HOME="$home/data" XDG_STATE_HOME="$home/state" XDG_CACHE_HOME="$home/cache"
mkdir -p "$XDG_CONFIG_HOME" "$XDG_DATA_HOME" "$XDG_STATE_HOME" "$XDG_CACHE_HOME"
export OPENCODE_DISABLE_AUTOUPDATE=1
dak --version | grep -F "$version"
dak --help > "$home/help"
grep -F 'DAK command line interface' "$home/help"
dak-desktop --version | grep -F "dak $version"
if dak upgrade > "$home/upgrade" 2>&1; then echo 'Unexpected success from self-upgrade' >&2; exit 1; fi
grep -F 'managed by APT' "$home/upgrade"
# Do not send repository or home contents to the free gateway during testing.
mkdir -p "$home/project"
cd "$home/project"
# A foreground server requires Basic auth for the API even on loopback.
# Use an ephemeral local password, never a provider credential.
export OPENCODE_PASSWORD="$(openssl rand -hex 24)"
dak serve --hostname 127.0.0.1 --port 41991 > "$home/server.log" 2>&1 &
server_pid=$!
for _ in $(seq 1 60); do
  if curl --silent --fail --user "opencode:$OPENCODE_PASSWORD" http://127.0.0.1:41991/ -o "$home/index.html"; then break; fi
  kill -0 "$server_pid" || { cat "$home/server.log"; exit 1; }
  sleep 1
done
test -s "$home/index.html" || { cat "$home/server.log"; exit 1; }
grep -Ei '<!doctype|<html' "$home/index.html"
curl --silent --fail --user "opencode:$OPENCODE_PASSWORD" http://127.0.0.1:41991/app.js -o "$home/app.js"
test -s "$home/app.js"
test -d "$XDG_DATA_HOME/dak"
test ! -d "$XDG_DATA_HOME/opencode"
# Native rendering smoke using Mesa software Vulkan (no credentials needed).
timeout 180 dak-desktop --server http://127.0.0.1:9 --scene no-server --snap "$home/no-server.png" > "$home/desktop.log" 2>&1 || { cat "$home/desktop.log"; exit 1; }
test -s "$home/no-server.png"
# A deterministic local scene exercises both independent sliders without a model request.
timeout 180 dak-desktop --server http://127.0.0.1:9 --scene dak-free-controls --size 1100x800 --script "$release_dir/desktop-controls.json" --at 1.4 --snap "$home/dak-free-controls.png" --tree "$home/dak-free-controls.json" > "$home/controls.log" 2>&1 || { cat "$home/controls.log"; exit 1; }
test -s "$home/dak-free-controls.png"
jq -e '.elements | any(.key == "dak-free-tier-value" and .text == "Advanced") and any(.key == "dak-free-effort-value" and .text == "High")' "$home/dak-free-controls.json"
# Mandatory consent: do not expose DAK Free as usable prior to explicit enablement.
server=http://127.0.0.1:41991
dak models --server "$server" > "$home/models-before"
if grep -Fx 'dak-free/dak-free' "$home/models-before"; then
  echo 'DAK Free unexpectedly enabled before consent' >&2; exit 1
fi
if dak auth login dak-free --server "$server" --method dak-free-consent-v1 --answer consent=declined > "$home/declined" 2>&1; then
  echo 'DAK Free accepted invalid consent' >&2; exit 1
fi
dak auth login dak-free --server "$server" --method dak-free-consent-v1 --answer consent=2026-12-20 > "$home/accepted"
dak models --server "$server" > "$home/models-after"
grep -Fx 'dak-free/dak-free' "$home/models-after"
dak api model.default --server "$server" > "$home/default-model.json"
jq -e '.data.providerID == "dak-free" and .data.id == "dak-free" and .data.experimental.defaultVariant == "t4-medium" and (.data.variants|length) == 25' "$home/default-model.json"
if [[ "${DAK_SMOKE_LIVE:-1}" == "1" ]]; then
  # Synthetic prompt from an empty directory. Test a lower preferred tier + minimal reasoning.
  timeout 240 dak run --server "$server" --title 'DAK smoke' --format json --model 'dak-free/dak-free#t1-minimal' 'Respond exactly DAK_FREE_SMOKE_OK. Do not use tools.' > "$home/free-response.jsonl"
  jq -s -e '[.[] | select(.type == "text") | .part.text] | join("") | contains("DAK_FREE_SMOKE_OK")' "$home/free-response.jsonl"
  session_id=$(jq -sr '[.[] | select(.type == "text") | .sessionID] | last' "$home/free-response.jsonl")
  message_id=$(jq -sr '[.[] | select(.type == "text") | .part.messageID] | last' "$home/free-response.jsonl")
  [[ $session_id != null && $message_id != null ]]
  dak api session.message.list --server "$server" --param "sessionID=$session_id" --param type=assistant > "$home/response-message.json"
  jq -e --arg mid "$message_id" '(.data | map(select(.id == $mid)) | .[0]) as $m | $m != null and ($m.native.dakResponseModel | type == "string" and test("^gemini-")) and ($m.time.created | type == "number") and ($m.time.completed | type == "number") and ($m.time.completed >= $m.time.created)' "$home/response-message.json"
  # Exercise the same real session, not a fresh one, to catch stuck follow-ups.
  timeout 240 dak run --server "$server" --session "$session_id" --format json --model 'dak-free/dak-free#t1-minimal' 'Repeat your immediately preceding answer exactly. Do not use tools.' > "$home/follow-up-response.jsonl"
  jq -s -e --arg sid "$session_id" 'any(.[]; .type == "text" and .sessionID == $sid) and ([.[] | select(.type == "text") | .part.text] | join("") | contains("DAK_FREE_SMOKE_OK"))' "$home/follow-up-response.jsonl"
  echo 'DAK Free same-session follow-up verified.'
  # Actual local tool-result round trip using the default route. The marker is not in the prompt.
  nonce="DAK_FIXTURE_$(openssl rand -hex 8)"
  printf '%s\n' "$nonce" > fixture.txt
  timeout 300 dak run --server "$server" --auto --archived --format json 'Read fixture.txt using the local file read tool, then reply with its exact contents. Do not use other tools.' > "$home/tool-response.jsonl"
  jq -s -e --arg nonce "$nonce" 'any(.[]; .type == "tool_use" and .part.state.status == "completed") and ([.[] | select(.type == "text") | .part.text] | join("") | contains($nonce))' "$home/tool-response.jsonl"
  echo 'DAK Free consent, default model, routed CLI and local tool round trip verified.'
else
  echo 'DAK Free consent and default model verified (live gateway check runs separately).'
fi
echo 'Installed DAK CLI, embedded web UI and native desktop render verified.'

