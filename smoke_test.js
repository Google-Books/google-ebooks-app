const { JSDOM } = require("jsdom");
const fs = require("fs");
const dir = process.argv[2];
const html = fs.readFileSync(dir + "/index.html", "utf8").replace(/<script[^>]*src="[^"]*"[^>]*><\/script>/g, "").replace(/<link[^>]*>/g, "");
const dom = new JSDOM(html, { url: "https://example.test/", runScripts: "outside-only", pretendToBeVisual: true });
const w = dom.window;
w.scrollTo = () => {};
w.localStorage.setItem("lang", "fa");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const load = (f) => w.eval(fs.readFileSync(dir + "/" + f, "utf8"));
const OWNER = process.env.OWNER === "1";
load("config.js"); w.APP_CONFIG.debounceMs = 5; w.APP_CONFIG.botUsername = "@Google_ebooksbot";
load("i18n.js"); load("i18n_v2.js"); load("i18n_v3.js");
w.eval(`window.__opened = []; window.__calls = [];
window.api = {
  counts: async () => ({ internal: 1, external: 72000000, total: 72000001, paying: false, deep_allowed: ${OWNER} }),
  topics: async () => ({ books: [{ id: "x", title: "Shelf", author: "A" }] }),
  search: async (q, lang, off, mode) => { window.__calls.push(["search", mode || "normal"]);
      return { items: [{ id: "22222222-2222-2222-2222-222222222222", title: "Psy Lib", author: "X" }], total: 1, capped: false, next_offset: null }; },
  external: async (q, lang, mode) => { window.__calls.push(["external", mode]); return { items: [{ title: "Ext", author: "Y", bot_link: "https://t.me/b?start=xs_c_0" }], total: 1 }; },
  covers: async () => ({ covers: {} }),
  book: async (id) => ({ id, title: "Psy Lib", author: "X", format: "pdf", language: "fa", size: "1.3 MB", download_url: "https://t.me/c/1/2" }),
};
window.Telegram = undefined;`);
load("app.js"); load("picker.js");
const $ = (id) => w.document.getElementById(id);
const out = []; const check = (n, c, d) => out.push((c ? "PASS " : "FAIL ") + n + (c ? "" : " -> " + d));
(async () => {
  await sleep(20);
  check("home: nothing shown below search bar", w.document.getElementById("view").innerHTML === "", w.document.getElementById("view").innerHTML.slice(0, 80));
  check("total label is 'تعداد کتاب ها:'", $("total-pill").textContent.includes("تعداد کتاب ها:"), $("total-pill").textContent);
  check("no bottom navigation in the DOM", !w.document.querySelector(".bnav"));
  check("no banner container in the DOM", !$("float-ad"));
  // six normal searches → support card appears on the 6th
  const typed = ["alpha", "bravo", "charlie", "delta", "echo"];
  for (const q of typed) { $("q").value = q; $("q").dispatchEvent(new w.Event("input")); await sleep(5); $("go").click(); await sleep(5); }
  check("after 5 searches: no support card", $("support-card").hidden === true, "shown early");
  $("q").value = "foxtrot"; $("q").dispatchEvent(new w.Event("input")); await sleep(5); $("go").click(); await sleep(5);
  check("6th search: support card shown", $("support-card").hidden === false);
  check("support message is short and states free/unlimited", $("support-msg").textContent.includes("رایگان و نامحدود"), $("support-msg").textContent);
  check("support button text", $("support-go").textContent === "حمایت از پروژه", $("support-go").textContent);
  $("support-x").click();
  check("× hides the support card", $("support-card").hidden === true);
  // results: no no-results block, internal first
  const html1 = $("view").innerHTML;
  check("results: internal rows appear before external rows", html1.indexOf('data-kind="lib"') !== -1 && html1.indexOf('data-kind="lib"') < html1.indexOf('data-kind="ext"'), html1.slice(0, 200));
  check("results: deep chip hidden for non-owner, shown for owner", $("actions").hidden === !OWNER, "hidden=" + $("actions").hidden);
  let opened = null; w.open = (u) => { opened = u; };
  $("support-go").click(); await sleep(5);
  check("support button opens the bot's donate deep link (same as the bot button)", opened === "https://t.me/Google_ebooksbot?start=donate", opened);
  // open a book → detail mode hides topbar
  w.document.querySelector('[data-kind="lib"]').click();
  await sleep(20);
  check("detail: body has detail-mode (top search bar hidden)", w.document.body.classList.contains("detail-mode"));
  check("detail: shows size, type, language and blue download", w.document.body.textContent.includes("1.3 MB") && $("dl") && $("dl").textContent === "دانلود کتاب");
  // back → results
  w.document.querySelector("[data-back]").click();
  await sleep(10);
  check("back: detail-mode removed", !w.document.body.classList.contains("detail-mode"));
  // deep chip
  check("deep chip visibility matches owner flag", ($("actions").hidden === !OWNER) || (!OWNER && $("actions").hidden), "actions hidden=" + $("actions").hidden);
  if (OWNER) {
    $("btn-deep").click(); await sleep(20);
    check("owner: deep search runs with deep mode for lib and external", w.__calls.some(c => c[0] === "search" && c[1] === "deep") && w.__calls.some(c => c[0] === "external" && c[1] === "deep"), JSON.stringify(w.__calls.slice(-4)));
  }
  // home: clear query → nothing under search
  $("nav-home") ? null : null;
  $("clear").click(); await sleep(5);
  check("clear: home view empty again", $("view").innerHTML === "");
  console.log(out.join("\n"));
  const fails = out.filter((x) => x.startsWith("FAIL")).length;
  console.log(fails ? `FAILURES: ${fails}` : "SMOKE OK");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error("ERR", e); process.exit(1); });
