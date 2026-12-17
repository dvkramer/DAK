export * as ProviderPackages from "./provider-packages.js"

import { AISDKNative } from "./aisdk-native.js"
import {
  GENERATED_PROVIDER_PACKAGES,
  type AuthKind,
  type GeneratedProviderPackage,
} from "./provider-packages.generated.js"

export type { AuthKind, GeneratedProviderPackage }
export type Spec = GeneratedProviderPackage

/**
 * Legacy `@dak/ai/providers/*` paths removed from `@dak/ai` that existing user configs,
 * Copilot routes, and catalogs may still name. Each maps to its replacement generated entrypoint.
 */
export const aliases: Readonly<Record<string, string>> = {
  "@dak/ai/providers/openai-compatible-responses": "@dak/ai/providers/openai-compatible/responses",
}

/** Native `@dak/ai/providers/*` entrypoints bundled with Core and loadable by name from config. */
export const all: ReadonlySet<string> = new Set([
  ...Object.keys(GENERATED_PROVIDER_PACKAGES),
  ...Object.keys(aliases),
])

function resolveExact(specifier: string | undefined): string | undefined {
  if (specifier === undefined) return undefined
  return Object.hasOwn(aliases, specifier) ? aliases[specifier] : specifier
}

/** Generated metadata for an exact bundled `@dak/ai/providers/*` specifier (plus legacy aliases). */
export function get(specifier: string | undefined): GeneratedProviderPackage | undefined {
  const key = resolveExact(specifier)
  if (key === undefined || !Object.hasOwn(GENERATED_PROVIDER_PACKAGES, key)) return undefined
  return GENERATED_PROVIDER_PACKAGES[key]
}

/** Lazy module loader for a bundled `@dak/ai/providers/*` specifier (accepts old `@opencode-ai/ai/` scope). */
export function load(specifier: string): (() => Promise<unknown>) | undefined {
  return get(AISDKNative.packageName(specifier))?.load
}

// Explicit keyless allowlist matching pre-refactor `model-resolver.ts` behavior exactly so enabling a provider
// without a key never newly suppresses auth on media or other subpaths (e.g. `google/images`, `google/speech`).
// Every entry is still gated by derived `auth` (`api-key` | `auth-token`), so Bedrock/Vertex can never be keyless.
const KEYLESS_ALLOWLIST: ReadonlySet<string> = new Set([
  "@dak/ai/providers/anthropic",
  "@dak/ai/providers/anthropic-compatible",
  "@dak/ai/providers/baseten",
  "@dak/ai/providers/cerebras",
  "@dak/ai/providers/cloudflare-ai-gateway",
  "@dak/ai/providers/cloudflare-workers-ai",
  "@dak/ai/providers/deepinfra",
  "@dak/ai/providers/deepseek",
  "@dak/ai/providers/fireworks",
  "@dak/ai/providers/google",
  "@dak/ai/providers/google/interactions",
  "@dak/ai/providers/groq",
  "@dak/ai/providers/mistral",
  "@dak/ai/providers/openai-compatible",
  "@dak/ai/providers/openai-compatible/decisions",
  "@dak/ai/providers/openai-compatible/transcriptions",
  "@dak/ai/providers/openrouter",
  "@dak/ai/providers/togetherai",
  "@dak/ai/providers/vercel-ai-gateway",
  "@dak/ai/providers/xai",
])

/**
 * Whether an enabled provider without credentials gets `apiKey: false` (keyless host).
 * Derived `auth` guarantees only API-key/auth-token packages qualify; `openai`/`azure` allow all subpaths,
 * while other providers stay scoped to `KEYLESS_ALLOWLIST` for exact parity with pre-refactor behavior.
 */
export function usesAPIKeyAuth(specifier: string | undefined): boolean {
  const name = AISDKNative.packageName(specifier)
  if (name === undefined) return false
  const spec = get(name)
  if (!spec || (spec.auth !== "api-key" && spec.auth !== "auth-token")) return false
  if (spec.provider === "openai" || spec.provider === "azure") return true
  return KEYLESS_ALLOWLIST.has(name)
}

/** Which credential setting key receives an OAuth token for a normalized `@dak/ai` specifier. */
export function oauthTokenKey(specifier: string): "authToken" | "accessToken" | "apiKey" {
  // Preserve pre-refactor behavior for the legacy hyphenated path until a separate fix updates it.
  if (specifier === "@dak/ai/providers/google-vertex-messages") return "apiKey"
  const auth = get(specifier)?.auth
  if (auth === "auth-token") return "authToken"
  if (auth === "access-token") return "accessToken"
  return "apiKey"
}