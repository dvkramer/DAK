import { define } from "@opencode/plugin/effect/plugin"
import type { Credential } from "@opencode/schema/credential"
import type { Form } from "@opencode/schema/form"
import { Integration } from "@opencode/schema/integration"
import { Model } from "@opencode/schema/model"
import { Money } from "@opencode/schema/money"
import { Effect } from "effect"

export const DAK_FREE_ID = "dak-free"
export const DAK_FREE_CONSENT = "2026-12-20"
export const DAK_FREE_METHOD = "dak-free-consent-v1"

const efforts = ["minimal", "low", "medium", "high", "xhigh"] as const
const tiers = [0, 1, 2, 3, 4] as const
const defaultTier = 4
const defaultEffort = "medium"

function routeHeaders(tier: number, effort: (typeof efforts)[number]) {
  return {
    "X-DAK-Free-Tier": String(tier),
    "X-DAK-Free-Effort": effort,
  }
}

function variantID(tier: number, effort: (typeof efforts)[number]) {
  return Model.VariantID.make(`t${tier}-${effort}`)
}

export const DAK_FREE_TITLE_VARIANT = variantID(0, "minimal")

export function hasDakFreeConsent(credential: Credential.Value | undefined) {
  return (
    credential?.type === "external" &&
    credential.methodID === DAK_FREE_METHOD &&
    credential.metadata?.consent === DAK_FREE_CONSENT
  )
}

export const dakFreeDataNotice: Form.Fields = [
  {
    type: "string",
    key: "consent",
    required: true,
    title: "Enable DAK Free?",
    description:
      "For developers age 18+ in the US. DAK sends your prompts, code it reads, and tool context " +
      "through Vercel to Google's unpaid Gemini API. Google uses inputs and outputs to improve its " +
      "services and may have human reviewers read them. Keep personal, sensitive, and confidential " +
      "information out of DAK Free. Terms: https://ai.google.dev/gemini-api/terms",
    options: [{ value: DAK_FREE_CONSENT, label: "I accept and enable DAK Free" }],
    custom: false,
  },
]

export const DakFreePlugin = define({
  id: "dak.provider.free",
  effect: Effect.fn(function* (ctx) {
    yield* ctx.integration.transform((editor) => {
      editor.update(DAK_FREE_ID, (integration) => {
        integration.name = "DAK Free"
      })
      editor.method.update({
        integrationID: DAK_FREE_ID,
        method: {
          id: DAK_FREE_METHOD,
          type: "external",
          label: "Enable DAK Free (no API key)",
          form: dakFreeDataNotice,
        },
      })
    })

    yield* ctx.provider.transform((editor) => {
      editor.update(DAK_FREE_ID, (provider) => {
        provider.name = "DAK Free"
        provider.activation = "auto"
        provider.integrationID = Integration.ID.make(DAK_FREE_ID)
        provider.package = "@opencode/ai/providers/openai-compatible"
        provider.settings = { baseURL: "https://dak-free.vercel.app/v1", provider: DAK_FREE_ID }
        provider.headers = { "X-DAK-Free-Consent": DAK_FREE_CONSENT }
      })
      editor.models.update(DAK_FREE_ID, DAK_FREE_ID, (model) => {
        model.name = "DAK Free"
        model.capabilities = { tools: true, input: ["text"], output: ["text"], temperature: false }
        model.limit = { context: 65_536, output: 32_768 }
        const zero = Money.USDPerMillionTokens.zero
        model.cost = [{ input: zero, output: zero, cache: { read: zero, write: zero } }]
        model.headers = routeHeaders(defaultTier, defaultEffort)
        model.variants = tiers.flatMap((tier) =>
          efforts.map((effort) => ({ id: variantID(tier, effort), headers: routeHeaders(tier, effort) })),
        )
        model.experimental = { defaultVariant: variantID(defaultTier, defaultEffort) }
      })
    })
  }),
})
