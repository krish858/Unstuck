// Lightweight repeated-question detection: TF cosine similarity over normalised tokens.
// Mongo's $text index narrows candidates; this gives a comparable 0–1 score.

const STOP = new Set(
  "a an the is are was were be been being of to in on for and or but if then else with without by at from as into about this that these those it its i me my we our you your he she they them what which who whom how why when where can could should would will do does did not no yes so than too very just also any some such there here please help doubt question q explain understand get got need".split(
    " "
  )
);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOP.has(t))
    .map(stem);
}

// Tiny suffix stripper — enough to match "recursion/recursive", "trees/tree".
function stem(w: string) {
  return w.replace(/(ing|ion|ive|ed|es|s)$/, "") || w;
}

function vector(tokens: string[]) {
  const v = new Map<string, number>();
  for (const t of tokens) v.set(t, (v.get(t) ?? 0) + 1);
  return v;
}

export function cosine(a: string[], b: string[]) {
  if (!a.length || !b.length) return 0;
  const va = vector(a);
  const vb = vector(b);
  let dot = 0;
  for (const [k, x] of va) dot += x * (vb.get(k) ?? 0);
  const norm = (v: Map<string, number>) => Math.sqrt([...v.values()].reduce((s, x) => s + x * x, 0));
  return dot / (norm(va) * norm(vb));
}

/** Title tokens are counted twice — titles carry most of the intent. */
export function doubtTokens(d: { title: string; body?: string; topic?: string }) {
  const t = tokenize(d.title);
  return [...t, ...t, ...tokenize(d.topic ?? ""), ...tokenize(d.body ?? "")];
}

export const REPEAT_THRESHOLD = 0.45;
