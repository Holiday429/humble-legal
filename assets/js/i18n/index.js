/* Page language. Elements opt in with:
     data-i18n="key"        → textContent
     data-i18n-html="key"   → innerHTML (for copy with links or markup)
   The phone demos stay in English: that is the app learners use. */

import en from "./en.js";
import zh from "./zh.js";

const DICTS = { en, zh };
const listeners = new Set();
let lang = "en";

export const getLang = () => lang;
export const t = key => DICTS[lang][key] ?? en[key] ?? key;
export const onLangChange = fn => listeners.add(fn);

function store(v) { try { localStorage.setItem("humble-lang", v); } catch (_) { /* private mode */ } }
function recall() { try { return localStorage.getItem("humble-lang"); } catch (_) { return null; } }

export function initialLang() {
  const q = new URLSearchParams(location.search).get("lang");
  const pick = q || recall() || ((navigator.language || "").toLowerCase().startsWith("zh") ? "zh" : "en");
  return pick === "zh" ? "zh" : "en";
}

export function setLang(next, { remember = false } = {}) {
  lang = next === "zh" ? "zh" : "en";
  if (remember) store(lang);
  document.documentElement.lang = lang === "zh" ? "zh-Hans" : "en";
  document.title = t("meta.title");
  document.querySelectorAll("[data-i18n]").forEach(n => { n.textContent = t(n.dataset.i18n); });
  document.querySelectorAll("[data-i18n-html]").forEach(n => { n.innerHTML = t(n.dataset.i18nHtml); });
  listeners.forEach(fn => fn(lang));
}
