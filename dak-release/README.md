# DAK downstream distribution

The old `dev` source fork is retained for reference and artwork. DAK releases use a **clean, immutable upstream stable release commit**, not that diverged working tree. There is no recurring merge/rebase of the historical mass renames.

On the first of every month at 08:17 UTC `.github/workflows/dak-upstream.yml` checks OpenCode's latest non-prerelease GitHub release. It resolves the tag to a commit, applies `overlay.py` to a disposable checkout, builds the embedded web UI, baseline x86-64 CLI and native Rust desktop, and assembles a self-contained Debian package. It installs and exercises the package on Ubuntu before publishing a release, including DAK Free consent, CLI response metadata and a real routed tool-result exchange, and native rendering. Existing versions are never overwritten; increment `revision` for a new DAK packaging revision of the same upstream version.

The release includes `dak-desktop-linux-amd64.deb`, `SHA256SUMS` and `provenance.json`. It uses the upstream MIT source and preserves the upstream license and third-party notices. The package has no dependency on the official OpenCode desktop or CLI package. The browser/office engines and OpenCode Go/Zen/Console services remain upstream integrations; the engines use upstream's verified digest mechanism. Internal crate, API, protocol and provider names are deliberately retained to keep the overlay small. `dak upgrade` and desktop self-updates do not replace the package with an upstream executable.

## Maintaining the overlay

For distribution changes, edit the small `dak-release/` directory and existing identity artwork. DAK Free provider, native controls, and response metadata use separate anchored overlay modules invoked by `overlay.py`. The gateway lives in `dak-proxy/` and deploys independently. Required patches fail closed if upstream changes. The planner validates the full overlay against the dynamically resolved stable upstream release before it starts either build. The preset-effort guard targets the shared mutation handler, not one keyboard shortcut or release-specific source line; its regression tests run before the compatibility preflight. If an optional decorative wordmark no longer matches, the overlay emits a warning and leaves that artwork intact. A failed build never supersedes a published package. A manual workflow run can target a specific stable release for diagnosis. It will build an Actions artifact but will not publish an older requested tag as the newest DAK release.

GitHub may require enabling Actions on this fork before scheduled jobs run. The workflow uses GitHub-hosted Ubuntu runners, with no upstream AWS credentials, signing accounts, private runners or npm publishing credentials. Source builds are intentionally independent of the fork's inherited release workflow. Native and web builds can take substantial runner time. This first version targets Kramer OS's amd64 architecture only.

## Install DAK on Linux

Download the `dak-desktop-linux-amd64.deb` from [DAK Releases](https://github.com/dvkramer/DAK/releases) after validation and publication. This single package includes DAK Desktop, DAK CLI, the local web interface, and the signed DAK update source:

```sh
sudo apt install ./dak-desktop-linux-amd64.deb
dak --version
dak-desktop
```

Updates appear through APT; the normal system automatic-update service may install DAK updates if enabled. DAK's source is pinned to the `dak-desktop` package only, and DAK respects the machine's update settings. Users do not need a separate OpenCode installation or a GitHub account. No application auto-updater changes the installed binaries outside APT.

## Signed release channel

The dedicated public archive key and pinned fingerprint live in this directory. The private key is stored only in GitHub's encrypted `github-pages` environment secret `DAK_APT_SIGNING_KEY`, which is restricted to deployments from the default `dev` branch. Its environment variable `DAK_APT_FINGERPRINT` must match the committed fingerprint. A repository variable `DAK_APT_ENABLED=true` enables distribution and the Pages deployment uses GitHub Actions as its publishing source.

Public archive fingerprint: `D91EE13AB0F36C3C56484EAE9AF3359948F9CA5C`.

Each successful stable DAK build creates a release and signs the flat APT index. The last published archive remains available when subsequent upstream builds fail. A package manager verifies both the signed index and the package hash. Securely retain the original archive signing key backup; do not rotate or replace the key without an explicit migration plan for installed clients.

APT source:

```text
deb [arch=amd64 signed-by=/usr/share/keyrings/dak-archive-keyring.gpg] https://dvkramer.github.io/DAK/apt ./
```

The package itself installs the repository and dedicated keyring, so a user normally does not need to add this manually. If using the raw repository to bootstrap a system image, pin and verify the public key before trusting it.

