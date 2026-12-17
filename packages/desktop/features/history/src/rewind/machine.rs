//! Thin adapter binding `dak_runtime::machines::rewind` to [`SavedDraft`].

use super::SavedDraft;

pub use dak_runtime::machines::rewind::{DOUBT_SECS, TIMEOUT_SECS};

pub type Rollback = dak_runtime::machines::rewind::Rollback<SavedDraft>;
pub type Operation = dak_runtime::machines::rewind::Operation<SavedDraft>;
pub type Doubt = dak_runtime::machines::rewind::Doubt<SavedDraft>;
pub type State = dak_runtime::machines::rewind::State<SavedDraft>;
pub type SessionRevert = dak_runtime::machines::rewind::SessionRevert<SavedDraft>;
pub type Event = dak_runtime::machines::rewind::Event<SavedDraft>;
pub type Effect = dak_runtime::machines::rewind::Effect<SavedDraft>;
