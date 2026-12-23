"""Show the Gemini route and elapsed seconds in the DAK Free reply footer."""

from pathlib import Path


def apply_footer_overlay(root: Path) -> None:
    kit = "packages/desktop/crates/opencode-kit/src/model/"
    timeline = "packages/desktop/crates/session-view/src/timeline/"

    def replace(path: str, old: str, new: str) -> None:
        file = root / path
        source = file.read_text(encoding="utf-8")
        count = source.count(old)
        if count != 1:
            raise RuntimeError(f"{path}: DAK footer anchor matched {count} times: {old!r}")
        file.write_text(source.replace(old, new), encoding="utf-8")

    chat = "packages/ai/src/protocols/openai-chat.ts"
    replace(
        chat,
        "export interface ParserState {\n  readonly metadataKey: string\n",
        """export interface ParserState {
  readonly metadataKey: string
  readonly dakResponseModel?: string
""",
    )
    replace(
        chat,
        "        tools: finished?.tools ?? tools,",
        """        dakResponseModel:
          state.metadataKey === "dak-free" &&
          typeof event.model === "string" &&
          /^gemini-[A-Za-z0-9._-]{1,90}$/.test(event.model)
            ? event.model
            : state.dakResponseModel,
        tools: finished?.tools ?? tools,""",
    )
    # The session runner persists provider-native finish data. Keep the
    # requested alias intact for model selection, further calls, and retries.
    replace(
        chat,
        "  Lifecycle.finish(lifecycle, events, { ...finish, usage: state.usage })",
        """  Lifecycle.finish(lifecycle, events, {
    ...finish,
    usage: state.usage,
    ...(state.dakResponseModel
      ? { native: { [state.metadataKey]: { dakResponseModel: state.dakResponseModel } } }
      : {}),
  })""",
    )

    assistant = kit + "assistant.rs"
    replace(
        assistant,
        "    pub tokens_overflow: Option<Tokens>,\n",
        """    pub tokens_overflow: Option<Tokens>,
    /// The concrete upstream model that served a DAK Free step.
    pub dak_response_model: Option<Box<str>>,
""",
    )
    replace(
        assistant,
        "            && self.tokens_overflow.is_none()\n",
        "            && self.tokens_overflow.is_none()\n            && self.dak_response_model.is_none()\n",
    )
    replace(
        assistant,
        "    pub fn clear_error_state(&mut self) {",
        """    pub fn dak_response_model(&self) -> Option<&str> {
        self.cold.as_deref()?.dak_response_model.as_deref()
    }

    pub(super) fn set_dak_response_model(&mut self, model: Option<&str>) {
        if let Some(model) = model {
            self.cold_mut().dak_response_model = Some(model.into());
        } else if let Some(cold) = self.cold.as_deref_mut() {
            cold.dak_response_model = None;
            self.prune_cold();
        }
    }

    pub fn clear_error_state(&mut self) {""",
    )

    # Parse native metadata in both historical API decoders and live events.
    replace(
        kit + "parse/lenient.rs",
        """#[derive(Default)]
pub(super) struct WireCompactionNative(pub(super) bool);
map_visitor!('de, WireCompactionNative, WireCompactionNative(false), |map| {
    let mut has = false;
    while let Some(k) = map.next_key::<KeyStr<'de>>()? {
        if &*k == "messages" {
            has = !map.next_value::<Atom<'de>>()?.is_null();
        } else {
            map.next_value::<IgnoredAny>()?;
        }
    }
    Ok(WireCompactionNative(has))
});""",
        """#[derive(Default)]
pub(super) struct WireMessageNative {
    pub(super) compaction: bool,
    pub(super) dak_response_model: Option<Box<str>>,
}

map_visitor!('de, WireMessageNative, WireMessageNative::default(), |map| {
    let mut native = WireMessageNative::default();
    while let Some(k) = map.next_key::<KeyStr<'de>>()? {
        match &*k {
            "messages" => native.compaction = !map.next_value::<Atom<'de>>()?.is_null(),
            "dakResponseModel" => {
                native.dak_response_model = map.next_value::<Atom<'de>>()?
                    .as_str().map(Box::from);
            }
            _ => { map.next_value::<IgnoredAny>()?; }
        }
    }
    Ok(native)
});""",
    )
    replace(kit + "parse/lenient.rs", "(`WireCompactionNative`,", "(`WireMessageNative`,")
    env = kit + "parse/wire/envelope.rs"
    replace(env, "WireCompactionNative, drain_seq", "WireMessageNative, drain_seq")
    replace(env, "let mut comp_native = false;", "let mut native = WireMessageNative::default();")
    replace(
        env,
        '"native" => comp_native = map.next_value::<WireCompactionNative>()?.0,',
        '"native" => native = map.next_value::<WireMessageNative>()?,',
    )
    replace(
        env,
        "                    tokens_overflow: None,\n",
        "                    tokens_overflow: None,\n                    dak_response_model: native.dak_response_model,\n",
    )
    replace(env, "native: comp_native,", "native: native.compaction,")
    replace(
        kit + "parse/mod.rs",
        '        changed: strings(&m["snapshot"]["files"]),\n',
        """        changed: strings(&m["snapshot"]["files"]),
        dak_response_model: m["native"]["dakResponseModel"].as_str().map(Box::from),
""",
    )
    transcript = kit + "transcript.rs"
    replace(
        transcript,
        "                        a.clear_error_state();\n                        a.created",
        "                        a.clear_error_state();\n                        a.set_dak_response_model(None);\n                        a.created",
    )
    replace(
        transcript,
        '                    a.completed = OptTimestamp::some(d["eventCreated"].as_i64().unwrap_or(now));',
        """                    a.completed = OptTimestamp::some(d["eventCreated"].as_i64().unwrap_or(now));
                    a.set_dak_response_model(d["native"]["dakResponseModel"].as_str());""",
    )

    # Preserve the route when a transcript page is merged, packed, or restored
    # from its compact startup preview. Older preview versions still decode.
    eq = kit + "transcript/eq.rs"
    replace(eq, "                changed,\n                tokens_overflow: _,", "                changed,\n                dak_response_model,\n                tokens_overflow: _,")
    replace(eq, "                && changed.is_empty()\n", "                && changed.is_empty()\n                && dak_response_model.is_none()\n")
    replace(eq, "                changed: ach,\n", "                changed: ach,\n                dak_response_model: am,\n")
    replace(eq, "                changed: bch,\n", "                changed: bch,\n                dak_response_model: bm,\n")
    replace(eq, "&& ach == bch,", "&& ach == bch && am == bm,")
    replace(
        kit + "transcript/retained.rs",
        "            .saturating_add(opt_cap(c.error.as_ref()))\n",
        "            .saturating_add(opt_cap(c.error.as_ref()))\n            .saturating_add(c.dak_response_model.as_deref().map_or(0, str::len))\n",
    )
    codec = kit + "cold_chunks/codec.rs"
    replace(
        codec,
        "retry, changed, tokens_overflow: _ } = match cold.as_deref()",
        "retry, changed, dak_response_model, tokens_overflow: _ } = match cold.as_deref()",
    )
    replace(
        codec,
        "    w.n(changed.len()); for c in changed { w.s(c); }\n",
        "    w.n(changed.len()); for c in changed { w.s(c); }\n    w.os(dak_response_model.as_deref());\n",
    )
    replace(
        codec,
        "    let mut cold = AssistantCold { text_phases, error, failure, retry, changed, tokens_overflow: None };",
        """    let dak_response_model =
        if preview_version.is_none_or(|v| v >= 8) { opt_str_slice(r)?.map(Box::from) } else { None };
    let mut cold = AssistantCold {
        text_phases, error, failure, retry, changed, dak_response_model, tokens_overflow: None,
    };""",
    )
    replace(kit + "cold_chunks.rs", "const COLD_VERSION: u8 = 1;", "const COLD_VERSION: u8 = 2;")
    preview = kit + "preview.rs"
    replace(preview, "pub const VERSION: u8 = 7;", "pub const VERSION: u8 = 8;")
    preview_source = root / preview
    source = preview_source.read_text(encoding="utf-8")
    preview_source.write_text(
        source.replace("`[7, count, codec, payload]`", "`[VERSION, count, codec, payload]`")
        .replace("valid `v7` wire bytes", "valid versioned wire bytes")
        .replace("valid empty `v7` payload", "valid empty preview payload"),
        encoding="utf-8",
    )

    parts = timeline + "parts_ui.rs"
    replace(
        parts,
        "    pub(super) tps: Option<f64>,\n",
        """    pub(super) tps: Option<f64>,
    pub(super) dak_free: bool,
    pub(super) dak_response_model: Option<&'a str>,
    pub(super) dak_models: Vec<&'a str>,
""",
    )
    replace(
        parts,
        "    let tps = t.tokens_per_second(last);\n    TurnFooterFacts {",
        """    let tps = t.tokens_per_second(last);
    let response = match &t.messages[message] {
        Message::Assistant(a) if super::is_dak_free(a) => Some(a),
        _ => None,
    };
    let dak_response_model = response.and_then(model::Assistant::dak_response_model);
    let mut dak_models = Vec::new();
    if dak_response_model.is_some() {
        for step in &t.messages[from..end] {
            if let Message::Assistant(a) = step
                && super::is_dak_free(a)
                && let Some(name) = a.dak_response_model()
                && !dak_models.contains(&name)
            {
                dak_models.push(name);
            }
        }
    }
    TurnFooterFacts {""",
    )
    replace(
        parts,
        "        tps,\n    }\n}\n\nfn capitalize_variant",
        """        tps,
        dak_free: response.is_some(),
        dak_response_model,
        dak_models,
    }
}

fn capitalize_variant""",
    )
    replace(
        parts,
        "    facts.narrow.hash(&mut h);\n",
        "    facts.narrow.hash(&mut h);\n    (facts.dak_free, facts.dak_response_model, &facts.dak_models).hash(&mut h);\n",
    )
    replace(
        parts,
        "    let mut items = Vec::new();\n    if let Some(m) = facts.model {",
        """    let mut items = Vec::new();
    if let Some(actual) = facts.dak_response_model {
        let tooltip = if facts.dak_models.len() > 1 {
            format!("Reply model: {actual}\\nModels used in this turn: {}", facts.dak_models.join(", "))
        } else {
            actual.to_owned()
        };
        let label = model::ModelRef { id: actual.to_owned(), ..Default::default() }
            .display().replace("Flash Lite", "Flash-Lite");
        items.push((label, false, Some(tooltip)));
    } else if let Some(m) = facts.model.filter(|_| !facts.dak_free) {""",
    )
    replace(parts, "        let label = if total < 60 {", "        let label = if facts.dak_free || total < 60 {")
    replace(parts, "    if let Some(tps) = facts.tps {", "    if let Some(tps) = facts.tps.filter(|_| !facts.dak_free) {")
    replace(
        timeline + "parts.rs",
        "/// Lightweight memo stamp for [`reply_meta`]:",
        """pub(super) fn is_dak_free(a: &model::Assistant) -> bool {
    a.model.as_ref().is_some_and(|m| m.provider == "dak-free")
}

/// Lightweight memo stamp for [`reply_meta`]:""",
    )

    # Keep reply facts visible on older replies. Copy, Sources, and other
    # providers' details keep their existing interaction.
    footer = timeline + "tail/settled.rs"
    replace(
        footer,
        "use super::super::parts::{META, reply_meta, settled_hover, sources_of};",
        "use super::super::parts::{META, is_dak_free, reply_meta, settled_hover, sources_of};",
    )
    replace(
        footer,
        """        if shown || leaving {
            let meta = reply_meta(s, t, i);
            if !meta.is_empty() { content = content.child(meta_row(p, meta)); }
        }
        items = items.children(chip).child(if keep_copy { content } else { crate::style::hover_reveal(content) });""",
        """        let persist_meta = matches!(&t.messages[i], Message::Assistant(a) if is_dak_free(a));
        let mut pinned = None;
        if shown || leaving {
            let meta = reply_meta(s, t, i);
            if !meta.is_empty() {
                if persist_meta {
                    pinned = Some(meta_row(p, meta, true));
                } else {
                    content = content.child(meta_row(p, meta, false));
                }
            }
        }
        items = items.children(chip)
            .child(if keep_copy { content } else { crate::style::hover_reveal(content) })
            .children(pinned);""",
    )
    replace(
        footer,
        """pub(super) fn meta_row(p: &Pal, items: Vec<(String, bool, Option<String>)>) -> El {
    let mut r = row().key("meta").h(COPY).gap(4.0).center_y().a11y_hidden();""",
        """pub(super) fn meta_row(p: &Pal, items: Vec<(String, bool, Option<String>)>, persistent: bool) -> El {
    let mut r = row().key("meta").h(COPY).gap(4.0).center_y();""",
    )
    replace(
        footer,
        "    crate::style::hover_reveal(r)\n",
        "    if persistent { r } else { crate::style::hover_reveal(r.a11y_hidden()) }\n",
    )

    test = Path(__file__).with_name("dak-response-footer-test.rs").read_text(encoding="utf-8")
    file = root / parts
    file.write_text(file.read_text(encoding="utf-8") + "\n" + test, encoding="utf-8")
