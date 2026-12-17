# DAK rebrand status

DAK (Daniel Agent Kramer) is a rebrand of [opencode](https://github.com/anomalyco/opencode),
built on its MIT-licensed source. The upstream LICENSE and copyright are unchanged.

## Renamed so far

- Repository: dvkramer/DAK (fork of anomalyco/opencode)
- Root package name: `opencode` → `dak`, with a DAK description
- CLI command: the `opencode` bin entry is now `dak` (`packages/cli/bin/dak.cjs`)
- README header: DAK name and tagline, build badge points at dvkramer/DAK,
  upstream Discord/npm badges removed
- The compiled binary is named `dak` (`binary` in
  `packages/cli/script/build.ts`), and the CLI presents itself as DAK:
  `dak --version`, and `--help` reads "DAK command line interface" /
  "dak <subcommand>" (via the `DAK_CLI_NAME` build define and the
  command descriptions in `packages/cli/src/commands/commands.ts`).
  Verified from a real build on 2026-12-17:
  `dist/cli-linux-x64/bin/dak`, 266,279,088 bytes
- Workspace package scope `@opencode/*` → `@dak/*` in every package.json
  (names, dependencies, peer dependencies), source import, script, and
  config (2,478 files; `bun.lock` regenerated). Verified 2026-12-17:
  `bun install` succeeds and `bun run check` (lint + turbo typecheck,
  35/35 tasks) passes. DAK's own pack/publish scripts now emit `@dak/cli`
  and `@dak/cli-node` package names.
- Environment variables and build defines `OPENCODE_*` → `DAK_*`
  (382 distinct names; 728 files, 2,408 lines) across the CLI, core,
  TUI, server, desktop, cli-rs, release scripts, and workflows —
  including the `DAK_CLI_NAME` define in `packages/cli/script/build.ts`
  and the vite configs, whose fallback CLI name is now `dak`.
  Verified 2026-12-17: `bun install` succeeds and `bun run check`
  (lint + turbo typecheck, 35/35 tasks) passes. Outside the exceptions
  below, the only `OPENCODE_*` strings left in tracked files are the
  three upstream service key names.
- Binary and output names: the `opencode2` bin entry and its
  `bin/opencode2.cjs` shim are removed (the shim already pointed at a
  file that no longer exists), the Node SEA binary is `dak-node`
  (was `opencode2-node`), the Node bundle is `dist-node/dak.mjs`
  (was `opencode.mjs`), the node build's `DAK_CLI_NAME` define is
  `dak-node`, the pack scripts emit `dak` / `dak-node` commands with
  a `dakSourceBinary` metadata key, the Docker image installs and
  runs `dak` (`dak-image.tar`), and the release workflows/scripts
  reference the `dak` / `dak-node` / `dak-cli-*` artifact names the
  builds actually produce. The updater's installed-package detection
  now matches `@dak/cli` / `@dak/cli-node` (it still matched only the
  upstream `@opencode/cli` names, so DAK npm installs were not
  detected). Verified 2026-12-17: `bun run check` passes (35/35),
  the compiled `dist/cli-linux-x64/bin/dak` runs `--version`/`--help`
  as DAK, the node bundle builds as `dist-node/dak.mjs` and runs,
  and `packages/cli` updater-install tests pass (38 pass, 5 skip).

- Config and data directories: the global XDG paths now root at `dak`
  (`~/.config/dak`, `~/.local/share/dak`, `~/.cache/dak`,
  `~/.local/state/dak`, plus the tmp root) in both the TypeScript
  `Global` service (`packages/util`) and the Rust client
  (`packages/cli-rs` `paths.rs`). The system config directory is
  `/etc/dak` (macOS `/Library/Application Support/dak`, Windows
  `ProgramData\dak`), the macOS managed-preferences plist is
  `ai.dak.managed.plist`, and the Windows Group Policy key is
  `HKLM\SOFTWARE\Policies\dak`. New config files are `dak.json` /
  `dak.jsonc` and the project config directory is `.dak/`; the log file
  is `dak.log`, shell captures live under the `dak` cache dir, the plan
  dir is `~/.dak/plan`, and the git project-ID cache file is named
  `dak`. Legacy `opencode.json(c)` files and `.opencode/` project dirs
  are still read (they rank below the `dak` names) so existing user
  configs keep working; DAK only writes the `dak` names.

## Exceptions: upstream names that stay until a DAK replacement exists

Renaming these today would break installs or point users at packages and
services that do not exist under the DAK name. They are functional
references, not branding.

- `@opencode/pty` and the eight `@opencode/pty-<platform>` packages
  (pinned at 0.6.1): the published npm binaries built from
  `packages/process-daemon`, consumed by `@dak/cli`, `@dak/core`, and
  `@dak/server`. Stays until DAK publishes its own process-daemon builds.
  This is the only `@opencode/*` left in `bun.lock`.
- `@opencode/console` and `@opencode/ai-sdk-provider`: external npm
  packages for the opencode.ai console service, referenced by the
  console docs under `services/site`. No DAK replacement exists.
- `@opencode/browse`: external npm package referenced in
  `services/site` extension data. No DAK replacement exists.
- Published CLI binary packages `@opencode/cli-<target>`: fetched from
  npm by `packages/desktop/scripts/fetch-cli.mjs`,
  `packages/desktop/plugins/ssh/command.js`, and
  `.github/release/render-aur.sh`. Stays until DAK publishes its own
  CLI binaries.
- `OPENCODE_API_KEY`, `OPENCODE_ZEN_API_KEY`, and `OPENCODE_GO_API_KEY`:
  the credential env vars for the upstream opencode Zen/Go service,
  read by the Zen/Go provider definitions in `packages/ai`,
  `packages/ai-rs`, and `packages/core`. Users set these names in
  other tools too; they stay until a DAK service replaces Zen/Go.
- `services/site` (the opencode.ai console/site tree, 657 files with
  `OPENCODE_*`): documents the upstream console service, including the
  Zen/Go key names above. Deferred to the site pass; renaming its API
  documentation now would misdescribe the live upstream service.
- `.github/release/publish-cli.sh` and `.github/release/render-aur.sh`:
  the upstream release publisher (uploads update artifacts to the
  opencode.ai update service) and the AUR renderer for the upstream
  `opencode-beta` package. Both are install-channel infrastructure for
  services DAK does not publish to yet; their artifact names follow
  the upstream service, not the local build outputs.
- The `nix/` packaging and `check-nix.yml` workflow: the upstream Nix
  install channel, including its `opencode-cli` resource names.
  Deferred with the other install channels.
- Internal, non-user-visible identifiers that form a protocol with
  separately compiled plugins: the vite plugin module specifiers
  (`opencode:plugin-*`, `virtual:opencode-app-assets`) and the
  `Symbol.for("opencode.plugin.v2.*")` keys. Renaming them in one
  place would break plugin loading; they are never shown to users.
- The models.dev data snapshot and fixtures
  (`packages/core/src/models-dev/snapshot.txt`,
  `packages/core/test/plugin/fixtures/models-dev*.json`): external
  catalog data listing every provider's env var names, including the
  Zen entry's `OPENCODE_API_KEY`. Regenerated from upstream data.
- `CHANGELOG.md`: release history; not rewritten.

## Deliberately still upstream naming (later passes)

- The desktop workspace under `packages/desktop` (crate and app names)
- Logo artwork in `packages/identity` and `.github/assets`
- `opencode.ai` links throughout the docs and the translated READMEs
- Install channels (Homebrew tap, the opencode.ai installer) — the README
  install section still installs upstream opencode until DAK publishes
  its own builds
