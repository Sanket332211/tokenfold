import { writeFileSync } from "node:fs";
import { models } from "./src/catalog";
import { prompt } from "./src/schema";
const refs: Record<string, [string, string, string]> = {
  OpenAI: [
    "https://developers.openai.com/api/docs/pricing",
    "https://developers.openai.com/api/docs/models",
    "Astra leads on complex projects. Sol covers routine agent and code work. Terra favors writing. Luna targets focused volume.",
  ],
  Anthropic: [
    "https://platform.claude.com/docs/en/about-claude/pricing",
    "https://platform.claude.com/docs/en/about-claude/pricing",
    "Fable and Opus cover long horizons. Sonnet balances latency and general reasoning. Haiku targets extraction and routing.",
  ],
  Google: [
    "https://aistudio.google.com/docs/pricing",
    "https://aistudio.google.com/models/carbon",
    "Carbon is the provider’s complex reasoning choice. For the other models assume general competence with limited evidence for relative ordering.",
  ],
  Mistral: [
    "https://docs.mistral.ai/inference/pricing",
    "https://docs.mistral.ai/models",
    "Flash targets coding and agents. Nano favors throughput. Large serves mixed workloads. Small and 3B deserve narrow pilots before tool use.",
  ],
  DeepSeek: [
    "https://api-docs.deepseek.com/quick_start/pricing/",
    "https://api-docs.deepseek.com/updates/",
    "Pro gets a coding premium by judgment. Flash has documented agent improvements. Only two current direct SKUs are listed. Flash covers the middle and entry slots.",
  ],
  Together: [
    "https://www.together.ai/pricing",
    "https://docs.together.ai/docs/changelog",
    "Hosted open models span large general reasoners to Flash. Tool support establishes feasibility only. Treat the relative ordering as low confidence.",
  ],
};
let prices =
  "# Price ledger\n\nUSD per million text tokens. Ordinary short-context paid tiers. Write is the modeled cold prefix rate. Where there is no separate write fee modeled, use standard input. A dash means no credit.\n";
let grades =
  "# Task tiers\n\nEach linked model uses the provider documentation for capability context. Numbers are product judgments, never measured benchmark scores. 1 allows a cheap trial, 2 permits typical production evaluation, 3 is the frontier shortlist. Simple bounded extraction gets a lower capability hurdle than multi-step tool use. Check exact match for labels, unsupported claims for summaries and Q&A, passing tests for code, task completion for agents and human preference for chat. Replay representative failure cases before changing providers.\n";
for (const [provider, [url, evidence, note]] of Object.entries(refs)) {
  prices += "\n## " + provider + "\n\n";
  grades +=
    "\n## " +
    provider +
    "\n\n" +
    note +
    "\n\n|Model and source|Chat|Extraction|Summary|Code|Q&A|Agent|\n|---|---|---|---|---|---|---|\n";
  for (const m of models.filter((m) => m.provider === provider)) {
    prices += `- ${m.name}: input $${m.input} / output $${m.output} per 1M tokens — ${url} — checked 2026-12-19\n  - Prompt caching: write $${m.write} / read ${m.hit === null ? "—" : "$" + m.hit} per 1M tokens — ${url} — checked 2026-12-19\n`;
    grades += `|[${m.name}](${evidence})|${m.grades.split("").join("|")}|\n`;
  }
}
prices +=
  "\n## Assumptions\n\nOpenAI uses short rates and 30-minute writes. Anthropic uses five-minute writes. Google uses implicit caching at December prices. DeepSeek uses weekday peak only, which can overstate mixed bills. Together and DeepSeek get no batch credit pending SKU confirmation. Remaining providers get 50% off flexible net traffic per the pricing links above and [Mistral batch](https://docs.mistral.ai/inference/batch-processing), checked 2026-12-19. Concurrent discounts assume eligibility. Check the chosen endpoint before purchase.\n\nThe uniform 4,096-token repetition gate and one cold write per ten are scenario assumptions. Actual thresholds, alignment, eviction and TTL differ. Assume identical token counts across tokenizers. Meterline’s 20% is fictional and applies to the remaining bill. All rates should be refreshed before quoting.\n";
writeFileSync("PRICING_SOURCES.md", prices);
writeFileSync("MODEL_TIERS.md", grades);
writeFileSync(
  "PROMPTS.md",
  "# Intake contract\n\nGemini generateContent uses systemInstruction and contents. OpenAI uses instructions and input. Both receive this exact instructions string, including the generated schema. The input field is the user description verbatim. JSON object mode plus strict local validation rejects malformed numbers and unlisted names. No tools or follow-up.\n\n```text\n" +
    prompt +
    "\n```\n\n## Design and failures\n\n“40k support chats and 200k nightly tags per month” needs two records. A single-line contract loses the task split. Explicit monthly units, separate jobs and inferred keys make the review editable. A guessed model can dominate the bill, so confirm before calculating. The inferred list is self-reported and can miss guesses. The local tests exercise fixtures, not a paid prompt experiment. Invalid output, timeout or exhausted quota leaves the draft intact.\n",
);
