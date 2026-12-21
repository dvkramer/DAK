#!/usr/bin/env python3
"""Apply the small downstream identity overlay to a clean OpenCode release.

Internal crates, provider IDs, wire protocols and upstream dependency names are
intentionally unchanged. Required anchors fail closed when upstream changes.
"""
import argparse
import json
import re
import shutil
import subprocess
from pathlib import Path


def replace(root, rel, old, new, count=1):
    path = root / rel
    source = path.read_text(encoding="utf-8")
    if source.count(old) != count:
        raise RuntimeError(f"{rel}: expected {count} occurrences of {old!r}, found {source.count(old)}")
    path.write_text(source.replace(old, new), encoding="utf-8")


def write_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def brand_text(value):
    # Keep the names of services actually operated by Anomaly, and migration sources.
    return re.sub(r"\bOpenCode\b(?! (?:Go|Console|Zen|Free|Data|Mobile|Browser Engine|Office Engine))", "DAK", value)


def overlay(root, branding):
    cli = "packages/cli/"
    desktop = "packages/desktop/"
    app = desktop + "apps/desktop/"
    # Compile a CLI named dak without changing its internal build target/package names.
    replace(root, cli + "script/build.ts", 'OPENCODE_CLI_NAME: "\'opencode\'"', 'OPENCODE_CLI_NAME: "\'dak\'"')
    commands = root / (cli + "src/commands/commands.ts")
    replace(root, str(commands.relative_to(root)), ' : "opencode", {', ' : "dak", {')
    commands.write_text(brand_text(commands.read_text(encoding="utf-8")), encoding="utf-8")
    replace(root, "packages/util/src/global.ts", 'const app = "opencode"', 'const app = "dak"')
    replace(root, "packages/client/src/service-probe.ts", '"opencode", "service.json"', '"dak", "service.json"')
    replace(root, desktop + "crates/opencode-kit/src/local_service.rs", '.join("opencode")', '.join("dak")', 2)
    replace(root, app + "src/workspace/servers/sidecar/mod.rs", '.join("opencode")', '.join("dak")', 2)
    replace(root, app + "src/workspace/servers/sidecar/shell_env.rs", '.join("opencode")', '.join("dak")', 1)

    # Public project config names and managed Linux paths. Preserve protocol identifiers,
    # package imports, upstream provider/service IDs and upstream schema URLs.
    for rel in subprocess.check_output(["git", "ls-files", "-z"], cwd=root).decode().split("\0"):
        path = root / rel
        if not (rel.startswith(("packages/core/src/", "packages/cli/src/", "packages/util/src/", "packages/tui/src/"))
                and path.suffix in (".ts", ".tsx", ".md", ".txt", ".json") and path.is_file() and not path.is_symlink()):
            continue
        source = path.read_text(encoding="utf-8")
        changed = re.sub(r"(?<![\w.-])\.opencode(?=[/\\\"'`\s]|$)", ".dak", source)
        # A path may reference a real repository asset (for example the default TUI theme).
        # Preserve internal filenames rather than renaming an import without its asset.
        def config_name(match):
            value = match.group()
            if value.startswith(("./", "../")) and (path.parent / value).is_file():
                return value
            return value.replace("opencode.json", "dak.json")

        changed = re.sub(r"(?<![\w.-])(?:\.\.?/(?:[\w.-]+/)*)?opencode\.jsonc?\b", config_name, changed)
        changed = changed.replace("/etc/opencode", "/etc/dak")
        if rel.endswith("/config/discovery.ts") and changed == source:
            raise RuntimeError("Project configuration discovery no longer matches the overlay")
        if changed != source:
            path.write_text(changed, encoding="utf-8")
    discovery = (root / "packages/core/src/config/discovery.ts").read_text(encoding="utf-8")
    if not all(token in discovery for token in ('"dak.json"', '"dak.jsonc"', '".dak"', '/etc/dak')):
        raise RuntimeError("DAK config discovery is incomplete")

    # APT, not the upstream updater, owns the installed executable. Deny manual CLI
    # upgrade/uninstall as well: neither operation should touch an OpenCode install.
    for command, action in (("upgrade", "sudo apt upgrade dak-desktop"), ("uninstall", "sudo apt remove dak-desktop")):
        path = root / (cli + f"src/commands/handlers/{command}.ts")
        if f"Commands.commands.{command}" not in path.read_text(encoding="utf-8"):
            raise RuntimeError(f"Upstream {command} command changed")
        path.write_text(f'''import {{ Effect }} from "effect"
import {{ Commands }} from "../commands"
import {{ Runtime }} from "../../framework/runtime"

export default Runtime.handler(Commands.commands.{command}, () => Effect.fail(new Error("DAK is managed by APT. Run {action}.")))
''', encoding="utf-8")
    replace(root, cli + "src/services/updater.ts", 'if (OPENCODE_LOCAL || ["1", "true"].includes(process.env.OPENCODE_DISABLE_AUTOUPDATE?.toLowerCase() ?? "")) {', 'if (true) { // DAK packages are updated by APT.')
    replace(root, desktop + "features/updater/src/config.rs", 'env("OPENCODE_DISABLE_AUTOUPDATE").is_some_and(|v| v == "1" || v.eq_ignore_ascii_case("true"))', 'true // DAK packages are updated by APT.')

    # Desktop identity is independent from the upstream application. The internal
    # sidecar filename remains opencode-cli, but contains our compiled DAK backend.
    replace(root, app + "src/workspace/lifecycle/launch/boot.rs", 'format!("opencode-rune {} ({})"', 'format!("dak {} ({})"')
    dirs = root / (app + "src/workspace/system/dirs.rs")
    text = dirs.read_text(encoding="utf-8")
    for old, new in (("rune-opencode", "rune-dak"), ("ai.opencode.desktop", "ai.dak.desktop"), ("co.anomaly.opencode", "co.kramer.dak")):
        if old not in text:
            raise RuntimeError(f"Desktop data-directory identity changed: {old}")
        text = text.replace(old, new)
    dirs.write_text(text, encoding="utf-8")
    sidecar = app + "src/workspace/servers/sidecar/cli.rs"
    replace(root, sidecar, 'if cfg!(windows) { "opencode.exe" } else { "opencode" }', 'if cfg!(windows) { "dak.exe" } else { "dak" }')
    path = root / sidecar
    text = path.read_text(encoding="utf-8")
    start = text.index('fn find_system_or_official_cli(')
    stop = text.index('\n///', start)
    text = text[:start] + '''fn find_system_or_official_cli(_env: &BTreeMap<String, String>) -> Option<Vec<String>> {
    // Do not silently adopt an unrelated upstream OpenCode installation.
    None
}
''' + text[stop:]
    path.write_text(text.replace('OpenCode CLI executable not found. Install OpenCode or run opencode serve --service.', 'DAK CLI executable not found. Reinstall the DAK package.'), encoding="utf-8")

    # Rebrand visible local UI copy, not localization keys, service names or import
    # migration messages that truthfully identify the original OpenCode app.
    locale_root = root / (desktop + "crates/opencode-i18n/locales")
    for path in locale_root.rglob("*.json"):
        data = json.loads(path.read_text(encoding="utf-8"))
        if not isinstance(data, dict):
            continue
        for key, val in data.items():
            if isinstance(val, str) and not any(word in key.lower() for word in ("seed", "migration", "trademark", "console", "provider", "signin", "usage")):
                data[key] = brand_text(val).replace("opencode serve", "dak serve").replace("opencode.json", "dak.json")
        write_json(path, data)

    theme = root / (app + "assets/theme.json")
    data = json.loads(theme.read_text(encoding="utf-8"))
    data["name"] = "DAK"
    data["palette"].update({"blue-400": "#66b5fdff", "blue-500": "#339dfdff", "blue-600": "#0085fcff", "blue-700": "#006bd1ff"})
    write_json(theme, data)
    themes = root / (app + "assets/themes.json")
    data = json.loads(themes.read_text(encoding="utf-8"))
    default = next(item for item in data if item["id"] == "oc-2")
    default["name"] = "DAK"
    for mode in ("light", "dark"):
        if "icon-interactive-base" in default[mode]:
            default[mode]["icon-interactive-base"] = "#0085fcff"
    write_json(themes, data)
    replace(root, desktop + "crates/opencode-ui/src/themes.rs", 'name: "OpenCode".into()', 'name: "DAK".into()')

    # Replace the hardcoded OpenCode pixel wordmark and leftover CLI hints with DAK.
    oc_rects = """    const RECTS: [(f32, f32, f32, f32, bool); 40] = [
        (0., 6., 24., 6., false), (0., 12., 6., 24., false), (18., 12., 6., 24., false), (6., 30., 12., 6., false), (6., 18., 12., 12., true),
        (30., 6., 24., 6., false), (30., 12., 6., 30., false), (48., 12., 6., 24., false), (36., 30., 12., 6., false), (36., 18., 12., 12., true),
        (60., 6., 24., 6., false), (60., 12., 6., 24., false), (78., 12., 6., 12., false), (66., 18., 12., 6., false), (66., 30., 18., 6., false), (66., 24., 18., 6., true),
        (90., 6., 18., 6., false), (90., 12., 6., 24., false), (108., 12., 6., 24., false), (96., 18., 12., 18., true),
        (120., 6., 24., 6., false), (120., 12., 6., 18., false), (120., 30., 24., 6., false), (126., 18., 18., 12., true),
        (150., 6., 24., 6., false), (150., 12., 6., 24., false), (168., 12., 6., 24., false), (156., 30., 12., 6., false), (156., 18., 12., 12., true),
        (180., 6., 18., 6., false), (198., 0., 6., 36., false), (180., 12., 6., 24., false), (186., 30., 12., 6., false), (186., 18., 12., 12., true),
        (210., 6., 24., 6., false), (210., 12., 6., 24., false), (228., 12., 6., 12., false), (216., 18., 12., 6., false), (216., 30., 18., 6., false), (216., 24., 18., 6., true),
    ];"""
    dak_rects = """    const RECTS: [(f32, f32, f32, f32, bool); 16] = [
        (75., 6., 18., 6., false), (93., 12., 6., 18., false), (75., 12., 6., 24., false), (81., 30., 12., 6., false), (81., 18., 12., 12., true),
        (105., 6., 24., 6., false), (105., 12., 6., 24., false), (123., 12., 6., 24., false), (111., 18., 12., 6., false), (111., 24., 12., 12., true),
        (135., 6., 6., 30., false), (141., 18., 6., 6., false), (147., 12., 6., 6., false), (153., 6., 6., 6., false), (147., 24., 6., 6., false), (153., 30., 6., 6., false),
    ];"""
    replace(root, desktop + "features/egg/src/view.rs", oc_rects, dak_rects)
    replace(root, app + "src/surfaces/egg.rs", "\n".join("        " + line for line in oc_rects.splitlines()), "\n".join("        " + line for line in dak_rects.splitlines()))
    replace(root, app + "src/workspace/servers/connect_screen/view.rs", oc_rects, dak_rects)
    replace(root, app + "src/workspace/servers/connect_screen/view.rs", 'label("OpenCode")', 'label("DAK")')
    replace(root, app + "src/workspace/servers/connect_screen/view.rs", 'text("opencode pair")', 'text("dak pair")')
    replace(root, app + "src/shell/view/home.rs", 'const SERVE_CMD: &str = "opencode serve --service";', 'const SERVE_CMD: &str = "dak serve --service";')
    oc_splash = """const WORDMARK_PATHS: [&str; 8] = [
    "M18 12H6V30H18V12ZM24 36H0V6H24V36Z",
    "M36 30H48V12H36V30ZM54 36H36V42H30V6H54V36Z",
    "M84 24H66V30H84V36H60V6H84V24ZM66 18H78V12H66V18Z",
    "M108 12H96V36H90V6H108V12ZM114 36H108V12H114V36Z",
    "M144 12H126V30H144V36H120V6H144V12Z",
    "M168 12H156V30H168V12ZM174 36H150V6H174V36Z",
    "M198 12H186V30H198V12ZM204 36H180V6H198V0H204V36Z",
    "M216 12V18H228V12H216ZM234 24H216V30H234V36H210V6H234V24Z",
];

fn wordmark_paths() -> &'static [Path; 8] {
    static PARSED: OnceLock<[Path; 8]> = OnceLock::new();
    PARSED.get_or_init(|| std::array::from_fn(|i| Path::from_svg(WORDMARK_PATHS[i])))
}"""
    dak_splash = """const WORDMARK_PATHS: [&str; 3] = [
    "M81 12V30H89L93 26V16L89 12H81ZM91 6L99 14V28L91 36H75V6H91Z",
    "M111 12V18H123V12H111ZM129 36H123V24H111V36H105V6H129V36Z",
    "M141 6V18L151 6H159L147 21L159 36H151L141 24V36H135V6H141Z",
];

fn wordmark_paths() -> &'static [Path; 3] {
    static PARSED: OnceLock<[Path; 3]> = OnceLock::new();
    PARSED.get_or_init(|| std::array::from_fn(|i| Path::from_svg(WORDMARK_PATHS[i])))
}"""
    replace(root, app + "src/shell/view/splash.rs", oc_splash, dak_splash)

    # Copy only identity artwork: never copy the old downstream implementation.
    for rel in (app + "assets/icon", app + "assets/icon-prod", app + "assets/icon-dev"):
        if not (branding / rel).is_dir():
            raise RuntimeError(f"Missing DAK identity directory: {rel}")
        shutil.copytree(branding / rel, root / rel, dirs_exist_ok=True)
    for asset in (branding / "packages/identity").glob("mark*"):
        if asset.is_file():
            shutil.copy2(asset, root / "packages/identity" / asset.name)
    from provider_overlay import apply_provider_overlay
    from slider_overlay import apply as apply_slider_overlay
    from footer_overlay import apply_footer_overlay

    apply_provider_overlay(root, replace)
    apply_slider_overlay(root, replace)
    apply_footer_overlay(root)
    print("DAK overlay applied; upstream dependency and protocol names retained.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("source", type=Path)
    parser.add_argument("branding", type=Path)
    args = parser.parse_args()
    overlay(args.source.resolve(), args.branding.resolve())

