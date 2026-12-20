# DAK downstream distribution

The old `dev` source fork is retained for reference and artwork. DAK releases use a **clean, immutable upstream stable release commit**, not that diverged working tree. There is no recurring merge/rebase of the historical mass renames.

Every Sunday at 08:17 UTC `.github/workflows/dak-upstream.yml` checks OpenCode's latest non-prerelease GitHub release. It resolves the tag to a commit, applies `overlay.py` to a disposable checkout, builds the embedded web UI, baseline x86-64 CLI and native Rust desktop, and assembles a self-contained Debian package. It installs and exercises the package on Ubuntu before publishing a release. Existing versions are never overwritten; increment `revision` for a new DAK packaging revision of the same upstream version.

The release includes `dak-desktop-linux-amd64.deb`, `SHA256SUMS` and `provenance.json`. It uses the upstream MIT source and preserves the upstream license and third-party notices. The package has no dependency on the official OpenCode desktop or CLI package. The browser/office engines and OpenCode Go/Zen/Console services remain upstream integrations; the engines use upstream's verified digest mechanism. Internal crate, API, protocol and provider names are deliberately retained to keep the overlay small. `dak upgrade` and desktop self-updates do not replace the package with an upstream executable.

## Maintaining the overlay

Only edit the small `dak-release/` directory and existing identity artwork. If an upstream anchor changes, the build fails with the specific path and expected text; adapt that rule instead of merging hundreds of rebrand conflicts. A failed build never supersedes a published package. A manual workflow run can target a specific stable release for diagnosis. It will build an Actions artifact but will not publish an older requested tag as the newest DAK release.

GitHub may require enabling Actions on this fork before scheduled jobs run. The workflow uses GitHub-hosted Ubuntu runners, with no upstream AWS credentials, signing accounts, private runners or npm publishing credentials. Source builds are intentionally independent of the fork's inherited release workflow. Native and web builds can take substantial runner time. This first version targets Kramer OS's amd64 architecture only.

## Kramer OS installation

The package owns `/usr/bin/dak`, `/usr/bin/dak-desktop`, the DAK application launcher, icon and `/etc/dak/dak.json`. It runs as the logged-in user. No model API credentials are shipped in the OS. A live ISO build can obtain the release asset and its checksum from a pinned DAK release tag, verify the checksum and install the `.deb` inside the rootfs; installed users keep their own config in `~/.config/dak`.

For initial testing after the first successful release:

```sh
gh release download dak-v2.6.6-r1 --repo dvkramer/DAK --pattern '*.deb' --pattern SHA256SUMS --pattern provenance.json
sha256sum -c SHA256SUMS
sudo apt install ./dak-desktop-linux-amd64.deb
dak --version
dak-desktop
```

## APT updates (one-time setup)

The APT deployment is deliberately opt-in: the system must never trust unsigned update indexes. Generate a dedicated release-signing OpenPGP key offline, keep its backup private, and configure:

- GitHub Pages → Build and deployment → Source: GitHub Actions.
- Actions repository variable `DAK_APT_ENABLED=true`.
- Actions repository variable `DAK_APT_FINGERPRINT` equal to the signing key's 40-character primary fingerprint.
- Actions secret `DAK_APT_SIGNING_KEY` containing the ASCII-armored dedicated secret key (a CI-usable key without a passphrase). Do not commit it.

When enabled, the release workflow builds a signed flat APT repo, exports its public key and deploys to GitHub Pages. The public key fingerprint must be checked against the known offline fingerprint before any Kramer OS image trusts it. Install the verified key under `/usr/share/keyrings/dak-archive-keyring.gpg`, then use the dedicated source:

```text
deb [arch=amd64 signed-by=/usr/share/keyrings/dak-archive-keyring.gpg] https://dvkramer.github.io/DAK/apt ./
```

After `sudo apt update`, install or upgrade `dak-desktop` normally. Keep that same key across releases and rotate it explicitly if it is compromised. No other repository or package is affected. The release and APT jobs are isolated from upstream source execution; only the APT job has access to the dedicated signing secret.
