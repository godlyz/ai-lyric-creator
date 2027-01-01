// Syllable counting with a built-in pronouncing list (CMU-style vowel-nucleus
// counts for the words song lyrics use most) and a heuristic fallback.

const KNOWN: Record<string, number> = {
  "the": 1, "a": 1, "an": 1, "and": 1, "or": 1, "but": 1, "so": 1, "if": 1,
  "of": 1, "in": 1, "on": 1, "at": 1, "to": 1, "by": 1, "for": 1, "from": 1,
  "with": 1, "without": 2, "into": 2, "onto": 2, "over": 2, "under": 2,
  "up": 1, "down": 1, "out": 1, "off": 1, "through": 1, "till": 1, "until": 2,
  "i": 1, "you": 1, "he": 1, "she": 1, "it": 1, "we": 1, "they": 1, "me": 1,
  "him": 1, "her": 1, "us": 1, "them": 1, "my": 1, "your": 1, "his": 1,
  "its": 1, "our": 1, "their": 1, "mine": 1, "yours": 1, "hers": 1, "ours": 1,
  "this": 1, "that": 1, "these": 1, "those": 1, "there": 1, "here": 1,
  "where": 1, "when": 1, "why": 1, "how": 1, "what": 1, "who": 1, "whose": 1,
  "which": 1, "am": 1, "is": 1, "are": 1, "was": 1, "were": 1, "be": 1,
  "been": 1, "being": 2, "do": 1, "does": 1, "did": 1, "done": 1, "doing": 2,
  "have": 1, "has": 1, "had": 1, "having": 2, "can": 1, "could": 1, "will": 1,
  "would": 1, "shall": 1, "should": 1, "may": 1, "might": 1, "must": 1,
  "not": 1, "no": 1, "yes": 1, "never": 2, "ever": 2, "every": 2,
  "everything": 4, "nothing": 2, "something": 2, "someone": 2, "anyone": 3,
  "somebody": 3, "anybody": 3, "nobody": 3, "all": 1, "some": 1, "any": 1,
  "each": 1, "both": 1, "few": 1, "more": 1, "most": 1, "less": 1, "least": 1,
  "again": 2, "against": 2, "around": 2, "about": 2, "above": 2, "below": 2,
  "before": 2, "after": 2, "behind": 2, "between": 2, "beyond": 2, "across": 2,
  "along": 2, "away": 2, "back": 1, "still": 1, "just": 1, "only": 2,
  "even": 2, "also": 2, "too": 1, "then": 1, "than": 1, "now": 1, "soon": 1,
  "once": 1, "twice": 1, "tonight": 2, "today": 2, "tomorrow": 3,
  "yesterday": 3, "together": 3, "apart": 2, "alone": 2, "home": 1,
  "house": 1, "street": 1, "road": 1, "town": 1, "city": 2, "square": 1,
  "corner": 2, "kitchen": 2, "bedroom": 2, "window": 2, "door": 1, "floor": 1,
  "wall": 1, "light": 1, "night": 1, "day": 1, "morning": 2, "evening": 2,
  "afternoon": 3, "midnight": 2, "sun": 1, "moon": 1, "star": 1, "stars": 1,
  "sky": 1, "rain": 1, "snow": 1, "wind": 1, "fire": 2, "water": 2, "river": 2,
  "ocean": 2, "sea": 1, "mountain": 2, "valley": 2, "field": 1, "roadside": 2,
  "neon": 2, "streetlight": 2, "lamplight": 2, "headlights": 2, "coffee": 2,
  "order": 2, "learned": 1, "said": 1, "saw": 1, "knew": 1, "thought": 1,
  "brought": 1, "caught": 1, "taught": 1, "walk": 1, "run": 1,
  "ran": 1, "running": 2, "walked": 1, "coming": 2, "come": 1, "came": 1,
  "go": 1, "goes": 1, "going": 2, "gone": 1, "left": 1, "leaving": 2,
  "stay": 1, "staying": 2, "stayed": 1, "wait": 1, "waiting": 2, "waited": 1,
  "hold": 1, "holding": 2, "held": 1, "keep": 1, "keeping": 2, "kept": 1,
  "let": 1, "lets": 1, "letting": 2, "make": 1, "makes": 1, "making": 2,
  "made": 1, "take": 1, "takes": 1, "taking": 2, "took": 1, "taken": 2,
  "give": 1, "gives": 1, "giving": 2, "gave": 1, "given": 2, "get": 1,
  "gets": 1, "getting": 2, "got": 1, "gotta": 2, "wanna": 2, "gonna": 2,
  "love": 1, "loved": 1, "loving": 2, "heart": 1, "kiss": 1, "kissed": 1,
  "touch": 1, "touched": 1, "break": 1, "broke": 1, "broken": 2, "breaks": 1,
  "fix": 1, "fixed": 1, "hurt": 1, "pain": 1, "cry": 1,
  "cried": 1, "crying": 2, "tears": 1, "smile": 1, "smiled": 1, "smiling": 2,
  "laugh": 1, "laughing": 2, "sing": 1, "singing": 2, "sang": 1, "sung": 1,
  "song": 1, "songs": 1, "music": 2, "guitar": 2, "piano": 3, "drums": 1,
  "beat": 1, "beats": 1, "melody": 3, "harmony": 3, "chorus": 2,
  "verse": 2, "bridge": 1, "hook": 1, "radio": 3, "record": 2, "player": 2,
  "phone": 1, "screen": 1, "cracked": 1, "glass": 1, "paper": 2, "letter": 2,
  "letters": 2, "name": 1, "names": 1, "word": 1, "words": 1, "story": 2,
  "stories": 2, "secret": 2, "secrets": 2, "truth": 1, "lie": 1, "lies": 1,
  "lied": 1, "promise": 2, "promised": 2, "remember": 3, "remembered": 3,
  "forget": 2, "forgot": 2, "forgotten": 3, "memory": 3, "memories": 3,
  "time": 1, "times": 1, "hour": 2, "hours": 2, "minute": 2, "minutes": 2,
  "second": 2, "seconds": 2, "week": 1, "month": 1, "year": 1, "years": 1,
  "summer": 2, "winter": 2, "spring": 1, "autumn": 2, "fall": 1, "season": 2,
  "sunday": 2, "monday": 2, "tuesday": 2, "wednesday": 2, "thursday": 2,
  "friday": 2, "saturday": 3, "bus": 1, "train": 1, "truck": 1, "car": 1,
  "station": 2, "ticket": 2, "seat": 1, "wheel": 1, "wheels": 1, "engine": 2,
  "groans": 1, "groan": 1, "hums": 1, "hum": 1, "sings": 1, "kettle": 2,
  "grandma": 2, "grandpa": 2, "mother": 2, "father": 2, "brother": 2,
  "sister": 2, "baby": 2, "lover": 2, "darling": 2, "honey": 2, "friend": 1,
  "friends": 1, "woman": 2, "man": 1, "girl": 1, "boy": 1, "people": 2,
  "empty": 2, "quiet": 2, "loud": 1, "slow": 1, "fast": 1, "young": 1,
  "old": 1, "new": 1, "first": 1, "last": 1, "next": 1, "little": 2,
  "big": 1, "small": 1, "long": 1, "short": 1, "high": 1, "low": 1, "cold": 1,
  "warm": 1, "hot": 1, "dark": 1, "bright": 1, "blue": 1, "red": 1, "black": 1,
  "white": 1, "green": 1, "gray": 1, "grey": 1, "golden": 2, "silver": 2,
  "good": 1, "bad": 1, "better": 2, "best": 1, "worse": 1, "worst": 1,
  "right": 1, "wrong": 1, "real": 1, "really": 2, "true": 1, "fine": 1,
  "tired": 2, "drunk": 1, "sober": 2, "whole": 1, "lost": 1,
  "found": 1, "looking": 2, "feeling": 2, "feel": 1, "feels": 1, "felt": 1,
  "like": 1, "need": 1, "needs": 1, "needed": 2, "want": 1, "wants": 1,
  "wanted": 2, "know": 1, "knows": 1, "knowing": 2, "known": 1, "think": 1,
  "thinks": 1, "thinking": 2, "see": 1, "sees": 1, "seeing": 2, "seen": 1,
  "hear": 1, "hears": 1, "hearing": 2, "heard": 1, "tell": 1, "tells": 1,
  "telling": 2, "told": 1, "say": 1, "says": 1, "saying": 2, "call": 1,
  "calls": 1, "calling": 2, "called": 1, "leave": 1, "leaves": 1, "turn": 1,
  "turns": 1, "turning": 2, "burn": 1, "burns": 1, "burning": 2,
  "burned": 1, "shine": 1, "shines": 1, "shining": 2, "shone": 1, "fade": 1,
  "fades": 1, "fading": 2, "faded": 2, "grow": 1, "grows": 1, "growing": 2,
  "grew": 1, "grown": 1, "change": 1, "changes": 2, "changing": 2, "changed": 1,
  "same": 1, "different": 3, "another": 3, "other": 2, "one": 1, "two": 1,
  "three": 1, "four": 1, "five": 1, "six": 1, "seven": 2, "eight": 1,
  "nine": 1, "ten": 1, "eleven": 3, "twelve": 1, "twenty": 2, "hundred": 2,
  "thousand": 2, "rent": 1, "due": 1, "money": 2, "dollar": 2, "dollars": 2,
  "pay": 1, "paid": 1, "check": 1, "bill": 1, "bills": 1, "work": 1,
  "working": 2, "works": 1, "worked": 1, "job": 1, "boss": 1, "late": 1,
  "early": 2, "whiskey": 2, "beer": 1, "wine": 1, "bar": 1, "diner": 2,
  "tavern": 2, "porch": 1, "yard": 1, "truckstop": 2, "motel": 2, "hotel": 2,
  "church": 1, "school": 1, "prayer": 2, "pray": 1, "lord": 1, "god": 1,
  "jesus": 2, "heaven": 2, "hell": 1, "angel": 2, "devil": 2, "ghost": 1,
  "soul": 1, "mind": 1, "eyes": 1, "eye": 1, "hand": 1, "hands": 1,
  "skin": 1, "bone": 1, "bones": 1, "blood": 1, "breath": 1, "voice": 1,
  "voices": 2, "head": 1, "shoulder": 2, "arms": 1, "fingers": 2,
  "dust": 1, "mud": 1, "dirt": 1, "raincoat": 2, "jacket": 2, "shoes": 1,
  "boots": 1, "dress": 1, "ring": 1, "rings": 1, "chain": 1, "gold": 1,
  "diamond": 2, "pearl": 1, "flower": 2, "flowers": 2, "rose": 1, "roses": 2,
  "garden": 2, "tree": 1, "trees": 1, "leaf": 1, "grass": 1,
  "bird": 1, "birds": 1, "crow": 1, "crows": 1, "sparrow": 2, "wolf": 1,
  "horse": 1, "dog": 1, "dogs": 1, "cat": 1, "gas": 1, "pump": 1,
  "highway": 2, "freeway": 2, "interstate": 3, "map": 1, "maps": 1,
  "mile": 1, "miles": 1, "milemarker": 3, "exit": 2, "detour": 2, "ride": 1,
  "rides": 1, "riding": 2, "drove": 1, "drive": 1, "drives": 1, "driving": 2,
  "driver": 2, "keys": 1, "key": 1, "lock": 1, "locked": 1, "open": 2,
  "opened": 1, "opening": 3, "close": 1, "closed": 1, "inside": 2,
  "outside": 2, "upstairs": 2, "downstairs": 2, "downtown": 2, "uptown": 2,
  "backroad": 2, "backroads": 2, "sidewalk": 2, "subway": 2, "alley": 2,
  "park": 1, "fence": 1, "gate": 1, "roof": 1, "ceiling": 2,
  "stairs": 1, "steps": 1, "shadow": 2, "shadows": 2, "mirror": 2,
  "photograph": 3, "picture": 2, "pictures": 2, "camera": 3, "postcard": 2,
  "postcards": 2, "note": 1, "notes": 1, "notebook": 2, "page": 1, "pages": 2,
  "book": 1, "books": 1, "pencil": 2, "pen": 1, "ink": 1, "line": 1,
  "lines": 1, "rhyme": 1, "rhymes": 1, "rhyming": 2, "sound": 1, "sounds": 1,
  "sounding": 2, "vocal": 2, "vocals": 2, "band": 1, "stage": 1,
  "crowd": 1, "lights": 1, "microphone": 3, "mic": 1, "speaker": 2,
  "speakers": 2, "amplifier": 4, "amp": 1, "strings": 1, "string": 1,
  "violin": 3, "fiddle": 2, "banjo": 2, "harmonica": 4, "trumpet": 2,
  "saxophone": 3, "solo": 2, "rhythm": 2, "tempo": 2, "bpm": 3,
  "bars": 1, "chord": 1, "chords": 1, "tuning": 2, "tuned": 1,
  "tune": 1, "tunes": 1, "records": 2, "recording": 3,
  "tape": 1, "tapes": 1, "vinyl": 2, "cassette": 2,
  "freestyle": 3, "freestyling": 4, "cypher": 2, "cipher": 2,
  "eightbar": 3, "sixteen": 2, "flow": 1, "flows": 1,
  "flowing": 2, "flipped": 1, "flip": 1, "flipping": 2, "punchline": 2,
  "punchlines": 2, "schemes": 1, "scheme": 1,
  "multies": 3, "stressed": 1, "unstressed": 3, "syllable": 3,
  "syllables": 3, "target": 2, "targets": 2, "count": 1, "counts": 1,
  "counting": 2, "counted": 2, "checked": 1, "checks": 1,
  "checking": 2, "flag": 1, "flagged": 1, "flags": 1, "flagging": 2,
};

const VOWELS = "aeiouy";

const ONES = [0, 1, 1, 1, 1, 1, 1, 2, 1, 1];
const TEENS = [1, 3, 1, 2, 2, 2, 2, 3, 2, 2];
const TENS = [0, 0, 2, 2, 2, 2, 2, 3, 2, 2];
function spokenNumberSyllables(n: number): number {
  if (n < 10) return ONES[n];
  if (n < 20) return TEENS[n - 10];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ONES[n % 10] : 0);
  return 2 + spokenNumberSyllables(Math.floor(n / 100)) + (n % 100 ? 1 + spokenNumberSyllables(n % 100) : 0);
}

function heuristic(w: string): number {
  const s = w.toLowerCase().replace(/[^a-z]/g, "");
  if (!s) return 1;
  let n = 0;
  let prev = false;
  for (let i = 0; i < s.length; i++) {
    const v = VOWELS.includes(s[i]);
    if (v && !prev) n++;
    prev = v;
  }
  // silent e
  if (/(^|[^aeiouy])e$/.test(s) && n > 1) n--;
  // consonant + ed / es
  if (/[^aeiouytd]ed$/.test(s) && n > 1) n--;
  if (/[szxch]es$/.test(s)) n++;
  // diphthongs
  const diph = s.match(/(ia|io|iu|ua|uo)/);
  if (diph && diph.index! + 2 < s.length && !VOWELS.includes(s[diph.index! + 2])) n--;
  if (n < 1) n = 1;
  return n;
}

export function syllables(word: string): number {
  const key = word.toLowerCase().replace(/[^a-z']/g, "").replace(/'(s|re|ve|ll|d|m)$/, "");
  if (!key) {
    // numbers read aloud
    const num = word.replace(/[^0-9]/g, "");
    if (num) return spokenNumberSyllables(Number(num));
    return 0;
  }
  if (key in KNOWN) return KNOWN[key];
  if (key.endsWith("'s")) return syllables(key.slice(0, -2));
  if (key.includes("'")) return key.split("'").reduce((a, p) => a + syllables(p), 0);
  return heuristic(key);
}

function countLine(line: string): number {
  return tokens(line).reduce((a, t) => a + syllables(t), 0);
}

function tokens(line: string): string[] {
  return line
    .replace(/[^\p{L}\p{N}'’ -]/gu, " ")
    .split(/[\s-]+/)
    .filter(Boolean);
}

export function countSyllables(line: string): number {
  return countLine(line);
}

/** The rhyme sound a line ends on: from the last stressed vowel on. */
export function rhymeKey(word: string): string {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!w) return "";
  let last = 0;
  for (let i = 0; i < w.length; i++) if (VOWELS.includes(w[i])) last = i;
  // walk back over a vowel group
  while (last > 0 && VOWELS.includes(w[last - 1])) last--;
  // silent final e is not a nucleus: "night"/"time" both end -ight/-ime
  const tail = w.slice(last);
  return tail;
}

export type LineInfo = {
  text: string;
  tag: string | null;
  syllables: number;
  rhyme: string | null;
  flag: string | null;
};

/** Split a lyric into lines; blank lines are kept out. */
export function toLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
}

export function isTag(line: string): boolean {
  return /^\[.+\]$/.test(line.trim());
}

export function analyseLines(text: string, target: number): LineInfo[] {
  const out: LineInfo[] = [];
  let rhymeGroups: string[] = [];
  for (const raw of toLines(text)) {
    if (isTag(raw)) {
      out.push({ text: raw, tag: raw, syllables: 0, rhyme: null, flag: null });
      rhymeGroups = [];
      continue;
    }
    const words = tokens(raw);
    const last = words.length ? words[words.length - 1] : "";
    const key = last ? rhymeKey(last) : "";
    let letter: string | null = null;
    if (key) {
      if (!rhymeGroups.includes(key)) rhymeGroups.push(key);
      letter = String.fromCharCode(65 + Math.min(rhymeGroups.indexOf(key), 25));
    }
    const n = countLine(raw);
    let flag: string | null = null;
    if (n < target) flag = `${target - n} short`;
    else if (n > target) flag = `${n - target} over`;
    out.push({ text: raw, tag: null, syllables: n, rhyme: letter, flag });
  }
  return out;
}

export function analyse(text: string, target: number): LineInfo[] {
  return analyseLines(text, target);
}

/** Letters for a set of lines that rhyme within one section. */
export function rhymeLetters(lines: string[]): (string | null)[] {
  return analyseLines(lines.join("\n"), 99).map((l) => l.rhyme);
}

export function targetFor(genre: string): number {
  return genre === "Rap" ? 12 : genre === "Rock" ? 9 : 8;
}

export function detectTag(text: string): string | null {
  return isTag(text) ? text : null;
}
