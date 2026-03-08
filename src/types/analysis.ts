// 문장 구조 분석을 위한 타입
export interface StructureItem {
  key: string;
  value: "S" | "V" | "O" | "M" | "R" | "C" | "OC" | "IO" | "DO" | "Conjunction";
}

// 주목할 문법 포인트를 위한 타입
export interface NotablePoint {
  key: string;
  value: string;
}

// 문장 분석을 위한 타입
export interface Analysis {
  structure: StructureItem[];
  notablePoints: NotablePoint[];
}

// 매칭된 문장 데이터를 위한 타입
export interface AnalysisStructure {
  english: string;
  korean: string;
  analysis: Analysis;
}

// 전체 데이터 구조를 위한 타입
export interface MatchingProps {
  matching: AnalysisStructure[];
  matchingGrammarList: string[];
}

// 단어별 문법 정보를 위한 타입
export interface WordGrammar {
  [key: string]: string[];
}

// 단어별 문법 포인트를 위한 타입
export interface WordGrammarPoint {
  [key: string]: string;
}

// 키 생성을 위한 타입
export interface WordKey {
  sentenceIndex: number;
  word: string;
  wordIndex: number;
}
