# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
_(none yet)_

## Open issues
- 2027-01-01 · Events delivery is implemented on this site (dedicated D1 ai-lyric-creator-events prod / ai-lyric-creator-events-preview preview, bound as DB in [env.*] of wrangler.toml, migrations 0001+0002 applied remote, /api/_site/e — why: check_site_setup returned database_map_unverified because the deployed Worker predates the binding; the platform deploys the passing commit only after handoff, so live verification was deferred, not done. Never post probes/tests to production. (from run_17f56f16-d34)
- 2027-01-01 · Out of scope for the analytics-install patch (reported separately): the earlier instruction's event-delivery/database part (shipping measured events to a verified authorized event target) was NOT implemented — no verifie — why: Task brief 2026-12-29: "Do NOT touch the event-delivery/database part of the previous instruction: without a verified authorized event target it is out of scope for this patch and must be reported separately." (from run_5bdf9770-17a)
- 2026-12-29 · PRD 把音节计数器列为上线后工具，但 /syllable-counter/ 的冻结文案已承诺粘贴即计数；设计契约按文案把它声明为真实浏览器工具，需站长确认或改文案。 — why: 工具规格要求文案承诺的每个输入和输出都有对应控件，否则 QA 会拦下这一页。 (from run_a95794f7-83b-design)

## Lessons
_(none yet)_
