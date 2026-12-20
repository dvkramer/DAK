#!/usr/bin/env bash
# Confirm the actual public archive matches the tested, signed deployment.
set -euo pipefail
package=$(realpath "$1")
index=$(realpath "$2")
base=https://dvkramer.github.io/DAK/apt
tmp=$(mktemp -d)
trap 'sudo rm -rf -- "$tmp"' EXIT
chmod 755 "$tmp"
mkdir -p "$tmp/root" "$tmp/lists/partial"
dpkg-deb -x "$package" "$tmp/root"
keyring="$tmp/root/usr/share/keyrings/dak-archive-keyring.gpg"
test -s "$keyring"
# Pages CDN can briefly return the preceding deployment. Wait for this index.
ready=false
for n in $(seq 1 18); do
  if curl -fsSL --max-time 30 -H 'Cache-Control: no-cache' "$base/InRelease" -o "$tmp/InRelease" &&
    cmp -s "$index/InRelease" "$tmp/InRelease"; then
    ready=true
    break
  fi
  sleep 10
done
[[ $ready == true ]]
gpgv --keyring "$keyring" "$tmp/InRelease"
for file in Packages Packages.gz dak-desktop-linux-amd64.deb; do
  curl -fsSL --retry 4 --retry-all-errors --max-time 180 "$base/$file" -o "$tmp/$file"
  cmp "$index/$file" "$tmp/$file"
done
cmp "$package" "$tmp/dak-desktop-linux-amd64.deb"
# Test the actual installed Deb822 source and key, not an extracted package
# tree whose root permissions may prevent APT's sandbox user from reading it.
sudo apt-get install -y "$package"
installed_key=/usr/share/keyrings/dak-archive-keyring.gpg
installed_source=/etc/apt/sources.list.d/dak.sources
cmp "$keyring" "$installed_key"
sudo -u _apt test -r "$installed_key"
grep -Fx "Signed-By: $installed_key" "$installed_source"
grep -Fx "URIs: $base" "$installed_source"
options=(-o "Dir::Etc::sourcelist=$installed_source" -o Dir::Etc::sourceparts=- -o "Dir::State::lists=$tmp/lists" -o APT::Get::List-Cleanup=false)
sudo apt-get "${options[@]}" -o APT::Update::Error-Mode=any update
expected=$(dpkg-deb -f "$package" Version)
[[ $(dpkg-query -W -f='${Version}' dak-desktop) == "$expected" ]]
candidate=$(apt-cache "${options[@]}" policy dak-desktop | awk '/Candidate:/ {print $2}')
[[ $candidate == "$expected" ]]
# Confirm APT found this version in the live archive, not just dpkg's status.
apt-cache "${options[@]}" madison dak-desktop | awk -F '|' -v ver="$expected" -v url="$base" '
  {gsub(/^[[:space:]]+|[[:space:]]+$/, "", $2); if ($2==ver && index($3,url)) found=1}
  END {exit !found}'
printf 'Verified live DAK %s, signed index, and downloadable package at %s\n' "$expected" "$base"
