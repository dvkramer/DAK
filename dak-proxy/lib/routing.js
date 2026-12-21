// Descending capability. The README records comparable benchmark results.
export const MODELS = [
  {id:"gemini-helium", label:"Gemini Helium", tier:4, min:"minimal", max:"xhigh"},
  {id:"gemini-4-hydrogen", label:"Gemini Hydrogen", tier:3, min:"low", max:"xhigh"},
  {id:"gemini-3.8-flash", label:"Gemini 3.8 Flash", tier:2, min:"low", max:"high"},
  {id:"gemini-3.6-flash", label:"Gemini 3.6 Flash", tier:2, min:"minimal", max:"high"},
  {id:"gemini-3.5-flash-lite", label:"Gemini 3.5 Flash-Lite", tier:1, min:"minimal", max:"high"},
  {id:"gemini-3.1-flash-lite", label:"Gemini 3.1 Flash-Lite", tier:0, min:"minimal", max:"high"},
];
export const EFFORTS = ["minimal", "low", "medium", "high", "xhigh"];
export const DEFAULT_TIER = 4;
export const DEFAULT_EFFORT = "medium";

export function candidates(tier) {
  return MODELS.filter(model => model.tier <= tier);
}

export function preferences(headers, bodyEffort) {
  const tier = headers.get("x-dak-free-tier");
  const effort = headers.get("x-dak-free-effort") ?? bodyEffort ?? DEFAULT_EFFORT;
  if (tier !== null && !/^[0-4]$/.test(tier)) throw new Error("tier");
  if (!EFFORTS.includes(effort)) throw new Error("effort");
  return {tier: tier === null ? DEFAULT_TIER : Number(tier), effort};
}

export function effortFor(model, effort) {
  const rank = EFFORTS.indexOf(effort);
  return EFFORTS[Math.max(EFFORTS.indexOf(model.min), Math.min(EFFORTS.indexOf(model.max), rank))];
}

export function routingMetadata(ready) {
  return {
    ready,
    defaultTier: DEFAULT_TIER,
    defaultEffort: DEFAULT_EFFORT,
    efforts: EFFORTS,
    ranking: {publisher:"Artificial Analysis", updated:"2026-12-20"},
    models: ready ? MODELS : [],
    tiers: ready ? Array.from({length:DEFAULT_TIER + 1}, (_, tier) => ({
      tier,
      preferredModel: candidates(tier)[0]?.id ?? null,
      fallbackModels: candidates(tier).slice(1).map(m => m.id),
    })) : [],
  };
}
