import "@fontsource-variable/dm-sans/index.css";
import "./style.css";
import {
  createIcons,
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  Plus,
  Copy,
  Trash2,
  Layers,
  SlidersHorizontal,
  Sparkles,
  LockKeyhole,
  ChartNoAxesColumn,
  RefreshCcw,
  Share2,
  Mail,
  Check,
  CircleHelp,
} from "lucide";
import {
  models,
  example,
  find,
  sample,
  tasks,
  qualities,
  tiers,
  type Line,
} from "./catalog";
import { report, type Report } from "./engine";
const $ = <T extends HTMLElement = HTMLElement>(s: string) =>
  document.querySelector<T>(s)!;
const main = $("#app"),
  dialog = $<HTMLDialogElement>("dialog");
const icons = () =>
  createIcons({
    icons: {
      ArrowUpRight,
      ArrowRight,
      ArrowLeft,
      Plus,
      Copy,
      Trash2,
      Layers,
      SlidersHorizontal,
      Sparkles,
      LockKeyhole,
      ChartNoAxesColumn,
      RefreshCcw,
      Share2,
      Mail,
      Check,
      CircleHelp,
    },
  });
const icon = (n: string) => '<i data-lucide="' + n + '"></i>';
const usd = (n: number) =>
  n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  });
const staticSite = location.hostname.endsWith("github.io");
const root = new URL("./", document.baseURI).href;
const source = "https://github.com/Sanket332211/tokenfold/blob/main/";
let lines: Line[] = [{ ...example }],
  marks: string[][] = [],
  review = false,
  description = "";
const save = () => {
  try {
    localStorage.setItem(
      "tf2",
      JSON.stringify({ lines, marks, review, description }),
    );
  } catch {
    /* Private browsing */
  }
};
const modal = (html: string) => {
  $("dialog section").innerHTML = html;
  dialog.showModal();
  icons();
};
$(".close").onclick = () => dialog.close();
$("#how").onclick = () =>
  modal(
    `<h2>How it works</h2><h3>1. Add one line per task</h3><p>Use monthly totals and average billed tokens per request. Start with a sample or enter your own numbers.</p><h3>2. Check the assumptions</h3><p>We compare list prices against task-specific quality tiers, then apply caching and batch rates. A 30% easy-request route competes with a full switch.</p><h3>3. Test before switching</h3><p>Replay a representative prompt set and check errors, latency and tool calls. The report is an estimate, not a quality guarantee.</p><a href="${source}MODEL_TIERS.md">Read the tier methodology ↗</a>`,
  );
$("#sources").onclick = () =>
  modal(
    `<h2>Pricing data</h2><p>USD per million tokens · 19 Dec 2026</p><a href="${source}PRICING_SOURCES.md">Official sources & assumptions ↗</a><table><tr><th>Model</th><th>Input</th><th>Output</th><th>Hit</th></tr>${models.map((m) => `<tr><td>${m.name}</td><td>${m.input}</td><td>${m.output}</td><td>${m.hit ?? "—"}</td></tr>`).join("")}</table>`,
  );
$("#faq").onclick = () =>
  modal(
    "<h2>FAQ & privacy</h2><h3>Is my data stored?</h3><p>Drafts stay in this browser. Anyone with a report link can see workload details. The hosted server stores generated reports and saves contact details separately. Static mode encodes inputs in the link. AI mode sends the description to Google Gemini or OpenAI when enabled. Never include secrets.</p><h3>How accurate is this?</h3><p>List-price estimates exclude existing discounts, tools, retries and taxes. Actual cache hits and token counts vary.</p><h3>Do I need a login?</h3>No.<h3>Can I mix providers?</h3>Yes, add up to eight workloads.<h3>Is a commitment required?</h3>No. The 20% scenario is optional.",
  );
$("#sample").onclick = () => {
  location.href = root + "#sample";
};
async function api(path: string, body?: unknown) {
  if (staticSite)
    throw Error("Server features are unavailable on this static preview.");
  const r = await fetch(
    "/api/" + path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {},
  );
  const result = await r.json().catch(() => null);
  if (!r.ok || !result) throw Error(result?.error || "Service unavailable.");
  return result;
}
const options = (values: readonly string[], selected: string) =>
  values
    .map((v) => `<option ${v === selected ? "selected" : ""}>${v}</option>`)
    .join("");
const providers = [...new Set(models.map((m) => m.provider))];
function row(l: Line, i: number) {
  const m = find(l.model);
  const label = (k: string, t: string, field: string) =>
    `<label>${t} ${marks[i]?.includes(k) ? "<small>Inferred</small>" : ""}${field}</label>`;
  const select = (k: string, t: string, a: readonly string[], v: string) =>
    label(k, t, `<select name="${k}">${options(a, v)}</select>`);
  const num = (k: "input" | "output" | "requests", t: string, max: number) =>
    label(
      k,
      t,
      `<input name="${k}" type="number" required min="1" max="${max}" value="${l[k] || ""}">`,
    );
  const slider = (k: "batch" | "prefix", t: string) =>
    label(
      k,
      t,
      `<output>${l[k]}%</output><input name="${k}" type="range" value="${l[k]}" style="--val:${l[k]}%">`,
    );
  return `<section class="card line" data-index="${i}"><div class="row"><span class="number">${String(i + 1).padStart(2, "0")}</span><h2 class="title">Workload ${i + 1}</h2><button type="button" data-action="copy" aria-label="Duplicate workload ${i + 1}" title="Duplicate" ${lines.length === 8 ? "disabled" : ""}>${icon("copy")}</button><button type="button" data-action="remove" aria-label="Remove workload ${i + 1}" title="Remove" ${lines.length === 1 ? "disabled" : ""}>${icon("trash-2")}</button></div>
<div class="grid">${select("provider", "Provider", providers, m.provider)}${select(
    "model",
    "Model",
    models.filter((x) => x.provider === m.provider).map((x) => x.name),
    l.model,
  )}</div>
<div class="grid three">${num("requests", "Requests / month", 1e9)}${num("input", "Input tokens / req", 100000)}${num("output", "Output tokens / req", 8192)}</div>
<div class="grid">${select("task", "Task type", tasks, l.task)}${select("quality", "Quality requirement", qualities, l.quality)}</div>
<div class="grid sliders">${slider("prefix", "Repeated prefix")}${slider("batch", "Can wait 24 hours")}</div></section>`;
}
function estimate() {
  const panel = $("#estimate");
  if (review || !$<HTMLFormElement>("#work").checkValidity()) {
    panel.innerHTML =
      "<h2 class=title>Monthly estimate</h2><p>" +
      (review
        ? "Review inferred values, then confirm to see prices."
        : "Complete all fields to update the estimate.") +
      "</p>";
    return;
  }
  let a = 0,
    b = 0;
  for (const l of lines) {
    const m = find(l.model);
    a += (m.input * l.input * l.requests) / 1e6;
    b += (m.output * l.output * l.requests) / 1e6;
  }
  panel.innerHTML = `<div class="row">${icon("chart-no-axes-column")}<h2 class="title">Current spend</h2><small class="live">Live</small></div><div class="big">${usd(a + b)} <span>/ mo</span></div>
<div class="bar"><div style="width:${(100 * a) / (a + b)}%"></div></div>
<p class="row"><i class="dot"></i>Input tokens <b>${usd(a)}</b></p><p class="row"><i class="dot output"></i>Output tokens <b>${usd(b)}</b></p>
<div class="annual row">Annual spend <b>${usd((a + b) * 12)}</b></div>`;
  icons();
}
function editor(ai = false, message = "") {
  main.innerHTML = `<div class="hero"><div><strong class="eyebrow"><i></i> LLM COST OPTIMIZER</strong><h1>Find your <em>AI savings.</em></h1><p>Compare models, caching and batch pricing across six providers.</p></div><img fetchpriority="high" src="./chips.svg" alt=""></div>
<div class="layout"><div><div class="tabs"><button id="manual" class="${!ai ? "active" : ""}">${icon("sliders-horizontal")} Manual entry</button><button id="ai" class="${ai ? "active" : ""}">${icon("sparkles")} Describe with AI</button><button id="reset">${icon("refresh-ccw")} Reset</button></div>
<p id="notice" role="status"></p>
${ai ? `<section class="card"><h2>Describe your workload</h2>${staticSite ? "<p>AI intake requires the server edition. Use manual entry on this preview.</p>" : ""}<p>Use rough numbers. Leave out customer data and secrets.</p><textarea aria-label="Workload description" maxlength="1200" placeholder="We run 40k support chats a month on GPT-6.2 Sol and tag 200k tickets overnight…"></textarea><button class="primary" id="extract" ${staticSite ? "disabled" : ""}>Extract workloads ${icon("sparkles")}</button></section>` : ""}
<form id="work">${lines.map(row).join("")}<button type="button" class="add" ${lines.length === 8 ? "disabled" : ""}>${icon("plus")} Add workload</button></form></div>
<aside><div class="card"><div id="estimate" aria-live="polite"></div><button class="primary" form="work">${review ? "Confirm estimates" : "Calculate savings"} ${icon("arrow-right")}</button><div class="muted">${icon("lock-keyhole")} No signup required</div></div>
<button class="data">${icon("circle-help")} Pricing checked Dec 19, 2026</button></aside></div>`;
  $("#notice").textContent = message;
  $(".data").onclick = () => $("#sources").click();
  $("#manual").onclick = () => editor();
  $("#ai").onclick = () => {
    editor(true);
    $("textarea").focus();
  };
  $("#reset").onclick = () => {
    modal(
      '<h2>Reset workloads?</h2><p>This replaces your draft with the starting example.</p><button class="primary">Reset draft</button>',
    );
    $("dialog .primary").onclick = () => {
      lines = [{ ...example }];
      marks = [];
      review = false;
      description = "";
      save();
      dialog.close();
      editor();
    };
  };
  if (ai) {
    const ta = $<HTMLTextAreaElement>("textarea");
    ta.value = description;
    ta.oninput = () => {
      description = ta.value;
      save();
    };
    $("#extract").onclick = async () => {
      const button = $<HTMLButtonElement>("#extract");
      button.disabled = true;
      button.textContent = "Reading…";
      try {
        const { intake } = await import("./schema");
        const data = intake.parse(await api("intake", { text: description }));
        if (!button.isConnected) return;
        marks = data.lines.map((x) => x.inferred);
        lines = data.lines.map((x) => {
          const { inferred, ...l } = x;
          void inferred;
          return l;
        });
        review = true;
        save();
        editor(
          false,
          "Review the extracted fields. Inferred values are marked below.",
        );
      } catch (e) {
        if (button.isConnected)
          editor(
            false,
            (e as Error).message +
              " Use manual entry below. Your draft is unchanged.",
          );
      }
    };
  }
  const form = $<HTMLFormElement>("#work");
  form.oninput = (e) => {
    const f = e.target as HTMLInputElement,
      i = Number(f.closest("section")?.dataset.index);
    const l = lines[i],
      k = f.name;
    if (k === "provider") {
      l.model = models.find((m) => m.provider === f.value)!.name;
      marks[i] = marks[i]?.filter((s) => s !== "model") || [];
      save();
      editor(ai);
      return;
    }
    Object.assign(l, {
      [k]: f.tagName === "SELECT" ? f.value : Number(f.value),
    });
    marks[i] = marks[i]?.filter((s) => s !== k) || [];
    f.parentElement?.querySelector("small")?.remove();
    if (f.type === "range") {
      f.style.setProperty("--val", f.value + "%");
      f.parentElement!.querySelector("output")!.textContent = f.value + "%";
    }
    save();
    estimate();
  };
  form.onclick = (e) => {
    const btn = (e.target as HTMLElement).closest("button");
    if (!btn) return;
    const i = Number(btn.closest("section")?.dataset.index);
    if (btn.dataset.action === "remove") {
      lines.splice(i, 1);
      marks.splice(i, 1);
    } else if (lines.length < 8) {
      lines.push({ ...(lines[i] || example) });
      marks[lines.length - 1] = marks[i] || [];
    }
    save();
    editor(ai);
    if (btn.dataset.action !== "remove")
      $(".line:last-of-type").scrollIntoView({ block: "center" });
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (review) {
      review = false;
      save();
      editor();
      return;
    }
    const snapshot = structuredClone(lines);
    const btn = $<HTMLButtonElement>("aside .primary");
    btn.disabled = true;
    try {
      const { id } = await api("reports", snapshot);
      location.href = "/r/" + id;
    } catch {
      location.hash = encodeURIComponent(JSON.stringify(snapshot));
    }
  };
  estimate();
  if (review) icons();
}
function results(r: Report & { mailEnabled?: boolean }, id?: string) {
  const high = r.saving > 1000,
    low = r.saving < 50;
  const parts = (["Switch", "Cache", "Batch", "Routing"] as const).map((k) => ({
    k,
    value: r.rows.reduce((s, x) => s + x.levers[k], 0),
  }));
  main.innerHTML = `<div class="row tools"><a href="${root}">${icon("arrow-left")} Calculator</a><button class="outline" id="share">${icon("share-2")} Copy link</button></div>
<h1>${location.hash === "#sample" ? "Sample report" : "Your savings report"}</h1>
<p>USD estimates · Anyone with the link can see these workloads.</p>
<section class="card grid three totals"><div>Current / month<h2>${usd(r.current)}</h2></div><div>Optimized / month<h2>${usd(r.optimized)}</h2></div><div>Annual savings<h2>${usd(12 * r.saving)}</h2></div></section>
<div class="layout"><div><section class="card"><h2>Where you save</h2><p>${usd(r.saving)} per month before commitments</p>
${parts.map(({ k, value }) => `<div class="row chart">${k}<div><span style="width:${Math.min(100, Math.max(0, (100 * value) / (r.saving || 1)))}%"></span></div><b>${usd(value)}</b></div>`).join("")}
<details><summary>How the numbers stack</summary><p>Compare full plans. On the selected model, apply cache reads to repeated prefixes of 4,096+ tokens (one cold write per ten), then batch the flexible share at half price where supported. A switch can raise list costs if discounts compensate.</p><p>For mixed chat, summaries and Q&A we test routing 30% to the cheapest model as an easy subset. This minority split leaves most requests untouched. Validate it with a replay before rollout. Routing replaces a full switch and includes the difference in discounts. Frontier workloads stay unsplit.</p></details></section>
${r.rows
  .map(
    (
      {
        l,
        current,
        target,
        options,
        easy,
        route,
        routed,
        optimized,
        saving,
        gap,
      },
      i,
    ) => `<section class="card"><div class="row"><span class="number">0${i + 1}</span><h3>${l.task}</h3></div><p>${l.requests.toLocaleString("en-US")} requests · ${l.input} in / ${l.output} out · ${l.prefix}% repeated · ${l.batch}% flexible</p><b>${l.model} (${usd(current.base)}) → ${routed ? "30% to " + easy.m.name : target.m.name} (${usd(optimized)})</b><p>${gap ? "Your current tier is below the requested floor. Meeting it costs more, so no switch is credited." : routed ? "A small easy subset beats migrating the whole task." : target.m.name === l.model ? "No qualifying switch beats this model after discounts." : "This is the lowest estimated bill meeting your task tier."} <strong>Save ${usd(saving)}/mo.</strong></p>
<details><summary>Compare three models</summary><p>${l.quality} · Estimated after caching and batch</p><table><tr><th>Model</th><th>Tier</th><th>Monthly</th></tr>${options.map((o) => `<tr><td>${o.m.name}<br><span>${o.m.provider !== current.m.provider ? "New provider integration" : o.m.name === l.model ? "No migration" : "Retest prompts"} · ${o.m.batch ? "Batch available" : "No batch credit"}</span></td><td>${tiers[o.tier - 1]}</td><td>${usd(o.total)}</td></tr>`).join("")}</table><p>Routing alternative vs staying after discounts: ${usd(route)}/mo. Verify quality on real examples.</p></details></section>`,
  )
  .join("")}</div>
<aside><section class="card"><h2>${low ? "Already efficient" : high ? "Talk to Meterline" : "Save this report"}</h2><p>${low ? "Under $50 in monthly savings. A migration may cost more than it saves." : `A 20% Meterline commitment could save another ${usd(r.commit)}/month on the remaining bill. This is an illustrative discount.`}</p>
${id ? `<form id="lead">${r.mailEnabled ? "" : "<p>Email delivery is off. Copy the link to keep your report. Contact details are optional and stored privately.</p>"}<label>Email<input name="email" type="email" maxlength="254" required></label><details><summary>Optional details</summary><label>Company<input name="company" maxlength="80"></label><label>Role<input name="role" maxlength="60"></label><label>Monthly LLM spend<select name="band">${options(["", "Under $50", "$50–1k", "$1k–10k", "$10k+"], "")}</select></label></details>${high || low ? `<label><input type="checkbox" name="intent" value="${low ? "alerts" : "call"}"> ${low ? "Tell me when prices drop" : "Request a call with Meterline"}</label>` : ""}<button class="primary">${r.mailEnabled ? icon("mail") + " Email my report" : "Save contact details"}</button><p role="status"></p></form>` : `<p>${staticSite ? "Static preview. Email and call requests require the server edition." : "This preview is link-only. Calculate from the editor for email options."}</p><button class="primary" id="copy">Save report link</button>`}
</section><button class="data">View pricing data ↗</button></aside></div>`;
  $(".data").onclick = () => $("#sources").click();
  $("#share").onclick = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      $("#share").textContent = "Copied!";
    } catch {
      window.prompt("Copy your link", location.href);
    }
  };
  if (!id) $("#copy").onclick = () => $("#share").click();
  else
    $<HTMLFormElement>("#lead").onsubmit = async (e) => {
      e.preventDefault();
      const form = e.target as HTMLFormElement,
        status = $("#lead p");
      status.textContent = "Saving…";
      try {
        const result = await api("lead", {
          id,
          intent: "save",
          ...Object.fromEntries(new FormData(form)),
        });
        status.textContent = result.sent
          ? "Report sent. Check your inbox."
          : "Details saved. Email unavailable, please copy the link.";
      } catch (e) {
        status.textContent = (e as Error).message;
      }
    };
  icons();
  window.scrollTo(0, 0);
}
async function start() {
  const id = location.pathname.match(/^\/r\/([a-f0-9-]+)$/)?.[1];
  try {
    if (location.hash === "#sample") return results(report(sample));
    if (location.hash) {
      const schema = await import("./schema");
      return results(
        report(
          schema.lines.parse(
            JSON.parse(decodeURIComponent(location.hash.slice(1))),
          ),
        ),
      );
    }
    if (id) return results(await api("reports/" + id), id);
  } catch {
    main.innerHTML =
      '<h2>Report unavailable</h2><a href="./">Open calculator</a>';
    return;
  }
  try {
    const data = JSON.parse(localStorage.getItem("tf2") || "null");
    if (data) {
      lines = (await import("./schema")).lines.parse(data.lines);
      marks = data.marks;
      review = data.review;
      description = data.description;
    }
  } catch {
    /* Invalid draft */
  }
  editor();
}
window.onhashchange = start;
start();
