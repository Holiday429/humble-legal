/* Word Hunt — drag across the grid in a straight line (across, down or
   diagonal, either way round) to find each word. */

import { ICON } from "../../lib/icons.js";

const GRID = [
  "老师好云学天",
  "朋耳中国生月",
  "石友喜火人马",
  "木口欢日小白",
  "上鸟书车门雨",
  "年手心米东刀",
].map(r => [...r]);
const WORDS = ["老师", "学生", "中国", "朋友", "喜欢"];
const COLOURS = ["var(--t1)", "var(--t2)", "var(--t3)", "var(--t4)", "var(--coffee)"];
const N = 6;

export function mountWordHunt(area, { setBar, tm, toast }) {
  let found, startCell, path, live, seconds, clock, grid;

  function start() {
    found = [];
    seconds = 0;
    area.innerHTML = `
      <div class="wh-grid" data-grid>${GRID.flatMap((row, r) => row.map((ch, c) => `<span class="wh-cell" data-r="${r}" data-c="${c}">${ch}</span>`)).join("")}</div>
      <div class="wh-words">${WORDS.map(w => `<span class="wh-word" data-w="${w}">${w}</span>`).join("")}</div>
      <p class="wh-hint">Tap a character, then drag to form a word</p>`;
    grid = area.querySelector("[data-grid]");
    clearInterval(clock);
    clock = setInterval(() => { seconds += 1; bar(); }, 1000);
    bar();
  }
  const bar = () => setBar(`<span class="gm-pill in">${ICON.clock}${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}</span><span class="gm-pill out">${found.length}/${WORDS.length} found</span>`);

  const cellAt = (x, y) => {
    const n = document.elementFromPoint(x, y)?.closest?.(".wh-cell");
    return n && grid.contains(n) ? [+n.dataset.r, +n.dataset.c] : null;
  };
  const nodeAt = ([r, c]) => grid.querySelector(`[data-r="${r}"][data-c="${c}"]`);

  /** Straight line from a to b, or null if b isn't on one of the 8 directions. */
  function line(a, b) {
    const dr = b[0] - a[0], dc = b[1] - a[1];
    if (dr !== 0 && dc !== 0 && Math.abs(dr) !== Math.abs(dc)) return null;
    const len = Math.max(Math.abs(dr), Math.abs(dc));
    const sr = Math.sign(dr), sc = Math.sign(dc);
    return Array.from({ length: len + 1 }, (_, i) => [a[0] + sr * i, a[1] + sc * i]);
  }

  /** A capsule drawn under the cells of `cells`. */
  function mark(cells, cls, colour) {
    const g = grid.getBoundingClientRect();
    const a = nodeAt(cells[0]).getBoundingClientRect();
    const b = nodeAt(cells[cells.length - 1]).getBoundingClientRect();
    const ax = a.left + a.width / 2 - g.left, ay = a.top + a.height / 2 - g.top;
    const bx = b.left + b.width / 2 - g.left, by = b.top + b.height / 2 - g.top;
    const len = Math.hypot(bx - ax, by - ay), thick = a.width * 0.86;
    const m = document.createElement("span");
    m.className = `wh-mark ${cls}`;
    Object.assign(m.style, {
      left: `${ax - thick / 2}px`, top: `${ay - thick / 2}px`,
      width: `${len + thick}px`, height: `${thick}px`,
      transformOrigin: `${thick / 2}px 50%`,
      transform: `rotate(${Math.atan2(by - ay, bx - ax)}rad)`,
      background: colour || "",
    });
    grid.appendChild(m);
    return m;
  }

  function paintLive() {
    live?.remove(); live = null;
    grid.querySelectorAll(".wh-cell.on").forEach(n => n.classList.remove("on"));
    if (!path) return;
    live = mark(path, "live");
    path.forEach(p => nodeAt(p).classList.add("on"));
  }

  area.addEventListener("pointerdown", e => {
    const c = cellAt(e.clientX, e.clientY);
    if (!c) return;
    e.preventDefault();
    grid.setPointerCapture?.(e.pointerId);
    startCell = c; path = [c]; paintLive();
  });
  area.addEventListener("pointermove", e => {
    if (!startCell) return;
    const c = cellAt(e.clientX, e.clientY);
    if (!c) return;
    const l = line(startCell, c);
    if (l) { path = l; paintLive(); }
  });
  const end = () => {
    if (!startCell) return;
    const word = path.map(([r, c]) => GRID[r][c]).join("");
    const rev = [...word].reverse().join("");
    const hit = WORDS.find(w => (w === word || w === rev) && !found.includes(w));
    startCell = null;
    if (hit) {
      found.push(hit);
      mark(path, "done", COLOURS[found.length - 1]);
      path.forEach(p => nodeAt(p).classList.add("found"));
      area.querySelector(`[data-w="${hit}"]`).classList.add("got");
      toast(`${hit} ✓`);
      bar();
      if (found.length === WORDS.length) {
        clearInterval(clock);
        tm.after(500, () => {
          area.insertAdjacentHTML("beforeend", `<div class="app-overlay"><h4>All found!</h4><p>${WORDS.length} words in ${seconds}s</p><button class="app-btn" data-again>Play again</button></div>`);
          area.querySelector("[data-again]").addEventListener("click", start);
        });
      }
    }
    path = null; paintLive();
  };
  area.addEventListener("pointerup", end);
  area.addEventListener("pointercancel", end);

  start();
  return () => clearInterval(clock);
}
