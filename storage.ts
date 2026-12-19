import Database from "better-sqlite3";
import { get, put } from "@vercel/blob";
import { createHash } from "node:crypto";
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
function sqlite() {
  const db = new Database(process.env.DB_PATH || "tokenfold.sqlite");
  db.pragma("journal_mode = WAL");
  db.exec(`CREATE TABLE IF NOT EXISTS reports(id TEXT PRIMARY KEY,data TEXT);
CREATE TABLE IF NOT EXISTS leads(id TEXT,email TEXT,data TEXT,sent INTEGER DEFAULT 0,PRIMARY KEY(id,email));
CREATE TABLE IF NOT EXISTS limits(key TEXT PRIMARY KEY,count INTEGER,expires INTEGER);`);
  return {
    reserve: db.transaction((key: string, max: number, period: number) => {
      const now = Date.now();
      db.prepare("DELETE FROM limits WHERE expires<=?").run(now);
      const row = db
        .prepare(
          "INSERT INTO limits VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count",
        )
        .get(key, (Math.floor(now / period) + 1) * period) as { count: number };
      return row.count <= max;
    }),
    async load(id: string) {
      return (
        db.prepare("SELECT data FROM reports WHERE id=?").get(id) as
          { data: string } | undefined
      )?.data;
    },
    async save(id: string, data: string) {
      db.prepare("INSERT INTO reports VALUES(?,?)").run(id, data);
    },
    async lead(id: string, email: string, data: string, sent: boolean) {
      db.prepare(
        "INSERT INTO leads(id,email,data,sent) VALUES(?,?,?,?) ON CONFLICT(id,email) DO UPDATE SET data=excluded.data,sent=excluded.sent",
      ).run(id, email, data, Number(sent));
    },
  };
}
const options = {
  access: "private" as const,
  addRandomSuffix: false,
  contentType: "application/json",
};
async function read(path: string) {
  const result = await get(path, { access: "private", useCache: false });
  if (!result) return;
  if (result.statusCode !== 200) throw Error("Storage unavailable");
  return {
    data: await new Response(result.stream).text(),
    etag: result.blob.etag,
  };
}
type Writer = (
  path: string,
  body: string,
  config: typeof options & { ifMatch?: string; allowOverwrite?: boolean },
) => Promise<unknown>;
export function cloud(fetchBlob = read, writeBlob: Writer = put) {
  return {
    async reserve(key: string, max: number, period: number) {
      const path = "limits/" + digest(key) + ".json";
      const bucket = Math.floor(Date.now() / period);
      for (let attempt = 0; attempt < 4; attempt++) {
        const existing = await fetchBlob(path);
        const prev = existing ? JSON.parse(existing.data) : undefined;
        if (prev && prev.bucket > bucket) return false;
        const count = prev?.bucket === bucket ? prev.count + 1 : 1;
        if (count > max) return false;
        try {
          await writeBlob(path, JSON.stringify({ bucket, count }), {
            ...options,
            ...(existing
              ? { ifMatch: existing.etag }
              : { allowOverwrite: false }),
          });
          return true;
        } catch (error) {
          if (
            attempt === 3 ||
            !(error instanceof Error) ||
            !/precondition|already exists/i.test(error.message + error.name)
          )
            throw error;
        }
      }
      return false;
    },
    async load(id: string) {
      return (await fetchBlob("reports/" + id + ".json"))?.data;
    },
    async save(id: string, data: string) {
      await writeBlob("reports/" + id + ".json", data, options);
    },
    async lead(id: string, email: string, data: string, sent: boolean) {
      await writeBlob(
        "leads/" + id + "/" + digest(email) + ".json",
        JSON.stringify({ id, email, ...JSON.parse(data), sent }),
        { ...options, allowOverwrite: true },
      );
    },
  };
}
export const store =
  process.env.VERCEL === "1" || process.env.BLOB_READ_WRITE_TOKEN
    ? cloud()
    : sqlite();
