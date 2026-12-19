import express from "express";
import Database from "better-sqlite3";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { Resvg } from "@resvg/resvg-js";
import { z } from "zod";
import { lines, intake, prompt } from "./src/schema";
import { report, type Report } from "./src/engine";
const env = process.env,
  port = Number(env.PORT || 3000);
const origin = new URL(
  env.PUBLIC_URL || env.RENDER_EXTERNAL_URL || "http://localhost:" + port,
).origin;
const app = express(),
  db = new Database(env.DB_PATH || "tokenfold.sqlite");
db.pragma("journal_mode = WAL");
db.exec(`CREATE TABLE IF NOT EXISTS reports(id TEXT PRIMARY KEY,data TEXT);
CREATE TABLE IF NOT EXISTS leads(id TEXT,email TEXT,data TEXT,sent INTEGER DEFAULT 0,PRIMARY KEY(id,email));
CREATE TABLE IF NOT EXISTS limits(key TEXT PRIMARY KEY,count INTEGER,expires INTEGER);`);
const reserve = db.transaction((key: string, max: number, period: number) => {
  const now = Date.now();
  db.prepare("DELETE FROM limits WHERE expires<=?").run(now);
  const row = db
    .prepare(
      "INSERT INTO limits VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count",
    )
    .get(key, (Math.floor(now / period) + 1) * period) as { count: number };
  return row.count <= max;
});
if (env.TRUST_PROXY === "1") app.set("trust proxy", 1);
app.use(express.json({ limit: "12kb" }));
app.use("/api", (req, res, next) => {
  if (req.method === "POST" && !req.is("application/json"))
    return res.sendStatus(415);
  if (
    !reserve(
      req.ip +
        ":" +
        (req.path === "/intake"
          ? "ai"
          : req.path === "/lead"
            ? "lead"
            : "report"),
      req.path === "/lead" ? 4 : req.path === "/intake" ? 6 : 80,
      3600000,
    )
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
  if (!reserve("ai:daily", 90, 86400000))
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
        return res
          .status(502)
          .json({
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
function load(id: string): Report | undefined {
  const row = db.prepare("SELECT data FROM reports WHERE id=?").get(id) as
    { data: string } | undefined;
  return row && JSON.parse(row.data);
}
app.post("/api/reports", (req, res) => {
  const data = lines.safeParse(req.body);
  if (!data.success) return res.sendStatus(400);
  const id = randomUUID();
  db.prepare("INSERT INTO reports VALUES(?,?)").run(
    id,
    JSON.stringify(report(data.data)),
  );
  res.json({ id });
});
app.get("/api/reports/:id", (req, res) => {
  const data = load(req.params.id);
  if (data) res.json(data);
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
  if (!parsed.success || !load(parsed.data.id)) return res.sendStatus(400);
  const { id, email, ...rest } = parsed.data;
  db.prepare(
    "INSERT INTO leads(id,email,data) VALUES(?,?,?) ON CONFLICT(id,email) DO UPDATE SET data=excluded.data,sent=0",
  ).run(id, email, JSON.stringify(rest));
  try {
    if (
      !env.RESEND_API_KEY ||
      !env.MAIL_FROM ||
      !reserve("mail:" + email.toLowerCase(), 3, 86400000)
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
    db.prepare("UPDATE leads SET sent=1 WHERE id=? AND email=?").run(id, email);
    res.json({ sent: true });
  } catch {
    res.json({ sent: false });
  }
});
app.get("/card/:id.png", (req, res) => {
  const data = load(req.params.id);
  if (!data) return res.sendStatus(404);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#092d2c"/><g font-family="Arial" fill="white"><text x="80" y="115" font-size="46">Tokenfold   /   Meterline</text><text x="80" y="350" font-size="88" fill="#79f2c4">$${Math.round(data.saving * 12).toLocaleString("en-US")}</text><text x="80" y="450" font-size="50">potential annual LLM savings</text></g></svg>`;
  res.type("png").send(
    new Resvg(svg, {
      font: {
        fontFiles: [
          "node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2",
        ],
      },
    })
      .render()
      .asPng(),
  );
});
app.get("/r/:id", (req, res) => {
  const data = load(req.params.id);
  if (!data) return res.sendStatus(404);
  res.send(
    readFileSync("dist/index.html", "utf8").replace(
      "<head>",
      `<head><base href="/"><meta name="robots" content="noindex"><meta property="og:title" content="Save $${(data.saving * 12).toFixed(0)} a year | Tokenfold"><meta property="og:image" content="${origin}/card/${req.params.id}.png"><meta property="og:url" content="${origin}/r/${req.params.id}"><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${origin}/card/${req.params.id}.png">`,
    ),
  );
});
app.use(express.static("dist"));
export const server = app.listen(port, () =>
  console.log("Tokenfold running on " + origin),
);
