export interface VocabularyResult {
  id?: string;
  words: string[];
  meaning: string;
}

export interface VocabularyEntry {
  words: string;
  meaning: string;
}

interface WordReference {
  id: string;
  type: "synonym" | "antonym";
  words: string;
  meaning: string;
}

interface StructureItem {
  key: string;
  value: string | null;
}

interface NotablePoint {
  key: string;
  value: string;
}

interface TranslationMatching {
  key: string;
  value: string | null;
}

interface Analysis {
  structure: StructureItem[];
  notablePoints: NotablePoint[];
  translationMatching?: TranslationMatching[];
  wordReferences?: WordReference[];
  grammarPoints?: string[];
}

interface MatchingItem {
  english: string;
  korean: string;
  isStrikethrough?: boolean;
  analysis: Analysis;
}

export interface MatchingProps {
  matching: MatchingItem[];
  matchingGrammarList: string[];
}
