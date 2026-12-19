const QUESTION_STARTERS = [
  "what",
  "when",
  "who",
  "why",
  "how",
  "where",
  "which",
  "did",
  "do",
  "does",
  "is",
  "are",
  "can",
  "should",
  "will",
];

const FILLER_WORDS = new Set([
  "did",
  "do",
  "does",
  "is",
  "are",
  "was",
  "were",
  "the",
  "a",
  "an",
  "i",
  "my",
  "me",
  "about",
  "of",
  "to",
  "can",
  "you",
]);

const QUESTION_WORDS_FOR_KIND = ["what", "when", "who", "why", "how", "where"];

export interface QuestionResult {
  isQuestion: boolean;
  kind: "what" | "when" | "who" | "why" | "how" | "where" | "other";
  terms: string;
}

export function readQuestion(q: string): QuestionResult {
  const trimmed = q.trim();
  const lower = trimmed.toLowerCase();

  const endsWithQuestion = trimmed.endsWith("?");
  const startsWithQuestionWord = QUESTION_STARTERS.some(
    (w) => lower === w || lower.startsWith(w + " ") || lower.startsWith(w + "?"),
  );

  if (!endsWithQuestion && !startsWithQuestionWord) {
    return { isQuestion: false, kind: "other", terms: trimmed };
  }

  let kind: "what" | "when" | "who" | "why" | "how" | "where" | "other" = "other";
  const firstWord = lower.split(/\s+/)[0];
  if (!firstWord) return { isQuestion: true, kind, terms: trimmed };
  if (QUESTION_WORDS_FOR_KIND.includes(firstWord)) {
    kind = firstWord as "what" | "when" | "who" | "why" | "how" | "where";
  } else if (firstWord === "which") {
    kind = "what";
  }

  const allToRemove = new Set([...QUESTION_STARTERS, ...FILLER_WORDS]);
  let terms = trimmed.replace(/\?/g, "");
  const words = terms.split(/\s+/);
  const filtered = words.filter((w) => !allToRemove.has(w.toLowerCase()));
  terms = filtered.join(" ");

  if (!terms) {
    terms = trimmed;
  }

  return { isQuestion: true, kind, terms };
}
