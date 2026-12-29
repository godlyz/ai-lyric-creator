// In-browser line rewrite: keeps the line's last word (the rhyme) and its meaning,
// and returns up to three alternatives that sit on the genre's syllable target.
// Only whole phrases are added or removed, so an alternative always still reads as a line.
import { countSyllables } from "./syllables";

// [phrase in the line, shorter replacement]
const SHRINK: Array<[RegExp, string]> = [
  [/\bI have been\b/i, "I've been"],
  [/\byou have been\b/i, "you've been"],
  [/\bwe have been\b/i, "we've been"],
  [/\b(I|we|they) have\b/i, "$1've"],
  [/\bgoing to\b/i, "gonna"],
  [/\bwant to\b/i, "wanna"],
  [/\b ought to\b/i, "oughta"],
  [/\bbecause\b/i, "'cause"],
  [/\buntil\b/i, "till"],
  [/\beverybody\b/i, "everyone"],
  [/\beverything\b/i, "all of it"],
  [/\bremember\b/i, "recall"],
  [/\bunderstand\b/i, "see"],
  [/\bwithout\b/i, "with no"],
  [/\bnothing\b/i, "not a thing"],
];
// [phrase in the line, longer replacement]
const GROW: Array<[RegExp, string]> = [
  [/\bI've been\b/i, "I have been"],
  [/\bgonna\b/i, "going to"],
  [/\bwanna\b/i, "want to"],
  [/\b'cause\b/i, "because"],
  [/\btill\b/i, "until"],
  [/\beveryone\b/i, "everybody"],
  [/\brecall\b/i, "remember"],
  [/\bsee\b/i, "understand"],
  [/\bnow\b/i, "right now"],
  [/\balone\b/i, "all alone"],
  [/\bsoon\b/i, "real soon"],
  [/\bmaybe\b/i, "well maybe"],
];
const OPENERS = [", oh", ", baby", ", all night", ", again", ", tonight", ", I swear"];
const LEADS = ["Oh, ", "And ", "Well, ", "Still, "];
const CUTTABLE_LEADS = /^(Oh, |And |Well, |Still, |So |But )/i;

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const tail = (line: string) => line.replace(/^[^,]+,\s*/, ""); // the line without a lead phrase

type Alt = { text: string; syllables: number };

/** Candidate lines that keep the rhyme word, shortest first. */
function candidates(base: string): string[] {
  const out: string[] = [];
  const bare = base.replace(/[.!,?]+$/, "");
  const add = (s: string) => { if (s && !out.includes(cap(s))) out.push(cap(s)); };

  // 1. whole-phrase swaps
  for (const [re, to] of SHRINK) if (re.test(bare)) add(bare.replace(re, to));
  for (const [re, to] of GROW) if (re.test(bare)) add(bare.replace(re, to));
  // 2. drop the lead phrase ("Oh, ", "And "), or the part before a comma
  add(bare.replace(CUTTABLE_LEADS, ""));
  if (/,/.test(bare)) {
    add(tail(bare));
    const parts = bare.split(/,\s*/);
    // keep the end of the line (it holds the rhyme), with one earlier clause before it
    add(parts.slice(-2).join(", "));
    add(cap(parts.slice(-1)[0]));
    add(cap(parts.slice(-2).join(", ").replace(/^but /i, "")));
  }
  // 2b. cut whole prepositional phrases: from a preposition up to the next one
  const segs = bare.split(/ (?=(?:with|on|in|to|at|from|for|of|into|down|back|by|about|through|like) )/i);
  if (segs.length > 1) {
    const drop = (skip: number[]) => cap(segs.filter((_, i) => !skip.includes(i)).join(" ")).replace(/,$/, "");
    for (let i = 1; i < segs.length; i++) add(drop([i]));
    for (let i = 1; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) add(drop([i, j]));
    for (let i = 1; i < segs.length - 1; i++) for (let j = i + 1; j < segs.length; j++) for (let k = j + 1; k < segs.length; k++) add(drop([i, j, k]));
  }
  // 2c. cut the opening words (a subject or scene-setting phrase), keeping the clause that follows
  const words = bare.split(" ");
  const conj = /^(and|but|or|so|'cause|cause|then|if|when)\b/i;
  for (let n = 1; n <= 3 && words.length - n >= 4; n++) {
    const rest = words.slice(n).join(" ");
    if (conj.test(rest)) continue;
    add(cap(rest));
    for (const o of OPENERS) add(cap(rest) + o);
  }
  // 2d. drop one or two filler words that carry no meaning a singer needs (an adjective, an adverb)
  const droppable = /^(young|little|old|big|just|really|so|now|then|well|all|around|away|again|oh|baby|darling|honey|on|out|up)$/i;
  const idx = words.map((w, i) => (droppable.test(w) ? i : -1)).filter((i) => i > 0 && i < words.length - 1);
  for (const i of idx) {
    const one = [...words.slice(0, i), ...words.slice(i + 1)];
    add(cap(one.join(" ")));
    for (const j of idx) if (j > i) add(cap([...one.slice(0, j - 1), ...one.slice(j)].join(" ")));
  }
  // 3. add an opener or a tail pad
  for (const o of LEADS) add(o + bare.charAt(0).toLowerCase() + bare.slice(1));
  for (const o of OPENERS) add(bare + o);
  // 4. combine a swap with a pad
  for (const [re, to] of [...SHRINK, ...GROW]) {
    if (!re.test(bare)) continue;
    const v = bare.replace(re, to);
    for (const o of OPENERS) add(v + o);
    for (const o of LEADS) add(o + v.charAt(0).toLowerCase() + v.slice(1));
  }
  return out;
}

/** Up to three alternatives keeping the final (rhyme) word; each with its syllable count. */
export function rewriteLine(line: string, target: number): Alt[] {
  const clean = line.trim().replace(/\s+/g, " ");
  const base = cap(clean);
  const last = base.split(" ").pop() ?? "";
  const near = (n: number) => Math.abs(n - target) <= 1;
  const result: Alt[] = [];
  const scored: Alt[] = [];
  const seen = new Set<string>([base.toLowerCase()]);
  const baseCount = countSyllables(base);
  const rhymes = (cand: string) => !last || cand.toLowerCase().endsWith(last.toLowerCase());
  for (const cand of candidates(base)) {
    if (!rhymes(cand) || seen.has(cand.toLowerCase())) continue;
    seen.add(cand.toLowerCase());
    scored.push({ text: cand, syllables: countSyllables(cand) });
  }
  // lines on the target first; when no whole-phrase cut lands there, the nearest ones
  // that clearly improve the line (at least two syllables closer) still help
  const closer = (a: Alt) => Math.abs(a.syllables - target) < Math.abs(baseCount - target) - 1;
  const bands: Array<(a: Alt) => boolean> = [(a) => near(a.syllables), (a) => Math.abs(a.syllables - target) <= 2, closer];
  for (const ok of bands) {
    for (const a of scored) if (ok(a) && !result.includes(a)) result.push(a);
    result.sort((a, b) => Math.abs(a.syllables - target) - Math.abs(b.syllables - target));
    if (result.length > 3) result.length = 3;
    if (result.length) break;
  }
  return result.slice(0, 3);
}
