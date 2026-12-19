import {
  find,
  models,
  qualities,
  tasks,
  type Model,
  type Line,
} from "./catalog.js";
export function price(m: Model, l: Line) {
  const base = (l.requests * (l.input * m.input + l.output * m.output)) / 1e6;
  const prefix = Math.floor((l.input * l.prefix) / 100);
  // Estimate one cold write per ten requests. Never credit a negative saving.
  const writes = Math.ceil(l.requests / 10);
  const cache =
    m.hit === null || prefix < 4096
      ? 0
      : Math.max(
          0,
          (((m.input - m.hit) * (l.requests - writes) -
            (m.write - m.input) * writes) *
            prefix) /
            1e6,
        );
  const batch = m.batch ? ((base - cache) * l.batch) / 200 : 0;
  return {
    m,
    base,
    cache,
    batch,
    total: base - cache - batch,
    tier: Number(m.grades[tasks.indexOf(l.task)]),
  };
}
export function analyse(l: Line) {
  const current = price(find(l.model), l);
  const all = models.map((m) => price(m, l)).sort((a, b) => a.total - b.total);
  const candidates = all.filter((o) => o.tier > qualities.indexOf(l.quality));
  const best = candidates[0];
  // Don't force a more expensive migration. Surface a quality gap separately.
  const pick = best.total < current.total ? best : current;
  const easy = all[0];
  const share =
    l.quality === qualities[2] ||
    !["Chat", "RAG / Q&A", "Summarisation"].includes(l.task)
      ? 0
      : 0.3;
  const route = Math.max(0, (current.total - easy.total) * share);
  const routed =
    route > 0 &&
    current.total - route < pick.total &&
    current.tier > qualities.indexOf(l.quality);
  const target = routed ? current : pick;
  const levers = {
    Switch: current.base - target.base,
    Cache: target.cache,
    Batch: target.batch,
    Routing: routed ? route : 0,
  };
  const optimized = target.total - levers.Routing;
  return {
    l,
    current,
    target,
    options: candidates.slice(0, 3),
    easy,
    route,
    routed,
    levers,
    optimized,
    saving: current.base - optimized,
    gap: target.tier <= qualities.indexOf(l.quality),
  };
}
export function report(lines: Line[]) {
  const rows = lines.map(analyse);
  const current = rows.reduce((s, r) => s + r.current.base, 0);
  const optimized = rows.reduce((s, r) => s + r.optimized, 0);
  return {
    rows,
    current,
    optimized,
    saving: current - optimized,
    commit: optimized * 0.2,
  };
}
export type Report = ReturnType<typeof report>;
