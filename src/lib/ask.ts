/** The small part of Astra that runs on the web page: words in, one job out. The real one has about forty tools. */
export type Job =
  | { kind: "music" | "note"; text: string }
  | { kind: "volume"; up: boolean }
  | { kind: "remind"; at: string; text: string }
  | { kind: "calc"; sum: string; answer: string }
  | { kind: "message"; who: string; text: string }
  | { kind: "off" | "look" | "more" | "lost" | "hello" };

/** Jobs she reads back first and only does after a yes. */
export const asks = (j: Job) => j.kind === "message" || j.kind === "off";

const COUNT: Record<string, number> = {};
["ek one एक", "do two दो", "teen three तीन", "char chaar four चार", "paanch panch five पांच पाँच", "chhe che chhah six छह छः छे", "saat seven सात", "aath eight आठ", "nau nine नौ", "das dus ten दस", "gyarah eleven ग्यारह", "barah twelve बारह"]
  .forEach((names, i) => names.split(" ").forEach((n) => { COUNT[n] = i + 1; }));
const num = (s: string) => COUNT[s] ?? Number(s.replaceAll(",", ""));
const tidy = (s: string) => s.replace(/^[\s,.:;“"'-]+|[\s,.:;”"'-]+$/g, "").replace(/\s+(?=[,.\s])/g, "").replace(/\s+/g, " ").slice(0, 60);
const WORD = "(?<![\\p{L}\\p{M}])", END = "(?![\\p{L}\\p{M}])";
/** Whole words only, in Latin or Devanagari. */
const word = (list: string, flags = "iu") => new RegExp(`${WORD}(?:${list})${END}`, flags);
const without = (s: string, list: string) => tidy(s.replace(word(list, "giu"), " "));

const TIME = new RegExp(`(?:at\\s+)?${WORD}([\\p{L}\\p{M}]+(?=\\s)|\\d{1,2})(?::(\\d\\d))?\\s*(?:baje|बजे|am|pm|o'clock)${END}|${WORD}at\\s+([\\p{L}]+|\\d{1,2})(?::(\\d\\d))?`, "iu");
const MINUTES = new RegExp(`${WORD}(?:in\\s+)?([\\p{L}\\p{M}]+|\\d{1,3})\\s*(?:minutes?|min|मिनट)(?:\\s*(?:mein|me|baad|में|बाद))*${END}`, "iu");
const N = "(\\d[\\d,]*(?:\\.\\d+)?)", PC = "\\s*(?:%|percent|per cent|pratishat|प्रतिशत|परसेंट)";

function calc(s: string): Job | null {
  let a: number, b: number, r: number, sum: string, m: RegExpMatchArray | null;
  if ((m = s.match(new RegExp(`${N}${PC}\\s*(?:of|का)?\\s*${N}`, "iu")))) { a = num(m[1]); b = num(m[2]); }
  else if ((m = s.match(new RegExp(`${N}\\s*(?:ka|का)\\s*${N}${PC}`, "iu")))) { b = num(m[1]); a = num(m[2]); }
  else if ((m = s.match(new RegExp(`${N}\\s*(\\+|-|x|×|\\*|/|÷|plus|minus|into|times|divided by)\\s*${N}`, "iu")))) {
    a = num(m[1]); b = num(m[3]);
    const op = m[2].toLowerCase(), sign = /\+|plus/.test(op) ? "+" : /-|minus/.test(op) ? "-" : /\/|÷|div/.test(op) ? "÷" : "×";
    r = sign === "+" ? a + b : sign === "-" ? a - b : sign === "÷" ? a / b : a * b;
    sum = `${show(a)} ${sign} ${show(b)}`;
    return Number.isFinite(r) ? { kind: "calc", sum, answer: show(r) } : { kind: "lost" };
  } else return null;
  return { kind: "calc", sum: `${show(a)}% of ${show(b)}`, answer: show((a * b) / 100) };
}
const show = (n: number) => n.toLocaleString("en-IN", { maximumFractionDigits: 2 });

export function ask(words: string): Job {
  const s = tidy(words.normalize("NFC").replace(/^\s*(?:hey\s+|ok\s+)?(?:astra|अस्त्रा|आस्त्रा|एस्ट्रा|अस्त्र)(?![\p{L}\p{M}])/iu, " ").replaceAll("’", "'"));
  if (!s || word("hi|hello|hey|namaste|नमस्ते|jaag jao|जाग जाओ").test(s) && s.length < 16) return { kind: "hello" };

  if (word("yaad dila\\p{L}*|remind(?: me)?|याद दिला[\\p{L}\\p{M}]*").test(s)) {
    const at = s.match(TIME), min = s.match(MINUTES), n = num((at?.[1] ?? at?.[3] ?? min?.[1] ?? "").toLowerCase());
    if (!n) return { kind: "more" };
    const text = without(s.replace(at ? TIME : MINUTES, " "), "(?:subah|shaam|sham|raat|dopahar|सुबह|शाम|रात|दोपहर)(?: ko| को)?|yaad|याद|dila\\p{L}*|दिला[\\p{L}\\p{M}]*|remind me|remind|mujhe|मुझे|hai|है|to|ki|कि");
    return { kind: "remind", at: at ? `${n}:${at[2] ?? at[4] ?? "00"}` : `${n} min`, text: text || "Your reminder" };
  }
  const to = s.match(/([\p{L}\p{M}]+)\s+(?:ko|को)(?![\p{L}\p{M}])/iu) ?? s.match(/(?:message|whatsapp|text|tell)\s+(?:to\s+)?(\p{L}+)/iu);
  if (to && word("whats ?app|message|msg|text|tell|bhej\\p{L}*|bol\\p{L}*|व्हाट्सएप|व्हाट्सऐप|मैसेज|भेज[\\p{L}\\p{M}]*|बोल[\\p{L}\\p{M}]*").test(s)) {
    const rest = s.slice((to.index ?? 0) + to[0].length);
    const cut = rest.match(/[,:]\s*(.+)$/u) ?? rest.match(/(?<![\p{L}\p{M}])(?:ki|that|कि)\s+(.+)$/iu);
    const text = tidy(cut?.[1] ?? without(rest, "whats ?app|message|msg|karo|kar do|bhejo|bhej do|bolo|bol do|pe|par|व्हाट्सएप|मैसेज|करो|कर दो|भेजो|भेज दो|बोलो|बोल दो|पर"));
    return text ? { kind: "message", who: to[1][0].toUpperCase() + to[1].slice(1), text } : { kind: "more" };
  }
  const sum = calc(s);
  if (sum) return sum;
  if (word("volume|awaa?z|aawaa?z|sound|आवाज़|आवाज|वॉल्यूम").test(s)) return { kind: "volume", up: word("up|badha\\p{L}*|zyada|tez|full|louder|बढ़ा[\\p{L}\\p{M}]*|तेज़?|ज़्यादा").test(s) };
  if (word("shut ?down|switch off|turn off|band|बंद").test(s) && word("laptop|computer|pc|system|shut ?down|लैपटॉप|कंप्यूटर").test(s)) return { kind: "off" };
  if (word("notes?|likh\\p{L}*|write|नोट|लिख[\\p{L}\\p{M}]*").test(s)) {
    const text = without(s, "(?:ek |save a |take a |make a )?notes?(?: karo| kar lo| down| likho)?|likho|likh lo|likh do|write(?: down)?|नोट(?: करो| कर लो)?|लिखो|लिख लो");
    return text ? { kind: "note", text } : { kind: "more" };
  }
  if (word("screen|स्क्रीन|dikh\\p{L}*").test(s)) return { kind: "look" };
  if (word("gaan[ae]|gan[ae]|songs?|play|chala\\p{L}*|music|suna[ou]?|laga[ou]?|गान[ाे]|गाने|चला[\\p{L}\\p{M}]*|सुना[\\p{L}\\p{M}]*").test(s)) {
    const text = without(s, "ke gaane|ka gaana|gaan[ae]|gan[ae]|songs?|play|chalao|chala do|music|sunao|laga do|lagao|please|on youtube|youtube (?:pe|par)|by|के गाने|का गाना|गाने|गाना|चलाओ|चला दो|सुनाओ|लगाओ");
    return { kind: "music", text: text ? text[0].toUpperCase() + text.slice(1) : "Your songs" };
  }
  return { kind: "lost" };
}
