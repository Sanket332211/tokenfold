import test from "node:test";
import assert from "node:assert/strict";
import { example } from "./src/catalog";
import { prompt } from "./src/schema";
test("server contracts with isolated SQLite and mock provider responses", async (t) => {
  Object.assign(process.env, {
    PORT: "0",
    DB_PATH: ":memory:",
    TRUST_PROXY: "1",
    OPENAI_API_KEY: "fake",
    GEMINI_API_KEY: "",
    RESEND_API_KEY: "fake",
    MAIL_FROM: "test@example.org",
    PUBLIC_URL: "https://example.org",
  });
  const { server } = await import("./local");
  t.after(() => {
    server.close();
  });
  const address = server.address();
  if (!address || typeof address === "string") throw Error("Expected TCP");
  const base = "http://127.0.0.1:" + address.port + "/api/";
  const request = global.fetch;
  const post = (path: string, body: unknown, ip = "127.0.0.1") =>
    request(base + path, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Forwarded-For": ip },
      body: JSON.stringify(body),
    });
  let message = "",
    calls = 0,
    output = "{}";
  t.mock.method(global, "fetch", async (url: string, init: RequestInit) => {
    if (url.includes("resend.com")) {
      message = String(init.body);
      return Response.json({ id: "mock" });
    }
    calls++;
    if (url.includes("generativelanguage.googleapis.com")) {
      assert.equal(
        new Headers(init.headers).get("x-goog-api-key"),
        "mock-gemini",
      );
      assert.equal(
        JSON.parse(String(init.body)).generationConfig.responseMimeType,
        "application/json",
      );
      return Response.json({
        candidates: [
          { finishReason: "STOP", content: { parts: [{ text: output }] } },
        ],
      });
    }
    return Response.json({
      output: [{ type: "message", content: [{ text: output }] }],
    });
  });
  await t.test(
    "private contact stays out of report and mail links to id",
    async () => {
      const { id } = await (await post("reports", [example])).json();
      const result = await post("lead", {
        id,
        email: "person@example.org",
        company: "secretcorp",
        intent: "save",
      });
      assert.equal((await result.json()).sent, true);
      assert.ok(message.includes("https://example.org/r/" + id));
      const shared = await (await request(base + "reports/" + id)).text();
      assert.ok(shared.includes(example.model));
      const card = await request(base.replace("/api/", "/card/") + id + ".png");
      assert.equal(card.headers.get("content-type"), "image/png");
      assert.ok(
        (await card.arrayBuffer()).byteLength > 10000,
        "card should contain visible typography",
      );
      assert.doesNotMatch(shared, /secretcorp|person@example/);
    },
  );
  await t.test(
    "reject invalid AI shape, accept explicit inference",
    async () => {
      const body = { text: "40k chats per month" };
      assert.equal((await post("intake", body)).status, 502);
      output = JSON.stringify({ lines: [{ ...example, inferred: ["input"] }] });
      assert.equal((await post("intake", body)).status, 200);
    },
  );
  await t.test("hourly IP and input limits precede provider", async () => {
    for (let i = 0; i < 4; i++)
      assert.equal(
        (await post("intake", { text: "x".repeat(1201) })).status,
        400,
      );
    assert.equal((await post("intake", { text: "test workload" })).status, 429);
    assert.equal(calls, 2);
  });
  await t.test(
    "Gemini validates responses and shares the daily budget",
    async () => {
      process.env.GEMINI_API_KEY = "mock-gemini";
      const body = { text: "40k chats per month" };
      assert.equal((await post("intake", body, "192.0.2.1")).status, 200);
      const valid = output;
      output = "{}";
      assert.equal((await post("intake", body, "192.0.2.1")).status, 502);
      output = valid;
    },
  );
  await t.test("daily budget stops even rotating IPs", async () => {
    assert.ok(Buffer.byteLength(prompt) + 4800 < 20000);
    for (let i = 4; i < 90; i++)
      assert.equal(
        (await post("intake", { text: "test workload" }, "192.0.2." + i))
          .status,
        200,
      );
    assert.equal(
      (await post("intake", { text: "test workload" }, "192.0.2.99")).status,
      429,
    );
    assert.equal(calls, 90);
  });
});
