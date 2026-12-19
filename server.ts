import express from "express";
import { store } from "./storage.js";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { Resvg } from "@resvg/resvg-js";
import { z } from "zod";
import { lines, intake, prompt } from "./src/schema.js";
import { report, type Report } from "./src/engine.js";
const env = process.env,
  port = Number(env.PORT || 3000);
const origin = new URL(
  env.PUBLIC_URL ||
    env.RENDER_EXTERNAL_URL ||
    (env.VERCEL_PROJECT_PRODUCTION_URL
      ? "https://" + env.VERCEL_PROJECT_PRODUCTION_URL
      : "") ||
    "http://localhost:" + port,
).origin;
const app = express();
export default app;
const { reserve } = store;
if (env.VERCEL === "1") app.set("trust proxy", 1);
if (env.TRUST_PROXY === "1") app.set("trust proxy", 1);
app.use(express.json({ limit: "12kb" }));
app.use("/api", async (req, res, next) => {
  if (req.method === "POST" && !req.is("application/json"))
    return res.sendStatus(415);
  if (
    !(await reserve(
      req.ip +
        ":" +
        (req.path === "/intake"
          ? "ai"
          : req.path === "/lead"
            ? "lead"
            : "report"),
      req.path === "/lead" ? 4 : req.path === "/intake" ? 6 : 80,
      3600000,
    ))
  )
    return res
      .status(429)
      .json({ error: "Hourly limit reached. Try again later." });
  next();
});
app.post("/api/intake", async (req, res) => {
  const parsed = z
    .strictObject({ text: z.string().trim().min(5).max(1200) })
    .safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ error: "Use 5–1,200 characters." });
  if (!env.GEMINI_API_KEY && !env.OPENAI_API_KEY)
    return res.status(503).json({ error: "AI intake is offline." });
  if (!(await reserve("ai:daily", 90, 86400000)))
    return res.status(429).json({ error: "The daily AI budget is used up." });
  try {
    if (env.GEMINI_API_KEY) {
      const response = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent",
        {
          method: "POST",
          headers: {
            "x-goog-api-key": env.GEMINI_API_KEY,
            "Content-Type": "application/json",
          },
          signal: AbortSignal.timeout(12000),
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: prompt }] },
            contents: [{ role: "user", parts: [{ text: parsed.data.text }] }],
            generationConfig: {
              maxOutputTokens: 1800,
              responseMimeType: "application/json",
            },
          }),
        },
      );
      if (!response.ok)
        return res.status(502).json({
          error:
            response.status === 429
              ? "Gemini quota reached."
              : "Gemini could not process this request.",
        });
      const candidate = (await response.json()).candidates?.[0];
      if (candidate?.finishReason !== "STOP") throw Error();
      const answer = candidate.content.parts
        .filter((part: { thought?: boolean }) => !part.thought)
        .map((part: { text: string }) => part.text)
        .join("");
      return res.json(intake.parse(JSON.parse(answer)));
    }
    const result = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + env.OPENAI_API_KEY,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        model: "gpt-6-luna",
        instructions: prompt,
        input: parsed.data.text,
        store: false,
        max_output_tokens: 1800,
        text: { format: { type: "json_object" } },
      }),
    });
    if (!result.ok) throw Error();
    const json = await result.json();
    const message = json.output.find(
      (item: { type: string }) => item.type === "message",
    );
    res.json(intake.parse(JSON.parse(message.content[0].text)));
  } catch {
    res
      .status(502)
      .json({ error: "AI timed out or returned an invalid workload." });
  }
});
async function load(id: string): Promise<Report | undefined> {
  if (!z.uuid().safeParse(id).success) return;
  const value = await store.load(id);
  return value ? JSON.parse(value) : undefined;
}
app.post("/api/reports", async (req, res) => {
  const data = lines.safeParse(req.body);
  if (!data.success) return res.sendStatus(400);
  const id = randomUUID();
  await store.save(id, JSON.stringify(report(data.data)));
  res.json({ id });
});
app.get("/api/reports/:id", async (req, res) => {
  const data = await load(req.params.id);
  if (data)
    res.json({
      ...data,
      mailEnabled: Boolean(env.RESEND_API_KEY && env.MAIL_FROM),
    });
  else res.sendStatus(404);
});
const lead = z.strictObject({
  id: z.uuid(),
  email: z.email().max(254),
  company: z.string().max(80).optional(),
  role: z.string().max(60).optional(),
  band: z.string().max(32).optional(),
  intent: z.enum(["save", "call", "alerts"]),
});
app.post("/api/lead", async (req, res) => {
  const parsed = lead.safeParse(req.body);
  if (!parsed.success || !(await load(parsed.data.id)))
    return res.sendStatus(400);
  const { id, email, ...rest } = parsed.data;
  await store.lead(id, email, JSON.stringify(rest), false);
  try {
    if (
      !env.RESEND_API_KEY ||
      !env.MAIL_FROM ||
      !(await reserve("mail:" + email.toLowerCase(), 3, 86400000))
    )
      throw Error();
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + env.RESEND_API_KEY,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        from: env.MAIL_FROM,
        to: [email],
        subject: "Your Tokenfold savings report",
        text:
          "Open your public report: " +
          origin +
          "/r/" +
          id +
          "\nAnyone with this link can see your workload estimates.",
      }),
    });
    if (!response.ok) throw Error();
    await store.lead(id, email, JSON.stringify(rest), true);
    res.json({ sent: true });
  } catch {
    res.json({ sent: false });
  }
});
app.get("/card/:id.png", async (req, res) => {
  const data = await load(req.params.id);
  if (!data) return res.sendStatus(404);
  const value = Math.round(data.saving * 12).toLocaleString("en-US");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
    <rect width="1200" height="630" fill="#22221f"/>
    <g fill="#ff6829" transform="translate(75 64) scale(1.8)"><path d="M1 10 18 1l17 9-17 9zM1 18l6-3 11 6 11-6 6 3-17 9zM1 26l6-3 11 6 11-6 6 3-17 9z"/></g>
    <g font-family="DM Sans" fill="white">
    <text x="160" y="113" font-size="50">Tokenfold</text>
    <text x="1120" y="109" text-anchor="end" font-size="32" fill="#cccac4">by Meterline</text>
    <text x="76" y="268" font-size="38">Potential annual LLM savings</text>
    <text x="70" y="420" font-size="${Math.min(145, Math.floor(1640 / (value.length + 1)))}" fill="#ff8855">$${value}</text>
    <path d="M80 489H1120" stroke="#575753" stroke-width="2"/>
    <text x="80" y="560" font-size="30">Compare models, caching, batch pricing and routing</text>
    </g></svg>`;
  res.type("png").send(
    new Resvg(svg, {
      font: {
        loadSystemFonts: false,
        defaultFontFamily: "DM Sans",
        fontFiles: ["fonts/DMSans.ttf"],
      },
    })
      .render()
      .asPng(),
  );
});
app.get("/r/:id", async (req, res) => {
  const data = await load(req.params.id);
  if (!data) return res.sendStatus(404);
  res.send(
    readFileSync("dist/index.html", "utf8").replace(
      "<head>",
      `<head><base href="/"><meta name="robots" content="noindex"><meta property="og:title" content="Save $${(data.saving * 12).toFixed(0)} a year | Tokenfold"><meta property="og:image" content="${origin}/card/${req.params.id}.png"><meta property="og:url" content="${origin}/r/${req.params.id}"><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${origin}/card/${req.params.id}.png">`,
    ),
  );
});
app.use(express.static("dist"));
app.use(
  (
    _error: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    void _next;
    res.status(503).json({ error: "Service unavailable. Try again later." });
  },
);
