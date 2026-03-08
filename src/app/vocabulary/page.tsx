"use client";

import { useEffect, useState } from "react";
import {
  Pencil,
  Trash2,
  Plus,
  Check,
  X,
  Search,
  BookOpen,
  ArrowLeftRight,
} from "lucide-react";

// ─── 타입 ────────────────────────────────────────────────
interface SynonymGroup {
  id: string;
  words: string[];
  meaning_ko: string | null;
  created_at: string;
}

interface AntonymPair {
  id: string;
  headword: string;
  antonyms: string[];
  meaning_ko: string | null;
  created_at: string;
}

// ─── 공통 유틸 ───────────────────────────────────────────
function wordsToInput(words: string[]) {
  return words.join(", ");
}
function inputToWords(input: string) {
  return input
    .split(",")
    .map((w) => w.trim().toLowerCase())
    .filter(Boolean);
}

// ─── 컴포넌트 ─────────────────────────────────────────────
export default function VocabularyPage() {
  const [tab, setTab] = useState<"synonym" | "antonym">("synonym");

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 헤더 */}
      <div className="bg-white border-b shadow-sm">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center gap-3">
          <BookOpen className="w-6 h-6 text-blue-500" />
          <h1 className="text-xl font-bold text-gray-800">
            유/반의어 단어 관리
          </h1>
        </div>
      </div>

      {/* 탭 */}
      <div className="max-w-5xl mx-auto px-6 mt-6">
        <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
          <button
            onClick={() => setTab("synonym")}
            className={`flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium transition-all ${
              tab === "synonym"
                ? "bg-white text-blue-600 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            <BookOpen className="w-4 h-4" />
            유의어 관리
          </button>
          <button
            onClick={() => setTab("antonym")}
            className={`flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium transition-all ${
              tab === "antonym"
                ? "bg-white text-blue-600 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            <ArrowLeftRight className="w-4 h-4" />
            반의어 관리
          </button>
        </div>

        <div className="mt-4">
          {tab === "synonym" ? <SynonymTab /> : <AntonymTab />}
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  유의어 탭
// ══════════════════════════════════════════════════════════
function SynonymTab() {
  const [items, setItems] = useState<SynonymGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // 추가 폼
  const [addWords, setAddWords] = useState("");
  const [addMeaning, setAddMeaning] = useState("");
  const [adding, setAdding] = useState(false);

  // 수정 중인 행
  const [editId, setEditId] = useState<string | null>(null);
  const [editWords, setEditWords] = useState("");
  const [editMeaning, setEditMeaning] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchAll = async () => {
    setLoading(true);
    const res = await fetch("/api/vocabulary");
    const data = await res.json();
    setItems(Array.isArray(data) ? data : []);
    setLoading(false);
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const filtered = items.filter((item) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      item.words.some((w) => w.includes(q)) ||
      (item.meaning_ko ?? "").toLowerCase().includes(q)
    );
  });

  const handleAdd = async () => {
    const words = inputToWords(addWords);
    if (words.length === 0) return;
    setAdding(true);
    await fetch("/api/vocabulary", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ words, meaning_ko: addMeaning || null }),
    });
    setAddWords("");
    setAddMeaning("");
    setAdding(false);
    fetchAll();
  };

  const startEdit = (item: SynonymGroup) => {
    setEditId(item.id);
    setEditWords(wordsToInput(item.words));
    setEditMeaning(item.meaning_ko ?? "");
  };

  const cancelEdit = () => setEditId(null);

  const handleSave = async (id: string) => {
    const words = inputToWords(editWords);
    if (words.length === 0) return;
    setSaving(true);
    await fetch(`/api/vocabulary/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ words, meaning_ko: editMeaning || null }),
    });
    setSaving(false);
    setEditId(null);
    fetchAll();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("이 유의어 그룹을 삭제할까요?")) return;
    await fetch(`/api/vocabulary/${id}`, { method: "DELETE" });
    fetchAll();
  };

  return (
    <div className="space-y-4">
      {/* 추가 폼 */}
      <div className="bg-white rounded-xl border p-4 shadow-sm">
        <p className="text-sm font-semibold text-gray-600 mb-3">
          새 유의어 그룹 추가
        </p>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            className="flex-1 border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            placeholder="단어들 (쉼표로 구분)  예: abandon, forsake, desert"
            value={addWords}
            onChange={(e) => setAddWords(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          />
          <input
            className="w-44 border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            placeholder="한글 뜻 (선택)"
            value={addMeaning}
            onChange={(e) => setAddMeaning(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          />
          <button
            onClick={handleAdd}
            disabled={adding || !addWords.trim()}
            className="flex items-center gap-1 bg-blue-500 hover:bg-blue-600 disabled:opacity-40 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            <Plus className="w-4 h-4" />
            추가
          </button>
        </div>
      </div>

      {/* 검색 */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          className="w-full border bg-white rounded-lg pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
          placeholder="단어 또는 한글 뜻으로 검색..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* 테이블 */}
      <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
        <div className="grid grid-cols-[1fr_180px_88px] text-xs font-semibold text-gray-500 uppercase tracking-wide bg-gray-50 border-b px-4 py-2">
          <span>단어들</span>
          <span>한글 뜻</span>
          <span className="text-center">액션</span>
        </div>

        {loading ? (
          <div className="py-16 text-center text-sm text-gray-400">
            불러오는 중...
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center text-sm text-gray-400">
            {search ? "검색 결과가 없습니다." : "데이터가 없습니다."}
          </div>
        ) : (
          <div className="divide-y">
            {filtered.map((item) =>
              editId === item.id ? (
                // ── 수정 행 ──
                <div
                  key={item.id}
                  className="grid grid-cols-[1fr_180px_88px] items-center gap-2 px-4 py-2 bg-blue-50"
                >
                  <input
                    className="border rounded px-2 py-1 text-sm w-full focus:outline-none focus:ring-1 focus:ring-blue-400"
                    value={editWords}
                    onChange={(e) => setEditWords(e.target.value)}
                    autoFocus
                  />
                  <input
                    className="border rounded px-2 py-1 text-sm w-full focus:outline-none focus:ring-1 focus:ring-blue-400"
                    value={editMeaning}
                    onChange={(e) => setEditMeaning(e.target.value)}
                  />
                  <div className="flex justify-center gap-1">
                    <button
                      onClick={() => handleSave(item.id)}
                      disabled={saving}
                      className="p-1.5 rounded-lg bg-green-500 hover:bg-green-600 text-white disabled:opacity-40"
                      title="저장"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      onClick={cancelEdit}
                      className="p-1.5 rounded-lg bg-gray-200 hover:bg-gray-300 text-gray-600"
                      title="취소"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                // ── 일반 행 ──
                <div
                  key={item.id}
                  className="grid grid-cols-[1fr_180px_88px] items-center gap-2 px-4 py-3 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex flex-wrap gap-1">
                    {item.words.map((w) => (
                      <span
                        key={w}
                        className="bg-blue-50 text-blue-700 text-xs px-2 py-0.5 rounded-full border border-blue-200"
                      >
                        {w}
                      </span>
                    ))}
                  </div>
                  <span className="text-sm text-gray-600 truncate">
                    {item.meaning_ko ?? "—"}
                  </span>
                  <div className="flex justify-center gap-1">
                    <button
                      onClick={() => startEdit(item)}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-blue-500 hover:bg-blue-50 transition-colors"
                      title="수정"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                      title="삭제"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ),
            )}
          </div>
        )}
      </div>

      <p className="text-xs text-gray-400 text-right">총 {filtered.length}건</p>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  반의어 탭
// ══════════════════════════════════════════════════════════
function AntonymTab() {
  const [items, setItems] = useState<AntonymPair[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // 추가 폼
  const [addHeadword, setAddHeadword] = useState("");
  const [addAntonyms, setAddAntonyms] = useState("");
  const [addMeaning, setAddMeaning] = useState("");
  const [adding, setAdding] = useState(false);

  // 수정 중인 행
  const [editId, setEditId] = useState<string | null>(null);
  const [editHeadword, setEditHeadword] = useState("");
  const [editAntonyms, setEditAntonyms] = useState("");
  const [editMeaning, setEditMeaning] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchAll = async () => {
    setLoading(true);
    const res = await fetch("/api/antonym");
    const data = await res.json();
    setItems(Array.isArray(data) ? data : []);
    setLoading(false);
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const filtered = items.filter((item) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      item.headword.includes(q) ||
      item.antonyms.some((w) => w.includes(q)) ||
      (item.meaning_ko ?? "").toLowerCase().includes(q)
    );
  });

  const handleAdd = async () => {
    const antonyms = inputToWords(addAntonyms);
    if (!addHeadword.trim() || antonyms.length === 0) return;
    setAdding(true);
    await fetch("/api/antonym", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        headword: addHeadword.trim().toLowerCase(),
        antonyms,
        meaning_ko: addMeaning || null,
      }),
    });
    setAddHeadword("");
    setAddAntonyms("");
    setAddMeaning("");
    setAdding(false);
    fetchAll();
  };

  const startEdit = (item: AntonymPair) => {
    setEditId(item.id);
    setEditHeadword(item.headword);
    setEditAntonyms(wordsToInput(item.antonyms));
    setEditMeaning(item.meaning_ko ?? "");
  };

  const cancelEdit = () => setEditId(null);

  const handleSave = async (id: string) => {
    const antonyms = inputToWords(editAntonyms);
    if (!editHeadword.trim() || antonyms.length === 0) return;
    setSaving(true);
    await fetch(`/api/antonym/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        headword: editHeadword.trim().toLowerCase(),
        antonyms,
        meaning_ko: editMeaning || null,
      }),
    });
    setSaving(false);
    setEditId(null);
    fetchAll();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("이 반의어 쌍을 삭제할까요?")) return;
    await fetch(`/api/antonym/${id}`, { method: "DELETE" });
    fetchAll();
  };

  return (
    <div className="space-y-4">
      {/* 추가 폼 */}
      <div className="bg-white rounded-xl border p-4 shadow-sm">
        <p className="text-sm font-semibold text-gray-600 mb-3">
          새 반의어 쌍 추가
        </p>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            className="w-36 border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
            placeholder="표제어  예: brave"
            value={addHeadword}
            onChange={(e) => setAddHeadword(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          />
          <input
            className="flex-1 border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
            placeholder="반의어들 (쉼표로 구분)  예: cowardly, timid"
            value={addAntonyms}
            onChange={(e) => setAddAntonyms(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          />
          <input
            className="w-44 border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
            placeholder="한글 뜻 (선택)"
            value={addMeaning}
            onChange={(e) => setAddMeaning(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          />
          <button
            onClick={handleAdd}
            disabled={adding || !addHeadword.trim() || !addAntonyms.trim()}
            className="flex items-center gap-1 bg-purple-500 hover:bg-purple-600 disabled:opacity-40 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            <Plus className="w-4 h-4" />
            추가
          </button>
        </div>
      </div>

      {/* 검색 */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          className="w-full border bg-white rounded-lg pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
          placeholder="표제어, 반의어, 또는 한글 뜻으로 검색..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* 테이블 */}
      <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
        <div className="grid grid-cols-[140px_1fr_180px_88px] text-xs font-semibold text-gray-500 uppercase tracking-wide bg-gray-50 border-b px-4 py-2">
          <span>표제어</span>
          <span>반의어</span>
          <span>한글 뜻</span>
          <span className="text-center">액션</span>
        </div>

        {loading ? (
          <div className="py-16 text-center text-sm text-gray-400">
            불러오는 중...
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center text-sm text-gray-400">
            {search ? "검색 결과가 없습니다." : "데이터가 없습니다."}
          </div>
        ) : (
          <div className="divide-y">
            {filtered.map((item) =>
              editId === item.id ? (
                // ── 수정 행 ──
                <div
                  key={item.id}
                  className="grid grid-cols-[140px_1fr_180px_88px] items-center gap-2 px-4 py-2 bg-purple-50"
                >
                  <input
                    className="border rounded px-2 py-1 text-sm w-full focus:outline-none focus:ring-1 focus:ring-purple-400"
                    value={editHeadword}
                    onChange={(e) => setEditHeadword(e.target.value)}
                    autoFocus
                  />
                  <input
                    className="border rounded px-2 py-1 text-sm w-full focus:outline-none focus:ring-1 focus:ring-purple-400"
                    value={editAntonyms}
                    onChange={(e) => setEditAntonyms(e.target.value)}
                  />
                  <input
                    className="border rounded px-2 py-1 text-sm w-full focus:outline-none focus:ring-1 focus:ring-purple-400"
                    value={editMeaning}
                    onChange={(e) => setEditMeaning(e.target.value)}
                  />
                  <div className="flex justify-center gap-1">
                    <button
                      onClick={() => handleSave(item.id)}
                      disabled={saving}
                      className="p-1.5 rounded-lg bg-green-500 hover:bg-green-600 text-white disabled:opacity-40"
                      title="저장"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      onClick={cancelEdit}
                      className="p-1.5 rounded-lg bg-gray-200 hover:bg-gray-300 text-gray-600"
                      title="취소"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                // ── 일반 행 ──
                <div
                  key={item.id}
                  className="grid grid-cols-[140px_1fr_180px_88px] items-center gap-2 px-4 py-3 hover:bg-gray-50 transition-colors"
                >
                  <span className="text-sm font-medium text-gray-800">
                    {item.headword}
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {item.antonyms.map((w) => (
                      <span
                        key={w}
                        className="bg-purple-50 text-purple-700 text-xs px-2 py-0.5 rounded-full border border-purple-200"
                      >
                        {w}
                      </span>
                    ))}
                  </div>
                  <span className="text-sm text-gray-600 truncate">
                    {item.meaning_ko ?? "—"}
                  </span>
                  <div className="flex justify-center gap-1">
                    <button
                      onClick={() => startEdit(item)}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-purple-500 hover:bg-purple-50 transition-colors"
                      title="수정"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                      title="삭제"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ),
            )}
          </div>
        )}
      </div>

      <p className="text-xs text-gray-400 text-right">총 {filtered.length}건</p>
    </div>
  );
}
