import test from "node:test";
import assert from "node:assert/strict";
process.env.DB_PATH = ":memory:";
const { cloud } = await import("./storage.js");
function setup() {
  const blobs = new Map<string, { etag: string; data: string }>();
  const store = cloud(
    async (path) => blobs.get(path),
    async (path, data, config) => {
      assert.equal(config.access, "private");
      const current = blobs.get(path);
      if (current && !config.allowOverwrite && config.ifMatch !== current.etag)
        throw Error("Precondition failed");
      blobs.set(path, { data, etag: String(Number(current?.etag ?? 0) + 1) });
    },
  );
  return { blobs, store };
}
test("concurrent requests cannot both consume the last reservation", async () => {
  const { store } = setup();
  const reserve = () => store.reserve("daily", 2, 86400000);
  assert.equal(await reserve(), true);
  const result = await Promise.all([reserve(), reserve(), reserve()]);
  assert.equal(result.filter(Boolean).length, 1);
});
test("private lead and report use different blob keys", async () => {
  const { store, blobs } = setup();
  await store.save("abc", '{"requests":100}');
  await store.lead("abc", "demo@example.org", "{}", false);
  assert.equal(blobs.size, 2);
  assert.equal(await store.load("abc"), '{"requests":100}');
  assert.ok([...blobs.keys()].every((k) => !k.includes("@")));
});
