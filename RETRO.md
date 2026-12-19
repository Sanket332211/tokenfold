# Retrospective

This is a Codex-authored engineering retrospective on the recorded build session. The ratings are provisional project assessments. Personal reflections, interviews and controlled prompt comparisons are still outstanding.

## 1. The hardest bug

The unsupported batch test failed after two new Mistral entries went into the catalog. The assertion expected zero and received 7.2. The immediate question was whether a new provider had accidentally inherited the default batch flag. The price function does default to permitting batch on most models, so that was plausible. But checking the direct DeepSeek definitions showed both entries still explicitly passed false.

The giveaway was the test setup. It called the pricing function with the sixteenth element of a shared array. Adding two records earlier in that array moved a batch-eligible Mistral model into the same position. The $7.20 result was consistent with that model. Setting its batch flag to false would have made the test pass while introducing a genuine pricing error.

The fix looked up a DeepSeek record by provider and left the production arithmetic alone. The suite passed again. This also exposed a smaller maintenance issue. Some sample defaults still depend on catalog order. Stable identifiers would make catalog refreshes safer, particularly if old reports need to survive renamed models.

## 2. A decision that changed

The original design treated every report as a server snapshot. That makes a finance handoff straightforward. A colleague opening the link later sees the prices used during the original review, and the server can return a preview image before the browser executes JavaScript. The application also has a stable report identifier for a later email request.

The available deployment changed that decision. GitHub access was available, but a persistent Node host and mail credentials were missing. A server-only build would leave the entire reporting step unusable on the available public site. The implementation therefore gained a second path. It encodes validated workload fields in a URL fragment and runs the same cost function on the receiving browser.

This choice preserves a useful calculator and a reproducible input set at a real cost. A catalog update can change a shared result. Social crawlers cannot read the fragment. The public preview explains the missing server features. After Vercel sign-in, production moved to the snapshot implementation with private Blob storage. Static sharing remains a fallback during outages.

## 3. Intake prompt and its limits

Consider the input “We handle 40k support chats a month and tag 200k tickets overnight.” A single-record extraction cannot preserve both tasks and both volumes. Combining them into 240,000 requests also invites a dangerous assumption about the percentage of calls that can wait. A single model could legitimately serve both jobs while their response lengths and delay budgets differ substantially.

The shipped instructions explicitly ask for separate records even when the model is shared. They cover shorthand quantities, monthly normalization, substitutions and inferred keys. The UI then pauses for confirmation. The schema tests show that two records survive and that an invented model fails validation. A mock server response also exercises the path from malformed output to an error.

The initial build lacked a live key. After configuration, Gemini correctly returned separate chat and classification records with volumes of 40,000 and 200,000 in a live test. The example is a design counterexample to a single-record contract. There is no observed early-model transcript to claim here. The next experiment should compare the short instruction and current prompt on a fixed set of mixed workloads, scoring line count, volume errors and missing inference flags separately. Save actual failures before revising the prompt.

## 4. AI disclosure

OpenAI Codex handled the substantial majority of this build from the supplied brief. Its work included reading the PDF, researching public rates, writing TypeScript and CSS, building the SVG illustration, setting up GitHub Actions, driving browser checks and drafting these documents. The applicant supplied the release date, confirmed there was no earlier work and authorized publication when required. The application’s optional OpenAI integration is a separate use of AI.

One concrete error was the generated import for a Latin-only DM Sans stylesheet. The installed package did not expose that path. The Vite build failed, the package directory was inspected and the import was changed to the available index stylesheet. Another generated edit broke quoting in a heading. CI exposed the broken revision before it could replace the public preview.

The checks provide evidence about arithmetic, rendering and integration contracts. They cannot establish real customer preferences, verify live provider delivery, or prove that two models produce equally useful answers. No interview quotes or earlier work history were generated. The applicant still needs to review the code and be ready to explain these decisions personally.

## 5. Provisional ratings

- **Discipline — 2/10.** Work began on December 19 after four inactive dates, leaving too few calendar days for the five-day commit requirement even with meaningful work every remaining day.
- **Code quality — 7/10.** The shared engine, typed input boundary and reproducible tests make the arithmetic reviewable, while the large editor module and remaining positional sample references deserve a cleanup.
- **Design sense — 8/10.** The interface puts an editable example and live baseline together, gives each line a consistent hierarchy and makes the optional discount visually separate from the main result.
- **Problem-solving — 7/10.** A fallback keeps the public calculator usable without hosting credentials, and regression tests caught a catalog assumption, although real email delivery remains unverified.
- **Product thinking — 5/10.** The proposal names a specific buyer, explains the timing of a purchase and models contribution after technical savings, but the absence of customer interviews leaves the most important assumptions untested.

The highest-value improvement would be watching an invoice owner try the calculator without coaching and comparing the baseline to their actual bill.
