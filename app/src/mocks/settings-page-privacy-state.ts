import { useState } from "react";
import type { WriteLevel } from "@/lib/sync/privacy-api.ts";
import {
  FIRST_WORDS,
  INTAKE_PARTS,
  notesHolding,
  PRIVATE_NOTES,
} from "./settings-page-privacy-data.ts";

export function usePrivacySample(fresh: boolean) {
  const [aiOn, setAiOn] = useState(true);
  const [words, setWords] = useState(fresh ? [] : FIRST_WORDS);
  const [wordsOpen, setWordsOpen] = useState(false);
  const [parts, setParts] = useState(INTAKE_PARTS);
  const notes = fresh ? [] : PRIVATE_NOTES;

  function addWord(word: string) {
    setWords([word, ...words]);
    setWordsOpen(true);
  }

  function setLevel(slug: string, level: WriteLevel) {
    setParts(parts.map((part) => (part.slug === slug ? { ...part, level } : part)));
  }

  return {
    aiOn,
    setAiOn,
    notes,
    words,
    locked: notesHolding(notes, words),
    addWord,
    deleteWord: (word: string) => setWords(words.filter((other) => other !== word)),
    wordsOpen: wordsOpen || words.length === 0,
    openWords: () => setWordsOpen(true),
    parts,
    setLevel,
  };
}

export type PrivacySample = ReturnType<typeof usePrivacySample>;
