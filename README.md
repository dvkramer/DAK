<p align="center">
  <img src="packages/identity/mark.svg" width="112" alt="DAK">
</p>

<h1 align="center">DAK</h1>

<p align="center"><strong>Daniel Agent Kramer</strong><br>Open-source AI coding agent for Kramer OS.</p>

<p align="center">
  <a href="https://github.com/dvkramer/DAK/releases">Releases</a> ·
  <a href="https://github.com/dvkramer/DAK/issues">Issues</a> ·
  <a href="https://github.com/dvkramer/DAK/actions">Builds</a>
</p>

## Your AI development environment

DAK brings a native desktop workspace, terminal-based coding agent, and local web interface to Kramer OS. Work on files, run commands, review changes, connect model providers, and extend the agent with skills and MCP servers.

- **DAK Desktop:** Native Rust desktop application with a built-in terminal and code review.
- **DAK CLI:** Run `dak` from a terminal in your project.
- **DAK Web:** Run `dak serve` to use the embedded interface in a browser.
- **Models:** Choose a supported provider and connect your own account or API key.

## Install DAK

DAK is distributed as its own native Linux amd64 package, `dak-desktop`. It does not require a separate OpenCode installation.

Download `dak-desktop-linux-amd64.deb` from [DAK Releases](https://github.com/dvkramer/DAK/releases), once the first release has completed, and install it on Kramer OS or a compatible Ubuntu system:

```sh
sudo apt install ./dak-desktop-linux-amd64.deb
```

Launch **DAK** from the application menu, or run:

```sh
dak-desktop
dak --help
```

The distribution workflow is being validated; a downloadable package is not available until the first successful release.

## Configuration

DAK stores user configuration in `~/.config/dak/dak.json` (or `dak.jsonc`), project configuration in `dak.json` or `.dak/`, and managed system defaults in `/etc/dak/`. Provider credentials belong to the individual user, not the operating-system image.

## Releases and development

DAK follows stable upstream releases, applying its own identity and packaging overlay every week. The release pipeline builds the desktop app, terminal agent, and embedded web UI from source and publishes a versioned Debian package after installation and smoke checks pass.

See the [DAK distribution pipeline](https://github.com/dvkramer/DAK/tree/upstream-pipeline/dak-release) for maintainer documentation and the [first release workflow PR](https://github.com/dvkramer/DAK/pull/1) for current validation status.

## License

DAK is an independent downstream of [OpenCode](https://github.com/anomalyco/opencode) by Anomaly. The upstream MIT license and copyright notices are preserved in [LICENSE](LICENSE). DAK is not an official OpenCode distribution. Third-party model services remain independently operated.
