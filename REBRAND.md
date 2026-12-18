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
  `dak`. The legacy fallback that also read `opencode.json(c)` files
  and `.opencode/` project dirs was removed on 2026-12-17 (Daniel's
  directive: DAK has no users and no installed base, so there is no
  compatibility shim): config discovery reads the `dak` names only, in
  the core TypeScript discovery and plugin-source shadowing, the CLI's
  MCP-add path resolution and updater policy read, and the Rust client
  (MCP `config_path`, the TUI host's global plugin-config read, and
  theme discovery, which now searches `.dak/` directories). Verified
  2026-12-17: core config tests pass (307 tests across
  `packages/core/test/config`, including a discovery test asserting
  opencode-named configs are not picked up).

- User-visible prose (stage 1f, part 1): `OpenCode` -> `DAK` in the
  app's own voice across `packages/tui`, `packages/cli`, `packages/core`,
  `packages/server`, and `packages/ui` source (209 replacements in 107
  files): TUI dialogs and crash screen, CLI updater/ACP/pair/uninstall
  messages, the OAuth result page, error strings, and comments. The
  system-prompt persona files now say the agent runs in DAK
  (`trinity.txt`: "You are DAK"), the built-in "DAK" skill
  (`Skill.Name` "DAK", `packages/core/src/plugin/skill*`) describes DAK,
  the ACP `agentInfo` name is `DAK` and its terminal-auth command is
  `dak`, and the initialize command now points at `dak.json`. The 21
  translated READMEs got the DAK header (repo link, logo alt, build
  badge). Upstream service names in the same files stay: OpenCode
  Go / Console / Zen are the live upstream services (see below), the
  `opencode` provider integration file was left untouched for the same
  reason, and the models.dev snapshot was left untouched (external
  catalog data, below).

- Desktop i18n (stage 1f, part 2): `OpenCode` -> `DAK` in the desktop
  app's own voice across all 252 locale files in
  `packages/desktop/crates/dak-i18n/locales` (official, rune, and fill
  layers; 7,232 values in 188 files): app menu, crash/recovery/storage
  messages, macOS privacy-usage strings, browser-pane and updater
  messages, and settings prose. In the same keys, `opencode pair` ->
  `dak pair`, `opencode service` -> `dak service`, and
  `opencode.json` -> `dak.json`. Left as documented exceptions below:
  the OpenCode Go / Console / Free service phrases, the console and
  opencode provider sign-in keys, the usage meters, the trademark
  notice, the updater's Beta -> Stable migration text, and the
  `rune.storage.seed*` strings that name the legacy OpenCode Desktop
  app an import comes *from*. Verified 2026-12-17: all 252 locale JSON
  files parse, and `cargo check -p dak-i18n` passes (run from
  `packages/desktop`).

- Root docs prose (stage 1f, part 3): `OpenCode` -> `DAK` in the
  root documentation's own voice (106 replacements in 25 files):
  `README.md` and all 21 translated READMEs (screenshot alt text,
  the build-from-source line, Agents, Documentation, and
  Contributing prose, and the logo alt texts the header pass
  missed), `CONTRIBUTING.md`, `SECURITY.md`, and the bug-report
  issue template's version label. Left as documented exceptions
  below: each README's desktop-download line and install-directory
  line (they describe the upstream install route DAK does not
  publish yet), the closing "Building on OpenCode" attribution
  section, and the `opencode.ai` links. Verified 2026-12-17:
  the remaining `OpenCode` hits in those files are exactly those
  exception lines, and `bun run check` passes.

- VS Code extension (`sdks/vscode`, stage 1f part 4): the extension
  package is now `dak` ("DAK for VS Code"), its commands are
  `dak.openTerminal` / `dak.openNewTerminal` /
  `dak.addFilepathToTerminal` under the `DAK` category, the terminal
  it opens is named `dak` and runs the `dak` CLI, the publish script
  packages `dist/dak.vsix`, and the README and repository links point
  at DAK / dvkramer/DAK. The extension icons already resolve through
  symlinks to the Kramer `packages/identity` marks, so no art change
  was needed. The marketplace `publisher` stays `sst-dev` (documented
  exception below: DAK has no marketplace publisher identity yet).
  Verified 2026-12-17: no `opencode` string remains in
  `sdks/vscode`, `bun install` succeeds, and `bun run check-types`
  and `bun run compile` pass.

- Kramer OS look (stage 3): the app icon set and identity marks are
  built from the Kramer OS logo (`~/workspace/kramer-os/assets/logo-alpha.png`:
  the silver/blue Kramer "K" on the Kramer dark navy `#131620`). The
  mark was regenerated at every size in `packages/identity`
  (`mark-512x512`, `mark-192x192`, `mark-96x96`, and the `mark*.svg`
  wrappers, which embed the Kramer art), the desktop app icons
  (`apps/desktop/assets/icon`, `icon-prod`, `icon-dev`: art-512,
  icon-1024, Tauri-style size sets, Linux hicolor sizes, `icon.ico`,
  `icon.icns`, and the macOS `icon.icon` asset, whose group/layer are
  now named DAK), the web PWA icons, and the `packages/ui` favicons
  the CLI's embedded web UI serves. The README headers (root and all
  21 translations) now show that mark instead of the upstream ornate
  wordmark, which was removed from `.github/assets`. The default
  desktop theme is named DAK (in `assets/theme.json`, the `oc-2`
  entry in `assets/themes.json`, and the picker default in
  `dak-ui/src/themes.rs`), and its accent ramp is the Kramer blue
  family around `#0085fc` (the logo's blue): blue-400 `#66b5fd`,
  blue-500 `#339dfd`, blue-600 `#0085fc`, blue-700 `#006bd1`, with
  the `oc-2` interactive icon tinted the same blue. The theme id
  `oc-2` itself stays (a saved-settings identifier, not branding).

- CLI with the embedded web UI (stage 4, completed 2026-12-17): the
  Rune web bundle is built into `packages/desktop/target/web`
  (`pwsh scripts/web.ps1 -NoServe -FastRelease` from
  `packages/desktop`; app_bg.wasm 37,086,174 bytes, build
  4a65e79d9b2a, all bundle-size budgets PASS), and the CLI is rebuilt
  without `--skip-web-ui` (`bun run build --single` in
  `packages/cli`), producing `dist/cli-linux-x64/bin/dak`
  (281 MB, up from the 266 MB headless build). Verified live:
  `dak --version` prints `dak v0.0.0-dev-202612180251`, `--help`
  reads "DAK command line interface", and `dak serve` on
  127.0.0.1:4199 returns HTTP 200 for `/` (the bundle's index.html,
  build 4a65e79d9b2a) and for `/app.js` (198,157 bytes) — the
  embedded GUI the CLI serves is the DAK/Kramer-branded web build.
  Toolchain notes for this sandbox: PowerShell 7.4.6 and the
  prebuilt wasm-bindgen-cli 0.2.129 binary (matching Cargo.lock)
  live under `~/workspace/tools/`, and the wasm32 target must be
  added to the pinned 1.99.1 toolchain
  (`rustup target add wasm32-unknown-unknown --toolchain 1.99.1`),
  not just the default stable toolchain.

- cli-rs workspace (`packages/cli-rs`): every workspace crate is
  renamed `opencode-*` → `dak-*` (17 crates: `dak-acp`, `dak-api`,
  `dak-api-types`, `dak-cli`, `dak-drive`, `dak-latex`, `dak-local`,
  `dak-mermaid`, `dak-mini`, `dak-parity`, `dak-plugin`,
  `dak-plugin-abi`, `dak-service`, `dak-store`, `dak-tui`,
  `dak-tui-ui`, `dak-util`), including their Rust module paths,
  `Cargo.lock`, clippy config, parity harness, and scripts. The
  native binary is `dak-native` (was `opencode-native`), the demo
  binary is `dak-prompt-demo`, the plugin type stub file is
  `dak-plugin.d.ts`, and the upgrade staging/backup names follow
  (`dak-native-<version>-<target>` archives, `.dak-native-old`,
  `.dak-upgrade-*`). The Rust CLI's command tree now matches the
  TypeScript CLI's DAK presentation: root spec name `dak`,
  "DAK command line interface", and the upgrade/uninstall/run and
  directory descriptions say DAK (the help/tree/usage parity tests
  against the TypeScript fixtures pass). The ACP service mirrors
  the TypeScript ACP: `agentInfo` name `DAK`, terminal-auth command
  `dak` / label "DAK Login" (the auth method id `opencode-login`
  and its "Login with opencode" name/description stay, exactly as
  the TypeScript ACP keeps them). Log files are `dak.log` /
  `dak-<channel>.log`. Verified 2026-12-17: `cargo metadata`
  resolves 17 `dak-*` packages, `cargo check --workspace` passes,
  `cargo fmt --check` passes, `bun run check:drift` passes, and the
  workspace test suite passes except one pre-existing
  environment-sensitive test (tar unpack modes assume umask 022;
  it passes under umask 022 and fails under this sandbox's 0007
  regardless of the rename).

- cli-rs bundled-server lookup: the bundled TypeScript server file
  beside `dak-native` is now `dak` / `dak.exe` (`dak-util` `SERVER`),
  matching what the renamed builds produce (the release workflow
  extracts `package/bin/dak`). The `dak-service` `TsCommand`
  fallback on `PATH` is `dak` (including the Windows npm-shim
  search), its shipped-version file is `dak.version` (was
  `opencode.version`; `dak-service` discovery and the upgrade
  installer's `SERVER_VERSION` read it, and
  `.github/workflows/release-cli-rs.yml` now writes
  `server/dak.version`), the plugin pipe's `PATH` fallback for the
  server binary is `dak`, and the "not responding" message now says
  `dak service stop`. The same workflow's stale native-binary
  names are fixed: it builds `--bin dak-native` and packages
  `dak-native-<version>-<target>` (it still said `opencode-native`).
  The workflow still packs the published `@opencode/cli-<target>`
  npm package for the server binary (documented exception below:
  DAK publishes no CLI binaries yet); only the extracted file's
  name, which is already `dak`, is used. Verified 2026-12-17:
  `cargo fmt --check` passes and the `dak-util`, `dak-service`,
  `dak-plugin`, `dak-api`, and `dak-cli` test suites pass, except
  the pre-existing umask-sensitive tests (plugin-loader entry
  permissions and upgrade unpack modes), which pass under
  umask 022. `bun run check:drift` passes after committing the
  two files it regenerated that were stale from earlier stages
  (the plugin type stub `dak-plugin.d.ts`, whose TypeScript
  source still names the `opencode_api` flag field, and the
  U.5 tool-info parity fixture, whose expected label is now
  "Web Search via DAK").

- ai-rs workspace (`packages/ai-rs`): every crate is renamed
  `opencode-ai*` → `dak-ai*` (`dak-ai`, `dak-ai-bench`,
  `dak-ai-replay`, plus the `dak-ai-fuzz` fuzz package), including
  their directories, Rust module paths (`dak_ai`), both `Cargo.lock`
  files, the catalog sync scripts, the root and `packages/ai`
  AGENTS/README references, the site docs' Rust page
  (`cargo add dak-ai`, `use dak_ai::…`, docs.rs link), and the
  check/release/catalog-refresh workflows (the release workflow now
  publishes the `dak-ai` crate name). The workspace `repository`
  metadata now points at dvkramer/DAK. Verified 2026-12-17:
  `cargo metadata` resolves the three `dak-ai*` packages,
  `cargo check --workspace --all-features` passes, `cargo clippy
  --locked --workspace --all-targets --all-features -- -D warnings`
  is clean, the full workspace test suite passes (46 test binaries,
  0 failures) including `cargo test -p dak-ai --examples`, and
  `cargo doc -p dak-ai` builds with `-D warnings`. One deliberate
  exception inside the renamed tree: the two bedrock-converse replay
  tests keep inserting the request-metadata value `suite:
  "opencode-ai"`, because that string is recorded data in the shared
  cassette store (`packages/ai/test/fixtures/recordings`, recorded
  by the TypeScript side, which sets the same value); changing it
  makes the Rust replay diverge from the shared cassettes. Also
  unchanged: the `@opencode-ai/*` npm scope accepted as a legacy
  specifier by `packages/core` (a different, external package scope),
  and `cargo fmt --check` fails on this workspace both before and
  after the rename (pre-existing formatting drift, not a rename
  regression).

- Repo's own project config directory: `.opencode/` -> `.dak/`
  (git mv, all 43 files), its config is now `.dak/dak.jsonc`
  (was `opencode.jsonc`), the dev skill is `.dak/skills/dak-dev`
  (was `opencode-dev`; its state-path and `dak service` references
  now use the DAK names), and every self-reference to the old path
  in the moved tree, the root `AGENTS.md`, and `.oxlintrc.json`
  now points at `.dak/`. This matches stage 1d: DAK's config
  discovery reads `.dak/` only, so the repo's own config, skills,
  commands, and themes were not being loaded under the old name.
  The `$schema` URLs in `dak.jsonc` / `tui.json`
  (`https://opencode.ai/config.json`, `.../tui.json`) stay: they
  are functional schema endpoints hosted by the upstream service
  and no DAK-hosted schema exists yet. The translator agent and
  glossary files moved unchanged in content; they are translation
  data for the services/site docs, renamed with that stage.

- Site docs, English (stage 1f, part 5): `OpenCode` -> `DAK` in the
  site's own voice across the 53 English (non-locale) V2 docs pages
  under `services/site/src/docs/content`, excluding `console/`
  (51 files changed): prose, the `dak` CLI commands, `dak.json(c)`,
  `.dak/` dirs, the `~/.config/dak` / `/etc/dak` / data-dir paths,
  `DAK_*` env vars, the `ai.dak.managed` plist and
  `HKLM\SOFTWARE\Policies\dak` key (the docs still named the old
  values; the code already uses the DAK ones), and `dak.log`.
  Kept, because the code still uses them: the `opencode` provider
  and integration IDs (including `opencode#<account>` policy
  resources, the `opencode` / `opencode-go` model providers, and
  `providerID: "opencode"` examples), the default TUI theme name
  `opencode`, `opencode.db` (the database file name in
  `packages/cli/src/database-path.ts`), the `OpenCode` client
  namespace (`OpenCode.make`, `OpenCodeClient`, `OpenCodeWorkerd`),
  the `opencode.*` / `opencode_*` protocol identifiers, the
  `opencode.ai` schema/site URLs, the published
  `ghcr.io/anomalyco/opencode` image, and the mise registry name
  (`mise use -g opencode` — DAK has no mise package; the npm tabs
  already install `@dak/cli`). The translated docs follow in part 6
  below; the `console/` tree (upstream Console service docs) follows
  in a later pass. Verified 2026-12-17: the site sitemap test passes
  (9 pass) and `bun run check` passes.

- Site docs, translated (stage 1f, part 6): `OpenCode` -> `DAK` in
  the site's own voice across all 850 translated V2 docs pages in
  the 17 locale directories under `services/site/src/docs/content`
  (`ar`, `br`, `da`, `de`, `es`, `fr`, `it`, `ja`, `ko`, `no`, `pl`,
  `ru`, `th`, `tr`, `uk`, `zh`, `zht`), excluding each locale's
  `console/` subtree — same rename and same kept identifiers as the
  English pass in part 5 (provider/integration IDs, `opencode.db`,
  the `OpenCode` client namespace, protocol identifiers,
  `opencode.ai` URLs, the ghcr.io image, the mise registry name).
  Two fixes the translated word order needed beyond the English
  script: sentence-final `OpenCode.` (a standalone product name
  ending a sentence, common in right-to-left and verb-final
  locales) now becomes `DAK.` while code identifiers
  (`OpenCode.make`, `OpenCode.create`, `OpenCode.layer`) stay, and
  French elisions were repaired (`d'OpenCode` -> `de DAK`,
  `l'OpenCode` -> `le DAK`). Verified 2026-12-17: the site docs
  test files pass (sitemap, docs-i18n, docs-locales,
  docs-heading-structure, docs-navigation, docs-route, docs-sources,
  product-name, docs-ai-examples: 89 pass; the one
  install-commands failure, about `src/lib/llms.ts` naming the
  opencode-ai npm package, fails identically on the pre-change
  tree and belongs to the later non-docs site pass), and
  `bun run check` passes. Known leftover from part 5: a handful of
  English pages still end sentences with `OpenCode.` (the English
  script's code-identifier protection stashed them); they are
  cleaned up in part 7 below.

- Site docs, English sentence-final cleanup (stage 1f, part 7):
  the 10 remaining prose `OpenCode.` sentence endings in the
  English (non-locale, non-console) docs — in `build/index`,
  `build/plugins/rpc`, `cli/commands`, `commands`, `config`,
  `enterprise`, `migrate-v1`, `plugins`, and `websearch` — now
  read `DAK.`. The rename matched only `OpenCode.` not followed
  by a letter, so the SDK identifiers the docs must keep
  (`OpenCode.make`, `OpenCode.create`, `OpenCode.layer`,
  `OpenCode.Service`, `OpenCodeEvent`, `OpenCodeWorkerd`,
  `OpenCodeDO`) and the upstream service names (OpenCode Go /
  Console / Zen / Free, and OpenCode Web Search from the Console)
  are untouched. One further hit was left as-is: the speech
  example string `"Hello from OpenCode."` in `build/ai/index.mdx`
  is a synced region of `packages/ai/examples/media/speech*.ts`
  and matches the recorded speech cassette text
  (`packages/ai/test/provider/speech-recording.ts`), so it is
  example/cassette data, not prose. Verified 2026-12-17: no prose
  `OpenCode` remains in the English non-console docs outside
  those identifiers, service names, and that example string; the
  site docs tests pass and `bun run check` passes.

- Site llms.txt index (stage 1f, part 8): `OpenCode` -> `DAK` in the
  site's own voice in `services/site/src/lib/llms.ts` (10 lines): the
  `# DAK` and `# DAK: the full site` headings, the "source of truth
  for DAK / current version is DAK v2" line, and the Docs list
  descriptions (install DAK, the DAK config file, run DAK inside
  your own app, connect to a running DAK server, the DAK v2 docs
  index). The AI line's Rust crate name is now `dak-ai` (was
  `opencode-ai`), matching the renamed `packages/ai-rs` crate and
  the site docs' Rust page; this also fixes the site's
  install-commands test, which failed on the pre-change tree over
  exactly that `llms.ts` line (it scans llms.txt's sources for
  OpenCode 1 install names and its crate allowlist does not cover
  this file). Kept as documented exceptions below: the
  `opencode.ai` domain and the Console API / status URLs (functional
  upstream endpoints), the OpenCode Console and OpenCode Models
  service names, the "upgrade from OpenCode 1" migrate line (the V1
  product's name), and the humans.txt line naming the upstream team
  behind the site. Verified 2026-12-17: the site test suite passes
  (297 pass; the one failure, `ai-hero-stills` stills vs the
  `tools/bash-agent.ts` hero region, fails identically on the
  pre-change tree), and `bun run check` passes (35/35). The two
  remaining site docs trees were audited in this pass and stay as
  exceptions, not prose passes: the `console/` docs (472 files)
  document the live upstream Console service itself — its
  `opencode.ai` inference endpoints, `OPENCODE_API_KEY`, the
  `@opencode/ai-sdk-provider` package, and OpenCode Models — and
  the V1 docs (`src/docs/v1`, 594 files) are OpenCode 1's own docs,
  which the site's install-commands test explicitly exempts for
  that reason.

- Site global identity and English i18n (stage 1f, part 9): the
  site's own identity strings now say DAK — the app `<Title>`,
  `og:site_name`, the schema.org WebSite name, the legal and
  changelog RSS feed titles/descriptions, the changelog entry page
  titles, the robots.txt agent greeting, and the English
  (`src/i18n/en.ts`) home/download/brand/changelog/product strings
  (standalone `OpenCode` -> `DAK`, the `dak` CLI word in prose).
  Kept as documented exceptions below: the OpenCode Models / Go /
  Go Plus / Console service names (including inside the zen/go
  strings, where the product they work with is now DAK), the
  `@opencode` X handle (upstream social account; DAK has none),
  "OpenCode V1" in the V1-docs notice (the V1 product's name; the
  same line's V2 reference now says DAK V2), and the `opencode.ai`
  URLs. The Anomaly organization block in structured data stays:
  it is the factual publisher record for the upstream site.
  Verified 2026-12-17: the site i18n/meta/robots/changelog/legal/
  product-name tests pass (53 pass) and `bun run check` passes.

- Site i18n, other locales (stage 1f, part 10): the same pass as
  part 9 applied to all 18 remaining locale files in
  `services/site/src/i18n` (`ar`, `br`, `bs`, `da`, `de`, `es`,
  `fr`, `it`, `ja`, `ko`, `no`, `pl`, `ru`, `th`, `tr`, `uk`,
  `zh`, `zht`; 1,275 lines): standalone `OpenCode` -> `DAK` in the
  home/download/brand/changelog/product strings, the `dak` CLI
  word in the `temp.title` strings and prose, and French elisions
  repaired (`d'OpenCode` -> `de DAK`, `l'OpenCode` -> `le DAK`).
  Kept as the same documented exceptions as part 9: the OpenCode
  Models / Go / Go Plus / Console service names, the `@opencode`
  X handle, "OpenCode V1" in the V1-docs notice (its V2 reference
  now says DAK V2), and the `opencode.ai` URLs. Verified
  2026-12-18: no `OpenCode` remains in those files outside those
  exceptions, the site i18n/i18n-slices/product-name/nav-locale/
  language/meta/robots tests pass (44 pass), and `bun run check`
  passes.

- Site product copy, English (stage 1f, part 11): `OpenCode` -> `DAK`
  in the site's product pages' own voice in
  `services/site/src/component/site/product-details.ts` (25 prose
  and title replacements, plus the `dak run` / `dak stats` /
  `dak mini` / `dak pair` CLI commands in prose) and the prose in
  `product-data.ts` (the SDK and Extensions card bodies and the
  `dak mini` / `dak acp` comment references). Kept as documented
  exceptions below: the `sdkSnippet` code sample's `OpenCode` /
  `OpenCode.create()` (the real `@dak/sdk` client namespace, same
  keep as the docs pass), the functional upstream store URLs
  (marketplace `sst-dev.opencode`, the App Store `/app/opencode/`
  slug, the Play package `ai.opencode.mobilecode`), the
  `opencode.ai` docs URL, and a comment naming the upstream
  `anomalyco/opencode-ios` repo. The translated overlays of this
  copy (`services/site/src/i18n/content/<locale>.ts`) follow in
  part 12 below, like parts 9 -> 10. Verified 2026-12-18: no
  `OpenCode` remains in those two files outside those exceptions,
  the site product-name/meta/i18n tests pass (31 pass), and
  `bun run check` passes.

- Site product copy, translated overlays (stage 1f, part 12):
  `OpenCode` -> `DAK` in the translated overlays of part 11's copy
  in all 17 locale files under `services/site/src/i18n/content`,
  in the `products`, `productDetails`, and `extensionCard`
  sections only (442 prose/title replacements, plus the
  `dak run` / `dak stats` / `dak mini` / `dak pair` CLI commands
  in prose, 80 replacements; Arabic wraps the commands in
  `\u2066..\u2069` isolate marks and Korean attaches particles to
  the verb, both handled; the French elision was repaired,
  `d'OpenCode` -> `de DAK`). Kept: the `"same-opencode"` feature
  key — a structural overlay/stamp path (`src/i18n/stamps/*.json`
  name it), not branding. The other sections of these files
  (`extensions`, `apps`, `getStarted`, `byos`, `brand`, `press`,
  `download`, `productDownloads`, `pair`, `announcements`)
  overlay English sources that have not had their own pass yet
  (`lib/brand-content.ts`, `lib/press-content.ts`, and friends)
  and follow with those passes. Verified 2026-12-18: no
  `opencode` remains in the renamed sections outside the kept
  key, the site i18n/i18n-slices/product-name/meta/nav-locale/
  language tests pass (39 pass), the full site test suite passes
  (297 pass; the one `ai-hero-stills` failure fails identically
  on the pre-change tree), and `bun run check` passes.

- Site voice answers (stage 1f, part 13): `OpenCode` -> `DAK`
  in the voice assistant's own voice in
  `services/site/src/lib/voice-answers.ts`: the answer texts
  and spoken variants (what DAK is, models, cost, SDK, privacy,
  extensions, enterprise, changelog, the demo greeting and the
  fallback), with the OpenCode Go / OpenCode Models service
  names kept, as in every earlier pass. The `asks` / `keys`
  matching lists gain the DAK forms and keep the `opencode`
  forms as legacy aliases, so people who still ask for
  OpenCode (or Zen) get the same answers — the same treatment
  the product-name test already gives the `opencode zen` ask.
  Every answer whose spoken text changed is flagged
  `unrecorded: true`, the file's own convention, because its
  pre-generated recording still reads the OpenCode name. Two
  answers needed more than a rename: `who` now gives the
  factual fork statement (DAK is a rebrand of OpenCode, which
  is made by Anomaly) instead of transferring the maker claim,
  and `open-source` drops the upstream star/contributor counts
  and points at dvkramer/DAK instead of anomalyco/opencode,
  because those numbers and that repo are upstream's, not
  DAK's. The install answer's spoken `opencode.ai` address
  stays (functional upstream endpoint, already `unrecorded`).
  Verified 2026-12-18: no `OpenCode` remains in the file
  outside those service names, legacy matching aliases, the
  factual Anomaly line, and the recording-staleness comments;
  the site voice/product-name tests pass (9 pass), a matcher
  check confirms DAK and legacy OpenCode questions land on
  the same answers, the full site suite passes (297 pass; the
  one `ai-hero-stills` failure fails identically on the
  pre-change tree), and `bun run check` passes.

- Site get-started and download/pair sources (stage 1f, part 14):
  `OpenCode` -> `DAK` in the site's own voice in
  `services/site/src/lib/get-started.ts` (the lead, the
  "download DAK" link phrase, the free-models step, and the
  summary sentence) and `services/site/src/lib/download-content.ts`
  (the Mini lead and its `dak mini` command, the pair command
  `dak pair --remote`, the `dak service` / `dak pair` Wi-Fi
  instructions, and the pair intro's product reference). The
  Design mode copy of the get-started lead
  (`src/component/site/design-mode.tsx`, whose first option is
  the page's own copy) was renamed with it; the rest of that
  file's options are a later pass. Kept as documented
  exceptions below: the OpenCode Go / Go Plus service names,
  the `opencode` provider references in the get-started header
  comments, "OpenCode Mobile" and its store install lines (the
  published upstream mobile app), and — audited in this pass
  and kept whole — `lib/brand-content.ts` (the upstream
  OpenCode brand/trademark page: Anomaly's trademark line and
  the actual `/brand/files/opencode-*` asset and badge names),
  `lib/press-content.ts` (factual upstream company copy:
  OpenCode by Anomaly, its stars/users/timeline, and the
  Console/Go/Data service descriptions — transferring those
  facts to DAK would be false, as in part 13), and
  `lib/byos.ts` / `lib/byos-options.ts` (their OpenCode
  references are the upstream subscription service's names).
  The translated overlays of the get-started/download sections
  follow in part 15.
  Verified 2026-12-18: the full site suite passes (297 pass;
  the one `ai-hero-stills` failure fails identically on the
  pre-change tree), and `bun run check` passes.

- Site get-started/download/pair translated overlays (stage
  1f, part 15): `OpenCode` -> `DAK` in all 17 locale files
  under `services/site/src/i18n/content`, in the `getStarted`,
  `productDownloads`, and `pair` sections only — the sections
  overlaying part 14's English sources (136 lines changed):
  the get-started lead, link phrase, free-models step, and
  summary sentence; the Mini lead (`DAK CLI`, `dak mini`); the
  pair intro's product reference; and the `dak service` /
  `dak pair` Wi-Fi instructions in the pair note and facts.
  Kept, mirroring part 14: the OpenCode Go / Go Plus service
  names, the structural keys (`download-opencode`,
  `opencode-go`, `opencode-go-plus`), "OpenCode Mobile", and
  the pair steps block including its store install line. The
  `download` section needed no change (no standalone product
  references; only structural FAQ keys in ja). Verified
  2026-12-18: the remaining `opencode` hits in those sections
  are exactly the kept items above, the full site suite passes
  (297 pass; the one `ai-hero-stills` failure fails
  identically on the pre-change tree), and `bun run check`
  passes.

- Site design-mode copy options (stage 1f, part 16):
  `OpenCode` -> `DAK` in the remaining copy-variant options in
  `services/site/src/component/site/design-mode.tsx` (34 lines:
  the hero subtitle, "What is DAK?" intro, any-device and tools
  leads, the get-started alternatives, the byos line's product
  references, and the desktop / mobile / terminal / SDK /
  extensions / products-hero / mini intros and card bodies),
  plus the `dak mini` and `dak pair` CLI words and the comments
  naming the product. Part 14 renamed this file's first
  get-started option; this pass does the rest. Kept as
  documented exceptions below: the OpenCode Go and OpenCode
  subscription service names (the Console services the byos
  options link to, as in `lib/byos.ts`), the `opencode.ai`
  domain in a comment (the live site address), the localStorage
  keys (`opencode-site-design-mode`, `opencode-site-design-copy-v2`,
  `opencode-site-dev-tools` — structural storage keys, not
  branding, like the `oc-2` theme id), and the
  `home.openSource.lead` option whole: it carries the upstream
  contributor / commit / monthly-user counts from
  `config.stats`, which are upstream's numbers, not DAK's (the
  same reasoning that kept `lib/press-content.ts` whole in
  part 14). Design mode itself loads only on the development
  server. Verified 2026-12-18: the remaining `opencode` hits
  in the file are exactly the kept items above, the full site
  suite passes (297 pass; the one `ai-hero-stills` failure
  fails identically on the pre-change tree), and
  `bun run check` passes.

- Site extension pages and page-markdown descriptions (stage 1f,
  part 17): `OpenCode` -> `DAK` in the active Browse entry in
  `services/site/src/component/site/extension-data.ts` (the page
  title, the description, and the "Any MCP client" feature list;
  the title gains "AI" — "DAK | Browse, your real browser for AI
  coding agents" — to stay inside the 50–60 character length the
  browse test enforces), in the structured-data software name in
  `extension-page.tsx` (`DAK <extension>`), and in the
  home / product / changelog descriptions in
  `services/site/src/lib/page-markdown.ts` (including the
  per-release changelog description). Kept as documented
  exceptions below: the Browse install commands and the
  `@opencode/browse` package (the functional upstream install
  route), the commented-out SSH/WSL entries in extension-data.ts
  (inactive copy for extensions that are not listed, with their
  upstream source URLs), the header comment naming the upstream
  `anomalyco/opencode` gui-extensions path, and the
  page-markdown descriptions for the font and legal pages: the
  font page describes the upstream OpenCode typeface cut from
  the wordmark, and the privacy / refund / terms descriptions
  describe Anomaly's legal documents for the upstream hosted
  services (the refund one names the Go and Models services).
  The translated overlays of the Browse copy
  (`services/site/src/i18n/content/<locale>.ts`, the extensions
  sections) follow in a later pass, like parts 9 -> 10.
  Verified 2026-12-18: the remaining `opencode` hits in those
  three files are exactly the kept items above, the full site
  suite passes (297 pass; the one `ai-hero-stills` failure
  fails identically on the pre-change tree), and
  `bun run check` passes.

- Site Browse overlays in translated locales (stage 1f,
  part 18): `OpenCode` -> `DAK` in the `extensions.browse`
  section of all 17 translated overlays in
  `services/site/src/i18n/content/<locale>.ts` (51 lines:
  exactly the three lines part 17 renamed in the English
  `extension-data.ts` — the page title, the description's
  product reference, and the any-MCP-client feature body
  listing the product first). No other section of the
  overlays was touched: the brand / press / byos sections in
  the same files stay as the documented exceptions below,
  as do the OpenCode Go / Console service names elsewhere in
  the overlays. Verified 2026-12-18: no `opencode` hit
  remains in any locale's browse section, the full site
  suite passes (297 pass; the one `ai-hero-stills` failure
  is the pre-existing one documented since part 8), and
  `bun run check` passes.

- Site brand page own-voice guidance (stage 1f, part 19):
  `OpenCode` -> `DAK` in the guidance prose of
  `services/site/src/lib/brand-content.ts` that speaks in the
  site's own voice (8 replacements): the Naming section now
  gives the DAK writing rule (all capitals; lowercase `dak`
  only in code and package names, with `dak-figma` /
  `@acme/dak-plugin` examples), the Integrations prose and
  project-naming rule (`Linear for DAK`, `dak-linear`), and
  the agent style guide's heading and writing bullet. The
  17 translated content overlays follow in the same pass for
  the two keys whose code spans the i18n test ties to the
  English (`brand.naming.code` and
  `brand.integrations.naming.rule` in
  `services/site/src/i18n/content/<locale>.ts`): only the
  code spans changed there (`dak-figma`, `@acme/dak-plugin`,
  `dak`, `dak-linear` and the quoted rule phrases); the
  overlays' translated brand prose follows with the remaining
  overlay sections. Kept
  as the documented exception below: everything in the file
  that describes the brand assets themselves — the
  `/brand/files/opencode-*` asset names and badge URLs (the
  file's header notes these are stable public URLs), the
  wordmark letterform and logo-color descriptions (the art
  spells OpenCode), the badge alt texts (the badge art's own
  words), the partner-lockup logo reference, the OpenMono
  font name, and the Anomaly trademark line. Verified
  2026-12-18: the remaining `OpenCode` hits in the file are
  exactly those asset items, the site test suite passes
  (297 pass; the one `ai-hero-stills` failure is the
  pre-existing one documented since part 8), and
  `bun run check` passes.

- Site docs Intro mock own-voice prose (stage 1f, part 20):
  `OpenCode` -> `DAK` in the Intro article prose of
  `services/site/src/lib/docs-content.ts` (10 replacements):
  the meta title and description, the lead, the native binary
  code span (`dak`), the Desktop line, the Web section's lead
  and its `dak pair` command, the Connect section's opening
  line, and the Customize section's opening line and its
  `DAK config` link text. Kept in the same file, as
  documented exceptions: the header comment's
  `opencode.ai/docs` source URL, the `opencode.ai/update`
  download base and every artifact filename under it (the
  functional upstream update-service URLs the mock links to;
  DAK publishes no builds there), the
  `ghcr.io/anomalyco/opencode` Docker image (the published
  upstream image, same keep as the V2 docs pass), `OpenCode 1`
  (the upstream v1 lineage name, same keep as `lib/llms.ts`),
  the OpenCode Console / OpenCode Go link texts (live
  upstream services), and the Learn section whole (Boot.dev's
  external course `AI Coding with OpenCode` is a third-party
  course title, not the site's own voice). Verified
  2026-12-18: the remaining `opencode` hits in the file are
  exactly those kept items, the site test suite passes
  (297 pass; the one `ai-hero-stills` failure is the
  pre-existing one documented since part 8), and
  `bun run check` passes.

- Site docs demo content (stage 1f, part 21):
  `OpenCode` -> `DAK` in the docs component samples'
  own voice in `services/site/src/component/site/docs-samples.tsx`
  and `docs-code-gallery.tsx`: the demo prose and headings,
  the `dak` CLI commands (`dak run`, `dak pair`,
  `dak auth login`, `dak service restart`), `dak.jsonc`,
  `.dak/` paths, `DAK_DISABLE_PROJECT_CONFIG`, the demo
  workflow (`DAK review`, `.github/workflows/dak.yml`), and
  the GitHub links, which now point at dvkramer/DAK. The
  one `OpenCode` comment in `services/site/src/lib/home-content.ts`
  now says DAK; `faq-content.ts` was audited and its only
  hits are `opencode.ai` URLs. Kept as documented
  exceptions: the `$schema` `opencode.ai/config.json` URL
  and the `opencode.ai/v2/install` script URL (functional
  upstream endpoints), the `opencode/claude-opus-5-5`
  provider/model IDs and the `provider.use` resource
  `opencode` (the code's provider IDs), the
  `@opencode-ai/plugin` package (external npm package),
  and the Homebrew install lines (`brew install opencode`,
  `anomalyco/tap/opencode-v2` — the upstream install
  channel, same keep as the install script).

- Built-in skill files and CLI updater strings (stage 1f,
  part 22): the built-in "DAK" skill content
  (`packages/core/src/plugin/skill/opencode.md`) still taught
  the agent the upstream names for DAK's own commands and
  paths — it now uses `dak mcp` / `dak service` / `dak api`,
  `dak.json(c)`, `.dak/`, `~/.config/dak/cli.json`,
  `~/.local/share/dak/log/dak.log`, and its V1-migration
  section now states the stage-1d truth (DAK reads the dak
  names only, so conversion is required, not optional). The
  built-in Report skill (`skill/report.md`, registered in
  `skill.ts`) now files against dvkramer/DAK and collects
  `dak --version` / `dak.log` diagnostics under the DAK
  names. The CLI updater's user-visible strings now say DAK
  throughout (`upgrade DAK`, `restart DAK`, and the seven
  `run dak upgrade again` retry instructions). Kept in the
  same files: the `opencode.ai` docs and `$schema` URLs
  (functional upstream docs host), `tools.opencode.*`,
  `opencode://`, `skill://opencode`, the `opencode.skill`
  plugin id, the Skill.ID `opencode`, and the
  `opencode_api` flag (Code Mode / internal protocol
  identifiers, same class as the cli-rs parity list below),
  the skill source filenames (`opencode.md`,
  `opencode-api.md`, `skill/opencode/` — internal module
  paths, not user-visible), and the updater's functional
  install-channel names (Homebrew formula `opencode`,
  WinGet `Anomaly.OpenCode`, the curl channel's
  `~/.opencode/bin/opencode` path — the upstream install
  channels, same keep as the install script). Verified
  2026-12-18: `bun run check` passes (35/35) and the core
  skill tests pass.

- Final audit fixes (stage 1f, part 23): a structured audit of
  the remaining `opencode` hits (59,801 lines in 6,309 files)
  confirmed the buckets map to the exceptions below (upstream
  service names and `opencode.ai` URLs, provider/protocol IDs,
  tests/fixtures/parity goldens, CHANGELOG history, the
  press/brand/data upstream factual pages, install channels,
  and desktop OS/signing identity), and found four own-voice
  leftovers no exception covered. The ACP
  `ServerUnavailable` message is now "DAK server is
  unavailable" in the Rust client
  (`packages/cli-rs/crates/acp`), matching the TypeScript ACP
  (whose test expectation still said OpenCode and was failing
  at HEAD: 2 fail before, 3 pass after; the cli-rs ACP suite
  passes 66/66). The Node build's bundle assertion marker now
  reads "You are an AI agent running in DAK" (the system
  prompts it guards were renamed in stage 1f part 1, so the
  old marker could never match). The generated API skill's
  heading is "# DAK HTTP API"
  (`packages/core/script/generate-api-skill.ts`), and the
  Code Mode flag description in `packages/schema` says the
  DAK HTTP API and the `dak api` shell command. Kept in the
  same files: the `opencode:///` fetch scheme and the
  `x-opencode-directory` header (protocol identifiers, same
  class as the cli-rs parity list below), and the OpenCode
  Console service name in the neighbouring flag description.
  Verified 2026-12-18: `bun run check` passes (35/35).

- Package-level docs (stage 1f, part 24): `OpenCode` -> `DAK` in the
  package READMEs' and desktop docs' own voice: `packages/core`
  ("Core runtime services for DAK"), `packages/client` (the DAK
  `HttpApi` the clients derive from; the exported `OpenCode.make`
  API symbol and the `opencode.example` placeholder host stay),
  `packages/cli-rs` README and `docs/architecture.md` (the Rust
  client now runs the TypeScript `dak` server: `DAK_TS_BIN`, else
  the `dak` beside it, else `dak` on `PATH` — verified against
  `crates/service/src/connect.rs`, whose tests assert the default
  program is `dak`; the `opencode.latex` / `opencode.merman`
  parentheticals stay: they are the built-in plugins' IDs in both
  the TypeScript and Rust sources), `packages/plugin` (DAK V2
  plugins, DAK Desktop, the DAK CLI / binary / release), and
  `packages/desktop` README / SECURITY / ARCHITECTURE (header now
  shows the Kramer identity mark and "DAK (Rune)", hero/architecture
  alt texts, threat-model prose, the dak-kit / DAK Drive crate
  descriptions). The same pass fixed a broken rename residue the
  docs exposed: the desktop canonical plugin-types file is
  `dak.d.ts` (stage 1e), but `@dak/plugin`'s gui-types sync still
  copied `opencode.d.ts` and told contributors to run the renamed
  `opencode-plugin-spec` crate, so `bun run build` / `pack` in
  `packages/plugin` would have thrown — the sync script, the
  gui-experimental tsconfig, the package export, and the package
  AGENTS.md now use `dak.d.ts` / `dak-plugin-spec`, and the sync
  runs clean. Kept in the same files: the desktop download URLs
  (the functional `opencode.ai/update` service paths), the
  `OpenCode Dev` dev-channel app name the packaging scripts
  actually install (the channel identities in the exceptions
  below), the security-reporting destination (the upstream
  advisory route the root SECURITY.md also keeps), the
  `OpenCode Browser Engine` sidecar folder names (the on-disk
  install paths in `crates/browser-pane/src/installer.rs`), the
  `packages/data` README (the upstream usage-data service,
  exception below), the `packages/ai` / `ai-rs` provider section
  (the `opencode` provider ID, its `opencode()` API, and the
  `OPENCODE_API_KEY` Zen/Go credential, exceptions below), the
  "Hello from OpenCode." speech strings in the ai READMEs,
  examples, and tests (the literal text of the recorded speech
  fixtures the transcription tests match against), the
  `packages/sdk` README's `OpenCode` symbols (the SDK's exported
  API names in `@dak/sdk` / `@dak/client`), the
  `packages/process-daemon` README (it documents the published
  `opencode-pty` binary behind `@opencode/pty`, exception
  below), the codemode README's example tool-namespace key, and
  the `repository` URLs in package.json files (uniform upstream
  repo metadata across 21 packages). Verified 2026-12-18:
  `bun run check` passes and the desktop guardrails pass.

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
- `packages/data` (the "OpenCode Data" site at
  opencode.ai/data, audited in stage 1f part 22): a separate
  upstream service whose entire content is measured usage
  of the live OpenCode products (Go, Free, and paid Zen
  tiers, synced from the upstream `opencode-stats`
  database into `opencode-data-*` Cloudflare Workers).
  Its i18n prose, README, and worker names describe that
  upstream data source, not DAK's own identity; renaming
  them would misdescribe whose usage the site reports.
  DAK's own packages inside it are already `@dak/*`
  (`@dak/data-app`, `@dak/data-core`). It changes if DAK
  ever publishes its own usage-data service.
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
  Zen/Go key names above. The site's own-voice prose passes are done
  (V2 docs parts 5–7 and the llms.txt index in part 8, above); what
  remains is the Console service's own documentation and data, and
  renaming that now would misdescribe the live upstream service.
- The site's upstream factual and service pages (audited in stage
  1f part 14): `lib/brand-content.ts` (the brand assets on the
  brand page — Anomaly's trademark, the real
  `/brand/files/opencode-*` asset names and badge URLs; the
  page's own-voice guidance prose was renamed in part 19),
  `lib/press-content.ts` (the upstream
  press kit — OpenCode by Anomaly, its stats and timeline, the
  Console/Go/Data services), the OpenCode subscription names in
  `lib/byos.ts` / `lib/byos-options.ts`, and "OpenCode Mobile"
  with its App Store / Google Play install lines in
  `lib/download-content.ts` (the published upstream mobile app;
  DAK publishes no mobile app yet). DAK's own brand page, press
  facts, subscription, and mobile app replace these when they
  exist.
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
- Desktop OS identity tied to upstream signing and legacy installs:
  the bundle IDs `ai.opencode.desktop*` and `anomaly.opencode-rune*`,
  the `opencode` URL scheme defaults, the macOS update-requirement
  signing anchor (upstream team certificate), the legacy Electron /
  legacy Rune migration and hand-back code in `crates/win-install`
  and `crates/browser-pane` cookie sources (they name the upstream
  installs they migrate *from*), and the web app's `opencode-rune.*`
  localStorage keys. DAK has no signing identity of its own yet;
  renaming these now would orphan existing data and break the
  migration paths. They change when DAK ships its own signed builds.
- The desktop sidecar's CLI resolution candidate names
  (`opencode-cli`, `opencode-cli-dev`, `opencode`, the
  `share/opencode*` install paths, `~/.opencode/bin`, and the
  official OpenCode Desktop app's staged/bundled CLI paths in
  `apps/desktop/src/workspace/servers/sidecar/cli.rs`): they locate
  the upstream CLI binaries and installs that exist today. The
  user-visible strings around them (the no-server screen's serve
  command, the CLI-not-found error) already say DAK / `dak serve
  --service`; the candidate names change when DAK bundles and
  publishes its own CLI.
- `rune-theme-opencode`: an external crate from the upstream
  `anomalyco/rune` git dependency, not a DAK workspace crate.
- The generated plugin records
  (`apps/desktop/assets/web-plugin-records-*.json`): compiled plugin
  catalog data, regenerated from the plugin sources; its
  `rpc.opencode.*` event names are plugin protocol identifiers.

- Desktop workspace (`packages/desktop`): every workspace crate is
  renamed `opencode-*` → `dak-*` — the 12 shared crates under
  `crates/dak-*` (code-view, i18n, kernel, kit, platform,
  plugin-runtime, plugin-spec, runtime, search, servers, storage, ui),
  all 28 feature crates (`dak-feature-*`), and the apps
  (`dak-desktop` with library `dak_desktop` and binary `dak-desktop`,
  `dak-desktop-library`, `dak-desktop-thin`, `dak-web`, `dak-setup`
  for the Windows installer, `dak-browser-engine` and
  `dak-office-engine` sidecars), including their directories, Rust
  module paths, build scripts, guardrail scripts, and the plugin type
  definitions (`plugins/dak.d.ts`). The Windows product identity now
  ships as `dak-desktop.exe` / `dak-desktop.dll` from publisher DAK,
  and the default window titles are "DAK" / "DAK Beta" / "DAK Dev";
  the `--version` banner reads `dak <version> (<channel>)`.
  `ENGINE_REVISION` bumped 66 → 67 and `OFFICE_ENGINE_REVISION`
  11 → 12 for the renamed sidecar inputs. Verified 2026-12-17:
  `cargo metadata` resolves 45 `dak-*` packages, `cargo check`
  passes for the whole renamed workspace except the packages that
  depend on the `terminal` crate (`dak-desktop`, `dak-web`,
  `dak-desktop-library`, `dak-desktop-thin`,
  `dak-feature-terminal-surface`), and `scripts/guardrails.sh`
  passes 14/14. The `dak-desktop` check itself is blocked in the
  current sandbox by the unchanged `terminal` crate's build script:
  its zig toolchain cannot fetch ghostty dependencies from
  deps.files.ghostty.org (zig's HTTP client ignores the egress
  proxy; curl reaches the same URLs fine). That failure is
  environmental and pre-dates the rename. GUI build verified
  2026-12-17 (stage 4): the zig package cache was seeded offline
  (curl + `zig fetch <dir>`, which verifies each pinned multihash)
  for every ghostty lazy dependency — uucode, translate_c, the
  tarball deps from deps.files.ghostty.org, `arocc` at the pinned
  commit d0c8c4d9 from the GitHub fork network (Codeberg IP-blocks
  this machine; the seeded hash matches the pin exactly), and
  vaxis's `zigimg` at its pinned commit — after which
  `cargo check -p dak-desktop` and `cargo build -p dak-desktop`
  pass, `scripts/guardrails.sh` passes 14/14, and the built
  `dak-desktop` binary reports `dak 0.0.1 (local)` for `--version`
  and renders a headless snapshot (`--scene no-server --snap`,
  Mesa lavapipe Vulkan) showing the DAK-branded "No DAK server
  found / Start DAK Desktop" home. That snapshot caught one
  user-visible string the prose passes missed: the no-server
  screen's serve command now reads `dak serve --service`, and the
  sidecar's CLI-not-found error now says DAK / `dak serve
  --service`. The sidecar's CLI *resolution* candidate names
  (`opencode-cli`, `opencode`, the official app's staged paths)
  stay as a documented exception below: they locate the upstream
  CLI installs that exist today, and DAK ships no bundled CLI yet.

- The VS Code extension's marketplace `publisher` (`sst-dev` in
  `sdks/vscode/package.json`): the upstream marketplace publishing
  identity. DAK has no marketplace publisher account yet; it changes
  when DAK publishes the extension itself.
- `opencode-worker`: the machine worker binary referenced by
  `packages/core/src/machine/*` and `packages/cli` machine handlers.
  It is a separately built Rust binary that is not produced by this
  repo's renamed build outputs yet; its name in user messages and
  comments stays until the worker ships as a DAK binary.
- The `install` script and the README install sections: they download
  and install the upstream opencode packages from opencode.ai / npm /
  Homebrew, because DAK publishes no install builds yet. Renaming
  their binary or package names now would break the only working
  install route; they change when DAK publishes its own builds.
  This covers, in every README, the desktop-download line
  (`opencode.ai/download`), the install-directory line
  (`$HOME/.opencode/bin`), and the download-table artifact names.
  The closing "Building on OpenCode" README section also stays
  verbatim in every translation: it is the upstream attribution /
  community note, not DAK branding.

## Deliberately still upstream naming (later passes)

- (Done 2026-12-17) The Rust plugin loader's project plugin
  directories: `packages/cli-rs/crates/plugin` now searches `.dak/`
  directories for plugins (matching the TypeScript config discovery),
  and the cli-rs fixture tests that place plugins in a project
  directory (`dak-plugin` loader tests, and the `dak-tui`
  plugin_compat / plugin_machines / plugin_pipe fixtures)
  use `.dak/` too. (The `dak-tui` system parity snapshot still
  feeds a `.opencode/plugins/audit.ts` source path as display
  input, because its TypeScript-recorded golden echoes that exact
  string; it is not a discovery path.) The loader's stale comments now name the DAK
  config (`dak.json` / `dak.jsonc`, `~/.cache/dak`).
- cli-rs protocol and parity identifiers that mirror the TypeScript
  side byte for byte: the `opencode/` ACP meta keys and
  `rpc.opencode.*` event names, the `x-opencode-ticket` header (and
  its generated `x_opencode_ticket` field), the `__opencode_host`
  script-plugin global and the `opencode:plugin` module specifier,
  the `_opencode_plugin_types` shell-completion helper the parity
  scenarios strip from TypeScript output, the `opencode` /
  `opencode-go` provider and integration ids, the `opencode` and
  `opencode-classic` theme ids, the telemetry attribute keys
  (`opencode.client`, `opencode.run`, OTEL service name default
  `opencode`), and the ACP auth method id `opencode-login`. These
  change only together with the TypeScript side.
- `opencode.ai` links throughout the docs and the translated READMEs
- Install channels (Homebrew tap, the opencode.ai installer) — the README
  install section still installs upstream opencode until DAK publishes
  its own builds
