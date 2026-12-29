// The words the site's own code writes, in every language the site serves.
// Page copy lives in content/*.json; a client tool receives uiStringsFor(language).

/** Every string the site's code uses, in the primary language. */
const primary = {
  // chrome
  menuLabel: "Menu",
  navContact: "Contact",
  skip: "Skip to content",

  // syllable counter
  scToolLabel: "Syllable counter",
  scLinesLabel: "Your lyric, one line per row",
  scLinesPlaceholder: "I walk the empty street at night",
  scGenreLabel: "Target syllables per line",
  scGenreAuto: "No target, just count",
  scGenreOption: "{genre} · {n} syllables",
  scResultLabel: "Counted lines",
  scEmpty: "Your lines appear here with their syllable count and rhyme letter.",
  scSummary: "{lines} lines · {off} off target",
  scSummaryAll: "{lines} lines · all on target",
  scCount: "Count syllables",
  scClear: "Clear",
  scSample: "Try a sample",
  scShort: "{n} short",
  scOver: "{n} over",
  scSyllables: "{n} syllables",
  scTag: "Section tag",

  // lyric creator
  lcToolLabel: "Lyric writer",
  lcTopicLabel: "What is the song about?",
  lcTopicPlaceholder: "Missing the last bus home",
  lcGenreLabel: "Genre",
  lcDetailsLabel: "One or two real details (optional)",
  lcDetailsPlaceholder: "the 7 bus, Grandma's blue kettle",
  lcStart: "Write my draft",
  lcNotReady: "Add a topic to start",
  lcAgain: "Write another draft",
  lcWorking: "Writing your draft…",
  lcProgress: "Draft progress",
  lcResultLabel: "Your draft",
  lcLineButton: "Rewrite this line: {line}",
  lcAltsTitle: "Three alternatives",
  lcAltsClose: "Close alternatives",
  lcAltUse: "Use this line",
  lcAltShort: "{n} short of target",
  lcAltOver: "{n} over target",
  lcAltOn: "on target",
  lcRewriting: "Writing three alternatives…",
  lcRewriteNone: "No shorter alternative keeps this line's last word. Edit it by hand, or try a longer line.",
  lcRewriteError:"The alternatives did not come back. Your draft is unchanged. Try again.",
  lcRetry: "Try again",
  lcUpgradeTitle: "Want three stronger takes on every line?",
  lcUpgradeBullet1: "Cloud-model rewrites of any line, right on the sheet",
  lcUpgradeBullet2: "Full drafts from the same stronger model",
  lcUpgradeBullet3: "Export as .txt, PDF or MIDI",
  lcUpgradeButton: "Get Songwriter — $3.99/month",
  lcUpgradeTerms: "Cancel anytime.",
  lcUpgradeWorkaround: "The free draft and the Syllable Counter stay free.",
  lcSignedIn: "You're signed in: rewrites use your plan.",
  lcCopy: "Copy lyric",
  lcCopied: "Copied",
  lcDownload: "Download .txt",
  lcUndo: "Undo last change",
  lcSyllables: "{n} syllables",
  lcShort: "{n} short",
  lcOver: "{n} over",
  lcOnTarget: "on target",
  lcSample: "Start from a sample",
  lcDraftNote: "A first draft from the built-in writer: change any line, or tap one for three alternatives.",
  lcMoreOptions: "Add details",
  lcGenreOption: "{genre} · about {n} syllables a line",
  lcLineEdit: "This line, edited or as written",
  lcApply: "Use my edit",
  lcRewrite: "Give me three alternatives",
  lcEmpty: "Your draft lands here, section by section.",
  lcExportSignIn: "Export is for signed-in accounts. Use the account button at the top of the page.",
  lcExportError: "That did not work. Your draft is still here; try again.",
  lcUpgradeDismiss: "Keep working on the free draft",
  faqTitle: "Questions songwriters ask",
  closingAction: "Write lyrics now",
};
const pricing = {
  billingMonth: "Monthly",
  billingYear: "Yearly",
  freePlanAction: "Write a lyric free",
  checkoutClosed: "Checkout is not open yet",
  closingFallbackTitle: "Back to the tool",
  closingFallbackLine: "The tool is at the top of the page.",
};

export type UiStringKey = keyof typeof primary | keyof typeof pricing;
export type UiStrings = Record<UiStringKey, string>;

export function uiStringsFor(language: string): UiStrings {
  void language;
  return { ...primary, ...pricing };
}

/** Fill "{name}" placeholders. */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, key: string) => (key in values ? String(values[key]) : m));
}

/** The contact form's words, and the pricing page's own controls. */
export type ContactStrings = { title: string; name: string; email: string; message: string; send: string; sending: string; sent: string; failed: string };
export const CONTACT_STRINGS: ContactStrings = {
  title: "Send a message",
  name: "Your name",
  email: "Email for the reply",
  message: "What happened, and what you expected",
  send: "Send message",
  sending: "Sending…",
  sent: "Your message is stored. It will be read and answered by email.",
  failed: "The message could not be sent. Check your connection and press Send again.",
};

export const contactStringsFor = (_language: string): ContactStrings => CONTACT_STRINGS;
