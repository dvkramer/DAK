//! Headless simulation endpoint.

use crate::app::{Launch, Tui};
use dak_drive::Manifest;
use opentui::app::HeadlessOptions;
use opentui::{App, AppOptions};
use std::net::SocketAddr;
use std::path::Path;
use std::rc::Rc;

pub fn manifest() -> Option<opentui::Result<Manifest>> {
    dak_drive::manifest::resolve(|name| std::env::var(name).ok())
        .map(|manifest| manifest.map_err(opentui::Error::other))
}

/// Serve the headless TUI at the manifest viewport, defaulting to 100 by 40, until it quits.
pub fn run(manifest: Manifest, options: AppOptions, launch: Launch) -> opentui::Result<()> {
    let (width, height) = manifest.viewport.unwrap_or((100, 40));
    let app = App::headless(HeadlessOptions {
        width,
        height,
        // Nothing draws over stderr without a terminal, and the driver reads the endpoint line from it.
        app: AppOptions { capture_stderr: false, ..options },
    })?;
    let version = launch.args.version.clone();
    crate::app::run_on(app, launch, |tui| {
        let server = start(tui, manifest.ui_addr(), version, manifest.recording.as_deref())?;
        eprintln!("opencode drive ui websocket: {}", server.url());
        Ok(())
    })
}

pub fn start(
    tui: &Rc<Tui>,
    addr: SocketAddr,
    version: String,
    recording: Option<&Path>,
) -> std::io::Result<dak_drive::Server> {
    dak_drive::start(&tui.app, addr, version, recording)
}
