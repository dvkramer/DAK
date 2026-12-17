# DAK rebrand status

DAK (Daniel Agent Kramer) is a rebrand of [opencode](https://github.com/anomalyco/opencode),
built on its MIT-licensed source. The upstream LICENSE and copyright are unchanged.

## Renamed in this pass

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

## Deliberately still upstream naming (later passes)

- Internal workspace package scope `@opencode/*` (renaming it touches every
  workspace dependency and import in the monorepo)
- `OPENCODE_*` environment variables and the `opencode2` bin entry
- Compiled binary names produced by the build/pack scripts (`opencode`,
  `opencode2-node`)
- Config and data directories (`~/.config/opencode` and friends)
- The desktop workspace under `packages/desktop` (crate and app names)
- Logo artwork in `packages/identity` and `.github/assets`
- `opencode.ai` links throughout the docs and the translated READMEs
- Install channels (npm `@opencode/cli`, Homebrew tap, the opencode.ai
  installer) — the README install section still installs upstream opencode
  until DAK publishes its own builds
