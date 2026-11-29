/* Lesson demo — a playable cut of the app's Lesson 2.
   Flow follows LESSON_FLOW_PLAN: Learn (meet the words, the pattern) →
   Practice (hear → say → trace, per word) → Test (type the pinyin with
   the tone keyboard, build the sentence) → Lesson Complete. */

import { createPhone } from "../lib/phone.js";
import { ICON } from "../lib/icons.js";
import { esc, shuffle, timers, replay } from "../lib/dom.js";
import { markTone, colourPinyin } from "../lib/pinyin.js";
import { speak } from "../lib/speech.js";
import { loadHanziWriter, charDataLoader, cssVar } from "../lib/hanzi.js";
import { watchVisible } from "../lib/motion.js";
import { LESSON } from "../data/content.js";

const STEPS = [
  { id: "intro", phase: null },
  { id: "meet", phase: "learn", label: "Meet the words" },
  { id: "pattern", phase: "learn", label: "Learn the pattern" },
  { id: "practice", phase: "practice", label: "Hear, say, trace" },
  { id: "pinyin", phase: "test", label: "Type the pinyin" },
  { id: "build", phase: "test", label: "Build sentences" },
  { id: "done", phase: null },
];
const PHASES = ["learn", "practice", "test"];

/** Characters with their own pinyin above them, coloured by tone. */
function wordCard(word, { meaning = true } = {}) {
  const chars = [...word.zh];
  return `
    <div class="ls-word neu">
      <div class="ls-chars">
        ${chars.map((c, i) => `
          <span class="ls-char">
            <span class="ls-char-py tone-${word.py[i]?.[1] ?? 0}">${markTone(...(word.py[i] || ["", 0]))}</span>
            <span class="ls-char-zh">${c}</span>
          </span>`).join("")}
      </div>
      ${meaning ? `<p class="ls-word-en"><em>${esc(word.pos || "")}</em>${esc(word.en)}</p>` : `<p class="ls-word-en">${esc(word.en)}</p>`}
    </div>`;
}

export function mountLesson(host, { onPhase = () => {} } = {}) {
  const { body } = createPhone(host, { tab: null });
  const tm = timers();
  const score = { pinyin: 0, writing: 0, build: 0 };
  let stepIndex = 0;
  let screen = null;
  let keyHandler = null;
  let visible = false;
  const stopWatching = watchVisible(host, v => { visible = v; });

  /* ── shell ───────────────────────────────────────── */
  function shell(step, inner) {
    const sub = STEPS.filter(s => s.phase);
    const bars = PHASES.map(p => {
      const inPhase = sub.filter(s => s.phase === p);
      const done = inPhase.filter(s => STEPS.indexOf(s) < stepIndex).length + (step.phase === p ? 0.5 : 0);
      const pct = step.id === "done" ? 100 : Math.min(100, (done / inPhase.length) * 100);
      return `<span class="ls-bar"><i style="width:${pct}%"></i></span>`;
    }).join("");
    return `
      <div class="app-screen enter">
        <div class="ls-top">
          <button class="app-nav-btn" data-act="restart" aria-label="Start the lesson again">${ICON.close}</button>
          <div class="ls-bars" aria-hidden="true">${bars}</div>
        </div>
        ${step.label ? `<p class="ls-step-label">${step.label}</p>` : ""}
        <div class="ls-content">${inner}</div>
      </div>`;
  }

  function go(i) {
    tm.clear();
    keyHandler = null;
    stepIndex = Math.max(0, Math.min(STEPS.length - 1, i));
    const step = STEPS[stepIndex];
    onPhase(step.phase);
    RENDER[step.id](step);
  }
  const next = () => go(stepIndex + 1);

  function mount(step, inner) {
    body.innerHTML = shell(step, inner);
    screen = body.firstElementChild;
    screen.querySelector('[data-act="restart"]').addEventListener("click", () => { Object.assign(score, { pinyin: 0, writing: 0, build: 0 }); go(0); });
    return screen;
  }

  /* ── steps ───────────────────────────────────────── */
  const RENDER = {
    intro(step) {
      const s = mount(step, `
        <div class="ls-grow ls-center" style="gap:calc(18 * var(--u))">
          <div>
            <p class="ls-intro-num">Lesson ${LESSON.number}</p>
            <p class="ls-intro-title">${esc(LESSON.title)}</p>
          </div>
          <div class="ls-goal neu" style="width:100%">
            <p class="app-label">You'll be able to say</p>
            <p class="ls-goal-zh">${LESSON.goal.zh}</p>
            <p class="ls-goal-py">${colourPinyin(LESSON.goal.py)}</p>
            <p class="ls-goal-en">${esc(LESSON.goal.en)}</p>
            <button class="ls-play" data-act="play">${ICON.speaker}Play sentence</button>
          </div>
          <div class="ls-meta"><span class="app-chip">${LESSON.words.length} new words</span><span class="app-chip">About ${LESSON.minutes} min</span></div>
        </div>
        <button class="app-btn app-btn--block" data-act="next">Start</button>`);
      s.querySelector('[data-act="play"]').addEventListener("click", () => speak(LESSON.goal.zh));
      s.querySelector('[data-act="next"]').addEventListener("click", next);
    },

    meet(step) {
      let i = 0;
      const draw = () => {
        const w = LESSON.words[i];
        const s = mount(step, `
          <div class="ls-grow ls-center" style="gap:calc(18 * var(--u))">
            ${wordCard(w)}
            <button class="ls-speak" data-act="say" aria-label="Play">${ICON.speaker}</button>
            <div class="ls-dots">${LESSON.words.map((_, k) => `<i class="${k === i ? "on" : ""}"></i>`).join("")}</div>
          </div>
          <button class="app-btn app-btn--block" data-act="next">${i < LESSON.words.length - 1 ? "Next" : "Continue"}</button>`);
        s.querySelector('[data-act="say"]').addEventListener("click", () => speak(w.zh));
        s.querySelector('[data-act="next"]').addEventListener("click", () => {
          if (i < LESSON.words.length - 1) { i += 1; draw(); } else next();
        });
      };
      draw();
    },

    pattern(step) {
      const p = LESSON.pattern;
      const s = mount(step, `
        <div class="ls-grow" style="display:grid;gap:calc(14 * var(--u));align-content:start">
          <div class="ls-pattern neu">
            <p class="app-label">Sentence Pattern</p>
            <p class="ls-pattern-zh">${p.zh}</p>
            <p class="ls-pattern-gloss">${esc(p.gloss)}</p>
          </div>
          <div class="ls-mistake neu-in">
            <p class="app-label">A Common Mistake</p>
            <p class="ls-row wrong">${ICON.cross}<span>${p.wrong}</span></p>
            <p class="ls-row right">${ICON.check}${p.right}</p>
            <p class="ls-note">${esc(p.note)}</p>
          </div>
        </div>
        <button class="app-btn app-btn--block" data-act="next">Practise it</button>`);
      s.querySelector('[data-act="next"]').addEventListener("click", next);
    },

    practice(step) {
      const word = LESSON.words.find(w => w.zh === "名字");
      let sub = "hear";
      let charIdx = 0;
      let writer = null;

      const subPill = (id, label, icon) => {
        const order = ["hear", "say", "trace"];
        const cls = order.indexOf(id) < order.indexOf(sub) ? "done" : id === sub ? "now" : "";
        return `<span class="ls-sub ${cls}">${cls === "done" ? ICON.check : icon}${label}</span>`;
      };

      const draw = () => {
        let action = "";
        if (sub === "hear") action = `<button class="ls-big-btn" data-act="hear" aria-label="Hear it">${ICON.speaker}</button><p class="ls-hint">Tap to hear it</p>`;
        if (sub === "say") action = `<button class="ls-big-btn" data-act="say" aria-label="Say it">${ICON.mic}</button><p class="ls-hint">Now say it out loud</p>`;
        if (sub === "trace") action = `<div class="tzg"><div class="tzg-grid"></div><div class="tzg-target" data-writer></div></div><p class="ls-hint">Trace ${LESSON.write[charIdx]}: character ${charIdx + 1} of ${LESSON.write.length}</p>`;
        const s = mount(step, `
          ${wordCard(word, { meaning: false })}
          <div class="ls-substeps">${subPill("hear", "Hear", ICON.speaker)}${subPill("say", "Say", ICON.mic)}${subPill("trace", "Trace", ICON.pen)}</div>
          <div class="ls-grow ls-action">${action}</div>
          <button class="app-link" data-act="skip">Skip</button>`);
        s.querySelector('[data-act="skip"]').addEventListener("click", next);
        s.querySelector(".ls-word").style.padding = "calc(14 * var(--u))";
        s.querySelectorAll(".ls-char-zh").forEach(n => { n.style.fontSize = "calc(52 * var(--u))"; });

        if (sub === "hear") {
          s.querySelector('[data-act="hear"]').addEventListener("click", () => {
            speak(word.zh);
            tm.after(900, () => { sub = "say"; draw(); });
          });
        }
        if (sub === "say") {
          const btn = s.querySelector('[data-act="say"]');
          btn.addEventListener("click", () => {
            btn.classList.add("listening");
            btn.innerHTML = '<span class="ls-wave"><i></i><i></i><i></i><i></i><i></i></span>';
            s.querySelector(".ls-hint").textContent = "Listening…";
            tm.after(1700, () => { sub = "trace"; draw(); });
          });
        }
        if (sub === "trace") startTrace(s.querySelector("[data-writer]"));
      };

      const startTrace = target => {
        loadHanziWriter().then(HW => {
          if (!target.isConnected) return;
          const size = target.clientWidth;
          writer = HW.create(target, LESSON.write[charIdx], {
            width: size, height: size, padding: 4,
            showCharacter: false, showOutline: true, showHintAfterMisses: 2,
            strokeColor: cssVar("--ink"), outlineColor: cssVar("--well"),
            drawingColor: cssVar("--coffee"), highlightColor: cssVar("--t2"),
            drawingWidth: 18, charDataLoader,
          });
          writer.quiz({
            onComplete: () => {
              score.writing += 1;
              const done = document.createElement("span");
              done.className = "tzg-done"; done.innerHTML = ICON.check;
              target.parentElement.appendChild(done);
              tm.after(900, () => {
                if (charIdx < LESSON.write.length - 1) { charIdx += 1; draw(); } else next();
              });
            },
          });
        }).catch(() => {
          target.innerHTML = `<span class="ls-char-zh" style="display:grid;place-items:center;height:100%;color:var(--ink-4)">${LESSON.write[charIdx]}</span>`;
        });
      };
      draw();
    },

    pinyin(step) {
      let q = 0;
      const draw = () => {
        const item = LESSON.pinyinTest[q];
        let syls = [];          // [{ l: "shen", t: 2 }]
        let locked = false;
        const s = mount(step, `
          <p class="app-label" style="text-align:center">Question ${q + 1} of ${LESSON.pinyinTest.length}</p>
          <div class="ls-word neu" style="padding:calc(16 * var(--u))">
            <span class="ls-char-zh" style="font-size:calc(64 * var(--u))">${item.zh}</span>
            <p class="ls-word-en">${esc(item.en)}</p>
          </div>
          <div class="ls-answer neu-in" data-answer></div>
          <p class="ls-reveal" data-reveal></p>
          <div class="ls-grow"></div>
          <div class="kb" data-kb>
            <div class="kb-row">
              ${[["ā", "Flat", 1], ["á", "Rising", 2], ["ǎ", "Dipping", 3], ["à", "Falling", 4], ["○", "Light", 5]]
                .map(([sym, name, t]) => `<button class="kb-key kb-tone" data-tone="${t}" style="color:var(--t${t === 5 ? 0 : t}) !important"><b>${sym}</b><small>${name}</small></button>`).join("")}
            </div>
            ${["qwertyuiop", "asdfghjkl", "zxcvbnm"].map(r => `<div class="kb-row">${[...r].map(k => `<button class="kb-key" data-key="${k}">${k}</button>`).join("")}</div>`).join("")}
            <div class="kb-row">
              <button class="kb-key kb-icon" data-act="del" aria-label="Delete">${ICON.backspace}</button>
              <button class="kb-key kb-wide" data-act="space">space</button>
              <button class="kb-key kb-submit" data-act="check">Check</button>
            </div>
          </div>`);
        s.querySelector(".ls-content").style.paddingBottom = "calc(22 * var(--u))";
        const ans = s.querySelector("[data-answer]");
        const reveal = s.querySelector("[data-reveal]");

        const paint = () => {
          const txt = syls.map(x => markTone(x.l, x.t)).join(" ");
          ans.innerHTML = txt ? `<span>${esc(txt)}</span>${locked ? "" : '<span class="caret"></span>'}` : '<span class="placeholder">Type the pinyin, then pick a tone</span><span class="caret"></span>';
        };
        const press = node => { if (!node) return; node.classList.add("down"); setTimeout(() => node.classList.remove("down"), 110); };
        const last = () => syls[syls.length - 1];

        const letter = k => {
          if (locked) return;
          if (!last() || last().t != null || last().sep) syls.push({ l: "", t: null });
          last().l += k; paint();
        };
        const tone = t => {
          if (locked || !last() || !last().l || last().t != null) return;
          last().t = t; paint();
        };
        const del = () => {
          if (locked || !last()) return;
          if (last().t != null) last().t = null;
          else { last().l = last().l.slice(0, -1); if (!last().l) syls.pop(); }
          paint();
        };
        const space = () => { if (!locked && last() && last().l) last().sep = true; };
        const check = () => {
          if (locked || !syls.length) return;
          const ok = syls.length === item.py.length && syls.every((x, i) => {
            const [l, t] = item.py[i];
            const typedT = x.t == null || x.t === 5 ? 0 : x.t;
            return x.l === l && typedT === t;
          });
          locked = true; paint();
          ans.classList.add(ok ? "ok" : "bad");
          if (ok) {
            score.pinyin += 1;
            reveal.innerHTML = `<span style="color:var(--success)">Correct</span>`;
            speak(item.zh);
            tm.after(1100, () => { if (q < LESSON.pinyinTest.length - 1) { q += 1; draw(); } else next(); });
          } else {
            replay(ans, "shake");
            reveal.innerHTML = `Answer: ${colourPinyin(item.py)}`;
            tm.after(2200, () => { if (q < LESSON.pinyinTest.length - 1) { q += 1; draw(); } else next(); });
          }
        };

        s.querySelector("[data-kb]").addEventListener("click", e => {
          const b = e.target.closest("button");
          if (!b) return;
          if (b.dataset.key) letter(b.dataset.key);
          else if (b.dataset.tone) tone(+b.dataset.tone);
          else if (b.dataset.act === "del") del();
          else if (b.dataset.act === "space") space();
          else if (b.dataset.act === "check") check();
        });
        keyHandler = e => {
          const k = e.key.toLowerCase();
          if (/^[a-z]$/.test(k)) { letter(k); press(s.querySelector(`[data-key="${k}"]`)); return true; }
          if (/^[1-5]$/.test(k)) { tone(+k); press(s.querySelector(`[data-tone="${k}"]`)); return true; }
          if (e.key === "Backspace") { del(); return true; }
          if (e.key === " ") { space(); return true; }
          if (e.key === "Enter") { check(); return true; }
          return false;
        };
        paint();
      };
      draw();
    },

    build(step) {
      const b = LESSON.build;
      const bank = shuffle([...b.answer, ...b.extra]).map((w, i) => ({ w, i }));
      const placed = [];
      const s = mount(step, `
        <div class="ls-prompt"><button class="ls-speak" data-act="say" aria-label="Play">${ICON.speaker}</button>${esc(b.en)}</div>
        <div class="ls-slot neu-in" data-slot></div>
        <div class="ls-bank" data-bank>${bank.map(t => `<button class="ls-token" data-i="${t.i}">${t.w}</button>`).join("")}</div>
        <p class="ls-reveal" data-reveal></p>
        <div class="ls-grow"></div>
        <button class="app-btn app-btn--block" data-act="check" disabled>Check</button>`);
      const slot = s.querySelector("[data-slot]");
      const checkBtn = s.querySelector('[data-act="check"]');
      const reveal = s.querySelector("[data-reveal]");
      let solved = false;

      const paint = () => {
        slot.innerHTML = placed.map(t => `<button class="ls-token placed" data-p="${t.i}">${t.w}</button>`).join("");
        s.querySelectorAll("[data-bank] .ls-token").forEach(n => n.classList.toggle("used", placed.some(p => p.i === +n.dataset.i)));
        checkBtn.disabled = !placed.length;
      };
      s.querySelector('[data-act="say"]').addEventListener("click", () => speak(b.answer.join("") + "？"));
      s.querySelector("[data-bank]").addEventListener("click", e => {
        const n = e.target.closest(".ls-token"); if (!n || solved) return;
        placed.push(bank.find(t => t.i === +n.dataset.i)); reveal.textContent = ""; paint();
      });
      slot.addEventListener("click", e => {
        const n = e.target.closest(".ls-token"); if (!n || solved) return;
        placed.splice(placed.findIndex(t => t.i === +n.dataset.p), 1); paint();
      });
      checkBtn.addEventListener("click", () => {
        if (solved) { next(); return; }
        const ok = placed.map(t => t.w).join("") === b.answer.join("");
        if (ok) {
          solved = true; score.build = 1;
          slot.classList.add("ok");
          reveal.innerHTML = `<span style="color:var(--success)">${b.answer.join("")}？</span>`;
          checkBtn.textContent = "Continue";
          speak(b.answer.join("") + "？");
        } else {
          replay(slot, "shake");
          reveal.textContent = "Not quite. Tap a word to take it back.";
        }
      });
    },

    done(step) {
      const s = mount(step, `
        <div class="ls-grow ls-center" style="gap:calc(14 * var(--u))">
          <svg class="ls-done-mark" viewBox="0 0 90 90" fill="none" stroke="var(--success)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><circle cx="45" cy="45" r="42" transform="rotate(-90 45 45)"/><path d="m28 46 11 11 23-24"/></svg>
          <p class="ls-done-title">Lesson Complete</p>
          <div class="ls-goal neu" style="width:100%;padding:calc(14 * var(--u))">
            <p class="app-label">You can now say</p>
            <p class="ls-goal-zh" style="font-size:calc(24 * var(--u))">${LESSON.goal.zh}</p>
            <button class="ls-play" data-act="play">${ICON.speaker}Play sentence</button>
          </div>
          <div class="ls-scores neu-in" style="width:100%">
            <p class="ls-score"><span>Pinyin</span><b>${score.pinyin} of ${LESSON.pinyinTest.length}</b></p>
            <p class="ls-score"><span>Writing</span><b>${score.writing} of ${LESSON.write.length}</b></p>
            <p class="ls-score"><span>Sentences</span><b>${score.build} of 1</b></p>
          </div>
        </div>
        <button class="app-btn app-btn--quiet app-btn--block" data-act="redo">Redo Lesson</button>`);
      s.querySelector('[data-act="play"]').addEventListener("click", () => speak(LESSON.goal.zh));
      s.querySelector('[data-act="redo"]').addEventListener("click", () => { Object.assign(score, { pinyin: 0, writing: 0, build: 0 }); go(0); });
    },
  };

  /* Physical keyboard while the phone is on screen and a step wants it. */
  const onKey = e => {
    if (!visible || !keyHandler || e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (e.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea") return;
    if (keyHandler(e)) e.preventDefault();
  };
  document.addEventListener("keydown", onKey);

  go(0);

  return {
    /** Jump to the first step of a phase (from the Learn / Practice / Test buttons). */
    goToPhase(phase) { go(STEPS.findIndex(s => s.phase === phase)); },
    destroy() { tm.clear(); stopWatching(); document.removeEventListener("keydown", onKey); },
  };
}
