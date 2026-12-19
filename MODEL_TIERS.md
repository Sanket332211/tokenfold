# Task tiers

Each linked model uses the provider documentation for capability context. Numbers are product judgments, never measured benchmark scores. 1 allows a cheap trial, 2 permits typical production evaluation, 3 is the frontier shortlist. Simple bounded extraction gets a lower capability hurdle than multi-step tool use. Check exact match for labels, unsupported claims for summaries and Q&A, passing tests for code, task completion for agents and human preference for chat. Replay representative failure cases before changing providers.

## OpenAI

Astra leads on complex projects. Sol covers routine agent and code work. Terra favors writing. Luna targets focused volume.

|Model and source|Chat|Extraction|Summary|Code|Q&A|Agent|
|---|---|---|---|---|---|---|
|[GPT-6.3 Astra](https://developers.openai.com/api/docs/models)|3|3|3|3|3|3|
|[GPT-6.2 Sol](https://developers.openai.com/api/docs/models)|2|3|3|2|2|2|
|[GPT-6.1 Terra](https://developers.openai.com/api/docs/models)|2|2|2|1|2|1|
|[GPT-6 Luna](https://developers.openai.com/api/docs/models)|1|2|1|1|1|1|

## Anthropic

Fable and Opus cover long horizons. Sonnet balances latency and general reasoning. Haiku targets extraction and routing.

|Model and source|Chat|Extraction|Summary|Code|Q&A|Agent|
|---|---|---|---|---|---|---|
|[Claude Fable 5.2](https://platform.claude.com/docs/en/about-claude/pricing)|3|3|3|3|3|3|
|[Claude Opus 5.5](https://platform.claude.com/docs/en/about-claude/pricing)|3|3|3|3|3|3|
|[Claude Sonnet 5.5](https://platform.claude.com/docs/en/about-claude/pricing)|2|3|3|2|2|2|
|[Claude Haiku 5.5](https://platform.claude.com/docs/en/about-claude/pricing)|1|2|1|1|1|1|

## Google

Carbon is the provider’s complex reasoning choice. For the other models assume general competence with limited evidence for relative ordering.

|Model and source|Chat|Extraction|Summary|Code|Q&A|Agent|
|---|---|---|---|---|---|---|
|[Gemini Carbon](https://aistudio.google.com/models/carbon)|3|3|3|3|3|3|
|[Gemini Neon](https://aistudio.google.com/models/carbon)|2|3|3|2|2|2|
|[Gemini Helium](https://aistudio.google.com/models/carbon)|2|2|2|2|2|2|
|[Gemini Hydrogen](https://aistudio.google.com/models/carbon)|2|2|2|2|2|2|

## Mistral

Flash targets coding and agents. Nano favors throughput. Large serves mixed workloads. Small and 3B deserve narrow pilots before tool use.

|Model and source|Chat|Extraction|Summary|Code|Q&A|Agent|
|---|---|---|---|---|---|---|
|[Mistral 5 Flash](https://docs.mistral.ai/models)|2|2|2|2|2|2|
|[Mistral 5 Nano](https://docs.mistral.ai/models)|1|2|1|1|1|1|
|[Mistral Large 4](https://docs.mistral.ai/models)|2|2|2|2|2|2|
|[Mistral Small 4](https://docs.mistral.ai/models)|1|2|2|1|1|1|
|[Ministral 3B](https://docs.mistral.ai/models)|1|1|1|1|1|1|

## DeepSeek

Pro gets a coding premium by judgment. Flash has documented agent improvements. Only two current direct SKUs are listed. Flash covers the middle and entry slots.

|Model and source|Chat|Extraction|Summary|Code|Q&A|Agent|
|---|---|---|---|---|---|---|
|[DeepSeek V4 Pro · peak](https://api-docs.deepseek.com/updates/)|2|2|2|3|2|2|
|[DeepSeek V4.1 Flash · peak](https://api-docs.deepseek.com/updates/)|2|2|2|1|2|2|

## Together

Hosted open models span large general reasoners to Flash. Tool support establishes feasibility only. Treat the relative ordering as low confidence.

|Model and source|Chat|Extraction|Summary|Code|Q&A|Agent|
|---|---|---|---|---|---|---|
|[Kimi K3.1 Pro](https://docs.together.ai/docs/changelog)|2|2|2|2|2|2|
|[Muse Spark Open 816B](https://docs.together.ai/docs/changelog)|2|2|2|1|2|1|
|[GLM-5.3 Flash](https://docs.together.ai/docs/changelog)|1|2|2|1|1|1|
