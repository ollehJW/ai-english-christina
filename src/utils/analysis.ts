import { NotablePoint, WordKey } from "@/types/analysis";

export const createWordKey = ({
  sentenceIndex,
  wordIndex,
}: {
  sentenceIndex: number;
  wordIndex: number;
}) => {
  return `${sentenceIndex}-${wordIndex}`;
};

// 단어 매칭 함수
export const findWordIndex = (words: string[], target: string): number => {
  return words.findIndex((word) =>
    word.toLowerCase().includes(target.toLowerCase())
  );
};

// 타입 가드
export const isNotablePointObject = (
  point: string | NotablePoint
): point is NotablePoint => {
  return typeof point === "object" && "key" in point && "value" in point;
};

// 단어 정규화 함수
export const normalizeWord = (word: string): string => {
  return word.toLowerCase().trim();
};
