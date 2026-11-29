/* Demo content. The lesson is the app's real Lesson 2 (Content.db, lesson
   402 "What's Your Name?"): its goal sentence, words, sentence blocks and
   common-mistake card. Syllables are [letters, tone]; tone 0 = neutral. */

export const LESSON = {
  number: 2,
  title: "What's Your Name?",
  minutes: 8,
  goal: { zh: "你叫什么名字？", py: [["ni", 3], ["jiao", 4], ["shen", 2], ["me", 0], ["ming", 2], ["zi", 0]], en: "What's your name?" },
  words: [
    { zh: "你", py: [["ni", 3]], pos: "pron.", en: "you" },
    { zh: "叫", py: [["jiao", 4]], pos: "v.", en: "to be called" },
    { zh: "什么", py: [["shen", 2], ["me", 0]], pos: "pron.", en: "what" },
    { zh: "名字", py: [["ming", 2], ["zi", 0]], pos: "n.", en: "name" },
  ],
  pattern: {
    zh: "你叫什么名字？",
    gloss: "Ask someone's name with 你叫什么名字？ Answer with 我叫 + your name.",
    wrong: "你的名字什么？",
    right: "你叫什么名字？",
    note: "Don't translate word for word. Chinese asks “you are called what name?”",
  },
  write: ["名", "字"],
  pinyinTest: [
    { zh: "什么", en: "what", py: [["shen", 2], ["me", 0]] },
    { zh: "名字", en: "name", py: [["ming", 2], ["zi", 0]] },
  ],
  build: { en: "What's his name?", answer: ["他", "叫", "什么", "名字"], extra: ["你"] },
};

export const DECK = [
  { zh: "老师", py: [["lao", 3], ["shi", 1]], pos: "n.", en: "Teacher", ex: [["老师，您好！", "lǎoshī, nín hǎo!", "Hello, teacher."], ["她是我的中文老师。", "tā shì wǒ de Zhōngwén lǎoshī.", "She is my Chinese teacher."]] },
  { zh: "朋友", py: [["peng", 2], ["you", 0]], pos: "n.", en: "Friend", ex: [["他是我的朋友。", "tā shì wǒ de péngyou.", "He is my friend."], ["我有很多朋友。", "wǒ yǒu hěn duō péngyou.", "I have a lot of friends."]] },
  { zh: "喜欢", py: [["xi", 3], ["huan", 0]], pos: "v.", en: "To like", ex: [["我喜欢喝茶。", "wǒ xǐhuan hē chá.", "I like drinking tea."], ["你喜欢什么？", "nǐ xǐhuan shénme?", "What do you like?"]] },
  { zh: "学习", py: [["xue", 2], ["xi", 2]], pos: "v.", en: "To study", ex: [["我在学习中文。", "wǒ zài xuéxí Zhōngwén.", "I'm studying Chinese."], ["学习很重要。", "xuéxí hěn zhòngyào.", "Studying is important."]] },
  { zh: "名字", py: [["ming", 2], ["zi", 0]], pos: "n.", en: "Name", ex: [["你叫什么名字？", "nǐ jiào shénme míngzi?", "What's your name?"], ["这个名字很好听。", "zhège míngzi hěn hǎotīng.", "This name sounds nice."]] },
  { zh: "中国", py: [["zhong", 1], ["guo", 2]], pos: "n.", en: "China", ex: [["我想去中国。", "wǒ xiǎng qù Zhōngguó.", "I want to go to China."]] },
];

export const GAME_WORDS = [
  { zh: "老师", en: "teacher" },
  { zh: "朋友", en: "friend" },
  { zh: "喜欢", en: "to like" },
  { zh: "学习", en: "to study" },
  { zh: "名字", en: "name" },
  { zh: "再见", en: "goodbye" },
  { zh: "中国", en: "China" },
  { zh: "谢谢", en: "thank you" },
  { zh: "学生", en: "student" },
  { zh: "吃饭", en: "to eat" },
  { zh: "喝水", en: "to drink water" },
  { zh: "今天", en: "today" },
];

/* Search demo: entries the scripted searches land on. */
export const DICTIONARY = {
  学习: {
    py: [["xue", 2], ["xi", 2]], trad: "學習", pos: "v.", en: "to study; to learn",
    examples: [["我在学习中文。", "I'm studying Chinese."]],
    ai: [
      ["Memory Tip", "学 shows a child (子) under a roof, learning. 習, the old form of 习, has wings (羽): a young bird practising flight. Learning is studying plus practising."],
      ["Easy to Confuse With", "学 is short and goes with a specific skill: 学开车, learn to drive. 学习 sounds fuller and is used for study in general: 我在学习中文."],
      ["Common Collocations", "学习中文 · study Chinese\n努力学习 · study hard\n学习方法 · way of studying"],
      ["Usage Examples", "A: 你在做什么？\nB: 我在学习中文。\nA: 加油！"],
    ],
  },
  谢谢: {
    py: [["xie", 4], ["xie", 0]], trad: "謝謝", pos: "v.", en: "to thank; thank you",
    examples: [["谢谢您，老师。", "Thank you, teacher."]],
    ai: [
      ["Memory Tip", "谢 has 言 (讠, speech) on the left: thanks is something you say out loud."],
      ["Common Collocations", "谢谢你 · thank you\n多谢 · many thanks\n谢谢光临 · thanks for coming (in shops)"],
      ["Usage Examples", "A: 谢谢！\nB: 不客气。"],
    ],
  },
  饺子: {
    py: [["jiao", 3], ["zi", 0]], trad: "餃子", pos: "n.", en: "dumpling",
    examples: [["我想吃饺子。", "I'd like to eat dumplings."]],
    ai: [
      ["Memory Tip", "饣 on the left means food; 交 gives the sound jiǎo."],
      ["Common Collocations", "包饺子 · make dumplings\n一盘饺子 · a plate of dumplings"],
      ["Usage Examples", "A: 你要什么？\nB: 我要一盘饺子。"],
    ],
  },
};

export const SEARCH_RESULTS = {
  xuexi: [
    ["学习", "xuéxí", "to study; to learn"],
    ["学", "xué", "to learn"],
    ["习惯", "xíguàn", "habit"],
    ["学校", "xuéxiào", "school"],
  ],
};
