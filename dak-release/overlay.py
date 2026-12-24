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
from textwrap import indent


def replace(root, rel, old, new, count=1):
    path = root / rel
    source = path.read_text(encoding="utf-8")
    found = source.count(old)
    if not found or (count is not None and found != count):
        expected = "at least one" if count is None else count
        raise RuntimeError(f"{rel}: expected {expected} occurrences of {old!r}, found {found}")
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

    # The catalog supplies the name to packed themes. Some loaders also hardcode
    # the bundled default name, including Web before and after loading its catalog.
    theme_source = root / (desktop + "crates/opencode-ui/src/themes.rs")
    default_name = re.compile(r'(\bid\s*:\s*DEFAULT\.into\(\)\s*,\s*name\s*:\s*)"OpenCode"(?=\s*\.into\(\))')
    for path in (theme_source, *sorted(theme_source.with_suffix("").rglob("*.rs"))):
        if not path.is_file():
            continue
        source = path.read_text(encoding="utf-8")
        changed, count = default_name.subn(r'\1"DAK"', source)
        if count:
            path.write_text(changed, encoding="utf-8")

    # Match decorative wordmarks by their declarations instead of copying the
    # upstream geometry and surrounding implementation into the overlay.
    dak_rects = """const RECTS: [(f32, f32, f32, f32, bool); 16] = [
    (75., 6., 18., 6., false), (93., 12., 6., 18., false), (75., 12., 6., 24., false), (81., 30., 12., 6., false), (81., 18., 12., 12., true),
    (105., 6., 24., 6., false), (105., 12., 6., 24., false), (123., 12., 6., 24., false), (111., 18., 12., 6., false), (111., 24., 12., 12., true),
    (135., 6., 6., 30., false), (141., 18., 6., 6., false), (147., 12., 6., 6., false), (153., 6., 6., 6., false), (147., 24., 6., 6., false), (153., 30., 6., 6., false),
];"""
    rects = re.compile(
        r"(?m)^([ \t]*)const RECTS\s*:\s*\[\s*\(\s*f32\s*,\s*f32\s*,\s*f32\s*,\s*f32\s*,\s*bool\s*\)"
        r"\s*;\s*\d+\s*\]\s*=\s*\[[^\[\]]*\];"
    )
    for rel in (
        desktop + "features/egg/src/view.rs",
        app + "src/surfaces/egg.rs",
        app + "src/workspace/servers/connect_screen/view.rs",
    ):
        path = root / rel
        source = path.read_text(encoding="utf-8") if path.is_file() else ""
        changed, count = rects.subn(lambda match: indent(dak_rects, match[1]), source)
        if count == 1:
            path.write_text(changed, encoding="utf-8")
        else:
            print(f"::warning file={rel}::Could not identify a single upstream pixel wordmark")

    replace(root, app + "src/workspace/servers/connect_screen/view.rs", 'label("OpenCode")', 'label("DAK")')
    replace(root, app + "src/workspace/servers/connect_screen/view.rs", 'text("opencode pair")', 'text("dak pair")')
    replace(root, app + "src/shell/view/home.rs", 'const SERVE_CMD: &str = "opencode serve --service";', 'const SERVE_CMD: &str = "dak serve --service";')

    dak_splash = """const WORDMARK_PATHS: [&str; 3] = [
    "M81 12V30H89L93 26V16L89 12H81ZM91 6L99 14V28L91 36H75V6H91Z",
    "M111 12V18H123V12H111ZM129 36H123V24H111V36H105V6H129V36Z",
    "M141 6V18L151 6H159L147 21L159 36H151L141 24V36H135V6H141Z",
];"""
    rel = app + "src/shell/view/splash.rs"
    path = root / rel
    source = path.read_text(encoding="utf-8") if path.is_file() else ""
    changed, words = re.subn(
        r"(?m)^const WORDMARK_PATHS\s*:\s*\[&str\s*;\s*\d+\s*\]\s*=\s*\[[^\[\]]*\];",
        dak_splash, source,
    )
    changed, path_types = re.subn(
        r"(?m)^([ \t]*(?:fn wordmark_paths\(\)\s*->\s*&'static\s*|static PARSED\s*:\s*OnceLock<\s*)\[Path\s*;\s*)\d+(\s*\])",
        r"\g<1>WORDMARK_PATHS.len()\2", changed,
    )
    if words == 1 and path_types == 2:
        path.write_text(changed, encoding="utf-8")
    else:
        print(f"::warning file={rel}::Could not match the upstream startup wordmark declarations")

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

