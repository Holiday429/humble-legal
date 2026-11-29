/* Pinyin helpers — the same tone-mark placement rules the app's
   PinyinConverter uses: a/e take the mark, then the o of "ou", else the
   last vowel. Tone 5 (or 0) is the neutral tone and gets no mark. */

const MARKS = { a: "āáǎà", e: "ēéěè", i: "īíǐì", o: "ōóǒò", u: "ūúǔù", "ü": "ǖǘǚǜ" };

export function markTone(syllable, tone) {
  const s = syllable.replace(/v/g, "ü");
  if (!tone || tone === 5 || tone === 0) return s;
  let i = s.indexOf("a");
  if (i < 0) i = s.indexOf("e");
  if (i < 0 && s.includes("ou")) i = s.indexOf("o");
  if (i < 0) {
    for (let k = s.length - 1; k >= 0; k -= 1) if ("aeiouü".includes(s[k])) { i = k; break; }
  }
  if (i < 0) return s;
  return s.slice(0, i) + MARKS[s[i]][tone - 1] + s.slice(i + 1);
}

/** "nǐ hǎo" for [["ni",3],["hao",3]] */
export const joinPinyin = syllables => syllables.map(([l, t]) => markTone(l, t)).join(" ");

/** <span class="tone-3">nǐ</span>… for coloured display */
export const colourPinyin = syllables =>
  syllables.map(([l, t]) => `<span class="tone-${t || 0}">${markTone(l, t)}</span>`).join(" ");
