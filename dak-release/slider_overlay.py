"""Add the DAK Free router controls to the native desktop snapshot."""

import re
from pathlib import Path


# Match the behavior boundary rather than a release, file name, indentation,
# or keyboard shortcut. Both mouse and keyboard controls call set_effort.
_EFFORT_VALIDATION = re.compile(
    r"\bfn\s+set_effort\s*\([^{}]*\)\s*\{"
    r"\s*(?://[^\n]*\n\s*)*let\s+[A-Za-z_][A-Za-z_0-9]*\s*=\s*"
    r"\bactive_row\s*\([^{}]*?\)\s*\.\s*and_then\s*\("
    r"\s*\|\s*(?P<row>[A-Za-z_][A-Za-z_0-9]*)\s*\|\s*\{"
    r"(?P<space>\s*)(?=if\s+!\s*(?P=row)\s*\.\s*model\s*"
    r"\.\s*effort_levels\s*\()"
)


def guard_preset_effort(presets: Path) -> None:
    """Block encoded router variants at the shared preset-effort setter.

    Locate the Option-returning validation closure structurally across the
    preset module. If the mutation pathway changes, fail closed instead of
    silently losing the custom controls or guessing a new source anchor.
    """
    matches = []
    for path in sorted(presets.rglob("*.rs")):
        source = path.read_text(encoding="utf-8")
        for match in _EFFORT_VALIDATION.finditer(source):
            matches.append((path, source, match))
    if len(matches) != 1:
        raise RuntimeError(
            f"{presets}: expected one shared preset set_effort validation; found {len(matches)}. "
            "Review the router mutation contract before building."
        )
    path, source, match = matches[0]
    row = match.group("row")
    space = match.group("space")
    indent = space.rsplit("\n", 1)[-1] if "\n" in space else "        "
    guard = (
        f"if crate::dak_free::is_router_id({row}.model.provider(), {row}.model.id()) {{\n"
        f"{indent}    return None;\n"
        f"{indent}}}\n{indent}"
    )
    path.write_text(source[:match.end()] + guard + source[match.end():], encoding="utf-8")


def picker_selection_accessor(source: str) -> str:
    """Use the selection exposed by the actual dynamic picker host.

    The keyboard dispatcher takes dyn HostOps, not PickerHost. Newer picker
    hosts can target another composer; its selection must drive rendering and
    slider mutations as well. Require a matching PickerHost delegation rather
    than guessing from the upstream tag.
    """
    trait = re.search(
        r"\btrait\s+HostOps\b[^{}]*\{(?P<body>[^{}]*)\}", source, re.S
    )
    if not trait:
        raise RuntimeError("Cannot locate HostOps selection contract")
    methods = re.findall(
        r"\bfn\s+(\w+)\s*\(\s*&self\s*\)\s*->\s*Selection\s*;",
        trait.group("body"),
    )
    if len(methods) != 1 or methods[0] not in ("selection", "picker_selection"):
        raise RuntimeError(f"Ambiguous or unsupported HostOps selection contract: {methods}")
    method = methods[0]
    if not re.search(
        rf"\bfn\s+{method}\s*\(\s*&self\s*\)\s*->\s*Selection\s*\{{"
        rf"\s*<S\s+as\s+PickerHost>\s*::\s*{method}\s*\(\s*self\s*\)\s*\}}",
        source,
    ):
        raise RuntimeError(f"HostOps::{method} no longer delegates to PickerHost")
    return method


def apply(root, replace):
    desktop = "packages/desktop/"
    pickers = desktop + "crates/opencode-pickers/src/"
    app = desktop + "apps/desktop/src/"
    replace(root, pickers + "lib.rs", "mod chrome;\n", "mod chrome;\npub mod dak_free;\n")
    replace(
        root, pickers + "lib.rs",
        "    pub header_menu: workspace::HeaderMenu,\n",
        "    pub header_menu: workspace::HeaderMenu,\n"
        "    pub(crate) dak_free_preview: Option<dak_free::Preferences>,\n",
    )
    accessor = picker_selection_accessor((root / pickers / "host.rs").read_text(encoding="utf-8"))

    def selected_picker(fragment):
        # Only our snippets are adapted. Leave upstream code, including the
        # toolbar's routed-page selection, unchanged.
        return fragment.replace("s.selection()", f"s.{accessor}()").replace(
            "self.selection()", f"self.{accessor}()"
        )

    controls = Path(__file__).with_name("dak-free-controls.rs").read_text(encoding="utf-8")
    (root / pickers / "dak_free.rs").write_text(selected_picker(controls), encoding="utf-8")

    replace(
        root, pickers + "view.rs",
        "    let default = is_default_effort(variant);\n",
        """    if super::dak_free::is_router(&s.selection().model) {
        let button = trigger(s, p, Kind::Effort, super::dak_free::TRIGGER_LABEL, p.muted, chevron)
            .label_static(super::dak_free::TITLE)
            .has_popup(rune::HasPopup::Dialog);
        return effort_trigger_wrap(button, true);
    }
    let default = is_default_effort(variant);
""",
    )
    replace(
        root, pickers + "view.rs",
        "pub fn picker<S: PickerHost>(s: &S, p: &Pal) -> El {\n",
        selected_picker("""pub fn picker<S: PickerHost>(s: &S, p: &Pal) -> El {
    if s.pickers().open() == Some(Kind::Effort) {
        let model = s.selection().model;
        if super::dak_free::is_router(&model) {
            return super::dak_free::popover(s, p, &model);
        }
    }
"""),
    )
    replace(
        root, pickers + "drawer.rs",
        "fn menu<S: PickerHost>(s: &S, p: &Pal, kind: Kind) -> El {\n",
        selected_picker("""fn menu<S: PickerHost>(s: &S, p: &Pal, kind: Kind) -> El {
    if kind == Kind::Effort {
        let model = s.selection().model;
        if super::dak_free::is_router(&model) {
            return super::dak_free::controls(s, p, &model);
        }
    }
"""),
    )
    replace(
        root, pickers + "host.rs",
        "        let item_keys: Vec<String> = if menu::MenuKind::from_kind(kind).is_some() {\n",
        selected_picker("""        let is_router_preferences = kind == Kind::Effort && super::dak_free::is_router(&self.selection().model);
        let item_keys: Vec<String> = if menu::MenuKind::from_kind(kind).is_some() && !is_router_preferences {
"""),
    )
    replace(
        root, pickers + "host.rs",
        "        let eff = menu::step(&mut pk.menu, menu::Event::Open { kind, gesture, items: &item_keys });\n",
        "        let eff = menu::step(&mut pk.menu, menu::Event::Open { kind, gesture, items: &item_keys });\n"
        "        pk.dak_free_preview = None;\n",
    )
    replace(
        root, pickers + "host.rs",
        "        self.apply_menu_effect(eff, tx);\n        if opening_model {\n",
        """        self.apply_menu_effect(eff, tx);
        if is_router_preferences && self.pickers().open() == Some(Kind::Effort)
            && (self.picker_uses_drawer(kind) || matches!(gesture, menu::Gesture::Keyboard(_)))
        {
            tx.focus(super::dak_free::TIER_KEY, matches!(gesture, menu::Gesture::Keyboard(_)));
        }
        if opening_model {
""",
    )
    replace(
        root, pickers + "host.rs",
        "            st.provider_filter = None;\n",
        "            st.provider_filter = None;\n"
        "            st.dak_free_preview = None;\n",
    )
    replace(
        root, pickers + "host/keys.rs",
        "    if let Some(open) = s.pickers().open() {\n",
        selected_picker("""    if let Some(open) = s.pickers().open() {
        if open == Kind::Effort && crate::dak_free::is_router(&s.selection().model) {
            if matches!(nav_tx(ev, tx), Some(Nav::Close)) {
                s.close_picker_with(menu::CloseReason::Escape, tx);
                return true;
            }
            // Leave Tab and arrows to the native sliders and focus traversal.
            return false;
        }
"""),
    )
    replace(
        root, pickers + "host/keys.rs",
        "    let cycle = match () {\n",
        selected_picker("""    if Bind::Variant.matches_tx(ev, tx) && s.has_effort() && crate::dak_free::is_router(&s.selection().model) {
        s.open_picker_with(Kind::Effort, menu::Gesture::Keyboard(menu::EntryFocus::First), tx);
        return true;
    }
    let cycle = match () {
"""),
    )
    replace(
        root, pickers + "host.rs",
        "        let Some(now) = self.model_effort(key) else { return false };\n",
        '        if key == "dak-free:dak-free" { return false; }\n'
        "        let Some(now) = self.model_effort(key) else { return false };\n",
    )
    replace(
        root, pickers + "flyout.rs",
        "    Some(match i {\n",
        """    if crate::dak_free::is_router_id(model.provider(), model.id()) {
        return Some("effort-favorite".into());
    }
    Some(match i {
""",
    )
    replace(
        root, pickers + "flyout.rs",
        "    for effort in std::iter::once(String::new()).chain(model.variants.iter().filter(|v| !is_default_effort(v)).cloned()) {\n",
        """    let show_variants = !crate::dak_free::is_router_id(model.provider(), model.id());
    for effort in std::iter::once(String::new())
        .chain(model.variants.iter().filter(|v| !is_default_effort(v)).cloned())
        .take(if show_variants { usize::MAX } else { 0 })
    {
""",
    )
    replace(
        root, pickers + "flyout.rs",
        '    list = list.child(separator(p, "effort-separator"));\n',
        '    if show_variants { list = list.child(separator(p, "effort-separator")); }\n',
    )
    replace(
        root, pickers + "host/keys.rs",
        "    let count = model.variants.len() + 2;\n",
        """    let count = if crate::dak_free::is_router_id(model.provider(), model.id()) {
        1
    } else {
        model.variants.len() + 2
    };
""",
    )

    # Keep the model selector as-is and expose Tune in both composer layouts.
    toolbar = app + "shell/view/composer/toolbar.rs"
    replace(
        root, toolbar,
        "        let (has_effort, badge_stamp) = if presets {\n            (false, None)\n",
        """        let is_router = opencode_pickers::dak_free::is_router(&selected.model);
        let (has_effort, badge_stamp) = if presets {
            (is_router && s.has_effort(), None)
""",
    )
    replace(
        root, toolbar,
        '            let default_effort = model.variant.is_empty() || model.variant == "default";\n'
        "            let effort_w = self.has_effort.then(|| {\n"
        "                let effort: Cow<'static, str> = if model::is_default_effort(&model.variant) {\n",
        """            let is_router = opencode_pickers::dak_free::is_router(model);
            let default_effort = !is_router && model::is_default_effort(&model.variant);
            let effort_w = self.has_effort.then(|| {
                let effort: Cow<'static, str> = if is_router {
                    Cow::Borrowed(opencode_pickers::dak_free::TRIGGER_LABEL)
                } else if model::is_default_effort(&model.variant) {
""",
    )
    replace(
        root, toolbar,
        "        out.push(hidden(opencode_pickers::presets::view::trigger(s, p, fold.chevrons).shrink().min_w(0.0)));\n",
        "        out.push(hidden(opencode_pickers::presets::view::trigger(s, p, fold.chevrons).shrink().min_w(0.0)));\n"
        "        if effort_shows {\n"
        "            out.push(hidden(opencode_pickers::view::effort_trigger(s, p, &model.variant, fold.chevrons)));\n"
        "        }\n",
    )
    # Keep the preset composer from showing encoded combinations as reasoning levels.
    preset_view = pickers + "presets/view.rs"
    shared_effort = "        effort: (item.is_some() && !variant.is_empty()).then(|| effort_label(variant)),\n"
    if shared_effort in (root / preset_view).read_text(encoding="utf-8"):
        # The shared label drives display, accessibility, and width measurement.
        replace(
            root, preset_view,
            shared_effort,
            "        effort: (!crate::dak_free::is_router(sel) && item.is_some() && !variant.is_empty())\n"
            "            .then(|| effort_label(variant)),\n",
        )
    else:
        replace(
            root, preset_view,
            "    if let Some(variant) = cur.as_ref().and_then(|c| c.variant.as_deref()) {\n",
            "    if !crate::dak_free::is_router(&sel)\n"
            "        && let Some(variant) = cur.as_ref().and_then(|c| c.variant.as_deref())\n"
            "    {\n",
            count=2,
        )
    replace(
        root, preset_view,
        "            .filter(|row| row.model.effort_levels().next().is_some() || !active_speeds.is_empty())\n",
        "            .filter(|row| !crate::dak_free::is_router_id(row.model.provider(), row.model.id()))\n"
        "            .filter(|row| row.model.effort_levels().next().is_some() || !active_speeds.is_empty())\n",
    )
    replace(
        root, pickers + "presets/view/rows.rs",
        "    if let Some(variant) = d.r.preset.variant.as_deref() {\n",
        "    if !crate::dak_free::is_router_id(d.r.model.provider(), d.r.model.id())\n"
        "        && let Some(variant) = d.r.preset.variant.as_deref()\n"
        "    {\n",
        count=None,
    )
    # Guard the shared preset mutation, not an individual keyboard shortcut.
    # The keyboard handler is free to change or disappear upstream.
    guard_preset_effort(root / pickers / "presets")

    # Local catalog only, so headless validation needs no server or credentials.
    replace(
        root, app + "dialogs/model_picker/preset_story.rs",
        '    ("model-presets", |s| {\n',
        """    ("dak-free-controls", |s| {
        crate::scenes::open_scene(s);
        s.finish_stream();
        let variants: Vec<_> = (0..5)
            .flat_map(|tier| ["minimal", "low", "medium", "high", "xhigh"]
                .map(move |effort| json!({ "id": format!("t{tier}-{effort}") })))
            .collect();
        let pk = &mut s.composer_ext.pickers;
        pk.prefs = Default::default();
        pk.presets_store = Default::default();
        pk.load_live(&json!([{
            "id": "dak-free", "providerID": "dak-free", "name": "DAK Free",
            "variants": variants, "cost": [{ "input": 0.0 }]
        }]), &json!([{ "id": "build" }]));
        pk.load_providers(&json!([{ "id": "dak-free", "name": "DAK Free" }]));
        apply_preset(s, &preset("dak-free", "dak-free", "t4-medium"));
        s.open_picker(Kind::Effort);
    }),
    ("model-presets", |s| {
""",
    )
