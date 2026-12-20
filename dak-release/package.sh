#!/usr/bin/env bash
# Build a native Ubuntu/Debian package from locally built DAK executables.
set -euo pipefail
[[ $# == 6 ]] || { echo 'usage: package.sh SOURCE DESKTOP CLI VERSION REVISION OUTPUT' >&2; exit 2; }
source=$(realpath "$1"); desktop=$(realpath "$2"); cli=$(realpath "$3")
version=$4; revision=$5; out=$6
[[ $version =~ ^[0-9]+\.[0-9]+\.[0-9]+$ && $revision =~ ^[1-9][0-9]*$ ]]
[[ $(uname -m) == x86_64 ]]
mkdir -p "$out"
out=$(realpath "$out")
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
install -Dm755 "$desktop" "$stage/usr/bin/dak-desktop"
# Preserve the upstream sidecar's internal lookup contract without installing
# an executable under the public opencode command. Both entrypoints use this
# one DAK binary; never download a second official OpenCode CLI.
install -Dm755 "$cli" "$stage/usr/share/dak-desktop/opencode-cli"
printf '%s\n' "$version" > "$stage/usr/share/dak-desktop/opencode-cli.version"
ln -s ../share/dak-desktop/opencode-cli "$stage/usr/bin/dak"

icons="$source/packages/desktop/apps/desktop/assets/icon-prod"
for size in 16 22 24 32 48 64 128 256; do
  install -Dm644 "$icons/linux/$size.png" "$stage/usr/share/icons/hicolor/${size}x${size}/apps/dak.png"
done
install -Dm644 "$icons/art-512.png" "$stage/usr/share/icons/hicolor/512x512/apps/dak.png"
install -Dm644 "$source/LICENSE" "$stage/usr/share/doc/dak-desktop/copyright"
if [[ -f "$source/packages/desktop/THIRD_PARTY_NOTICES.md" ]]; then
  install -Dm644 "$source/packages/desktop/THIRD_PARTY_NOTICES.md" "$stage/usr/share/doc/dak-desktop/THIRD_PARTY_NOTICES.md"
fi
mkdir -p "$stage/usr/share/applications" "$stage/etc/dak" "$stage/DEBIAN"
cat > "$stage/usr/share/applications/ai.dak.desktop.desktop" <<'EOF'
[Desktop Entry]
Type=Application
Name=DAK
GenericName=AI coding agent
Comment=Daniel Agent Kramer
Exec=/usr/bin/dak-desktop %u
Icon=dak
StartupWMClass=ai.dak.desktop
Categories=Development;IDE;
Terminal=false
MimeType=x-scheme-handler/dak;
EOF
printf '%s\n' '{"update":"disable"}' > "$stage/etc/dak/dak.json"
printf '%s\n' '/etc/dak/dak.json' > "$stage/DEBIAN/conffiles"

# Release packages carry the dedicated DAK archive key and source. Preview
# builds made before archive provisioning can still be tested offline.
release_dir=$(cd "$(dirname "$0")" && pwd)
if [[ -e "$release_dir/archive-public.asc" || -e "$release_dir/archive-fingerprint" ]]; then
  # GnuPG requires an existing home even for read-only --show-keys.
  gpg_home=$(mktemp -d)
  chmod 700 "$gpg_home"
  trap 'rm -rf "$stage" "$gpg_home"' EXIT
  expected=$(tr -d '[:space:]' < "$release_dir/archive-fingerprint")
  [[ $expected =~ ^[A-F0-9]{40}$ ]]
  actual=$(gpg --homedir "$gpg_home" --batch --no-options --with-colons --show-keys "$release_dir/archive-public.asc" |
    awk -F: '$1=="pub"{n++} $1=="fpr"&&!seen{print $10;seen=1} END{if(n!=1)exit 1}')
  [[ $actual == "$expected" ]]
  mkdir -p "$stage/usr/share/keyrings" "$stage/etc/apt/sources.list.d" \
    "$stage/etc/apt/preferences.d" "$stage/etc/apt/apt.conf.d"
  gpg --homedir "$gpg_home" --batch --no-options --dearmor < "$release_dir/archive-public.asc" > "$stage/usr/share/keyrings/dak-archive-keyring.gpg"
  chmod 644 "$stage/usr/share/keyrings/dak-archive-keyring.gpg"
  cat > "$stage/etc/apt/sources.list.d/dak.sources" <<'EOF'
Types: deb
URIs: https://dvkramer.github.io/DAK/apt
Suites: ./
Architectures: amd64
Signed-By: /usr/share/keyrings/dak-archive-keyring.gpg
EOF
  cat > "$stage/etc/apt/preferences.d/dak" <<'EOF'
# Only DAK can be installed from this archive.
Package: dak-desktop
Pin: origin "dvkramer.github.io"
Pin-Priority: 700

Package: *
Pin: origin "dvkramer.github.io"
Pin-Priority: -1
EOF
  cat > "$stage/etc/apt/apt.conf.d/53dak-unattended-upgrades" <<'EOF'
// Allow DAK through the system's existing automatic-update policy.
Unattended-Upgrade::Origins-Pattern:: "origin=Kramer OS,label=DAK,site=dvkramer.github.io";
EOF
  printf '%s\n' /etc/apt/sources.list.d/dak.sources /etc/apt/preferences.d/dak \
    /etc/apt/apt.conf.d/53dak-unattended-upgrades >> "$stage/DEBIAN/conffiles"
fi

cat > "$stage/DEBIAN/control" <<EOF
Package: dak-desktop
Version: $version-$revision
Architecture: amd64
Maintainer: Kramer OS <26096660+dvkramer@users.noreply.github.com>
Section: devel
Priority: optional
Depends: libc6, libgcc-s1, libstdc++6, libasound2t64 | libasound2, libfontconfig1, libxkbcommon0, libwayland-client0, libx11-6, libnss3, libnspr4, libatk1.0-0t64 | libatk1.0-0, libatk-bridge2.0-0t64 | libatk-bridge2.0-0, libcups2t64 | libcups2, libdrm2, libdbus-1-3, libxcomposite1, libxdamage1, libxrandr2, libgbm1, libpango-1.0-0, libcairo2, libvulkan1
Recommends: mesa-vulkan-drivers, unattended-upgrades
Homepage: https://github.com/dvkramer/DAK
Description: Daniel Agent Kramer, the native AI coding agent for Kramer OS
 Includes the native Rune desktop, terminal CLI and local agent server.
 Built from MIT-licensed OpenCode with the DAK identity overlay.
EOF

# Match upstream's scoped browser-engine user-namespace exception on Ubuntu.
# It applies only to the downloaded browser engine, never the agent process.
mkdir -p "$stage/usr/share/dak-desktop"
cat > "$stage/usr/share/dak-desktop/apparmor-profile" <<'EOF'
abi <abi/4.0>,
include <tunables/global>
profile dak-browser-engine "@{HOME}/.local/state/co.kramer.dak/browser-engine/[0-9]*/OpenCode Browser Engine/opencode-browser-engine{,-helper}" flags=(unconfined) {
  userns,
  include if exists <local/dak-browser-engine>
}
EOF
cat > "$stage/DEBIAN/postinst" <<'EOF'
#!/bin/sh
set -e
if [ "$1" = configure ] && [ -d /etc/apparmor.d ]; then
  install -m644 /usr/share/dak-desktop/apparmor-profile /etc/apparmor.d/dak-browser-engine
  if command -v apparmor_parser >/dev/null && [ -e /etc/apparmor.d/abi/4.0 ] && ! ischroot; then
    apparmor_parser -r /etc/apparmor.d/dak-browser-engine || echo 'DAK: browser AppArmor profile will need to be loaded at boot' >&2
  fi
fi
EOF
cat > "$stage/DEBIAN/postrm" <<'EOF'
#!/bin/sh
set -e
if [ "$1" = remove ] || [ "$1" = purge ]; then
  if command -v apparmor_parser >/dev/null && [ -f /etc/apparmor.d/dak-browser-engine ] && ! ischroot; then
    apparmor_parser -R /etc/apparmor.d/dak-browser-engine || true
  fi
  rm -f /etc/apparmor.d/dak-browser-engine
fi
EOF
chmod 755 "$stage/DEBIAN/postinst" "$stage/DEBIAN/postrm"
dpkg-deb --root-owner-group --build "$stage" "$out/dak-desktop-linux-amd64.deb"
dpkg-deb --field "$out/dak-desktop-linux-amd64.deb" Package Version Architecture
