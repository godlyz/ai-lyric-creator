import { analyseLines, targetFor, type LineInfo } from "./syllables";

export type Genre = "Pop" | "Country" | "Rap" | "Rock";

export const GENRES: { id: Genre; beats: string; feel: string }[] = [
  { id: "Pop", beats: "4/4 at 100–120 BPM", feel: "tight hooks" },
  { id: "Country", beats: "4/4 at 90–110 BPM with a two-step feel", feel: "plain words" },
  { id: "Rap", beats: "4/4 at 70–95 BPM (half-time)", feel: "dense flow" },
  { id: "Rock", beats: "4/4 at 110–140 BPM", feel: "pushed phrasing" },
];

export const GENRE_IDS = GENRES.map((g) => g.id);

export function isGenre(v: string | null | undefined): v is Genre {
  return !!v && GENRE_IDS.includes(v as Genre);
}

export function genreTarget(genre: string): number {
  return targetFor(genre);
}

export function analyseDraft(lines: string[], genre: string): LineInfo[] {
  return analyseLines(lines.join("\n"), genreTarget(genre));
}
