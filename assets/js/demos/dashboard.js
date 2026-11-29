/* Today dashboard demo. The ring draws with AppAnimation.ringDraw
   (ease-out 0.6 s); the switcher next to the phone spotlights each part. */

import { createPhone } from "../lib/phone.js";
import { ICON } from "../lib/icons.js";
import { watchVisible } from "../lib/motion.js";

const WEEK = [["M", 22], ["T", 15], ["W", 30], ["T", 0], ["F", 18], ["S", 26], ["S", 12]];
const TODAY = 6;

export function mountDashboard(host) {
  const { body } = createPhone(host, { tab: "today" });
  body.innerHTML = `
    <div class="td" data-td>
      <div class="td-head"><p class="app-large-title">Today</p><span class="td-streak">${ICON.flame}12</span></div>
      <div class="td-stack">
        <div class="td-block neu td-continue" data-part="continue">
          <div class="td-ring">
            <svg viewBox="0 0 100 100"><circle class="track" cx="50" cy="50" r="40"/><circle class="fill" cx="50" cy="50" r="40"/></svg>
            <div class="td-ring-label"><span><b data-count="1">0</b>of 2 today</span></div>
          </div>
          <div class="td-next">
            <small>Up next · Lesson 49</small>
            <p>What Would You Like?</p>
            <button class="app-btn">Continue</button>
          </div>
        </div>

        <div class="td-block neu td-card" data-part="goals">
          <div class="td-card-title"><b>Goals</b><span>Changes the target</span></div>
          <div class="td-goal"><p class="td-goal-row"><span>Lessons today</span><span>1 / 2</span></p><div class="td-goal-bar"><i style="background:var(--t2)" data-w="50"></i></div></div>
          <div class="td-goal"><p class="td-goal-row"><span>New words today</span><span>8 / 10</span></p><div class="td-goal-bar"><i style="background:var(--t1)" data-w="80"></i></div></div>
        </div>

        <div class="td-block neu td-card" data-part="goals">
          <div class="td-card-title"><b>This week</b><span>Today 12 min</span></div>
          <div class="td-week">${WEEK.map(([d, m], i) => `<div class="td-day ${i === TODAY ? "today" : ""}"><i class="td-day-bar" data-h="${m}"></i><span>${d}</span></div>`).join("")}</div>
        </div>

        <div class="td-tiles">
          <button class="td-block neu td-tile review" data-part="review">
            <b data-count="14">0</b><strong>Review</strong><span>cards due now</span>
            <svg class="td-forget" viewBox="0 0 120 30" aria-hidden="true"><path d="M2 4 C 20 4, 26 22, 50 24 S 90 27, 118 27"/><path d="M50 24 C 56 6, 62 6, 70 7 S 100 10, 118 12" opacity=".5"/><circle class="dot" cx="50" cy="24" r="3"/></svg>
          </button>
          <button class="td-block neu td-tile mistakes" data-part="mistakes">
            <b data-count="5">0</b><strong>Mistakes</strong><span>words to put right</span>
          </button>
        </div>
      </div>
    </div>`;

  const td = body.querySelector("[data-td]");
  let played = false;

  function play() {
    if (played) return; played = true;
    td.querySelector(".fill").style.strokeDashoffset = String(251.3 * (1 - 1 / 2));
    td.querySelectorAll("[data-w]").forEach(n => { n.style.width = `${n.dataset.w}%`; });
    td.querySelectorAll("[data-h]").forEach(n => { n.style.height = `${(Number(n.dataset.h) / 30) * 100}%`; });
    td.querySelectorAll("[data-count]").forEach(n => {
      const to = Number(n.dataset.count); const t0 = performance.now();
      const step = now => {
        const k = Math.min(1, (now - t0) / 700);
        n.textContent = String(Math.round(to * (1 - Math.pow(1 - k, 3))));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }
  const stop = watchVisible(host, v => { if (v) play(); }, 0.4);

  function spotlight(part) {
    td.classList.toggle("spot", !!part);
    td.querySelectorAll(".td-block").forEach(b => b.classList.toggle("lit", b.dataset.part === part));
    const target = td.querySelector(`[data-part="${part}"]`);
    if (target) td.scrollTo({ top: Math.max(0, target.offsetTop - 60), behavior: "smooth" });
  }

  return { spotlight, destroy: stop };
}
