//! Native controls for the hosted DAK Free router.
//! A model variant stores both independent preferences.
use opencode_kit::model::ModelRef;
use opencode_ui::palette::{Pal, kit};
use opencode_ui::popover::{self as pop, MENU};
use opencode_ui::style::{UI, UI_SMALL};
use rune::{Align, El, Side, Tx, col, el, row, spacer, text};
use rune_kit::{ControlSize, Slider};

use crate::{Kind, PickerHost};

pub const TRIGGER_LABEL: &str = "Tune";
pub(crate) const TITLE: &str = "DAK Free preferences";
pub(crate) const TIER_KEY: &str = "dak-free-tier";
const EFFORT_KEY: &str = "dak-free-effort";
const TIERS: [&str; 5] = ["Economy", "Light", "Balanced", "Advanced", "Best available"];
const EFFORT_IDS: [&str; 5] = ["minimal", "low", "medium", "high", "xhigh"];
const EFFORT_LABELS: [&str; 5] = ["Minimal", "Low", "Medium", "High", "Extra high"];

pub fn is_router(model: &ModelRef) -> bool {
    is_router_id(&model.provider, &model.id)
}

pub(crate) fn is_router_id(provider: &str, id: &str) -> bool {
    provider == "dak-free" && id == "dak-free"
}

#[derive(Clone, Copy)]
enum Axis {
    Tier,
    Effort,
}

#[derive(Clone, Copy, PartialEq, Eq)]
pub(crate) struct Preferences {
    tier: usize,
    effort: usize,
}

impl Preferences {
    fn parse(variant: &str) -> Self {
        variant
            .strip_prefix('t')
            .and_then(|v| v.split_once('-'))
            .and_then(|(tier, effort)| {
                let tier = tier.parse::<usize>().ok().filter(|&i| i < TIERS.len())?;
                let effort = EFFORT_IDS.iter().position(|id| *id == effort)?;
                Some(Self { tier, effort })
            })
            .unwrap_or(Self { tier: 4, effort: 2 })
    }

    fn with(self, axis: Axis, value: usize) -> Self {
        match axis {
            Axis::Tier => Self { tier: value, ..self },
            Axis::Effort => Self { effort: value, ..self },
        }
    }

    fn variant(self) -> String {
        format!("t{}-{}", self.tier, EFFORT_IDS[self.effort])
    }
}

fn change<S: PickerHost>(s: &mut S, axis: Axis, value: f32, done: bool, tx: &mut Tx) {
    if s.pickers().open() != Some(Kind::Effort) {
        return;
    }
    let model = s.selection().model;
    if !is_router(&model) {
        return;
    }
    let selected = Preferences::parse(&model.variant);
    let next = selected.with(axis, value.round().clamp(0.0, 4.0) as usize);
    if done {
        if s.pickers().dak_free_preview.is_some() {
            s.pickers_mut().dak_free_preview = None;
        }
        if next != selected {
            s.apply_selection_for(Kind::Effort, &next.variant());
        }
    } else if s.pickers().dak_free_preview != Some(next) {
        s.pickers_mut().dak_free_preview = Some(next);
    }
    tx.instant();
}

fn slider<S: PickerHost>(p: &Pal, axis: Axis, value: usize) -> El {
    let (key, value_key, title, names) = match axis {
        Axis::Tier => (TIER_KEY, "dak-free-tier-value", "Model tier", &TIERS),
        Axis::Effort => (EFFORT_KEY, "dak-free-effort-value", "Reasoning effort", &EFFORT_LABELS),
    };
    let mut ticks = row().w_full().px(8.0).a11y_hidden();
    for i in 0..names.len() {
        if i != 0 {
            ticks = ticks.child(spacer());
        }
        ticks = ticks.child(el().size(3.0, 3.0).radius(1.5).fill(if i <= value {
            p.accent
        } else {
            p.faint
        }));
    }
    let slider = Slider::new(key, value as f32)
        .range(0.0..=4.0)
        .step(1.0)
        .control_size(ControlSize::Regular)
        .fill()
        .label(title)
        .hide_label()
        .value_text(names[value])
        .on_change_tx(move |s: &mut S, value, done, tx| change(s, axis, value, done, tx))
        .on_cancel_tx(|s: &mut S, tx| {
            s.pickers_mut().dak_free_preview = None;
            tx.instant();
        })
        .build(&kit(p));
    col()
        .w_full()
        .child(
            row()
                .w_full()
                .center_y()
                .child(text(title).font(UI).color(p.text))
                .child(spacer())
                .child(text(names[value]).key(value_key).font(UI_SMALL).color(p.muted)),
        )
        .child(slider)
        .child(ticks)
}

pub(crate) fn controls<S: PickerHost>(s: &S, p: &Pal, model: &ModelRef) -> El {
    let selected = s
        .pickers()
        .dak_free_preview
        .unwrap_or_else(|| Preferences::parse(&model.variant));
    col()
        .key("dak-free-controls")
        .w_full()
        .gap(14.0)
        .padding(14.0)
        .child(slider::<S>(p, Axis::Tier, selected.tier))
        .child(slider::<S>(p, Axis::Effort, selected.effort))
}

pub(crate) fn popover<S: PickerHost>(s: &S, p: &Pal, model: &ModelRef) -> El {
    let panel = pop::surface::<S>(p, MENU, "picker-effort", TITLE)
        .role("dialog")
        .w(272.0)
        .focusable(true)
        .tab_index(-1)
        .no_focus_ring()
        .on_key(|s: &mut S, ev, tx| s.picker_key(ev, tx))
        .child(controls(s, p, model));
    pop::place(s.knobs(), panel, Kind::Effort.key(), Side::Top, Align::Start, 6.0)
}
