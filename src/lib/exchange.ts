/** The first free line, starting at `from` and going round; null when every line is busy. */
export function nextFree(from: number, busy: boolean[]): number | null {
  for (let i = 0; i < busy.length; i++) {
    const at = (from + i) % busy.length;
    if (!busy[at]) return at;
  }
  return null;
}

/** The five lines of Aether, in the order the night shift shows them. `api` is the model name to send. */
export const LINES = [
  { name: "Aether", api: "aether", job: "Picks the model for you", when: "You are not sure, or it is just a question." },
  { name: "Think", api: "aether-think", job: "Slower, works step by step", when: "There is a decision, a sum or a knot to untangle." },
  { name: "Code", api: "aether-code", job: "Tuned for programming", when: "Something has to compile." },
  { name: "Swift", api: "aether-swift", job: "The quickest reply", when: "A word, a translation, a yes or no." },
  { name: "Vision", api: "aether-vision", job: "Reads images and screenshots", when: "The question is in a picture." },
];

/** Night shift calls: what the caller says and the line that suits them best. */
export const CALLS: [string, number][] = [
  ["What does this warning light on my dashboard mean? I took a photo.", 4],
  ["Translate “see you tomorrow” into Marathi.", 3],
  ["My loop never stops. Here is the function.", 2],
  ["Should I take the loan over five years or eight?", 1],
  ["Read the total off this crumpled receipt.", 4],
  ["Quick, how many grams in a tablespoon of sugar?", 3],
  ["Write a test for this date parser.", 2],
  ["Two job offers, one page of pros and cons. Help me weigh them.", 1],
  ["What is written on this shop board?", 4],
  ["One word for “happening every two weeks”?", 3],
  ["This query got slow after the last release.", 2],
  ["If all three trains are late, can I still make the flight?", 1],
  ["Is this plant in the picture safe for cats?", 4],
  ["Spell “accommodation”.", 3],
  ["Turn this script into a small web page.", 2],
  ["Find the flaw in this argument.", 1],
];

/** 2 for the line that suits the call, 1 for Aether, which takes anything, 0 for the wrong line. */
export const points = (line: number, want: number) => (line === want ? 2 : line === 0 ? 1 : 0);
