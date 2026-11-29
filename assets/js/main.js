/* Home page entry point. Each demo loads the first time its section comes
   near the screen, so the page stays light. */

import { SITE } from "./config.js";
import { t, setLang, initialLang, getLang, onLangChange } from "./i18n/index.js";
import { whenNear } from "./lib/motion.js";
import { $, $$ } from "./lib/dom.js";

/* ── Download buttons ─────────────────────────────── */
const APPLE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8 1.6 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9 0 0-2.7-1-2.7-4.1zM13.9 5c.7-.9 1.2-2 1.1-3.2-1 0-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.1 1.2.1 2.3-.6 3-1.5z"/></svg>';
const mailto = subject => `mailto:${SITE.email}?subject=${encodeURIComponent(subject)}`;

function applyCTA() {
  let href, label, note, store = true;
  if (SITE.appStore) { href = SITE.appStore; label = t("cta.appstore"); note = t("cta.note.appstore"); }
  else if (SITE.testflight) { href = SITE.testflight; label = t("cta.beta"); note = t("cta.note.beta"); }
  else { href = mailto(t("mail.notify.subject")); label = t("cta.notify"); note = t("cta.note.notify"); store = false; }
  $$("[data-cta]").forEach(a => {
    a.href = href;
    if (store) { a.target = "_blank"; a.rel = "noopener"; } else a.removeAttribute("target");
    a.innerHTML = (store && a.dataset.cta !== "small" ? APPLE : "") + `<span>${label}</span>`;
  });
  $$("[data-cta-note]").forEach(p => { p.textContent = note; });
  $$("[data-android]").forEach(a => { a.href = mailto(t("mail.android.subject")); });
  const toggle = $("#lang-toggle");
  toggle.textContent = getLang() === "zh" ? "EN" : "中文";
  toggle.setAttribute("aria-label", t("lang.switch"));
}
onLangChange(applyCTA);

/* ── Switchers (the labelled buttons that drive a phone) ── */
function bindSwitcher(name, onPick) {
  const group = $(`[data-switch="${name}"]`);
  if (!group) return { set() {} };
  const set = value => $$(".switch", group).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.value === value)));
  group.addEventListener("click", e => {
    const b = e.target.closest(".switch");
    if (!b) return;
    set(b.dataset.value);
    onPick(b.dataset.value);
  });
  return { set };
}

/* ── Demos ────────────────────────────────────────── */
function lazy(selector, load) {
  const host = $(selector);
  if (host) whenNear(host, () => load(host));
}

lazy("#phone-lesson", async host => {
  const { mountLesson } = await import("./demos/lesson.js");
  const phases = bindSwitcher("phases", p => demo.goToPhase(p));
  const demo = mountLesson(host, { onPhase: p => phases.set(p) });
});

lazy("#phone-cards", async host => {
  const { mountFlashcards } = await import("./demos/flashcard.js");
  mountFlashcards(host);
});

lazy("#phone-games", async host => {
  const { mountGames } = await import("./demos/games.js");
  const demo = mountGames(host, { initial: "match" });
  bindSwitcher("games", id => demo.show(id));
});

lazy("#phone-search", async host => {
  const { mountSearch } = await import("./demos/search.js");
  const demo = mountSearch(host);
  bindSwitcher("search", mode => demo.run(mode));
  whenNear(host, () => demo.run("type"), "-20%");
});

lazy("#phone-dash", async host => {
  const { mountDashboard } = await import("./demos/dashboard.js");
  const demo = mountDashboard(host);
  bindSwitcher("dash", part => demo.spotlight(part));
});

/* Study Center tiles flip to show a sample. */
$$(".study-tiles .tile").forEach(tile => tile.addEventListener("click", () => {
  tile.setAttribute("aria-pressed", String(tile.getAttribute("aria-pressed") !== "true"));
}));

/* ── Language ─────────────────────────────────────── */
$("#lang-toggle").addEventListener("click", () => setLang(getLang() === "zh" ? "en" : "zh", { remember: true }));
setLang(initialLang());
