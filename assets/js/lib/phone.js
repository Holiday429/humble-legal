/* Builds the phone frame and the app chrome around a demo. */

import { ICON, STATUS_ICONS } from "./icons.js";

const TABS = [
  ["today", "Today"],
  ["course", "Course"],
  ["search", "Search"],
  ["game", "Game"],
  ["me", "Me"],
];

/**
 * Turn `host` (a .phone element) into an app screen.
 * @param {HTMLElement} host
 * @param {{ tab?: string|null }} opts  tab: which tab is selected; null hides the tab bar
 * @returns {{ app: HTMLElement, body: HTMLElement, setTab(tab: string|null): void }}
 */
export function createPhone(host, { tab = null } = {}) {
  host.innerHTML = `
    <div class="phone-screen">
      <div class="app">
        <div class="app-status"><span>9:41</span><span class="app-status-icons">${STATUS_ICONS}</span></div>
        <div class="app-body"></div>
        <nav class="app-tabbar" aria-hidden="true">
          ${TABS.map(([id, label]) => `<span class="app-tab" data-tab="${id}">${ICON[id]}<span>${label}</span></span>`).join("")}
        </nav>
        <span class="app-home-indicator" aria-hidden="true"></span>
      </div>
    </div>`;
  const app = host.querySelector(".app");
  const body = host.querySelector(".app-body");
  const bar = host.querySelector(".app-tabbar");

  function setTab(id) {
    bar.hidden = id == null;
    bar.querySelectorAll(".app-tab").forEach(t => t.classList.toggle("is-active", t.dataset.tab === id));
  }
  setTab(tab);
  return { app, body, setTab };
}

/** Size of one app point in CSS pixels, for converting pointer movement. */
export const pointSize = app => app.getBoundingClientRect().width / 375;
