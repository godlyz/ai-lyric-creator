"use client";

import { useMemo, useState } from "react";
import { useOperationTag } from "@/lib/operation-tag";
import { ToolFrame, Fields, Field, PrimaryAction } from "@/components/Layout";
import type { UiStrings } from "@/lib/ui-strings";
import { fill } from "@/lib/ui-strings";
import { analyseLines } from "@/lib/lyrics/syllables";
import { GENRES, genreTarget } from "@/lib/lyrics/genres";

type Props = { t: UiStrings; initial: string; initialGenre: string; sample: string };

type Row = { tag: string | null; text: string; syllables: number; rhyme: string | null; flag: string | null };

export default function SyllableCounterTool({ t, initial, initialGenre, sample }: Props) {
  const opRef = useOperationTag();
  const [text, setText] = useState(initial);
  const [genreId, setGenreId] = useState(initialGenre);
  // The sheet shows the text as it stood when the visitor last pressed Count (or typed), not a half-edited line.
  const [runText, setRunText] = useState(initial);
  const genre = GENRES.find((g) => g.id === genreId) ?? null;
  const rows = useMemo<Row[]>(
    () => analyseLines(runText, genre ? genreTarget(genre.id) : 0).map((l) => ({ ...l, tag: l.tag ? l.tag.slice(1, -1) : null })),
    [runText, genre],
  );
  const counted = rows.filter((r) => !r.tag);
  const off = counted.filter((r) => r.flag).length;
  const hasResult = counted.length > 0;

  return (
    <div data-capability="syllable-counter" data-operation="syllable-counter" data-state={hasResult ? "success" : "idle"}>
    <ToolFrame
      id="tool"
      label={t.scToolLabel}
      state={hasResult ? "success" : "idle"}
      className="al-tool"
      input={
        <div className="al-input">
          <span ref={opRef} hidden />
      <Fields>
            <Field label={t.scLinesLabel} htmlFor="sc-lines">
              <textarea
                id="sc-lines"
                data-tool-input="lines"
                rows={7}
                value={text}
                placeholder={t.scLinesPlaceholder}
                spellCheck={false}
                onChange={(e) => setText(e.target.value)}
              />
            </Field>
            <Field label={t.scGenreLabel} htmlFor="sc-genre">
              <select id="sc-genre" data-tool-input="genre" value={genreId} onChange={(e) => setGenreId(e.target.value)}>
                <option value="">{t.scGenreAuto}</option>
                {GENRES.map((g) => (
                  <option key={g.id} value={g.id}>
                    {fill(t.scGenreOption, { genre: g.id, n: genreTarget(g.id) })}
                  </option>
                ))}
              </select>
            </Field>
          </Fields>
          <div className="al-start">
            <PrimaryAction data-tool-run="syllable-counter" data-jtbd-action onClick={() => setRunText(text)}>
              {t.scCount}
            </PrimaryAction>
            <button type="button" className="al-link" data-demo-sample onClick={() => { setText(sample); setRunText(sample); }}>
              {t.scSample}
            </button>
            {text ? (
              <button type="button" className="al-link" onClick={() => { setText(""); setRunText(""); }}>
                {t.scClear}
              </button>
            ) : null}
          </div>
        </div>
      }
      result={
        <div className="al-result" data-tool-output="syllable-counter" aria-live="polite">
          <p className="al-result-head">
            <strong>{t.scResultLabel}</strong>
            {hasResult ? (
              <span className="al-summary">
                {off ? fill(t.scSummary, { lines: counted.length, off }) : fill(t.scSummaryAll, { lines: counted.length })}
              </span>
            ) : null}
          </p>
          {hasResult ? (
            <ol className="al-lines">
              {rows.map((r, i) =>
                r.tag ? (
                  <li key={i} className="al-tag">
                    {r.tag}
                  </li>
                ) : (
                  <li
                    key={i}
                    className="al-line"
                    data-counted-line
                    data-syllables={r.syllables}
                    data-rhyme={r.rhyme ?? undefined}
                    data-flag={r.flag ?? "ok"}
                  >
                    <span className="al-count">{r.syllables}</span>
                    <span className="al-text">{r.text}</span>
                    {r.rhyme ? <span className="al-letter">{r.rhyme}</span> : null}
                    {r.flag ? <span className="al-flag">{flagText(t, r.flag)}</span> : null}
                  </li>
                ),
              )}
            </ol>
          ) : (
            <p className="al-empty">{t.scEmpty}</p>
          )}
        </div>
      }
    />
    </div>
  );
}

function flagText(t: UiStrings, flag: string): string {
  const m = /^(\d+) (short|over)$/.exec(flag);
  if (!m) return flag;
  return fill(m[2] === "short" ? t.scShort : t.scOver, { n: m[1] });
}
