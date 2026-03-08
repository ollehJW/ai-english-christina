import { VocabularyResult } from "@/types/vocabulary";
import { useState } from "react";

export function useVocabulary() {
  const [results, setResults] = useState<VocabularyResult[]>([]);
  const [antonyms, setAntonyms] = useState<VocabularyResult[]>([]);
  const [antonymsLoading, setAntonymsLoading] = useState(false);
  const [antonymsError, setAntonymsError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const searchVocabulary = async (query: string) => {
    // 앞뒤 구두점·공백 제거 (예: "about." → "about", "'word'" → "word")
    const q = query.trim().replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, "");
    if (!q) {
      setResults([]);
      setAntonyms([]);
      return;
    }

    setLoading(true);
    setError(null);
    setAntonymsLoading(true);
    setAntonymsError(null);

    try {
      // 유의어와 반의어를 동시에 검색
      const [synonymResponse, antonymResponse] = await Promise.all([
        fetch(`/api/vocabulary?query=${encodeURIComponent(q)}`),
        fetch(`/api/antonym?query=${encodeURIComponent(q)}`),
      ]);

      const [synonymData, antonymData] = await Promise.all([
        synonymResponse.json(),
        antonymResponse.json(),
      ]);

      if (!synonymResponse.ok) {
        throw new Error(synonymData.error || "Failed to fetch synonyms");
      }

      if (!antonymResponse.ok) {
        throw new Error(antonymData.error || "Failed to fetch antonyms");
      }

      setResults(synonymData);
      setAntonyms(antonymData);
    } catch (err) {
      console.error("Vocabulary search error:", err);
      setError(err instanceof Error ? err.message : "An error occurred");
      setResults([]);
      setAntonyms([]);
    } finally {
      setLoading(false);
      setAntonymsLoading(false);
    }
  };

  const searchAntonyms = async (query: string) => {
    if (!query.trim()) {
      setAntonyms([]);
      return;
    }

    setAntonymsLoading(true);
    setAntonymsError(null);

    try {
      const antonymResponse = await fetch(
        `/api/antonym?query=${encodeURIComponent(query)}`,
      );
      const antonymData = await antonymResponse.json();

      if (!antonymResponse.ok) {
        throw new Error(antonymData.error || "Failed to fetch antonyms");
      }

      setAntonyms(antonymData);
    } catch (err) {
      console.error("Antonyms search error:", err);
      setAntonymsError(
        err instanceof Error ? err.message : "An error occurred",
      );
      setAntonyms([]);
    } finally {
      setAntonymsLoading(false);
    }
  };

  return {
    results,
    antonyms,
    antonymsLoading,
    antonymsError,
    loading,
    error,
    searchVocabulary,
    searchAntonyms,
  };
}
