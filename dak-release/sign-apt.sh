#!/usr/bin/env bash
# Publish a signed flat APT repository. Never generate ephemeral signing keys.
set -euo pipefail
package=$(realpath "${1:?package}")
out=${2:?output directory}
: "${DAK_APT_SIGNING_KEY:?Configure a dedicated APT signing key secret}"
: "${DAK_APT_FINGERPRINT:?Configure its public fingerprint}"
[[ $DAK_APT_FINGERPRINT =~ ^[A-Fa-f0-9]{40}$ ]]
export GNUPGHOME=$(mktemp -d)
trap 'rm -rf "$GNUPGHOME"' EXIT
chmod 700 "$GNUPGHOME"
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
