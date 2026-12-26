const { JSDOM } = require("jsdom");
const fs = require("fs");
const dir = "/home/claude/work/fe/";
const html = fs.readFileSync(dir + "index.html", "utf8")
  .replace(/<script[^>]*src="[^"]*"[^>]*><\/script>/g, "")
  .replace(/<link[^>]*>/g, "");
const dom = new JSDOM(html, { url: "https://example.test/", runScripts: "outside-only", pretendToBeVisual: true });
const w = dom.window;
w.localStorage.setItem("lang", "fa");
w.eval(fs.readFileSync(dir + "config.js", "utf8"));
w.APP_CONFIG.debounceMs = 5;
w.eval(fs.readFileSync(dir + "i18n.js", "utf8"));
w.eval(fs.readFileSync(dir + "i18n_v2.js", "utf8"));
const calls = [];
w0 = null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
w.scrollTo = () => {};
w.eval(`window.api = {
  counts: async () => ({ internal: 1234567, external: 72000000, total: 73234567, paying: false }),
  topics: async () => ({ books: [{ id: "11111111-1111-1111-1111-111111111111", title: "Home Book", author: "Auth" }] }),
  search: async (q, lang, off) => { window.__calls.push(["search", off]); await new Promise(r=>setTimeout(r,30));
      return { items: [{ id: "22222222-2222-2222-2222-222222222222", title: "Psychology Lib", author: "X" }], total: 1, capped: false, next_offset: null }; },
  external: async (q, lang, mode) => { window.__calls.push(["external", mode]);
      if (mode === "deep") { const e = new Error("HTTP_ERROR"); e.status = 403; throw e; }
      await new Promise(r=>setTimeout(r,80));
      return { items: [{ title: "Ext Psych", author: "Y", bot_link: "https://t.me/google_ebooksbot?start=xs_c_0", index: 0 }], total: 1 }; },
  covers: async (ids) => ({ covers: {} }),
  book: async (id) => ({ id, title: "Psychology Lib", author: "X", format: "pdf", language: "en", size: "1.3 MB", download_url: "https://t.me/c/1/2" }),
  details: async () => ({}),
};
window.__calls = [];
window.Telegram = undefined;
`);
for (const f of ["app.js", "picker.js"]) w.eval(fs.readFileSync(dir + f, "utf8"));
const $ = (id) => w.document.getElementById(id);
const out = [];
(async () => {
  await sleep(20);
  out.push("total pill: " + $("total-pill").textContent);
  out.push("home rows: " + w.document.querySelectorAll('[data-kind="lib"]').length);
  $("q").value = "psy"; $("q").dispatchEvent(new w.Event("input"));
  await sleep(10);
  $("go").click();
  await sleep(10);
  out.push("after search, lib rows: " + w.document.querySelectorAll('[data-kind="lib"]').length + " loader: " + !!w.document.querySelector(".loader"));
  await sleep(150);
  out.push("ext rows: " + w.document.querySelectorAll('[data-kind="ext"]').length);
  out.push("summary: " + (w.document.querySelector(".summary") || {}).textContent);
  out.push("calls: " + JSON.stringify(w.__calls));
  // open library detail
  w.document.querySelector('[data-kind="lib"]').click();
  await sleep(20);
  out.push("detail title: " + (w.document.querySelector(".dtitle") || {}).textContent + " | size fact present: " + w.document.body.textContent.includes("1.3 MB"));
  out.push("download btn: " + $("dl").textContent + " disabled=" + $("dl").disabled);
  // back to results
  w.document.querySelector("[data-back]").click();
  await sleep(10);
  out.push("back to results rows: " + w.document.querySelectorAll('[data-kind="lib"]').length);
  // deep locked for non-paying
  $("btn-deep").click();
  await sleep(10);
  out.push("deep locked shown: " + w.document.body.textContent.includes("اشتراک") );
  // language switch to english
  $("lang").value = "en"; $("lang").dispatchEvent(new w.Event("change"));
  out.push("en total pill: " + $("total-pill").textContent + " | dir=" + w.document.documentElement.dir);
  console.log(out.join("\n"));
  const errs = [];
  if (!out[0].includes("۷۳")) errs.push("total");
  if (!w.document.querySelector(".summary")) errs.push("summary");
  console.log(errs.length ? "FAILURES: " + errs.join(",") : "SMOKE OK");
  process.exit(0);
})().catch((e) => { console.error("ERR", e); process.exit(1); });
