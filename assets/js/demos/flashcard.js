/* Flashcard demo — the swipe deck from SwipeStudyView.
   Numbers from the Swift code: swipe threshold 120 pt (or a flick faster
   than 500 pt/s), rotation 0.10° per point dragged, the card shrinks to
   no less than 0.95 while dragged, the next card comes in from 0.92, and
   flipping uses AppAnimation.emphasis (spring 0.6 / 0.7). */

import { createPhone, pointSize } from "../lib/phone.js";
import { ICON } from "../lib/icons.js";
import { esc, timers } from "../lib/dom.js";
import { markTone } from "../lib/pinyin.js";
import { speak } from "../lib/speech.js";
import { DECK } from "../data/content.js";

const THRESHOLD = 120;
const ROTATION = 0.10;

function front(w) {
  return `<div class="fc-cols">${[...w.zh].map((c, i) => `
    <span class="fc-col"><span class="fc-col-py">${markTone(...w.py[i])}</span><span class="fc-col-zh">${c}</span></span>`).join("")}</div>`;
}
function back(w) {
  return `
    <div class="fc-back-head"><span class="fc-back-zh">${w.zh}</span><span class="fc-back-py">${w.py.map(p => markTone(...p)).join(" ")}</span></div>
    <p class="fc-back-en"><em>${esc(w.pos)}</em> ${esc(w.en)}</p>
    <p class="app-label" style="margin-top:calc(4 * var(--u))">Examples</p>
    <div class="fc-ex">${w.ex.map(([zh, py, en]) => `
      <div class="fc-ex-row neu-in"><span class="fc-ex-zh">${zh}</span><span class="fc-ex-py">${esc(py)}</span><span class="fc-ex-en">${esc(en)}</span></div>`).join("")}</div>`;
}

export function mountFlashcards(host) {
  const { app, body } = createPhone(host, { tab: "course" });
  const tm = timers();
  let index = 0;
  let history = [];          // verdicts, for Back
  let counts = { yes: 0, no: 0 };
  let showOnboarding = true;

  body.innerHTML = `
    <div class="app-screen">
      <div class="app-nav"><span class="app-nav-btn">${ICON.back}</span><span class="app-nav-title">Flashcards</span><span style="width:calc(36 * var(--u))"></span></div>
      <div class="fc-progress"><span class="fc-progress-bar"><i></i></span><span data-count></span></div>
      <div class="fc-stage" data-stage></div>
      <div class="fc-controls">
        <button class="fc-verdict fc-verdict--no" data-act="no"><span class="fc-verdict-circle" data-n="no">0</span>Unknown</button>
        <button class="fc-backbtn" data-act="undo">${ICON.back}Back</button>
        <button class="fc-verdict fc-verdict--yes" data-act="yes"><span class="fc-verdict-circle" data-n="yes">0</span>Known</button>
      </div>
    </div>`;
  const stage = body.querySelector("[data-stage]");
  const bar = body.querySelector(".fc-progress-bar i");
  const countEl = body.querySelector("[data-count]");
  const undoBtn = body.querySelector('[data-act="undo"]');

  function cardNode(w, behind = false) {
    const n = document.createElement("div");
    n.className = "fc-card" + (behind ? " behind" : "");
    n.innerHTML = `<div class="fc-flip"><div class="fc-face fc-front">${front(w)}<span class="fc-tint"></span></div><div class="fc-face fc-back">${back(w)}</div></div>`;
    return n;
  }

  function render() {
    stage.innerHTML = "";
    bar.style.width = `${(index / DECK.length) * 100}%`;
    countEl.textContent = `${Math.min(index + 1, DECK.length)} / ${DECK.length}`;
    body.querySelector('[data-n="no"]').textContent = counts.no;
    body.querySelector('[data-n="yes"]').textContent = counts.yes;
    undoBtn.disabled = history.length === 0;

    if (index >= DECK.length) {
      stage.innerHTML = `
        <div class="app-overlay" style="position:absolute;background:transparent;backdrop-filter:none">
          <h4>Deck done</h4>
          <div class="app-stats">
            <div class="app-stat neu-sm"><b style="color:var(--success)">${counts.yes}</b><span>Known</span></div>
            <div class="app-stat neu-sm"><b style="color:var(--error)">${counts.no}</b><span>Unknown</span></div>
          </div>
          <p>Unknown words come back sooner in review.</p>
          <button class="app-btn" data-act="restart">Start over</button>
        </div>`;
      stage.querySelector('[data-act="restart"]').addEventListener("click", () => { index = 0; history = []; counts = { yes: 0, no: 0 }; render(); });
      return;
    }
    if (DECK[index + 1]) stage.appendChild(cardNode(DECK[index + 1], true));
    const card = cardNode(DECK[index]);
    card.style.transform = "scale(.92)";
    stage.appendChild(card);
    requestAnimationFrame(() => { card.classList.add("settle"); card.style.transform = ""; });
    bindDrag(card);
  }

  function bump(which) {
    const c = body.querySelector(`[data-n="${which}"]`);
    c.classList.remove("bump"); void c.offsetWidth; c.classList.add("bump");
  }

  function commit(verdict, card = stage.querySelector(".fc-card:not(.behind)")) {
    if (!card || card.dataset.leaving) return;
    card.dataset.leaving = "1";
    const pt = pointSize(app);
    card.classList.remove("settle", "dragging");
    card.classList.add("fly");
    if (verdict === "skip") {
      card.style.transform = `translateY(${-400 * pt}px)`;
    } else {
      const dx = (verdict === "yes" ? 1 : -1) * 500 * pt;
      card.style.transform = `translateX(${dx}px) rotate(${(dx / pt) * ROTATION}deg)`;
      counts[verdict] += 1; bump(verdict);
    }
    card.style.opacity = "0";
    history.push(verdict);
    tm.after(200, () => { index += 1; render(); });
  }

  function bindDrag(card) {
    let start = null; let last = null; let horizontal = null;
    const tint = card.querySelector(".fc-tint");

    card.addEventListener("pointerdown", e => {
      if (card.dataset.leaving) return;
      start = { x: e.clientX, y: e.clientY, t: performance.now() };
      last = { ...start }; horizontal = null;
      card.setPointerCapture(e.pointerId);
    });
    card.addEventListener("pointermove", e => {
      if (!start) return;
      const pt = pointSize(app);
      const dx = (e.clientX - start.x) / pt;
      const dy = (e.clientY - start.y) / pt;
      if (horizontal === null && Math.hypot(dx, dy) > 20 / 2) horizontal = Math.abs(dx) > Math.abs(dy);
      if (!horizontal) return;
      last = { x: e.clientX, y: e.clientY, t: performance.now() };
      card.classList.remove("settle"); card.classList.add("dragging");
      const scale = Math.max(0.95, 1 - Math.abs(dx) / 2000);
      card.style.transform = `translateX(${dx * pt}px) rotate(${dx * ROTATION}deg) scale(${scale})`;
      tint.style.background = dx > 0 ? "var(--success)" : "var(--error)";
      tint.style.opacity = Math.min(0.14, Math.abs(dx) / 900);
    });
    const end = e => {
      if (!start) return;
      const pt = pointSize(app);
      const dx = (e.clientX - start.x) / pt;
      const dt = Math.max(1, performance.now() - last.t + 16) / 1000;
      const velocity = ((e.clientX - last.x) / pt) / dt;
      const dy = (e.clientY - start.y) / pt;
      const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y) / pt;
      start = null; card.classList.remove("dragging"); tint.style.opacity = 0;
      if (horizontal && (dx > THRESHOLD || velocity > 500)) commit("yes", card);
      else if (horizontal && (dx < -THRESHOLD || velocity < -500)) commit("no", card);
      else if (horizontal === false && dy < -THRESHOLD) commit("skip", card);
      else {
        card.classList.add("settle"); card.style.transform = "";
        if (moved < 6) { // a tap flips the card
          card.classList.toggle("flipped");
          if (card.classList.contains("flipped")) speak(DECK[index].zh);
        }
      }
    };
    card.addEventListener("pointerup", end);
    card.addEventListener("pointercancel", end);
  }

  body.querySelector('[data-act="no"]').addEventListener("click", () => commit("no"));
  body.querySelector('[data-act="yes"]').addEventListener("click", () => commit("yes"));
  undoBtn.addEventListener("click", () => {
    if (!history.length) return;
    const v = history.pop();
    if (v !== "skip") counts[v] -= 1;
    index -= 1; render();
  });

  render();

  if (showOnboarding) {
    const o = document.createElement("div");
    o.className = "fc-onboard";
    o.innerHTML = `
      <h4>Swipe to sort</h4>
      <div class="fc-onboard-row"><span><b>←</b>Don't know it</span><hr><span><b>↑</b>Skip</span><hr><span><b>→</b>Know it</span></div>
      <p>Tap a card to flip it. The buttons below do the same as swiping.</p>
      <button class="app-btn">Got it</button>`;
    stage.classList.add("under-sheet");
    o.addEventListener("click", () => { o.remove(); stage.classList.remove("under-sheet"); showOnboarding = false; });
    body.querySelector(".app-screen").appendChild(o);
  }

  return { destroy() { tm.clear(); } };
}
