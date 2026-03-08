import { grammarFormulas as FALLBACK } from "@/constants/grammarFormulas";
import { useCallback, useEffect, useState } from "react";

export interface GrammarFormula {
  id: string;
  formula: string;
  created_at?: string;
}

interface UseGrammarFormulasReturn {
  formulasWithId: GrammarFormula[];
  loading: boolean;
  addFormula: (formula: string) => Promise<GrammarFormula | null>;
  updateFormula: (id: string, formula: string) => Promise<void>;
  deleteFormula: (id: string) => Promise<void>;
}

export function useGrammarFormulas(): UseGrammarFormulasReturn {
  const [formulasWithId, setFormulasWithId] = useState<GrammarFormula[]>(() =>
    FALLBACK.map((f, i) => ({ id: `local-${i}`, formula: f })),
  );
  const [loading, setLoading] = useState(true);

  // 최초 로드
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/grammar");
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: GrammarFormula[] = await res.json();
        if (!cancelled) {
          if (data.length > 0) {
            setFormulasWithId(data);
          } else {
            // DB가 비어 있으면 fallback 유지 (마이그레이션 전)
            setFormulasWithId(
              FALLBACK.map((f, i) => ({ id: `local-${i}`, formula: f })),
            );
          }
        }
      } catch (err) {
        console.warn("grammar formulas DB 로드 실패, fallback 사용:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const addFormula = useCallback(async (formula: string) => {
    try {
      const res = await fetch("/api/grammar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ formula }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const created: GrammarFormula = await res.json();
      setFormulasWithId((prev) => [...prev, created]);
      return created;
    } catch (err) {
      console.error("grammar addFormula 실패:", err);
      return null;
    }
  }, []);

  const updateFormula = useCallback(async (id: string, formula: string) => {
    try {
      const res = await fetch(`/api/grammar/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ formula }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const updated: GrammarFormula = await res.json();
      setFormulasWithId((prev) => prev.map((f) => (f.id === id ? updated : f)));
    } catch (err) {
      console.error("grammar updateFormula 실패:", err);
    }
  }, []);

  const deleteFormula = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/grammar/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setFormulasWithId((prev) => prev.filter((f) => f.id !== id));
    } catch (err) {
      console.error("grammar deleteFormula 실패:", err);
    }
  }, []);

  return { formulasWithId, loading, addFormula, updateFormula, deleteFormula };
}
