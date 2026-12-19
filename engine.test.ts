import test from "node:test";
import assert from "node:assert/strict";
import { price, report, analyse } from "./src/engine";
import { example, models, qualities, tasks } from "./src/catalog";
import { intake, lines } from "./src/schema";
const near = (a: number, b: number) =>
  assert.ok(Math.abs(a - b) < 1e-7, `${a} != ${b}`);
test("list price uses millions", () =>
  near(price(models[0], example).base, 4320));
test("prefix below threshold does not save", () =>
  near(price(models[0], example).cache, 0));
test("cold writes and reads", () =>
  near(price(models[0], { ...example, input: 10000 }).cache, 3320));
test("batch on net cost only", () => {
  const r = price(models[0], { ...example, input: 10000 });
  near(r.batch, (10400 - 3320) * 0.1);
});
test("no unsupported batch discount", () =>
  near(
    price(
      models.find((m) => m.provider === "DeepSeek")!,
      example,
    ).batch,
    0,
  ));
test("replacement and routing never stack", () => {
  for (const model of models)
    for (const task of tasks)
      for (const quality of qualities) {
        const r = analyse({
          ...example,
          model: model.name,
          task,
          quality,
          input: 12000,
        });
        assert.ok(!r.routed || r.current.m === r.target.m);
        near(
          Object.values(r.levers).reduce((a, b) => a + b),
          r.saving,
        );
        assert.ok(r.saving >= 0 && r.options.length === 3);
      }
});
test("frontier stays unsplit", () =>
  assert.equal(analyse({ ...example, quality: qualities[2] }).route, 0));
test("commitment excluded from savings", () => {
  const r = report([example, example]);
  near(r.commit, r.optimized * 0.2);
  near(r.current - r.saving, r.optimized);
});
test("valid intake with inferred fields", () =>
  assert.ok(
    intake.safeParse({ lines: [{ ...example, inferred: ["prefix"] }] }).success,
  ));
test("reject unknown model and inference keys", () => {
  for (const extra of [
    { model: "fake" },
    { inferred: ["cost"] },
    { requests: -1 },
    { prefix: 101 },
    { input: "1" },
  ])
    assert.ok(
      !intake.safeParse({ lines: [{ ...example, inferred: [], ...extra }] })
        .success,
    );
});
test("public schema excludes private fields", () =>
  assert.ok(!lines.safeParse([{ ...example, email: "private" }]).success));
test("multiple tasks survive extraction", () =>
  assert.equal(
    intake.parse({
      lines: [
        { ...example, inferred: [] },
        { ...example, task: tasks[1], inferred: ["model"] },
      ],
    }).lines.length,
    2,
  ));
