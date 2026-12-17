// #region docs
import { ai } from "@dak/ai"
import { openai } from "@dak/ai/providers"
// #endregion
import { AI } from "@dak/ai"

export async function main(fetch?: typeof globalThis.fetch) {
  const client = fetch ? AI.make({ fetch }) : ai
  {
    const ai = client
    // #region text
    const model = openai().model("gpt-4.1-mini")

    const answer = await ai.text({ model, prompt: "Name the largest planet in one word." })
    // #endregion
    return answer
  }
}

export async function docsExample() {
  // #region docs
  const model = openai().model("gpt-4.1-mini")

  const answer = await ai.text({
    model,
    prompt: "Name the largest planet in one word.",
  })
  console.log(answer)
  // #endregion
}

if (import.meta.main) console.log(await main())