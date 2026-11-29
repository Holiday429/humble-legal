/* Mandarin text-to-speech through the browser, if it has a Chinese voice.
   Mirrors the app's AudioManager.speakCharacter at a learner-friendly rate. */

let voice = null;

function pickVoice() {
  if (!("speechSynthesis" in window)) return null;
  const voices = speechSynthesis.getVoices();
  return voices.find(v => /zh[-_]CN/i.test(v.lang)) || voices.find(v => /^zh/i.test(v.lang)) || null;
}

if ("speechSynthesis" in window) {
  voice = pickVoice();
  speechSynthesis.addEventListener?.("voiceschanged", () => { voice = pickVoice(); });
}

export const canSpeak = () => "speechSynthesis" in window;

export function speak(text, rate = 0.85) {
  if (!canSpeak()) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "zh-CN";
  if (voice) u.voice = voice;
  u.rate = rate;
  speechSynthesis.speak(u);
}
