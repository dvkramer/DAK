import { Option, Schema } from "effect"

declare const DAK_VERSION: string
declare const DAK_CHANNEL: string
declare const DAK_ARTIFACT: string
declare const DAK_RELEASE_HIGHLIGHTS: string

const version = typeof DAK_VERSION === "string" ? DAK_VERSION : "local"
const channel = typeof DAK_CHANNEL === "string" ? DAK_CHANNEL : "local"
const artifact = typeof DAK_ARTIFACT === "string" ? DAK_ARTIFACT : "cli"
// Stable release builds embed the release notes' Highlights; every other build has none.
const highlights =
  typeof DAK_RELEASE_HIGHLIGHTS === "string"
    ? Option.getOrElse(
        Schema.decodeUnknownOption(
          Schema.fromJsonString(Schema.Array(Schema.Struct({ title: Schema.String, body: Schema.String }))),
        )(DAK_RELEASE_HIGHLIGHTS),
        () => [],
      )
    : []

export {
  version as DAK_VERSION,
  channel as DAK_CHANNEL,
  artifact as DAK_ARTIFACT,
  highlights as DAK_HIGHLIGHTS,
}
export const DAK_LOCAL = channel === "local"
