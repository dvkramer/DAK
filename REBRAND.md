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
  "dak <subcommand>" (via the `OPENCODE_CLI_NAME` build define and the
  command descriptions in `packages/cli/src/commands/commands.ts`).
  Verified from a real build on 2026-12-17:
  `dist/cli-linux-x64/bin/dak`, 266,279,088 bytes
- Workspace package scope `@opencode/*` → `@dak/*` in every package.json
  (names, dependencies, peer dependencies), source import, script, and
  config (2,478 files; `bun.lock` regenerated). Verified 2026-12-17:
  `bun install` succeeds and `bun run check` (lint + turbo typecheck,
  35/35 tasks) passes. DAK's own pack/publish scripts now emit `@dak/cli`
  and `@dak/cli-node` package names.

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

## Deliberately still upstream naming (later passes)

- `OPENCODE_*` environment variables and the `opencode2` bin entry
- Compiled binary names produced by the build/pack scripts (`opencode`,
  `opencode2-node`)
- Config and data directories (`~/.config/opencode` and friends)
- The desktop workspace under `packages/desktop` (crate and app names)
- Logo artwork in `packages/identity` and `.github/assets`
- `opencode.ai` links throughout the docs and the translated READMEs
- Install channels (Homebrew tap, the opencode.ai installer) — the README
  install section still installs upstream opencode until DAK publishes
  its own builds
