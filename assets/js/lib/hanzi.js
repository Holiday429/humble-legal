/* Loads Hanzi Writer on demand and serves stroke data from /assets/data/hanzi.
   Stroke data: Make Me a Hanzi (Arphic Public License). */

let loading = null;

export function loadHanziWriter() {
  if (window.HanziWriter) return Promise.resolve(window.HanziWriter);
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = new URL("../../vendor/hanzi-writer/hanzi-writer.min.js", import.meta.url).href;
    s.onload = () => resolve(window.HanziWriter);
    s.onerror = reject;
    document.head.appendChild(s);
  });
  return loading;
}

export function charDataLoader(ch, onLoad, onError) {
  const url = new URL(`../../data/hanzi/${ch.codePointAt(0).toString(16)}.json`, import.meta.url);
  fetch(url).then(r => (r.ok ? r.json() : Promise.reject(r.status))).then(onLoad).catch(onError);
}

export const cssVar = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
