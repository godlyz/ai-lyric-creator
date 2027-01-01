// The built-in draft writer: a frame-and-rhyme-bank engine that fits every line
// to the genre's syllable target. It runs in the browser and costs nothing; the
// cloud model (line rewrites) is the paid step on top of it.
import { countSyllables } from "./syllables";

export type DraftLine = { text: string; tag: string | null };
export type DraftResult = { lines: DraftLine[]; engine: "frames" };

const SYLL = countSyllables;

/** Rhyme banks: every tail ends on its family's rhyme sound. */
const BANK = {
  night: {
    topic: ["at night", "till first light", "another night", "under street lights", "when the day turns to night"],
    detail: ["at night", "by streetlight", "till first light", "another night"],
    free: [
      { lead: "Same old story, same old", ends: ["night", "street", "town"] },
      { lead: "Somebody tell me if it's", ends: ["right", "true", "worth the fight"] },
      { lead: "I keep on thinking about", ends: ["last night", "that night", "you"] },
    ],
  },
  know: {
    topic: ["and I know", "wherever I go", "and I can't let go", "down a road I don't know", "like I already know"],
    detail: ["and I know", "and I can't let go", "wherever I go"],
    free: [
      { lead: "Nobody else has to", ends: ["know", "see", "go"] },
      { lead: "Tell me something I don't", ends: ["know", "feel", "hear"] },
      { lead: "I keep holding on and I", ends: ["know", "can't let go", "won't let go"] },
    ],
  },
  away: {
    topic: ["drifting away", "don't drift away", "coming back someday", "a thousand miles away", "like you never went away"],
    detail: ["drifting away", "coming back someday", "a thousand miles away"],
    free: [
      { lead: "And I watched it all slip", ends: ["away", "by", "out of view"] },
      { lead: "Come back before it fades", ends: ["away", "to grey", "out of reach"] },
      { lead: "If you hear this, don't turn", ends: ["away", "around", "your back"] },
    ],
  },
  heart: {
    topic: ["tearing me apart", "straight to my heart", "from the start", "playing the broken part", "like a shot through the dark"],
    detail: ["tearing me apart", "from the start", "straight to my heart"],
    free: [
      { lead: "Right from the", ends: ["start", "very start", "top"] },
      { lead: "I never meant to break your", ends: ["heart", "trust", "fall to bits"] },
      { lead: "You were there right from the", ends: ["start", "first day", "heart of it"] },
    ],
  },
  you: {
    topic: ["coming back to you", "and it's true", "like I do for you", "thinking of you", "all because of you"],
    detail: ["coming back to you", "and it's true", "thinking of you"],
    free: [
      { lead: "It was always", ends: ["you", "true", "me and you"] },
      { lead: "I've been waiting for", ends: ["you", "this", "one more sign"] },
      { lead: "And it was always", ends: ["you", "true", "us"] },
    ],
  },
  time: {
    topic: ["one more time", "till the end of time", "like the very first time", "and I'm losing time", "for the last time"],
    detail: ["one more time", "till the end of time", "like the first time"],
    free: [
      { lead: "Give me one more", ends: ["time", "chance", "night"] },
      { lead: "And I still remember that", ends: ["time", "night", "day"] },
      { lead: "I'd do it all again, every", ends: ["time", "single time", "day"] },
    ],
  },
} as const;

const FAMILIES = Object.keys(BANK) as (keyof typeof BANK)[];

const LEADS = {
  topic: ["All I've got is", "Still hung up on", "Everything comes back to", "Can't stop thinking about", "Like a record of"],
  detail: ["Holding on to", "Still thinking about", "Carrying", "All I've got is", "Can't stop thinking about"],
  v2topic: ["Everything comes back to", "Can't stop thinking about", "All I've got is", "Still hung up on"],
  v2detail: ["Carrying", "Still thinking about", "Holding on to"],
} as const;

const PADS = ["", "", ", oh", ", again", ", all night", ", just like always"];

const SECTIONS: { tag: string; lines: ("t" | "d" | "f" | "t2" | "d2")[] }[] = [
  { tag: "Verse 1", lines: ["t", "d", "f", "d"] },
  { tag: "Pre-Chorus", lines: ["f", "t", "f"] },
  { tag: "Chorus", lines: ["t", "f", "t", "f"] },
  { tag: "Verse 2", lines: ["t2", "d2", "f", "d2"] },
  { tag: "Bridge", lines: ["f", "t", "f"] },
  { tag: "Chorus", lines: ["t", "f", "t", "f"] },
];

type Ctx = { usedEnds: Set<string>; leadIdx: number };

function lastWord(s: string): string {
  const m = s.trim().match(/[a-z']+$/i);
  return (m ? m[0] : s).toLowerCase();
}

function score(line: string, target: number, ctx: Ctx, end: string): number {
  let s = Math.abs(SYLL(line) - target);
  if (SYLL(line) > target) s += 0.5; // a short line sings better than a crammed one
  if (ctx.usedEnds.has(end)) s += 3;
  if (/(^|\s)(a|the|this|that|to|of|on|in|is|and)\s+\1/i.test(line)) s += 2;
  return s;
}

function pick(cands: { line: string; end: string; pref: number }[], target: number, ctx: Ctx): string {
  let best = cands[0];
  let bestScore = Infinity;
  for (const c of cands) {
    const s = score(c.line, target, ctx, c.end) + c.pref;
    if (s < bestScore) {
      best = c;
      bestScore = s;
    }
  }
  ctx.usedEnds.add(best.end);
  return best.line;
}

const TAILPADS = ["", "", ", oh", ", again", ", all night", ", just like always", ", baby"];

type Kind = "topic" | "detail" | "t2" | "d2";

function best(cands: string[], target: number, ctx: Ctx): string {
  let bestLine = cands[0];
  let bestScore = Infinity;
  for (const line of cands) {
    const n = SYLL(line);
    const sc =
      (n === target ? 0 : Math.abs(n - target) + (n > target ? 1.5 : 0)) +
      (ctx.usedEnds.has(lastWord(line)) ? 3 : 0);
    if (sc < bestScore) {
      bestLine = line;
      bestScore = sc;
    }
  }
  ctx.usedEnds.add(lastWord(bestLine));
  return bestLine;
}

function familyFor(kind: Kind, fam: keyof typeof BANK): readonly string[] {
  return BANK[fam][kind === "detail" || kind === "d2" ? "detail" : "topic"];
}

// A pad only ever follows the whole phrase, so every line stays grammatical.
function topicLine(kind: Kind, text: string, fam: keyof typeof BANK, target: number, ctx: Ctx): string {
  const leadSet = kind === "topic" ? LEADS.topic : kind === "detail" ? LEADS.detail : kind === "t2" ? LEADS.v2topic : LEADS.v2detail;
  const lead = leadSet[ctx.leadIdx++ % leadSet.length];
  const cands: string[] = [];
  for (const tail of familyFor(kind, fam)) {
    for (const pad of TAILPADS) cands.push(`${lead} ${text}, ${tail}${pad}`);
    for (const pad of TAILPADS) cands.push(`${lead} ${text}${pad}`);
  }
  return best(cands, target, ctx);
}

function freeLine(fam: keyof typeof BANK, target: number, ctx: Ctx): string {
  const cands: string[] = [];
  BANK[fam].free.forEach((f) => {
    f.ends.forEach((end) => {
      TAILPADS.forEach((pad) => cands.push(`${f.lead} ${end}${pad}`));
    });
  });
  return best(cands, target, ctx);
}

const TARGETS: Record<string, number> = { Pop: 8, Rock: 9, Country: 8, Rap: 12, "Hip-Hop": 12, "R&B": 9, Folk: 8, Indie: 8, Metal: 10, EDM: 8, Soul: 9, "Drill": 11, "Afrobeats": 10, Latin: 9, Reggae: 9, Gospel: 8, "K-Pop": 9, "J-Pop": 9, "Country Pop": 8, "Lo-fi": 8 };

export function splitDetails(raw: string): [string, string] {
  const parts = raw.split(/[,;\n]|\band\b|\bwith\b/).map((p) => p.trim()).filter(Boolean);
  return [parts[0] ?? "", parts[1] ?? parts[0] ?? ""];
}

export function writeDraft(topicRaw: string, genre: string, detailsRaw: string, seed = 3): DraftResult {
  const topic = topicRaw.trim().replace(/[.!?]+$/, "");
  const [d1, d2] = splitDetails(detailsRaw);
  const target = TARGETS[genre] ?? 8;
  const ctx: Ctx = { usedEnds: new Set(), leadIdx: 0 };
  const fams = FAMILIES.slice().sort((a, b) => ((SYLL(a) + seed) % 3) - ((SYLL(b) + seed) % 3));
  const lines: DraftLine[] = [];
  SECTIONS.forEach((sec, si) => {
    lines.push({ text: `[${sec.tag}]`, tag: sec.tag });
    sec.lines.forEach((k, li) => {
      const fam = fams[(si + (li >> 1)) % fams.length];
      let text: string;
      if (k === "f") text = freeLine(fam, target, ctx);
      else {
        const kind: Kind = k === "t" ? "topic" : k === "d" ? "detail" : k;
        const source = kind === "detail" ? d1 : kind === "d2" ? d2 : topic;
        text = topicLine(kind, source, fam, target, ctx);
      }
      lines.push({ text, tag: null });
    });
  });
  return { lines, engine: "frames" };
}
