//! Thin adapter binding `dak_runtime::machines::fork` to [`crate::rewind::SavedDraft`].

use crate::rewind::SavedDraft;

pub use dak_runtime::machines::fork::{Surface, TIMEOUT_SECS, Target};

pub type Boundary = dak_runtime::machines::fork::Boundary<SavedDraft>;
pub type State = dak_runtime::machines::fork::State<SavedDraft>;
pub type Fork = dak_runtime::machines::fork::Fork<SavedDraft>;
pub type Event = dak_runtime::machines::fork::Event<SavedDraft>;
pub type Effect = dak_runtime::machines::fork::Effect<SavedDraft>;
