#!/usr/bin/env bash
# Publish a signed flat APT repository. Never generate ephemeral signing keys.
set -euo pipefail
package=$(realpath "${1:?package}")
out=${2:?output directory}
: "${DAK_APT_SIGNING_KEY:?Configure a dedicated APT signing key secret}"
: "${DAK_APT_FINGERPRINT:?Configure its public fingerprint}"
[[ $DAK_APT_FINGERPRINT =~ ^[A-Fa-f0-9]{40}$ ]]
# Create the isolated GnuPG home before inspecting or importing any keys.
export GNUPGHOME=$(mktemp -d)
trap 'rm -rf "$GNUPGHOME"' EXIT
chmod 700 "$GNUPGHOME"
release_dir=$(cd "$(dirname "$0")" && pwd)
expected=$(tr -d '[:space:]' < "$release_dir/archive-fingerprint")
[[ $DAK_APT_FINGERPRINT == "$expected" ]]
actual=$(gpg --batch --with-colons --show-keys "$release_dir/archive-public.asc" |
  awk -F: '$1=="pub"{n++} $1=="fpr"&&!seen{print $10;seen=1} END{if(n!=1)exit 1}')
[[ $actual == "$expected" ]]
printf '%s\n' "$DAK_APT_SIGNING_KEY" | gpg --batch --import
unset DAK_APT_SIGNING_KEY
gpg --batch --list-secret-keys "$DAK_APT_FINGERPRINT" >/dev/null
mkdir -p "$out"
cp "$package" "$out/dak-desktop-linux-amd64.deb"
cd "$out"
dpkg-scanpackages --multiversion . /dev/null > Packages
gzip -n -9 -c Packages > Packages.gz
apt-ftparchive -o APT::FTPArchive::Release::Origin='Kramer OS' \
  -o APT::FTPArchive::Release::Label='DAK' \
  -o APT::FTPArchive::Release::Architectures='amd64' release . > Release.tmp
mv Release.tmp Release
gpg --batch --yes --local-user "$DAK_APT_FINGERPRINT" --clearsign -o InRelease Release
gpg --batch --yes --local-user "$DAK_APT_FINGERPRINT" --armor --detach-sign -o Release.gpg Release
gpg --batch --export "$DAK_APT_FINGERPRINT" > dak-archive-keyring.gpg
gpgv --keyring "$(pwd)/dak-archive-keyring.gpg" InRelease
touch ../.nojekyll
cat > ../index.html <<'EOF'
<!doctype html><html lang="en"><meta charset="utf-8"><title>DAK packages</title>
<h1>DAK package archive</h1><p><a href="https://github.com/dvkramer/DAK/releases">Download DAK</a></p>
<p>APT archive: <code>https://dvkramer.github.io/DAK/apt ./</code></p></html>
EOF
