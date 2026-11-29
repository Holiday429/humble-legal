/* Search demo — SearchView with its four input methods, WordDetailView
   with the simplified/traditional switch, and the AI deep-dive sections
   streaming in (TypewriterTextView). Each mode plays a short script; any
   tap inside the phone hands control to the visitor. */

import { createPhone } from "../lib/phone.js";
import { ICON } from "../lib/icons.js";
import { esc, timers } from "../lib/dom.js";
import { colourPinyin } from "../lib/pinyin.js";
import { speak } from "../lib/speech.js";
import { DICTIONARY, SEARCH_RESULTS } from "../data/content.js";

export function mountSearch(host) {
  const { body, setTab } = createPhone(host, { tab: "search" });
  const tm = timers();
  let auto = true;           // scripted until the visitor taps
  let streamTimer = null;

  body.addEventListener("pointerdown", e => { if (e.isTrusted) auto = false; }, true);
  const later = (ms, fn) => tm.after(ms, () => { if (auto) fn(); });
  const press = (node, ms = 220) => { node?.classList.add("press"); return new Promise(r => setTimeout(() => { node?.classList.remove("press"); r(); }, ms)); };

  /* ── Search home ─────────────────────────────────── */
  function home(query = "") {
    setTab("search");
    body.innerHTML = `
      <div class="app-screen">
        <p class="app-large-title">Search</p>
        <div class="sr-field-row">
          <div class="sr-field neu-in">${ICON.search}<span data-q></span></div>
          <button class="sr-mic" data-act="voice" aria-label="Voice input">${ICON.mic}</button>
        </div>
        <div class="sr-methods">
          <button class="sr-method" data-act="type"><span>${ICON.keyboard}</span><span>Keyboard</span></button>
          <button class="sr-method" data-act="voice"><span>${ICON.mic}</span><span>Voice</span></button>
          <button class="sr-method" data-act="camera"><span>${ICON.camera}</span><span>Camera</span></button>
          <button class="sr-method" data-act="camera"><span>${ICON.photo}</span><span>Photo</span></button>
        </div>
        <div class="sr-section app-scroll" style="top:calc(196 * var(--u))" data-list></div>
      </div>`;
    body.querySelectorAll("[data-act]").forEach(b => b.addEventListener("click", () => run(b.dataset.act, { scripted: false })));
    setQuery(query);
  }

  function setQuery(q) {
    const qEl = body.querySelector("[data-q]");
    const list = body.querySelector("[data-list]");
    if (!qEl) return;
    qEl.innerHTML = q ? `${esc(q)}<span class="caret"></span>` : `<span class="ph">Chinese, pinyin or English</span>`;
    if (q.length < 2) {
      list.innerHTML = `<p class="app-label">Recent</p><div class="sr-recent"><span>你好</span><span>谢谢</span><span>学校</span><span>朋友</span></div>`;
      return;
    }
    const rows = (SEARCH_RESULTS.xuexi || []).filter(([, py]) => py.normalize("NFD").replace(/[̀-ͯ]/g, "").startsWith(q.slice(0, 3)));
    list.innerHTML = `<p class="app-label">Results</p><div class="sr-results">${rows.map(([zh, py, en]) => `
      <button class="sr-row" data-word="${zh}"><span class="sr-row-zh">${zh}</span><span class="sr-row-text"><span class="sr-row-py">${py}</span><span class="sr-row-en">${esc(en)}</span></span></button>`).join("")}</div>`;
    list.querySelectorAll("[data-word]").forEach(b => b.addEventListener("click", () => {
      if (DICTIONARY[b.dataset.word]) detail(b.dataset.word);
    }));
  }

  /* ── Word detail ─────────────────────────────────── */
  function detail(word, { openAI = false } = {}) {
    const d = DICTIONARY[word];
    let trad = false;
    body.innerHTML = `
      <div class="app-screen enter">
        <div class="app-nav"><button class="app-nav-btn" data-act="back" aria-label="Back">${ICON.back}</button><span class="app-nav-title"></span><span style="width:calc(36 * var(--u))"></span></div>
        <div class="app-scroll" style="top:calc(48 * var(--u))" data-scroll>
          <div class="wd-head neu">
            <span class="wd-zh" data-zh>${word}</span>
            <span class="wd-py">${colourPinyin(d.py)}</span>
            <div class="wd-tools">
              <button class="ls-speak" data-act="say" aria-label="Play">${ICON.speaker}</button>
              <div class="wd-seg" role="group" aria-label="Simplified or traditional"><button class="on" data-script="s">简</button><button data-script="t">繁</button></div>
            </div>
          </div>
          <div class="wd-body">
            <p class="wd-en"><em>${esc(d.pos)}</em>${esc(d.en)}</p>
            ${d.examples.map(([zh, en]) => `<div class="wd-ex neu-in"><span class="zh">${zh}</span><span>${esc(en)}</span></div>`).join("")}
            <button class="wd-ai-cta" data-act="ai"><b>${ICON.sparkle}See examples &amp; how to use it</b><small>AI · 3 left today</small></button>
            <div data-ai style="display:grid;gap:calc(12 * var(--u))"></div>
          </div>
        </div>
      </div>`;
    const zhEl = body.querySelector("[data-zh]");
    const seg = body.querySelectorAll("[data-script]");
    const setScript = t => {
      trad = t;
      seg.forEach(b => b.classList.toggle("on", (b.dataset.script === "t") === trad));
      zhEl.style.opacity = 0;
      setTimeout(() => { zhEl.textContent = trad ? d.trad : word; zhEl.style.opacity = 1; }, 160);
    };
    seg.forEach(b => b.addEventListener("click", () => setScript(b.dataset.script === "t")));
    body.querySelector('[data-act="say"]').addEventListener("click", () => speak(word));
    body.querySelector('[data-act="back"]').addEventListener("click", () => home(""));
    const cta = body.querySelector('[data-act="ai"]');
    cta.addEventListener("click", () => streamAI(d, cta));
    return { setScript, cta, openAI };
  }

  function streamAI(d, cta) {
    const box = body.querySelector("[data-ai]");
    const scroller = body.querySelector("[data-scroll]");
    if (!box || box.dataset.started) return;
    box.dataset.started = "1";
    cta.remove();
    box.innerHTML = `<p class="wd-disclosure">${ICON.sparkle}AI-generated · may contain mistakes</p>`;
    let s = 0;
    const nextSection = () => {
      if (s >= d.ai.length || !box.isConnected) return;
      const [title, text] = d.ai[s++];
      const card = document.createElement("div");
      card.className = "wd-ai neu";
      card.innerHTML = `<h5>${esc(title)}</h5><p></p>`;
      box.appendChild(card);
      const p = card.querySelector("p");
      let i = 0;
      const chars = [...text];
      const step = () => {
        if (!p.isConnected) return;
        i += 2;
        p.innerHTML = `${esc(chars.slice(0, i).join(""))}<span class="caret"></span>`;
        scroller.scrollTop = scroller.scrollHeight;
        if (i < chars.length) streamTimer = setTimeout(step, 22);
        else { p.textContent = text; streamTimer = setTimeout(nextSection, 260); }
      };
      step();
    };
    nextSection();
  }

  /* ── Voice ───────────────────────────────────────── */
  function voice() {
    home("");
    const screen = body.firstElementChild;
    const pop = document.createElement("div");
    pop.className = "vc-pop";
    pop.innerHTML = `
      <div class="vc-wave">${Array.from({ length: 14 }, () => "<i></i>").join("")}</div>
      <p class="vc-text" data-t></p>
      <p class="vc-status" data-s>Listening…</p>
      <div class="vc-controls"><span>${ICON.refresh}</span><button class="ok" data-ok aria-label="Search">${ICON.check}</button></div>`;
    screen.appendChild(pop);
    const okBtn = pop.querySelector("[data-ok]");
    okBtn.style.cssText = "width:calc(44 * var(--u));height:calc(44 * var(--u));border-radius:50%;display:grid;place-items:center;background:var(--coffee);color:var(--on-coffee)";
    okBtn.querySelector("svg").style.cssText = "width:calc(18 * var(--u));height:calc(18 * var(--u))";
    okBtn.addEventListener("click", () => detail("谢谢"));
    const say = [..."谢谢"];
    say.forEach((_, i) => tm.after(1100 + i * 380, () => { const t = pop.querySelector("[data-t]"); if (t) t.textContent = say.slice(0, i + 1).join(""); }));
    tm.after(1100 + say.length * 380 + 300, () => { const s = pop.querySelector("[data-s]"); if (s) s.textContent = "Tap ✓ to search"; });
    later(1100 + say.length * 380 + 1100, async () => { await press(okBtn); detail("谢谢"); });
  }

  /* ── Camera ──────────────────────────────────────── */
  function camera() {
    home("");
    setTab(null);
    const cam = document.createElement("div");
    cam.className = "cm";
    cam.innerHTML = `
      <div class="cm-view" data-view>
        <div class="cm-board"><h6>今日菜单</h6><p class="cm-line"><span>牛肉面</span><span>18元</span></p><p class="cm-line"><span>饺子</span><span>15元</span></p><p class="cm-line"><span>豆浆</span><span>4元</span></p></div>
        <div class="cm-frame"><i></i><i></i><i></i><i></i></div>
        <div class="cm-scan"></div>
        <p class="cm-hint">Align Chinese text in the frame</p>
      </div>
      <div class="cm-bottom"><button class="cm-shutter" data-shoot aria-label="Take photo"></button></div>`;
    body.firstElementChild.appendChild(cam);
    const view = cam.querySelector("[data-view]");
    const shutter = cam.querySelector("[data-shoot]");
    let shot = false;
    const shoot = async () => {
      if (shot) return; shot = true;
      await press(shutter, 140);
      view.insertAdjacentHTML("beforeend", '<span class="cm-flash"></span><p class="cm-status" data-status>Recognizing…</p>');
      cam.querySelector(".cm-scan")?.remove();
      tm.after(900, () => {
        view.querySelector("[data-status]")?.remove();
        view.insertAdjacentHTML("beforeend", `
          <div class="cm-chips"><p>Tap a word to search</p>
            <div class="cm-chip-row">${["今日", "菜单", "牛肉面", "饺子", "豆浆", "18元"].map(w => `<button class="cm-chip" data-w="${w}">${w}</button>`).join("")}</div>
          </div>`);
        view.querySelectorAll("[data-w]").forEach(c => c.addEventListener("click", () => {
          if (DICTIONARY[c.dataset.w]) { setTab("search"); detail(c.dataset.w); }
        }));
        later(1300, async () => { const c = view.querySelector('[data-w="饺子"]'); await press(c); setTab("search"); detail("饺子"); });
      });
    };
    shutter.addEventListener("click", shoot);
    later(1300, shoot);
  }

  /* ── Scripts ─────────────────────────────────────── */
  function run(mode, { scripted = true } = {}) {
    tm.clear(); clearTimeout(streamTimer);
    auto = scripted;
    setTab("search");
    if (mode === "type") {
      home("");
      const q = "xuexi";
      [...q].forEach((_, i) => tm.after(500 + i * 160, () => setQuery(q.slice(0, i + 1))));
      later(500 + q.length * 160 + 800, async () => {
        const row = body.querySelector('[data-word="学习"]');
        await press(row);
        const d = detail("学习");
        later(1500, () => d.setScript(true));
        later(3000, () => d.setScript(false));
      });
    } else if (mode === "voice") {
      voice();
    } else if (mode === "camera") {
      camera();
    } else if (mode === "ai") {
      const d = detail("学习");
      later(900, async () => { await press(d.cta); streamAI(DICTIONARY["学习"], d.cta); });
    }
  }

  return { run, destroy() { tm.clear(); clearTimeout(streamTimer); } };
}
