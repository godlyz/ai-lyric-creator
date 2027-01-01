"use client";
import { rewriteLine } from "@/lib/lyrics/rewrite";

import { useEffect, useRef, useState } from "react";
import { ToolFrame, Fields, Field, PrimaryAction } from "@/components/Layout";
import type { UiStrings } from "@/lib/ui-strings";
import { fill } from "@/lib/ui-strings";
import { useOperationTag } from "@/lib/operation-tag";
import { GENRES, genreTarget, isGenre, analyseDraft } from "@/lib/lyrics/genres";
import { writeDraft, type DraftLine } from "@/lib/lyrics/draft";
import { countSyllables } from "@/lib/lyrics/syllables";

type Props = { t: UiStrings; sample: { topic: string; genre: string; details: string }; freeAccount: boolean };

type Sheet = { tag: string | null; text: string; id: number };
type Phase = { label: string; share: number };

export default function LyricCreatorTool({ t, sample, freeAccount }: Props) {
  const [topic, setTopic] = useState("");
  const [genreId, setGenreId] = useState("Pop");
  const [details, setDetails] = useState("");
  const [sheet, setSheet] = useState<Sheet[]>([]);
  const [shown, setShown] = useState(0);
  const [phase, setPhase] = useState(0);
  const [state, setState] = useState<"idle" | "working" | "success" | "error">("idle");
  const [seed, setSeed] = useState(1);
  const [history, setHistory] = useState<Sheet[][]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [editText, setEditText] = useState("");
  const [alts, setAlts] = useState<string[] | null>(null);
  const [lineBusy, setLineBusy] = useState(false);
  const [lineError, setLineError] = useState<string | null>(null);
  const [upgrade, setUpgrade] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const topicRef = useRef<HTMLInputElement>(null);
  const timers = useRef<number[]>([]);
  const opRef = useOperationTag();
  const genre = isGenre(genreId) ? genreId : "Pop";
  const target = genreTarget(genre);
  const ready = topic.trim().length > 0;
  const total = sheet.length;

  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), []);

  // The draft arrives section by section: the visitor watches the sheet fill where it lands.
  function run() {
    if (!ready) {
      topicRef.current?.focus();
      return;
    }
    const lines = writeDraft(topic, genre, details, seed + topic.length + details.length).lines;
    const withIds = lines.map((l, i) => ({ ...l, id: i }));
    timers.current.forEach((id) => window.clearTimeout(id));
    setSheet(withIds);
    setShown(0);
    setSelected(null);
    setAlts(null);
    setLineError(null);
    setHistory([]);
    setState("working");
    const sections: number[] = [];
    withIds.forEach((l, i) => l.tag && sections.push(i));
    if (!sections.includes(0)) sections.unshift(0);
    const last = withIds.length;
    const stops = [...sections, last];
    setPhase(0);
    stops.forEach((stop, index) => {
      const id = window.setTimeout(() => {
        setShown(stop);
        setPhase(index + 1);
        if (index === stops.length - 1) setState("success");
      }, 220 * (index + 1));
      timers.current.push(id);
    });
  }

  function again() {
    setSeed((s) => s + 1);
    setTopic((current) => current); // keep the visitor's input
    setState("idle");
    window.setTimeout(run, 0);
  }

  function pushHistory(next: Sheet[]) {
    setHistory((h) => [...h, sheet]);
    setSheet(next);
  }

  function undo() {
    setHistory((h) => {
      if (!h.length) return h;
      setSheet(h[h.length - 1]);
      return h.slice(0, -1);
    });
    setStatus(t.lcUndo);
  }

  function pick(id: number) {
    setSelected(id);
    setEditText(sheet.find((l) => l.id === id)?.text ?? "");
    setAlts(null);
    setLineError(null);
    setUpgrade(false);
  }

  function applyEdit() {
    if (selected === null || !editText.trim()) return;
    pushHistory(sheet.map((l) => (l.id === selected ? { ...l, text: editText.trim() } : l)));
    setAlts(null);
    setSelected(null);
  }

  function useAlt(alt: string) {
    if (selected === null) return;
    pushHistory(sheet.map((l) => (l.id === selected ? { ...l, text: alt } : l)));
    setAlts(null);
    setSelected(null);
  }

  async function rewrite() {
    if (selected === null) return;
    setLineBusy(true);
    setLineError(null);
    setUpgrade(false);
    setAlts(null);
    try {
      // Sales are closed, so every visitor gets the in-browser rewrite: it keeps the rhyme word.
      const list = rewriteLine(editText.trim(), target).map((a) => a.text);
      if (!list.length) {
        setLineError(t.lcRewriteNone);
        return;
      }
      setAlts(list);
    } catch {
      setLineError(t.lcRewriteError);
    } finally {
      setLineBusy(false);
    }
  }

  async function download() {
    setStatus(null);
    try {
      // Plain-text export is built in the browser; nothing is uploaded.
      const text = sheet.map((l) => (l.tag ? `[${l.tag}]` : l.text)).join("\n") + "\n";
      const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "lyrics.txt";
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch {
      setStatus(t.lcExportError);
    }
  }

  function copy() {
    const text = sheet.map((l) => (l.tag ? `[${l.tag}]` : l.text)).join("\n");
    navigator.clipboard?.writeText(text).then(
      () => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1600);
      },
      () => setStatus(t.lcExportError),
    );
  }

  const phaseLabels: Phase[] = [];
  sheet.forEach((l) => l.tag && phaseLabels.push({ label: l.tag, share: 0 }));
  const phases = Math.max(1, phaseLabels.length);
  const progress = state === "working" ? Math.min(100, Math.round((phase / phases) * 100)) : 0;
  const currentPhase = phaseLabels[Math.min(phase, phases - 1)]?.label ?? "";
  const analysed = state === "success" ? analyseDraft(sheet.map((l) => l.text), genre) : [];

  const visible = sheet.slice(0, shown);

  return (
    <div data-capability="lyric-creator" data-operation="lyric-creator" data-state={state}>
    <ToolFrame
      id="tool"
      label={t.lcToolLabel}
      state={state}
      className="al-tool al-lyric"
      options={<span ref={opRef} hidden />}
      optionsLabel={t.lcMoreOptions}
      input={
        <div className="al-input">
          <Fields>
            <Field label={t.lcTopicLabel} htmlFor="lc-topic">
              <input
                ref={topicRef}
                id="lc-topic"
                data-tool-input="topic"
                type="text"
                value={topic}
                placeholder={t.lcTopicPlaceholder}
                onChange={(e) => setTopic(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") run();
                }}
              />
            </Field>
            <Field label={t.lcGenreLabel} htmlFor="lc-genre">
              <select id="lc-genre" data-tool-input="genre" value={genreId} onChange={(e) => setGenreId(e.target.value)}>
                {GENRES.map((g) => (
                  <option key={g.id} value={g.id}>
                    {fill(t.lcGenreOption, { genre: g.id, n: genreTarget(g.id) })}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t.lcDetailsLabel} htmlFor="lc-details" className="al-details">
              <input
                id="lc-details"
                data-tool-input="details"
                type="text"
                value={details}
                placeholder={t.lcDetailsPlaceholder}
                onChange={(e) => setDetails(e.target.value)}
              />
            </Field>
          </Fields>
          <div className="al-start">
            {state === "working" ? (
              <div
                className="al-progress"
                role="progressbar"
                aria-label={t.lcProgress}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
              >
                <span className="al-progress-bar" style={{ width: `${progress}%` }} />
                <span className="al-progress-text">
                  {fill(t.lcWorking, { section: currentPhase })}
                </span>
              </div>
            ) : (
              <PrimaryAction
                data-tool-run="lyric-creator"
                data-jtbd-action
                className={state === "success" ? "al-again" : undefined}
                aria-disabled={!ready}
                onClick={state === "success" ? again : run}
                hint={!ready ? t.lcNotReady : undefined}
              >
                {state === "success" ? t.lcAgain : t.lcStart}
              </PrimaryAction>
            )}
            <button
              type="button"
              className="al-link"
              data-demo-sample
              data-shipsite-sample
              onClick={() => {
                setTopic(sample.topic);
                setGenreId(sample.genre);
                setDetails(sample.details);
              }}
            >
              {t.lcSample}
            </button>
          </div>
        </div>
      }
      result={
        // Nothing stands in for a result before there is one: the column opens when the draft lands.
        visible.length ? (
        <div className="al-result al-result-enter" data-tool-output="lyric-creator" aria-live="polite">
            <>
              <p className="al-result-head">
                <strong>{t.lcResultLabel}</strong>
                <span className="al-summary">{fill(t.lcSyllables, { n: target })}</span>
              </p>
              <ol className="al-lines al-sheet">
                {visible.map((l, i) =>
                  l.tag ? (
                    <li key={l.id} className="al-tag">
                      [{l.tag}]
                    </li>
                  ) : (
                    <li key={l.id} className="al-line" data-lyric-line data-syllables={state === "success" ? analysed[i]?.syllables : undefined}>
                      <button
                        type="button"
                        className={selected === l.id ? "al-line-text is-selected" : "al-line-text"}
                        aria-pressed={selected === l.id}
                        aria-label={fill(t.lcLineButton, { line: l.text })}
                        onClick={() => pick(l.id)}
                      >
                        {l.text}
                      </button>
                      {state === "success" && analysed[i] ? (
                        <>
                          <span className="al-count">{analysed[i].syllables}</span>
                          {analysed[i].rhyme ? <span className="al-letter">{analysed[i].rhyme}</span> : null}
                          {analysed[i].flag ? <span className="al-flag">{flagText(t, analysed[i].flag!)}</span> : null}
                        </>
                      ) : null}
                    </li>
                  ),
                )}
              </ol>
              {state === "success" ? (
                <div className="al-sheet-actions">
                  <button type="button" className="al-btn" onClick={copy}>
                    {copied ? t.lcCopied : t.lcCopy}
                  </button>
                  <button type="button" className="al-btn" data-tool-download="txt" onClick={download}>
                    {t.lcDownload}
                  </button>
                  {history.length ? (
                    <button type="button" className="al-btn" onClick={undo}>
                      {t.lcUndo}
                    </button>
                  ) : null}
                  {status ? (
                    <p className="al-status" role="status">
                      {status}
                    </p>
                  ) : null}
                </div>
              ) : null}
              {selected !== null ? (
                <div className="al-line-panel" data-line-rewrite>
                  <label className="al-panel-label" htmlFor="lc-edit">
                    {t.lcLineEdit}
                  </label>
                  <div className="al-edit-row">
                    <input id="lc-edit" type="text" value={editText} onChange={(e) => setEditText(e.target.value)} />
                    <button type="button" className="al-btn" onClick={applyEdit} disabled={!editText.trim()}>
                      {t.lcApply}
                    </button>
                  </div>
                  <div className="al-edit-row">
                    <button type="button" className="al-btn al-btn-strong" aria-busy={lineBusy} disabled={lineBusy || !editText.trim()} onClick={rewrite}>
                      {lineBusy ? t.lcRewriting : t.lcRewrite}
                    </button>
                    <button type="button" className="al-link" onClick={() => setSelected(null)}>
                      {t.lcAltsClose}
                    </button>
                  </div>
                  {lineError ? (
                    <p className="al-error" role="alert">
                      {lineError}{" "}
                      <button type="button" className="al-link" onClick={rewrite}>
                        {t.lcRetry}
                      </button>
                    </p>
                  ) : null}
                  {alts ? (
                    <ol className="al-alts" data-lyric-alternatives>
                      {alts.map((alt, i) => {
                        const diff = countSyllables(alt) - target;
                        return (
                          <li key={i}>
                            <span className="al-alt-text">{alt}</span>
                            <span className="al-flag">{flagText(t, diff)}</span>
                            <button type="button" className="al-btn" onClick={() => useAlt(alt)}>
                              {t.lcAltUse}
                            </button>
                          </li>
                        );
                      })}
                    </ol>
                  ) : null}
                  {upgrade && freeAccount ? (
                    <div className="al-upgrade" data-shipsite-paywall data-shipsite-cta data-shipsite-moment="result">
                      <p className="al-upgrade-title">{t.lcUpgradeTitle}</p>
                      <ul>
                        <li>{t.lcUpgradeBullet1}</li>
                        <li>{t.lcUpgradeBullet2}</li>
                        <li>{t.lcUpgradeBullet3}</li>
                      </ul>
                      <p className="al-upgrade-note">{t.lcUpgradeWorkaround}</p>
                      <button type="button" className="al-link" onClick={() => setUpgrade(false)}>
                        {t.lcUpgradeDismiss}
                      </button>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </>
        </div>
        ) : null
      }
    />
  </div>
  );
}

function flagText(t: UiStrings, flag: string | number): string {
  if (typeof flag === "number") return flag < 0 ? fill(t.lcShort, { n: -flag }) : flag > 0 ? fill(t.lcOver, { n: flag }) : t.lcOnTarget;
  const m = /^(\d+) (short|over)$/.exec(flag);
  if (!m) return flag;
  return fill(m[2] === "short" ? t.lcShort : t.lcOver, { n: m[1] });
}
