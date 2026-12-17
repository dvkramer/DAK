import path from "node:path"
import { DAK_CHANNEL } from "./version"

export function databasePath(data: string) {
  const filename =
    process.env.DAK_DB ??
    (["latest", "dev", "beta", "next", "prod"].includes(DAK_CHANNEL) ||
    process.env.DAK_DISABLE_CHANNEL_DB === "1" ||
    process.env.DAK_DISABLE_CHANNEL_DB === "true"
      ? "opencode.db"
      : `opencode-${DAK_CHANNEL.replace(/[^a-zA-Z0-9._-]/g, "-")}.db`)
  return filename === ":memory:" ? filename : path.resolve(data, filename)
}
