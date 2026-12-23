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
- **Models:** Start with DAK Free (no API key after accepting its data notice), or connect your own supported provider, account or API key.

## Install DAK

DAK is distributed as its own native Linux amd64 package, `dak-desktop`. It does not require a separate OpenCode installation.

Download the [latest Linux installer](https://github.com/dvkramer/DAK/releases/latest/download/dak-desktop-linux-amd64.deb) and install it on Kramer OS or a compatible amd64 Ubuntu-based system:

```sh
sudo apt install ./dak-desktop-linux-amd64.deb
```

Launch **DAK** from the application menu, or run:

```sh
dak-desktop
dak --help
```

The package installs a signed, narrowly pinned DAK APT source and an unattended-upgrades rule. New validated upstream releases arrive through your distribution's normal APT update mechanism. You can also run:

```sh
sudo apt update && sudo apt upgrade dak-desktop
```

## DAK Free

Open the provider connection picker and enable **DAK Free**. No Gemini API key is shipped with the app. DAK's managed gateway uses Google's unpaid Gemini API and requires first-use consent. Initial access is for eligible adult developers in the US. Prompts, code, and tool context pass through DAK's gateway to Google and may be used to improve Google's products or reviewed by humans. Do not send personal, sensitive, or confidential information. Read [Gemini API terms](https://ai.google.dev/gemini-api/terms).

Set model preference and reasoning effort independently. The router tries free Gemini candidates at or below your preferred quality tier, falling back on quota or availability errors. Reasoning is mapped to each model's supported efforts. Completed responses show their actual model and elapsed time. Shared free quotas are limited; connect your own supported provider for independent capacity.

CLI users can enable the same service:

```sh
dak auth login dak-free
dak run "Explain this project"
dak run --model 'dak-free/dak-free#t2-medium' "Explain this project"
```

The [gateway documentation](dak-proxy/README.md) records the routing methodology and operational limits.

## Configuration

DAK stores user configuration in `~/.config/dak/dak.json` (or `dak.jsonc`), project configuration in `dak.json` or `.dak/`, and managed system defaults in `/etc/dak/`. Provider credentials belong to the individual user, not the operating-system image.

## Releases and development

DAK checks for stable upstream releases monthly and applies its own identity and packaging overlay. The release pipeline builds the desktop app, terminal agent, and embedded web UI from source and publishes a versioned Debian package after installation and smoke checks pass.

See the [DAK distribution pipeline](dak-release) for maintainer documentation and [GitHub Actions](https://github.com/dvkramer/DAK/actions) for status.

## License

DAK is an independent downstream of [OpenCode](https://github.com/anomalyco/opencode) by Anomaly. The upstream MIT license and copyright notices are preserved in [LICENSE](LICENSE). DAK is not an official OpenCode distribution. Third-party model services remain independently operated.

