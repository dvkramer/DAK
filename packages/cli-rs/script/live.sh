#!/bin/sh
# Runs opencode-native against the elected opencode background service, as the root `dev:live` does for the
# TypeScript TUI: the dev storage channel, the service's URL, and its private password.
#
# Usage: script/live.sh [opencode-native arguments...]
set -eu

rs=$(cd "$(dirname "$0")/.." && pwd)
server=$(opencode service status)
DAK_PASSWORD=$(opencode service get password)
DAK_TUI_CHANNEL=dev
export DAK_PASSWORD DAK_TUI_CHANNEL
# Builds from the workspace so cargo reads .cargo/config.toml, then runs in the caller's directory.
(cd "$rs" && cargo build --quiet --bin opencode-native)
exec "$rs/target/debug/opencode-native" "$@" --server "$server"
