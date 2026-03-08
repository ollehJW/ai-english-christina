"use client";

import { useGrammarFormulas } from "@/hooks/useGrammarFormulas";
import { useVocabulary } from "@/hooks/useVocabulary";
import { useProblemStore } from "@/store/problemStore";
import "@/styles/JSONRenderer.css";
import { WordGrammar, WordGrammarPoint } from "@/types/analysis";
import {
  createWordKey,
  findWordIndex,
  isNotablePointObject,
} from "@/utils/analysis";
import { analyzeStructure } from "@/utils/autoAnalyzer";
import { useEffect, useRef, useState } from "react";
import { useReactToPrint } from "react-to-print";
import "../styles/fonts.css";
import "../styles/print.css";
import LogicFlow, { LogicFlowData } from "./LogicFlow";
import TitleHeader from "./TitleHeader";

interface WordReference {
  id: string;
  type: "synonym" | "antonym";
  words: string[];
  meaning: string;
}

const MARKUP_COLORS = {
  underline: [
    { color: "#F65353", label: "빨강" },
    { color: "#58B1FF", label: "파랑" },
    { color: "#FF87AB", label: "핑크" },
    { color: "#9B9B9B", label: "회색" },
  ],
  box: [
    { border: "#F63F3F", bg: "#FEEDED", label: "빨강" },
    { border: "#ECAAC1", bg: "#FDF6F9", label: "핑크" },
    { border: "#9B9B9B", bg: "#F5F5F5", label: "회색" },
  ],
  highlight: [
    { color: "#FFFAB9", label: "yellow" },
    { color: "#FFE0A2", label: "orange" },
    { color: "#E4FDD0", label: "green" },
  ],
} as const;

const SENTENCE_TAG_OPTIONS = [
  { id: "blank", label: "빈칸" },
  { id: "imply", label: "함의" },
  { id: "insert", label: "삽입" },
  { id: "eng_write", label: "영작" },
  { id: "content", label: "내용" },
  { id: "main_blank", label: "주.빈" },
  { id: "main_imply", label: "주.함" },
  { id: "main_insert", label: "주.삽" },
  { id: "star_main_blank", label: "★주.빈" },
  { id: "star_main_imply", label: "★주.함" },
  { id: "star_blank", label: "★빈칸" },
  { id: "star_imply", label: "★함의" },
  { id: "star_insert", label: "★삽입" },
  { id: "star_eng_write", label: "★영작" },
  { id: "star_content", label: "★내용" },
] as const;

function JSONRenderer() {
  const componentRef = useRef<HTMLDivElement>(null);
  const [title, setTitle] = useState<string>("");
  const [firstLine, setFirstLine] = useState("부교재");
  const [_numberValue, _setNumberValue] = useState("15");
  const [titleText, setTitleText] = useState("title");
  const [checkboxText, setCheckboxText] = useState("checkboxText");
  const [selectedMatchingIndex, setSelectedMatchingIndex] = useState<number>(0);
  const [koreanSplits, setKoreanSplits] = useState<{ [key: string]: string[] }>(
    {},
  );
  const { data, setData } = useProblemStore();
  // error state??useVocabulary() ?낆뿉???쒓났
  const [showJsonInput, setShowJsonInput] = useState(false);
  const [jsonText, setJsonText] = useState("");
  const [jsonError, setJsonError] = useState<string | null>(null);

  // Logic flow ?곸뿭 (臾몄옣蹂?
  const [logicFlows, setLogicFlows] = useState<Record<number, LogicFlowData>>(
    {},
  );

  const normalizeFirstLine = (value: unknown) => {
    if (typeof value !== "string") return value;
    // Recover known mojibake text for "부교재".
    if (value.includes("遺援먯옱")) return "부교재";
    return value;
  };

  const addLogicFlow = (sentenceIndex: number) => {
    setLogicFlows((prev) => ({
      ...prev,
      [sentenceIndex]: { text: "", bold: false, underline: false },
    }));
  };

  const removeLogicFlow = (sentenceIndex: number) => {
    setLogicFlows((prev) => {
      const next = { ...prev };
      delete next[sentenceIndex];
      return next;
    });
  };

  const updateLogicFlow = (sentenceIndex: number, data: LogicFlowData) => {
    setLogicFlows((prev) => ({ ...prev, [sentenceIndex]: data }));
  };

  // 異붽?: ?뚯씪 ?낅젰 ?섎━癒쇳듃 ?쒖뼱瑜??꾪븳 ref
  const fileInputRef = useRef<HTMLInputElement>(null);

  const print = useReactToPrint({
    contentRef: componentRef,
    // onBeforePrint: async () => {
    //   await handleBeforePrint();
    // },
    print: async (target: HTMLIFrameElement) => {
      const contentWindow = target.contentWindow;
      if (contentWindow) {
        try {
          await contentWindow.print();
          contentWindow.close();
        } catch (error) {
          console.error("Failed to print:", error);
        }
      }
    },
  });

  const [wordGrammars, setWordGrammars] = useState<WordGrammar>({});
  const [wordGrammarPoints, setWordGrammarPoints] = useState<WordGrammarPoint>(
    {},
  );
  const [wordTranslations, setWordTranslations] = useState<{
    [key: string]: string;
  }>({});
  const [draggedGrammar, setDraggedGrammar] = useState<string | null>(null);

  const [draggedGrammarPoint, setDraggedGrammarPoint] = useState<
    string | null
  >(null);
  const [draggedGrammarPointKey, setDraggedGrammarPointKey] = useState<
    string | null
  >(null);
  const [sentenceTags, setSentenceTags] = useState<Record<number, string[]>>(
    {},
  );
  const [sentenceTopics, setSentenceTopics] = useState<Record<number, boolean>>(
    {},
  );
  const [sentenceTagPicker, setSentenceTagPicker] = useState<{
    visible: boolean;
    x: number;
    y: number;
    sentenceIndex: number;
  }>({
    visible: false,
    x: 0,
    y: 0,
    sentenceIndex: -1,
  });

  // ?ㅼ쨷 ?⑥뼱 ?좏깮 (?쒕옒洹몃줈 ?뺢킅??諛묒쨪/諛뺤뒪 踰붿쐞 吏??
  const [selectedWordKeys, setSelectedWordKeys] = useState<string[]>([]);
  const [isDraggingSelection, setIsDraggingSelection] = useState(false);
  const dragStartKeyRef = useRef<string | null>(null);
  const skipNextClickRef = useRef(false);
  const lastSelectionWasDragRangeRef = useRef(false);

  const getWordKeysInRange = (keyA: string, keyB: string): string[] => {
    const [sA, wA] = keyA.split("-").map(Number);
    const [sB, wB] = keyB.split("-").map(Number);
    if (sA !== sB) return [keyA, keyB];
    const start = Math.min(wA, wB);
    const end = Math.max(wA, wB);
    const keys: string[] = [];
    for (let i = start; i <= end; i++) {
      keys.push(createWordKey({ sentenceIndex: sA, wordIndex: i }));
    }
    return keys;
  };

  const [selectedWordStyles, setSelectedWordStyles] = useState<{
    [key: string]: {
      color?: string;
      backgroundColor?: string;
      fontWeight?: string;
      fontStyle?: string;
      textDecoration?: string;
      underlineConnected?: boolean;
      underlineColorIndex?: number;
      doubleUnderlineColorIndex1?: number;
      boxColorIndex?: number;
      highlightColorIndex?: number;
    };
  }>({});
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [selectedWordKey, setSelectedWordKey] = useState<string | null>(null);
  const [colorPickerPosition, setColorPickerPosition] = useState({
    x: 0,
    y: 0,
  });
  const sentenceRefs = useRef<{ [key: string]: HTMLDivElement }>({});
  const [selectedTranslations, setSelectedTranslations] = useState<string[]>(
    [],
  );

  const [grammarFormulaState, setGrammarFormulaState] = useState({
    visible: false,
    x: 0,
    y: 0,
    selectedKey: "", // ?고겢由?맂 ?⑥뼱??key
    searchQuery: "",
  });

  const [contextMenuState, setContextMenuState] = useState({
    visible: false,
    x: 0,
    y: 0,
    selectedWord: "",
    type: "grammar" as "grammar" | "vocabulary",
    isDragging: false,
  });

  const contextMenuRef = useRef<HTMLDivElement>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  const {
    results: vocabularyResults,
    antonyms,
    loading,
    error,
    searchVocabulary,
  } = useVocabulary();

  const { formulasWithId, addFormula, updateFormula, deleteFormula } =
    useGrammarFormulas();

  // *** 異붽? *** (A) ?⑥뼱瑜?吏곸젒 ?섏젙?섍린 ?꾪븳 state
  const [editingWordKey, setEditingWordKey] = useState<string | null>(null);
  const [editingWordText, setEditingWordText] = useState<string>("");

  // *** 異붽? *** (B) ?붾툝?대┃ ???몄텧?섎뒗 ?⑥닔 (?⑥씪 ?⑥뼱 ?몄쭛/?ㅽ???
  const handleWordDoubleClick = (
    key: string,
    word: string,
    e: React.MouseEvent,
  ) => {
    e.preventDefault();
    const rect = (e.target as HTMLElement).getBoundingClientRect();
    setColorPickerPosition({ x: rect.left, y: rect.bottom + window.scrollY });
    setSelectedWordKey(key);
    setSelectedWordKeys([key]);
    lastSelectionWasDragRangeRef.current = false;
    setShowColorPicker(true);
    setEditingWordKey(key);
    setEditingWordText(word);
  };

  // ?쒕옒洹??좏깮: mouseDown ???쒖옉
  const handleWordMouseDown = (key: string, e: React.MouseEvent) => {
    if (e.button !== 0) return;
    dragStartKeyRef.current = key;
    setIsDraggingSelection(true);
    setSelectedWordKeys([key]);
    setSelectedWordKey(key);
    lastSelectionWasDragRangeRef.current = false;
  };

  // ?쒕옒洹??좏깮: mouseEnter ??踰붿쐞 ?뺤옣
  const handleWordMouseEnter = (key: string) => {
    if (!isDraggingSelection || !dragStartKeyRef.current) return;
    const rangeKeys = getWordKeysInRange(dragStartKeyRef.current, key);
    setSelectedWordKeys(rangeKeys);
  };

  // ?쒕옒洹??좏깮: mouseUp ???꾨즺, 2媛??댁긽?대㈃ ?쇱빱 ?쒖떆
  const handleWordMouseUp = (key: string, e: React.MouseEvent) => {
    if (!isDraggingSelection) return;
    setIsDraggingSelection(false);
    const startKey = dragStartKeyRef.current;
    dragStartKeyRef.current = null;
    if (!startKey) return;
    const rangeKeys = getWordKeysInRange(startKey, key);
    setSelectedWordKeys(rangeKeys);
    if (rangeKeys.length > 1) {
      const rect = (e.target as HTMLElement).getBoundingClientRect();
      setColorPickerPosition({ x: rect.left, y: rect.bottom + window.scrollY });
      setSelectedWordKey(startKey);
      setShowColorPicker(true);
      skipNextClickRef.current = true;
      lastSelectionWasDragRangeRef.current = true;
    } else {
      lastSelectionWasDragRangeRef.current = false;
    }
  };

  const toggleSentenceTag = (sentenceIndex: number, tagId: string) => {
    setSentenceTags((prev) => {
      const current = prev[sentenceIndex] || [];
      const exists = current.includes(tagId);
      const next = exists
        ? current.filter((id) => id !== tagId)
        : [...current, tagId];
      return { ...prev, [sentenceIndex]: next };
    });
  };

  const toggleSentenceTopic = (sentenceIndex: number) => {
    setSentenceTopics((prev) => ({
      ...prev,
      [sentenceIndex]: !prev[sentenceIndex],
    }));
  };

  const getSentenceTagLabel = (tagId: string) => {
    const found = SENTENCE_TAG_OPTIONS.find((o) => o.id === tagId);
    return found ? found.label : tagId;
  };

  const getCircledSentenceNumber = (sentenceIndex: number) => {
    const n = sentenceIndex + 1;
    if (n >= 1 && n <= 20) {
      return String.fromCharCode(9311 + n); // ①..⑳
    }
    return String(n);
  };

  const handleEditingWordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEditingWordText(e.target.value);
  };

  const handleEditingWordBlur = (
    sentenceIndex: number,
    oldWordIndex: number,
  ) => {
    if (!editingWordKey) return;

    // ?꾩옱 data瑜?蹂듭젣?섏뿬 ?섏젙?⑸땲??
    const newData = { ...data };
    const englishStr = newData.matching[sentenceIndex].english;
    const words = englishStr.split(" ");
    words[oldWordIndex] = editingWordText;
    newData.matching[sentenceIndex].english = words.join(" ");

    // ???곗씠??媛앹껜瑜?吏곸젒 setData???꾨떖?⑸땲??
    setData(newData);

    setEditingWordKey(null);
    setEditingWordText("");
  };

  // *** 異붽? *** (E) Enter/Escape 泥섎━
  const handleEditingWordKeyDown =
    (_sentenceIndex: number, _oldWordIndex: number) =>
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        (e.target as HTMLInputElement).blur();
      } else if (e.key === "Escape") {
        setEditingWordKey(null);
        setEditingWordText("");
      }
    };

  // -------------------------
  // (A) ?쒕옒洹????쒕∼ 濡쒖쭅
  // -------------------------
  const handleDragStart = (grammar: string) => (e: React.DragEvent) => {
    setDraggedGrammar(grammar);
    e.dataTransfer.setData("text/plain", grammar);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleTranslationDragStart =
    (translation: string) => (e: React.DragEvent) => {
      if (
        selectedTranslations.includes(translation) &&
        selectedTranslations.length > 1
      ) {
        const joined = selectedTranslations.join(" ");
        e.dataTransfer.setData("text/plain", joined);
        e.dataTransfer.effectAllowed = "move";
      } else {
        e.dataTransfer.setData("text/plain", translation);
        e.dataTransfer.effectAllowed = "move";
      }
    };

  const handleTranslationClick = (e: React.MouseEvent, translation: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.shiftKey) {
      setSelectedTranslations((prev) =>
        prev.includes(translation)
          ? prev.filter((t) => t !== translation)
          : [...prev, translation],
      );
    } else {
      setSelectedTranslations([translation]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    const target = e.currentTarget as HTMLElement;
    if (!target.classList.contains("drag-over")) {
      target.classList.add("drag-over");
    }
    e.dataTransfer.dropEffect = "move";
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    const target = e.currentTarget as HTMLElement;
    target.classList.remove("drag-over");
  };

  const handleDrop =
    (sentenceIndex: number, word: string, wordIndex: number) =>
    (e: React.DragEvent) => {
      e.preventDefault();
      const target = e.currentTarget as HTMLElement;
      target.classList.remove("drag-over");
      if (!draggedGrammar) return;

      const key = createWordKey({ sentenceIndex, wordIndex });

      setWordGrammars((prev) => {
        const newGrammars = { ...prev };
        if (!newGrammars[key]) {
          newGrammars[key] = [];
        }
        if (!newGrammars[key].includes(draggedGrammar)) {
          newGrammars[key] = [...newGrammars[key], draggedGrammar];
        }
        return newGrammars;
      });
      setDraggedGrammar(null);
    };

  const handleGrammarPointDragStart = (key: string) => (e: React.DragEvent) => {
    const grammarPoint = wordGrammarPoints[key];
    if (!grammarPoint) return;
    setDraggedGrammarPoint(grammarPoint);
    setDraggedGrammarPointKey(key);
    e.dataTransfer.setData("text/plain", grammarPoint);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleGrammarPointDrop =
    (sentenceIndex: number, word: string, wordIndex: number) =>
    (e: React.DragEvent) => {
      e.preventDefault();
      const target = e.currentTarget as HTMLElement;
      target.classList.remove("drag-over");
      if (!draggedGrammarPoint || !draggedGrammarPointKey) return;

      const newKey = createWordKey({ sentenceIndex, wordIndex });

      setWordGrammarPoints((prev) => {
        const newPoints = { ...prev };
        delete newPoints[draggedGrammarPointKey];
        newPoints[newKey] = draggedGrammarPoint;
        return newPoints;
      });
      setDraggedGrammarPoint(null);
      setDraggedGrammarPointKey(null);
    };

  const handleTranslationDrop =
    (sentenceIndex: number, word: string, wordIndex: number) =>
    (e: React.DragEvent) => {
      e.preventDefault();
      const target = e.currentTarget as HTMLElement;
      target.classList.remove("drag-over");

      const key = createWordKey({ sentenceIndex, wordIndex });

      setWordTranslations((prev) => {
        const newTranslations = { ...prev };
        newTranslations[key] = e.dataTransfer.getData("text/plain");
        return newTranslations;
      });
    };

  // -------------------------
  // (B) ?대┃?쇰줈 ?쒓굅/異붽? 濡쒖쭅
  // -------------------------
  const handleGrammarClick = (key: string, grammar: string) => {
    setWordGrammars((prev) => {
      const newGrammars = { ...prev };
      newGrammars[key] = newGrammars[key].filter((g) => g !== grammar);
      if (newGrammars[key].length === 0) {
        delete newGrammars[key];
      }
      return newGrammars;
    });
  };

  const handleGrammarPointClick = (key: string) => {
    setWordGrammarPoints((prev) => {
      const newGrammarPoints = { ...prev };
      delete newGrammarPoints[key];
      return newGrammarPoints;
    });
  };

  // -------------------------
  // (C) ?고겢由?硫붾돱 (Context Menu)
  // -------------------------
  const handleSynonymClick = (result: any, key: string | null) => {
    if (!key) return;
    addWordReference(key, "synonym", result);
    setContextMenuState((prev) => ({ ...prev, visible: false }));
  };

  const handleAntonymClick = (result: any, key: string | null) => {
    if (!key) return;
    addWordReference(key, "antonym", result);
    setContextMenuState((prev) => ({ ...prev, visible: false }));
  };

  const handleGrammarClickByMenu = (grammar: string) => {
    const { selectedKey } = grammarFormulaState;
    if (!selectedKey) return;
    setWordGrammars((prev) => {
      const newGrammars = { ...prev };
      if (!newGrammars[selectedKey]) {
        newGrammars[selectedKey] = [];
      }
      if (!newGrammars[selectedKey].includes(grammar)) {
        newGrammars[selectedKey].push(grammar);
      }
      return newGrammars;
    });
    setContextMenuState((prev) => ({ ...prev, visible: false }));
  };

  const handleWordContextMenu = (
    e: React.MouseEvent,
    word: string,
    key: string,
  ) => {
    e.preventDefault();
    setContextMenuState({
      visible: true,
      x: e.clientX,
      y: e.clientY,
      selectedWord: word,
      type: "grammar",
      isDragging: false,
    });
    setGrammarFormulaState((prev) => ({
      ...prev,
      selectedKey: key,
      searchQuery: "",
    }));
    setSynonymFilter("");
    setAntonymFilter("");
    searchVocabulary(word);
  };

  // -------------------------
  // (D) 臾몃쾿/?щ??? ?좎쓽??諛섏쓽????  // -------------------------
  const handleGrammarFormulaClick = (formula: string) => {
    const { selectedKey } = grammarFormulaState;
    if (!selectedKey) return;
    setWordGrammarPoints((prev) => ({ ...prev, [selectedKey]: formula }));
    setGrammarFormulaState((prev) => ({ ...prev, visible: false }));
  };

  const handleAddImportant = () => {
    const { selectedKey } = grammarFormulaState;
    if (!selectedKey) return;
    setWordGrammarPoints((prev) => {
      const newPoints = { ...prev };
      const currentPoint = newPoints[selectedKey] || "";
      const stripped = currentPoint
        .replace(/^★★\s*/, "")
        .replace(/^★\s*/, "");
      if (currentPoint.startsWith("★★")) {
        if (stripped) newPoints[selectedKey] = stripped;
        else delete newPoints[selectedKey];
      } else if (currentPoint.startsWith("★")) {
        newPoints[selectedKey] = stripped ? `★★ ${stripped}` : "★★";
      } else {
        newPoints[selectedKey] = stripped ? `★${stripped}` : "★";
      }
      return newPoints;
    });
    setContextMenuState((prev) => ({ ...prev, visible: false }));
  };

  const handleFormulaSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setGrammarFormulaState((prev) => ({
      ...prev,
      searchQuery: e.target.value,
    }));
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest(".context-menu-dropdown")) {
        return;
      }
      if (e.button === 2 && target.closest(".word-text")) {
        return;
      }
      if (contextMenuState.visible) {
        setContextMenuState((prev) => ({ ...prev, visible: false }));
      }
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && contextMenuState.visible) {
        setContextMenuState((prev) => ({ ...prev, visible: false }));
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (contextMenuState.isDragging) {
        setContextMenuState((prev) => ({
          ...prev,
          x: e.clientX - dragOffset.x,
          y: e.clientY - dragOffset.y,
        }));
      }
    };

    const handleMouseUp = () => {
      if (contextMenuState.isDragging) {
        setContextMenuState((prev) => ({ ...prev, isDragging: false }));
      }
      // ?쒕옒洹??좏깮 以??⑥뼱 諛붽묑?먯꽌 留덉슦?ㅻ? ?볦븯???뚮룄 醫낅즺
      if (isDraggingSelection) {
        setIsDraggingSelection(false);
        dragStartKeyRef.current = null;
      }
    };

    window.addEventListener("click", handleClickOutside);
    window.addEventListener("contextmenu", handleClickOutside);
    window.addEventListener("keydown", handleEscape);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);

    return () => {
      window.removeEventListener("click", handleClickOutside);
      window.removeEventListener("contextmenu", handleClickOutside);
      window.removeEventListener("keydown", handleEscape);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [
    contextMenuState.visible,
    contextMenuState.isDragging,
    dragOffset,
    isDraggingSelection,
  ]);

  // -------------------------
  // (E) JSON ?곗씠???뚯떛 諛??곸슜
  // -------------------------
  const processData = (inputData: any) => {
    const points: WordGrammarPoint = {};
    const grammars: WordGrammar = {};

    console.log(JSON.stringify(inputData, null, 2));

    inputData.matching.forEach((match: any, sentenceIndex: number) => {
      const words = match.english.split(" ");

      match.analysis.notablePoints.forEach((point: any) => {
        if (isNotablePointObject(point)) {
          const wordIndex = findWordIndex(words, point.key);
          if (wordIndex !== -1) {
            const key = createWordKey({
              sentenceIndex,
              wordIndex,
            });
            points[key] = point.value;
          }
        }
      });

      match.analysis.structure.forEach((item: any) => {
        const wordIndex = findWordIndex(words, item.key);
        if (wordIndex !== -1) {
          const key = createWordKey({
            sentenceIndex,
            wordIndex,
          });
          grammars[key] = [item.value];
        }
      });
    });

    return { points, grammars };
  };

  // JSON ?낅젰 紐⑤떖 ??"?곸슜?섍린" 踰꾪듉
  const handleJsonSubmit = () => {
    try {
      const parsedData = JSON.parse(jsonText);
      if (!parsedData.matching || !Array.isArray(parsedData.matching)) {
        setJsonError("올바른 형식이 아닙니다. matching 배열이 필요합니다.");
        return;
      }

      const analyzedData = {
        ...parsedData,
        matching: parsedData.matching?.map((item: any) => {
          if (
            !item.analysis ||
            !item.analysis.structure ||
            !item.analysis.notablePoints
          ) {
            const analysis = analyzeStructure(item.english);
            return {
              ...item,
              analysis: {
                structure: analysis.structure,
                notablePoints: analysis.notablePoints,
              },
            };
          }
          return item;
        }),
      };

      const { points, grammars } = processData(analyzedData);
      setWordGrammarPoints(points);
      setWordGrammars(grammars);
      setData(analyzedData);
      if (parsedData.sentenceTags && typeof parsedData.sentenceTags === "object") {
        const converted: Record<number, string[]> = {};
        const topics: Record<number, boolean> = {};
        for (const [k, v] of Object.entries(
          parsedData.sentenceTags as Record<string, string[]>,
        )) {
          const idx = Number(k);
          const arr = Array.isArray(v) ? v : [];
          topics[idx] = arr.includes("topic");
          converted[idx] = arr.filter((tag) => tag !== "topic");
        }
        setSentenceTags(converted);
        setSentenceTopics(topics);
      } else if (
        parsedData.sentenceImages &&
        typeof parsedData.sentenceImages === "object"
      ) {
        const converted: Record<number, string[]> = {};
        for (const [k, v] of Object.entries(
          parsedData.sentenceImages as Record<string, string[]>,
        )) {
          converted[Number(k)] = Array.isArray(v) ? v : [];
        }
        setSentenceTags(converted);
        setSentenceTopics({});
      }
      if (
        parsedData.sentenceTopics &&
        typeof parsedData.sentenceTopics === "object"
      ) {
        const convertedTopics: Record<number, boolean> = {};
        for (const [k, v] of Object.entries(
          parsedData.sentenceTopics as Record<string, boolean>,
        )) {
          convertedTopics[Number(k)] = Boolean(v);
        }
        setSentenceTopics(convertedTopics);
      }

      // 紐⑤뱺 ?⑥뼱 愿???곹깭 珥덇린??      setWordReferences({});
      setWordTranslations({});
      setSelectedWordStyles({});
      setSelectedWordKey(null);

      setShowJsonInput(false);
      setJsonError(null);
    } catch (_err) {
      setJsonError("올바른 JSON 형식이 아닙니다.");
    }
  };

  // -------------
  // [異붽?] JSON ?뚯씪 ??ν븯湲?  // -------------
  const handleSaveToFile = () => {
    try {
      const payload = {
        title,
        firstLine,
        titleText,
        checkboxText,
        data,
        wordGrammars,
        wordGrammarPoints,
        wordTranslations,
        wordReferences,
        selectedWordStyles,
        selectedMatchingIndex,
        logicFlows,
        sentenceTags,
        sentenceTopics,
      };
      const fileData = JSON.stringify(payload, null, 2);
      const blob = new Blob([fileData], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "data.json";
      a.click();
      URL.revokeObjectURL(url);
      setJsonError(null);
    } catch (_err) {
      setJsonError("파일 저장 중 오류가 발생했습니다.");
    }
  };

  // -------------
  // [異붽?] JSON ?뚯씪 遺덈윭?ㅺ린
  // -------------
  const handleFileLoad = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result;
        if (typeof text !== "string") throw new Error("파일 읽기 오류");
        const parsed = JSON.parse(text);
        if (parsed.title) setTitle(parsed.title);
        if (parsed.firstLine !== undefined)
          setFirstLine(normalizeFirstLine(parsed.firstLine));
        if (parsed.titleText !== undefined) setTitleText(parsed.titleText);
        if (parsed.checkboxText !== undefined)
          setCheckboxText(parsed.checkboxText);
        if (parsed.data) setData(parsed.data);
        if (parsed.wordGrammars) setWordGrammars(parsed.wordGrammars);
        if (parsed.wordGrammarPoints)
          setWordGrammarPoints(parsed.wordGrammarPoints);
        if (parsed.wordTranslations)
          setWordTranslations(parsed.wordTranslations);
        if (parsed.wordReferences) setWordReferences(parsed.wordReferences);
        if (parsed.selectedWordStyles) {
          // ?댁쟾 ?щ㎎(markupType/markupColorIndex) ?????щ㎎ 留덉씠洹몃젅?댁뀡
          const migrated: Record<string, Record<string, unknown>> = {};
          for (const [k, v] of Object.entries(parsed.selectedWordStyles)) {
            const st = { ...(v as Record<string, unknown>) };
            if (st.markupType && st.markupColorIndex != null) {
              const mt = st.markupType as string;
              const ci = st.markupColorIndex as number;
              delete st.markupType;
              delete st.markupColorIndex;
              if (mt === "underline") st.underlineColorIndex = ci;
              else if (mt === "box") st.boxColorIndex = ci;
              else if (mt === "highlight") st.highlightColorIndex = ci;
            }
            if (
              st.doubleUnderlineColorIndex != null &&
              st.doubleUnderlineColorIndex1 == null
            ) {
              const ci = st.doubleUnderlineColorIndex as number;
              st.doubleUnderlineColorIndex1 = ci;
              delete st.doubleUnderlineColorIndex;
            }
            if (
              st.doubleUnderlineColorIndex1 == null &&
              st.doubleUnderlineColorIndex2 != null
            ) {
              st.doubleUnderlineColorIndex1 = st.doubleUnderlineColorIndex2 as number;
            }
            if (st.doubleUnderlineColorIndex2 != null) {
              delete st.doubleUnderlineColorIndex2;
            }
            migrated[k] = st;
          }
          setSelectedWordStyles(migrated as typeof parsed.selectedWordStyles);
        }
        if (typeof parsed.selectedMatchingIndex === "number") {
          setSelectedMatchingIndex(parsed.selectedMatchingIndex);
        }
        if (parsed.logicFlows) {
          const converted: Record<number, LogicFlowData> = {};
          for (const [k, v] of Object.entries(
            parsed.logicFlows as Record<string, LogicFlowData>,
          )) {
            converted[Number(k)] = v;
          }
          setLogicFlows(converted);
        } else if (parsed.logicFlow) {
          // ?댁쟾 ?듯빀 ?щ㎎ ??0踰?臾몄옣?쇰줈 留덉씠洹몃젅?댁뀡
          setLogicFlows({ 0: parsed.logicFlow });
        } else if (parsed.logicFlowText) {
          setLogicFlows({
            0: {
              text: parsed.logicFlowText,
              bold: parsed.logicFlowBold ?? false,
              underline: parsed.logicFlowUnderline ?? false,
            },
          });
        }
        if (parsed.sentenceTags && typeof parsed.sentenceTags === "object") {
          const converted: Record<number, string[]> = {};
          const topics: Record<number, boolean> = {};
          for (const [k, v] of Object.entries(
            parsed.sentenceTags as Record<string, string[]>,
          )) {
            const idx = Number(k);
            const arr = Array.isArray(v) ? v : [];
            topics[idx] = arr.includes("topic");
            converted[idx] = arr.filter((tag) => tag !== "topic");
          }
          setSentenceTags(converted);
          setSentenceTopics(topics);
        } else if (
          parsed.sentenceImages &&
          typeof parsed.sentenceImages === "object"
        ) {
          const converted: Record<number, string[]> = {};
          for (const [k, v] of Object.entries(
            parsed.sentenceImages as Record<string, string[]>,
          )) {
            converted[Number(k)] = Array.isArray(v) ? v : [];
          }
          setSentenceTags(converted);
          setSentenceTopics({});
        }
        if (parsed.sentenceTopics && typeof parsed.sentenceTopics === "object") {
          const convertedTopics: Record<number, boolean> = {};
          for (const [k, v] of Object.entries(
            parsed.sentenceTopics as Record<string, boolean>,
          )) {
            convertedTopics[Number(k)] = Boolean(v);
          }
          setSentenceTopics(convertedTopics);
        }
        setJsonError(null);
      } catch (_err) {
        setJsonError("파일을 불러오는 중 오류가 발생했습니다.");
      }
    };
    reader.readAsText(file);
    event.target.value = "";
  };

  useEffect(() => {
    const { points, grammars } = processData(data);
    setWordGrammarPoints(points);
    setWordGrammars(grammars);
  }, []);

  useEffect(() => {
    if (data.matching[selectedMatchingIndex]?.korean) {
      setKoreanSplits((prev) => ({
        ...prev,
        [selectedMatchingIndex]:
          data.matching[selectedMatchingIndex].korean.split(" "),
      }));
    }
  }, [selectedMatchingIndex, data.matching]);

  useEffect(() => {
    setSentenceTags((prev) => {
      const max = data.matching?.length ?? 0;
      const next: Record<number, string[]> = {};
      for (const [k, v] of Object.entries(prev)) {
        const idx = Number(k);
        if (idx >= 0 && idx < max) next[idx] = v;
      }
      return next;
    });
    setSentenceTopics((prev) => {
      const max = data.matching?.length ?? 0;
      const next: Record<number, boolean> = {};
      for (const [k, v] of Object.entries(prev)) {
        const idx = Number(k);
        if (idx >= 0 && idx < max) next[idx] = Boolean(v);
      }
      return next;
    });
  }, [data.matching]);

  // -------------------------
  // (F) ??諛섏쓽??李몄“
  // -------------------------
  const [wordReferences, setWordReferences] = useState<{
    [key: string]: WordReference[];
  }>({});
  const [, setSynonymCounter] = useState(1);
  const [, setAntonymCounter] = useState(1);

  const addWordReference = (
    key: string,
    type: "synonym" | "antonym",
    result: any,
  ) => {
    const prefix = type === "synonym" ? "" : ""; // (?? (諛?)
    const newReference: WordReference = {
      id: `${prefix}`,
      type,
      words: result.words,
      meaning: "",
    };

    setWordReferences((prev) => ({
      ...prev,
      [key]: [...(prev[key] || []), newReference],
    }));

    if (type === "synonym") {
      setSynonymCounter((prev) => prev + 1);
    } else {
      setAntonymCounter((prev) => prev + 1);
    }
    return newReference.id;
  };

  const handleReferenceDelete = (refKey: string, index: number) => {
    setWordReferences((prev) => {
      const newRefs = { ...prev };
      if (newRefs[refKey]) {
        newRefs[refKey] = newRefs[refKey].filter((_, i) => i !== index);
        if (newRefs[refKey].length === 0) {
          delete newRefs[refKey];
        }
      }
      return newRefs;
    });
  };

  const handlePrint = async () => {
    print();
  };

  // const handleBeforePrint = async () => {
  //   const pageHeight = 297 - 20;
  //   const mmToPx = 3.779528;
  //   const maxHeight = pageHeight * mmToPx;

  //   const containers = document.querySelectorAll(".sensei");
  //   let currentHeight = 0;

  //   containers.forEach((container) => {
  //     const strikethroughElements = container.querySelectorAll(
  //       ".strikethrough-text"
  //     );
  //     const rect = (container as HTMLElement).getBoundingClientRect();
  //     let actualHeight = rect.height;
  //     strikethroughElements.forEach((elem) => {
  //       const strikeRect = (elem as HTMLElement).getBoundingClientRect();
  //       actualHeight -= strikeRect.height;
  //     });

  //     if (currentHeight + actualHeight > maxHeight) {
  //       (container as HTMLElement).style.pageBreakBefore = "always";
  //       currentHeight = actualHeight;
  //     } else {
  //       currentHeight += actualHeight;
  //     }
  //   });
  // };

  // -------------------------
  // (H) ?ъ슜???뺤쓽 臾몃쾿 / ?좎쓽??/ 諛섏쓽??  // -------------------------

  const [customGrammar, setCustomGrammar] = useState("");
  const [editingGrammarId, setEditingGrammarId] = useState<string | null>(null);
  const [editingGrammarText, setEditingGrammarText] = useState<string>("");
  const [customSynonym, setCustomSynonym] = useState("");
  const [customAntonym, setCustomAntonym] = useState("");

  // DB CRUD ?곹깭
  const [dbStatus, setDbStatus] = useState<{
    message: string;
    isError: boolean;
  } | null>(null);
  const [editingSynonymId, setEditingSynonymId] = useState<string | null>(null);
  const [editingSynonymWords, setEditingSynonymWords] = useState<string>("");
  const [editingAntonymId, setEditingAntonymId] = useState<string | null>(null);
  const [editingAntonymWords, setEditingAntonymWords] = useState<string>("");
  const [synonymFilter, setSynonymFilter] = useState<string>("");
  const [antonymFilter, setAntonymFilter] = useState<string>("");

  const showDbStatus = (message: string, isError = false) => {
    setDbStatus({ message, isError });
    setTimeout(() => setDbStatus(null), 3000);
  };

  const getCleanWord = () =>
    contextMenuState.selectedWord
      .trim()
      .replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, "");

  const handleSaveSynonymToDB = async () => {
    const searchedWord = getCleanWord();
    if (!customSynonym.trim() || !searchedWord) return;
    const synonymWords = customSynonym
      .split(",")
      .map((w) => w.trim())
      .filter(Boolean);
    const words = [searchedWord, ...synonymWords];
    try {
      const res = await fetch("/api/vocabulary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ words }),
      });
      if (!res.ok) throw new Error("Failed");
      const key = grammarFormulaState.selectedKey;
      if (key)
        addWordReference(key, "synonym", { words: synonymWords, meaning: "" });
      setCustomSynonym("");
      showDbStatus("?좎쓽?닿? DB????λ릺?덉뒿?덈떎.");
      searchVocabulary(searchedWord);
    } catch {
      showDbStatus("DB ????ㅽ뙣", true);
    }
  };

  const handleDeleteSynonymFromDB = async (id: string) => {
    try {
      const res = await fetch(`/api/vocabulary/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed");
      showDbStatus("?좎쓽?닿? ??젣?섏뿀?듬땲??");
      searchVocabulary(getCleanWord());
    } catch {
      showDbStatus("DB ??젣 ?ㅽ뙣", true);
    }
  };

  const handleUpdateSynonymInDB = async (id: string) => {
    const words = editingSynonymWords
      .split(",")
      .map((w) => w.trim())
      .filter(Boolean);
    if (!words.length) return;
    try {
      const res = await fetch(`/api/vocabulary/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ words }),
      });
      if (!res.ok) throw new Error("Failed");
      setEditingSynonymId(null);
      showDbStatus("?좎쓽?닿? ?섏젙?섏뿀?듬땲??");
      searchVocabulary(getCleanWord());
    } catch {
      showDbStatus("DB ?섏젙 ?ㅽ뙣", true);
    }
  };

  const handleSaveAntonymToDB = async () => {
    const searchedWord = getCleanWord();
    if (!customAntonym.trim() || !searchedWord) return;
    const antonymWords = customAntonym
      .split(",")
      .map((w) => w.trim())
      .filter(Boolean);
    try {
      const res = await fetch("/api/antonym", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          headword: searchedWord,
          antonyms: antonymWords,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      const key = grammarFormulaState.selectedKey;
      if (key)
        addWordReference(key, "antonym", { words: antonymWords, meaning: "" });
      setCustomAntonym("");
      showDbStatus("諛섏쓽?닿? DB????λ릺?덉뒿?덈떎.");
      searchVocabulary(searchedWord);
    } catch {
      showDbStatus("DB ????ㅽ뙣", true);
    }
  };

  const handleDeleteAntonymFromDB = async (id: string) => {
    try {
      const res = await fetch(`/api/antonym/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed");
      showDbStatus("諛섏쓽?닿? ??젣?섏뿀?듬땲??");
      searchVocabulary(getCleanWord());
    } catch {
      showDbStatus("DB ??젣 ?ㅽ뙣", true);
    }
  };

  const handleUpdateAntonymInDB = async (id: string) => {
    const searchedWord = getCleanWord();
    const antonymWords = editingAntonymWords
      .split(",")
      .map((w) => w.trim())
      .filter(Boolean);
    if (!antonymWords.length || !searchedWord) return;
    try {
      const res = await fetch(`/api/antonym/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          headword: searchedWord,
          antonyms: antonymWords,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      setEditingAntonymId(null);
      showDbStatus("諛섏쓽?닿? ?섏젙?섏뿀?듬땲??");
      searchVocabulary(searchedWord);
    } catch {
      showDbStatus("DB ?섏젙 ?ㅽ뙣", true);
    }
  };

  const handleCustomGrammarSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (customGrammar.trim()) {
      const { selectedKey } = grammarFormulaState;
      // DB?????      await addFormula(customGrammar.trim());
      // ?⑥뼱???곸슜
      if (selectedKey) {
        setWordGrammarPoints((prev) => ({
          ...prev,
          [selectedKey]: customGrammar.trim(),
        }));
      }
      setCustomGrammar("");
      setContextMenuState((prev) => ({ ...prev, visible: false }));
    }
  };

  const handleCustomSynonymSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (customSynonym.trim()) {
      const key = grammarFormulaState.selectedKey;
      if (!key) return;
      const result = {
        words: customSynonym.split(",").map((word) => word.trim()),
        meaning: "",
      };
      addWordReference(key, "synonym", result);
      setCustomSynonym("");
    }
  };

  const handleCustomAntonymSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (customAntonym.trim()) {
      const key = grammarFormulaState.selectedKey;
      if (!key) return;
      const result = {
        words: customAntonym.split(",").map((word) => word.trim()),
        meaning: "",
      };
      addWordReference(key, "antonym", result);
      setCustomAntonym("");
    }
  };

  // -------------------------
  // [LOCALSTORAGE: ???遺덈윭?ㅺ린]
  // -------------------------
  const LOCAL_STORAGE_KEY = "json_renderer_data";
  const [hasLoaded, setHasLoaded] = useState(false);

  const handleLoadFromLocalStorage = () => {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.title) setTitle(parsed.title);
        if (parsed.firstLine !== undefined)
          setFirstLine(normalizeFirstLine(parsed.firstLine));
        if (parsed.titleText !== undefined) setTitleText(parsed.titleText);
        if (parsed.checkboxText !== undefined)
          setCheckboxText(parsed.checkboxText);
        if (parsed.data) setData(parsed.data);
        if (parsed.wordGrammars) setWordGrammars(parsed.wordGrammars);
        if (parsed.wordGrammarPoints)
          setWordGrammarPoints(parsed.wordGrammarPoints);
        if (parsed.wordTranslations)
          setWordTranslations(parsed.wordTranslations);
        if (parsed.wordReferences) setWordReferences(parsed.wordReferences);
        if (parsed.selectedWordStyles) {
          // ?댁쟾 ?щ㎎(markupType/markupColorIndex) ?????щ㎎ 留덉씠洹몃젅?댁뀡
          const migrated: Record<string, Record<string, unknown>> = {};
          for (const [k, v] of Object.entries(parsed.selectedWordStyles)) {
            const st = { ...(v as Record<string, unknown>) };
            if (st.markupType && st.markupColorIndex != null) {
              const mt = st.markupType as string;
              const ci = st.markupColorIndex as number;
              delete st.markupType;
              delete st.markupColorIndex;
              if (mt === "underline") st.underlineColorIndex = ci;
              else if (mt === "box") st.boxColorIndex = ci;
              else if (mt === "highlight") st.highlightColorIndex = ci;
            }
            if (
              st.doubleUnderlineColorIndex != null &&
              st.doubleUnderlineColorIndex1 == null
            ) {
              const ci = st.doubleUnderlineColorIndex as number;
              st.doubleUnderlineColorIndex1 = ci;
              delete st.doubleUnderlineColorIndex;
            }
            if (
              st.doubleUnderlineColorIndex1 == null &&
              st.doubleUnderlineColorIndex2 != null
            ) {
              st.doubleUnderlineColorIndex1 = st.doubleUnderlineColorIndex2 as number;
            }
            if (st.doubleUnderlineColorIndex2 != null) {
              delete st.doubleUnderlineColorIndex2;
            }
            migrated[k] = st;
          }
          setSelectedWordStyles(migrated as typeof parsed.selectedWordStyles);
        }
        if (typeof parsed.selectedMatchingIndex === "number") {
          setSelectedMatchingIndex(parsed.selectedMatchingIndex);
        }
        if (parsed.logicFlows) {
          const converted: Record<number, LogicFlowData> = {};
          for (const [k, v] of Object.entries(
            parsed.logicFlows as Record<string, LogicFlowData>,
          )) {
            converted[Number(k)] = v;
          }
          setLogicFlows(converted);
        } else if (parsed.logicFlow) {
          setLogicFlows({ 0: parsed.logicFlow });
        } else if (parsed.logicFlowText) {
          setLogicFlows({
            0: {
              text: parsed.logicFlowText,
              bold: parsed.logicFlowBold ?? false,
              underline: parsed.logicFlowUnderline ?? false,
            },
          });
        }
        if (parsed.sentenceTags && typeof parsed.sentenceTags === "object") {
          const converted: Record<number, string[]> = {};
          const topics: Record<number, boolean> = {};
          for (const [k, v] of Object.entries(
            parsed.sentenceTags as Record<string, string[]>,
          )) {
            const idx = Number(k);
            const arr = Array.isArray(v) ? v : [];
            topics[idx] = arr.includes("topic");
            converted[idx] = arr.filter((tag) => tag !== "topic");
          }
          setSentenceTags(converted);
          setSentenceTopics(topics);
        } else if (
          parsed.sentenceImages &&
          typeof parsed.sentenceImages === "object"
        ) {
          const converted: Record<number, string[]> = {};
          for (const [k, v] of Object.entries(
            parsed.sentenceImages as Record<string, string[]>,
          )) {
            converted[Number(k)] = Array.isArray(v) ? v : [];
          }
          setSentenceTags(converted);
          setSentenceTopics({});
        }
        if (parsed.sentenceTopics && typeof parsed.sentenceTopics === "object") {
          const convertedTopics: Record<number, boolean> = {};
          for (const [k, v] of Object.entries(
            parsed.sentenceTopics as Record<string, boolean>,
          )) {
            convertedTopics[Number(k)] = Boolean(v);
          }
          setSentenceTopics(convertedTopics);
        }
      } catch (err) {
        console.error("Failed to parse local storage data", err);
      }
    } else {
      console.log("No saved data found in localStorage.");
    }
  };

  useEffect(() => {
    handleLoadFromLocalStorage();
    setHasLoaded(true);
  }, []);

  useEffect(() => {
    if (!hasLoaded) return;
    const payload = {
      title,
      firstLine,
      titleText,
      checkboxText,
      data,
      wordGrammars,
      wordGrammarPoints,
      wordTranslations,
      wordReferences,
      selectedWordStyles,
      selectedMatchingIndex,
      logicFlows,
      sentenceTags,
      sentenceTopics,
    };
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(payload));
  }, [
    hasLoaded,
    title,
    firstLine,
    titleText,
    checkboxText,
    data,
    wordGrammars,
    wordGrammarPoints,
    wordTranslations,
    wordReferences,
    selectedWordStyles,
    selectedMatchingIndex,
    logicFlows,
    sentenceTags,
    sentenceTopics,
  ]);

  return (
    <div className="flex justify-center w-full">
      {/* ?곗륫 ?곷떒 踰꾪듉??*/}
      <div className="fixed top-4 right-4 flex gap-2">
        <button
          onClick={() => setShowJsonInput(!showJsonInput)}
          className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600"
        >
          {showJsonInput ? "JSON 닫기" : "JSON 입력"}
        </button>

        <button
          onClick={handlePrint}
          className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
        >
          프린트
        </button>
        <p>V: 2026-03-04 12:43</p>
      </div>

      {/* JSON 입력 모달 */}
      {showJsonInput && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg max-h-[90vh] overflow-auto">
            <div className="p-4">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold">JSON 입력</h2>
                <button
                  onClick={() => setShowJsonInput(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ×
                </button>
              </div>
              <textarea
                value={jsonText}
                onChange={(e) => setJsonText(e.target.value)}
                className="w-full h-64 p-4 border rounded-lg font-mono text-sm resize-y"
                placeholder="여기에 JSON을 입력하세요..."
              />
              {jsonError && (
                <div className="mt-2 text-red-500 text-sm">{jsonError}</div>
              )}
              <button
                onClick={handleJsonSubmit}
                className="mt-4 bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
              >
                적용하기
              </button>
              {/* ?뚯씪 ???諛?遺덈윭?ㅺ린 踰꾪듉 異붽? */}
              <div className="mt-4 flex space-x-4">
                <button
                  onClick={handleSaveToFile}
                  className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600"
                >
                  파일 저장하기
                </button>
                <label className="bg-yellow-500 text-white px-4 py-2 rounded hover:bg-yellow-600 cursor-pointer">
                  파일 불러오기
                  <input
                    type="file"
                    accept=".json"
                    onChange={handleFileLoad}
                    className="hidden"
                    ref={fileInputRef}
                  />
                </label>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 硫붿씤 A4 Container */}
      <div className="w-[795px] min-h-[1123px]" ref={componentRef}>
        {/* 臾몄옣/遺꾩꽍/JSON */}
        <div className="w-full bg-white p-1">
          {/* ?됱긽/?ㅽ???Picker */}
          {showColorPicker && selectedWordKey && (
            <div
              className="color-picker-popover"
              style={{
                position: "absolute",
                left: `${colorPickerPosition.x}px`,
                top: `${colorPickerPosition.y}px`,
              }}
              onClick={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.preventDefault()}
            >
              {selectedWordKeys.length > 1 && (
                <div
                  style={{
                    fontSize: "11px",
                    color: "#666",
                    padding: "4px 8px",
                    borderBottom: "1px solid #eee",
                  }}
                >
                  {selectedWordKeys.length}개의 단어 선택됨 (Shift+클릭으로 범위 지정)
                </div>
              )}
              <div className="color-picker-section">
                <div className="color-picker-section-title">Text Style</div>
                <div className="color-options">
                  <button
                    className={`style-option bold ${
                      selectedWordStyles[selectedWordKey]?.fontWeight === "bold"
                        ? "active"
                        : ""
                    }`}
                    onClick={() => {
                      const keys =
                        selectedWordKeys.length > 0
                          ? selectedWordKeys
                          : selectedWordKey
                            ? [selectedWordKey]
                            : [];
                      if (keys.length === 0) return;
                      setSelectedWordStyles((prev) => {
                        const next = { ...prev };
                        const anchorVal = (prev[keys[0]] || {}).fontWeight;
                        const isToggleOff = anchorVal === "bold";
                        keys.forEach((k) => {
                          const cur = next[k] || {};
                          if (isToggleOff) {
                            const { fontWeight: _, ...rest } = cur;
                            next[k] = rest;
                          } else {
                            next[k] = { ...cur, fontWeight: "bold" };
                          }
                        });
                        return next;
                      });
                    }}
                  >
                    B
                  </button>
                  <button
                    className={`style-option italic ${
                      selectedWordStyles[selectedWordKey]?.fontStyle ===
                      "italic"
                        ? "active"
                        : ""
                    }`}
                    onClick={() => {
                      const keys =
                        selectedWordKeys.length > 0
                          ? selectedWordKeys
                          : selectedWordKey
                            ? [selectedWordKey]
                            : [];
                      if (keys.length === 0) return;
                      setSelectedWordStyles((prev) => {
                        const next = { ...prev };
                        const anchorVal = (prev[keys[0]] || {}).fontStyle;
                        const isToggleOff = anchorVal === "italic";
                        keys.forEach((k) => {
                          const cur = next[k] || {};
                          if (isToggleOff) {
                            const { fontStyle: _, ...rest } = cur;
                            next[k] = rest;
                          } else {
                            next[k] = { ...cur, fontStyle: "italic" };
                          }
                        });
                        return next;
                      });
                    }}
                  >
                    I
                  </button>
                  <button
                    className={`style-option underline ${
                      selectedWordStyles[selectedWordKey]?.textDecoration ===
                      "underline"
                        ? "active"
                        : ""
                    }`}
                    onClick={() => {
                      const keys =
                        selectedWordKeys.length > 0
                          ? selectedWordKeys
                          : selectedWordKey
                            ? [selectedWordKey]
                            : [];
                      if (keys.length === 0) return;
                      const shouldConnectUnderline =
                        keys.length > 1 && lastSelectionWasDragRangeRef.current;
                      setSelectedWordStyles((prev) => {
                        const next = { ...prev };
                        const anchorVal = (prev[keys[0]] || {}).textDecoration;
                        const isToggleOff = anchorVal === "underline";
                        keys.forEach((k) => {
                          const cur = next[k] || {};
                          if (isToggleOff) {
                            const {
                              textDecoration: _,
                              underlineConnected: __,
                              ...rest
                            } = cur;
                            next[k] = rest;
                          } else {
                            next[k] = {
                              ...cur,
                              textDecoration: "underline",
                              underlineConnected: shouldConnectUnderline,
                            };
                          }
                        });
                        return next;
                      });
                    }}
                  >
                    U
                  </button>
                </div>
              </div>

              <div className="color-picker-section">
                <div className="color-picker-section-title">
                  Background Color
                </div>
                <div className="color-options">
                  {[
                    "#FFFFFF",
                    "#FFE0E0",
                    "#E0FFE0",
                    "#E0E0FF",
                    "#FFE5CC",
                    "#F0E0FF",
                  ].map((color) => (
                    <div
                      key={color}
                      className="color-option"
                      style={{ backgroundColor: color }}
                      onClick={() => {
                        const keys =
                          selectedWordKeys.length > 0
                            ? selectedWordKeys
                            : selectedWordKey
                              ? [selectedWordKey]
                              : [];
                        if (keys.length === 0) return;
                        setSelectedWordStyles((prev) => {
                          const next = { ...prev };
                          keys.forEach((k) => {
                            next[k] = {
                              ...(next[k] || {}),
                              backgroundColor: color,
                            };
                          });
                          return next;
                        });
                      }}
                    />
                  ))}
                </div>
              </div>

              {/* 留덊겕?? 諛묒쨪 / 諛뺤뒪 / ?뺢킅??*/}
              <div className="color-picker-section">
                <div className="color-picker-section-title">Markup</div>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "6px",
                  }}
                >
                  {/* 밑줄 */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                    }}
                  >
                    <span style={{ fontSize: "11px", width: "40px" }}>
                      밑줄1
                    </span>
                    {MARKUP_COLORS.underline.map((item, idx) => {
                      const isActive =
                        selectedWordStyles[selectedWordKey]
                          ?.underlineColorIndex === idx;
                      return (
                        <button
                          key={idx}
                          title={item.label}
                          style={{
                            width: "22px",
                            height: "22px",
                            borderRadius: "4px",
                            borderTop: isActive
                              ? "2px solid #333"
                              : "1px solid #ccc",
                            borderLeft: isActive
                              ? "2px solid #333"
                              : "1px solid #ccc",
                            borderRight: isActive
                              ? "2px solid #333"
                              : "1px solid #ccc",
                            borderBottom: `2px solid ${item.color}`,
                            background: "white",
                            cursor: "pointer",
                          }}
                          onClick={() => {
                            const keys =
                              selectedWordKeys.length > 0
                                ? selectedWordKeys
                                : selectedWordKey
                                  ? [selectedWordKey]
                                  : [];
                            if (keys.length === 0) return;
                            setSelectedWordStyles((prev) => {
                              const next = { ...prev };
                              const anchorVal = (prev[keys[0]] || {})
                                .underlineColorIndex;
                              const isToggleOff = anchorVal === idx;
                              keys.forEach((k) => {
                                const cur = next[k] || {};
                                if (isToggleOff) {
                                  const { underlineColorIndex: _, ...rest } =
                                    cur;
                                  next[k] = rest;
                                } else {
                                  next[k] = {
                                    ...cur,
                                    underlineColorIndex: idx,
                                  };
                                }
                              });
                              return next;
                            });
                          }}
                        />
                      );
                    })}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                    }}
                  >
                    <span style={{ fontSize: "11px", width: "40px" }}>
                      밑줄2
                    </span>
                    {MARKUP_COLORS.underline.map((item, idx) => {
                      const isActive =
                        selectedWordStyles[selectedWordKey]
                          ?.doubleUnderlineColorIndex1 === idx;
                      return (
                        <button
                          key={`double-1-${idx}`}
                          title={`밑줄2 ${item.label}`}
                          style={{
                            width: "22px",
                            height: "22px",
                            borderRadius: "4px",
                            borderTop: isActive
                              ? "2px solid #333"
                              : "1px solid #ccc",
                            borderLeft: isActive
                              ? "2px solid #333"
                              : "1px solid #ccc",
                            borderRight: isActive
                              ? "2px solid #333"
                              : "1px solid #ccc",
                            borderBottom: `2px solid ${item.color}`,
                            background: "white",
                            cursor: "pointer",
                          }}
                          onClick={() => {
                            const keys =
                              selectedWordKeys.length > 0
                                ? selectedWordKeys
                                : selectedWordKey
                                  ? [selectedWordKey]
                                  : [];
                            if (keys.length === 0) return;
                            setSelectedWordStyles((prev) => {
                              const next = { ...prev };
                              const anchorVal = (prev[keys[0]] || {})
                                .doubleUnderlineColorIndex1;
                              const isToggleOff = anchorVal === idx;
                              keys.forEach((k) => {
                                const cur = next[k] || {};
                                if (isToggleOff) {
                                  const {
                                    doubleUnderlineColorIndex1: _,
                                    ...rest
                                  } = cur;
                                  next[k] = rest;
                                } else {
                                  next[k] = {
                                    ...cur,
                                    doubleUnderlineColorIndex1: idx,
                                  };
                                }
                              });
                              return next;
                            });
                          }}
                        />
                      );
                    })}
                  </div>
                  {/* 박스 */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                    }}
                  >
                    <span style={{ fontSize: "11px", width: "40px" }}>
                      박스
                    </span>
                    {MARKUP_COLORS.box.map((item, idx) => {
                      const isActive =
                        selectedWordStyles[selectedWordKey]?.boxColorIndex ===
                        idx;
                      return (
                        <button
                          key={idx}
                          title={item.label}
                          style={{
                            width: "22px",
                            height: "22px",
                            borderRadius: "6px",
                            border: `2px solid ${isActive ? "#333" : item.border}`,
                            backgroundColor: item.bg,
                            cursor: "pointer",
                          }}
                          onClick={() => {
                            const keys =
                              selectedWordKeys.length > 0
                                ? selectedWordKeys
                                : selectedWordKey
                                  ? [selectedWordKey]
                                  : [];
                            if (keys.length === 0) return;
                            setSelectedWordStyles((prev) => {
                              const next = { ...prev };
                              const anchorVal = (prev[keys[0]] || {})
                                .boxColorIndex;
                              const isToggleOff = anchorVal === idx;
                              keys.forEach((k) => {
                                const cur = next[k] || {};
                                if (isToggleOff) {
                                  const { boxColorIndex: _, ...rest } = cur;
                                  next[k] = rest;
                                } else {
                                  next[k] = { ...cur, boxColorIndex: idx };
                                }
                              });
                              return next;
                            });
                          }}
                        />
                      );
                    })}
                  </div>
                  {/* 형광펜 */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                    }}
                  >
                    <span style={{ fontSize: "11px", width: "40px" }}>
                      형광펜
                    </span>
                    {MARKUP_COLORS.highlight.map((item, idx) => {
                      const isActive =
                        selectedWordStyles[selectedWordKey]
                          ?.highlightColorIndex === idx;
                      return (
                        <button
                          key={idx}
                          title={item.label}
                          style={{
                            width: "22px",
                            height: "22px",
                            borderRadius: "4px",
                            border: isActive
                              ? "2px solid #333"
                              : "1px solid #ccc",
                            backgroundColor: item.color,
                            cursor: "pointer",
                          }}
                          onClick={() => {
                            const keys =
                              selectedWordKeys.length > 0
                                ? selectedWordKeys
                                : selectedWordKey
                                  ? [selectedWordKey]
                                  : [];
                            if (keys.length === 0) return;
                            setSelectedWordStyles((prev) => {
                              const next = { ...prev };
                              const anchorVal = (prev[keys[0]] || {})
                                .highlightColorIndex;
                              const isToggleOff = anchorVal === idx;
                              keys.forEach((k) => {
                                const cur = next[k] || {};
                                if (isToggleOff) {
                                  const { highlightColorIndex: _, ...rest } =
                                    cur;
                                  next[k] = rest;
                                } else {
                                  next[k] = {
                                    ...cur,
                                    highlightColorIndex: idx,
                                  };
                                }
                              });
                              return next;
                            });
                          }}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 臾몃쾿?щ????쒕∼?ㅼ슫 */}
          {grammarFormulaState.visible && (
            <div
              className="grammar-formula-dropdown"
              style={{
                left: grammarFormulaState.x,
                top: grammarFormulaState.y,
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <input
                type="text"
                placeholder="Search grammar formulas..."
                className="grammar-formula-search"
                value={grammarFormulaState.searchQuery}
                onChange={handleFormulaSearch}
              />
              <div className="grammar-formula-list">
                {formulasWithId
                  .filter((item) =>
                    item.formula
                      .toLowerCase()
                      .includes(grammarFormulaState.searchQuery.toLowerCase()),
                  )
                  .map((item) => {
                    const isLocal = item.id.startsWith("local-");
                    return editingGrammarId === item.id ? (
                      <div
                        key={item.id}
                        className="grammar-formula-item"
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "4px",
                        }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="text"
                          value={editingGrammarText}
                          onChange={(e) =>
                            setEditingGrammarText(e.target.value)
                          }
                          className="flex-1 px-1 py-0.5 text-xs border rounded"
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              updateFormula(item.id, editingGrammarText);
                              setEditingGrammarId(null);
                            }
                            if (e.key === "Escape") setEditingGrammarId(null);
                          }}
                        />
                        <button
                          onClick={() => {
                            updateFormula(item.id, editingGrammarText);
                            setEditingGrammarId(null);
                          }}
                          className="px-1 py-0.5 text-xs bg-blue-500 text-white rounded"
                        >
                          ???                        </button>
                        <button
                          onClick={() => setEditingGrammarId(null)}
                          className="px-1 py-0.5 text-xs bg-gray-400 text-white rounded"
                        >
                          痍⑥냼
                        </button>
                      </div>
                    ) : (
                      <div
                        key={item.id}
                        className="grammar-formula-item"
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "4px",
                        }}
                      >
                        <div
                          className="flex-1 cursor-pointer"
                          onClick={() =>
                            handleGrammarFormulaClick(item.formula)
                          }
                        >
                          {item.formula}
                        </div>
                        {!isLocal && (
                          <>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingGrammarId(item.id);
                                setEditingGrammarText(item.formula);
                              }}
                              className="px-1 py-0.5 text-xs bg-gray-100 text-gray-600 rounded hover:bg-gray-200 flex-shrink-0"
                              title="?몄쭛"
                            >
                              ??                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteFormula(item.id);
                              }}
                              className="px-1 py-0.5 text-xs bg-red-100 text-red-600 rounded hover:bg-red-200 flex-shrink-0"
                              title="??젣"
                            >
                              ??                            </button>
                          </>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* ?고겢由?Context Menu */}
          {contextMenuState.visible && (
            <div
              ref={contextMenuRef}
              className="context-menu-dropdown"
              style={{ left: contextMenuState.x, top: contextMenuState.y }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="context-menu-drag-handle"
                onMouseDown={(e) => {
                  e.preventDefault();
                  if (contextMenuRef.current) {
                    const rect = contextMenuRef.current.getBoundingClientRect();
                    setDragOffset({
                      x: e.clientX - rect.left,
                      y: e.clientY - rect.top,
                    });
                    setContextMenuState((prev) => ({
                      ...prev,
                      isDragging: true,
                    }));
                  }
                }}
              >
                <div className="drag-handle-icon">≡</div>
                <div className="drag-handle-text">?쒕옒洹명븯???대룞</div>
              </div>
              <div className="context-menu-tabs">
                <button
                  className={`tab ${
                    contextMenuState.type === "grammar" ? "active" : ""
                  }`}
                  onClick={() =>
                    setContextMenuState((prev) => ({
                      ...prev,
                      type: "grammar",
                    }))
                  }
                >
                  Grammar
                </button>
                <button
                  className={`tab ${
                    contextMenuState.type === "vocabulary" ? "active" : ""
                  }`}
                  onClick={() =>
                    setContextMenuState((prev) => ({
                      ...prev,
                      type: "vocabulary",
                    }))
                  }
                >
                  Vocabulary
                </button>
              </div>

              {/* 臾몃쾿 紐⑸줉 */}
              <div className="flex flex-wrap gap-2 p-2 border-b">
                {["S", "V", "O", "M", "R", "C", "OC", "A"].map((grammar) => (
                  <span
                    key={grammar}
                    className="draggable grammar cursor-pointer hover:bg-blue-100"
                    draggable
                    onDragStart={handleDragStart(grammar)}
                    onClick={() => handleGrammarClickByMenu(grammar)}
                  >
                    {grammar}
                  </span>
                ))}
              </div>

              {/* ?ъ슜???뺤쓽 臾몃쾿 */}
              <form
                onSubmit={handleCustomGrammarSubmit}
                className="p-2 border-b"
              >
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customGrammar}
                    onChange={(e) => setCustomGrammar(e.target.value)}
                    placeholder="문법 직접 입력"
                    className="flex-1 px-2 py-1 text-sm border rounded"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1 text-sm bg-blue-500 text-white rounded hover:bg-blue-600"
                  >
                    異붽?
                  </button>
                </div>
              </form>

              {/* ?낆쨷??異붽? */}
              <button
                className="context-menu-important-btn bg-yellow-400 text-yellow-900 hover:bg-yellow-500 px-3 py-1 rounded text-sm font-semibold mb-2 w-full transition-colors duration-200"
                onClick={handleAddImportant}
              >
                ?낆쨷??異붽??섍린
              </button>

              {contextMenuState.type === "grammar" ? (
                <>
                  <input
                    type="text"
                    placeholder="Search grammar formulas..."
                    className="context-menu-search"
                    value={grammarFormulaState.searchQuery}
                    onChange={handleFormulaSearch}
                  />
                  <div className="context-menu-list">
                    {formulasWithId
                      .filter((item) =>
                        item.formula
                          .toLowerCase()
                          .includes(
                            grammarFormulaState.searchQuery.toLowerCase(),
                          ),
                      )
                      .map((item) => {
                        const isLocal = item.id.startsWith("local-");
                        return editingGrammarId === item.id ? (
                          <div
                            key={item.id}
                            className="context-menu-item"
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="text"
                              value={editingGrammarText}
                              onChange={(e) =>
                                setEditingGrammarText(e.target.value)
                              }
                              className="flex-1 px-1 py-0.5 text-xs border rounded"
                              autoFocus
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  updateFormula(item.id, editingGrammarText);
                                  setEditingGrammarId(null);
                                }
                                if (e.key === "Escape")
                                  setEditingGrammarId(null);
                              }}
                            />
                            <button
                              onClick={() => {
                                updateFormula(item.id, editingGrammarText);
                                setEditingGrammarId(null);
                              }}
                              className="px-1 py-0.5 text-xs bg-blue-500 text-white rounded"
                            >
                              ???                            </button>
                            <button
                              onClick={() => setEditingGrammarId(null)}
                              className="px-1 py-0.5 text-xs bg-gray-400 text-white rounded"
                            >
                              痍⑥냼
                            </button>
                          </div>
                        ) : (
                          <div
                            key={item.id}
                            className="context-menu-item"
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                          >
                            <div
                              className="flex-1 cursor-pointer"
                              onClick={() => {
                                handleGrammarFormulaClick(item.formula);
                                setContextMenuState((prev) => ({
                                  ...prev,
                                  visible: false,
                                }));
                              }}
                            >
                              {item.formula}
                            </div>
                            {!isLocal && (
                              <>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setEditingGrammarId(item.id);
                                    setEditingGrammarText(item.formula);
                                  }}
                                  className="px-1 py-0.5 text-xs bg-gray-100 text-gray-600 rounded hover:bg-gray-200 flex-shrink-0"
                                  title="?몄쭛"
                                >
                                  ??                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    deleteFormula(item.id);
                                  }}
                                  className="px-1 py-0.5 text-xs bg-red-100 text-red-600 rounded hover:bg-red-200 flex-shrink-0"
                                  title="??젣"
                                >
                                  ??                                </button>
                              </>
                            )}
                          </div>
                        );
                      })}
                  </div>
                </>
              ) : (
                <div className="context-menu-list">
                  {dbStatus && (
                    <div
                      style={{
                        padding: "4px 8px",
                        marginBottom: "6px",
                        borderRadius: "4px",
                        fontSize: "11px",
                        backgroundColor: dbStatus.isError
                          ? "#fee2e2"
                          : "#dcfce7",
                        color: dbStatus.isError ? "#dc2626" : "#16a34a",
                        border: `1px solid ${dbStatus.isError ? "#fca5a5" : "#86efac"}`,
                      }}
                    >
                      {dbStatus.message}
                    </div>
                  )}
                  {loading ? (
                    <div className="context-menu-loading">Searching...</div>
                  ) : error ? (
                    <div className="context-menu-error">{error}</div>
                  ) : (
                    <>
                      <div className="mb-4">
                        <div className="font-semibold text-sm mb-2 text-blue-600">
                          ?좎쓽??                        </div>
                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            await handleSaveSynonymToDB();
                          }}
                          className="p-2 mb-2 border-b"
                        >
                          <div className="flex gap-1">
                            <input
                              type="text"
                              value={customSynonym}
                              onChange={(e) => setCustomSynonym(e.target.value)}
                              placeholder="유의어 입력 (쉼표로 구분)"
                              className="flex-1 px-2 py-1 text-xs border rounded"
                            />
                            <button
                              type="submit"
                              className="px-2 py-1 text-xs bg-blue-500 text-white rounded hover:bg-blue-600 whitespace-nowrap"
                            >
                              DB+?붾㈃異붽?
                            </button>
                          </div>
                        </form>
                        {vocabularyResults.length > 0 && (
                          <div className="mt-2">
                            <div className="flex items-center gap-1 mb-1">
                              <div className="text-xs text-gray-500">
                                寃?됰맂 ?좎쓽??                              </div>
                              <input
                                type="text"
                                value={synonymFilter}
                                onChange={(e) =>
                                  setSynonymFilter(e.target.value)
                                }
                                placeholder="필터..."
                                className="flex-1 px-1.5 py-0.5 text-xs border rounded"
                                style={{ minWidth: 0 }}
                              />
                              {synonymFilter && (
                                <button
                                  onClick={() => setSynonymFilter("")}
                                  className="text-xs text-gray-400 hover:text-gray-600 flex-shrink-0"
                                >
                                  ??                                </button>
                              )}
                            </div>
                            {vocabularyResults
                              .filter((r) =>
                                synonymFilter.trim()
                                  ? r.words.some((w) =>
                                      w
                                        .toLowerCase()
                                        .includes(
                                          synonymFilter.trim().toLowerCase(),
                                        ),
                                    )
                                  : true,
                              )
                              .map((result, index) => (
                                <div
                                  key={`syn-${index}`}
                                  className="context-menu-item vocabulary"
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "4px",
                                  }}
                                >
                                  {editingSynonymId === result.id ? (
                                    <>
                                      <input
                                        type="text"
                                        value={editingSynonymWords}
                                        onChange={(e) =>
                                          setEditingSynonymWords(e.target.value)
                                        }
                                        className="flex-1 px-1 py-0.5 text-xs border rounded"
                                        autoFocus
                                        onKeyDown={(e) => {
                                          if (e.key === "Enter")
                                            handleUpdateSynonymInDB(result.id!);
                                          if (e.key === "Escape")
                                            setEditingSynonymId(null);
                                        }}
                                      />
                                      <button
                                        onClick={() =>
                                          handleUpdateSynonymInDB(result.id!)
                                        }
                                        className="px-1 py-0.5 text-xs bg-blue-500 text-white rounded"
                                      >
                                        ???                                      </button>
                                      <button
                                        onClick={() =>
                                          setEditingSynonymId(null)
                                        }
                                        className="px-1 py-0.5 text-xs bg-gray-400 text-white rounded"
                                      >
                                        痍⑥냼
                                      </button>
                                    </>
                                  ) : (
                                    <>
                                      <div
                                        className="words flex-1 cursor-pointer"
                                        onClick={() =>
                                          handleSynonymClick(
                                            result,
                                            grammarFormulaState.selectedKey,
                                          )
                                        }
                                      >
                                        {result.words.join(", ")}
                                      </div>
                                      <button
                                        onClick={() => {
                                          setEditingSynonymId(result.id!);
                                          setEditingSynonymWords(
                                            result.words.join(", "),
                                          );
                                        }}
                                        className="px-1 py-0.5 text-xs bg-gray-100 text-gray-600 rounded hover:bg-gray-200 flex-shrink-0"
                                        title="?몄쭛"
                                      >
                                        ??                                      </button>
                                      <button
                                        onClick={() =>
                                          handleDeleteSynonymFromDB(result.id!)
                                        }
                                        className="px-1 py-0.5 text-xs bg-red-100 text-red-600 rounded hover:bg-red-200 flex-shrink-0"
                                        title="DB?먯꽌 ??젣"
                                      >
                                        ??                                      </button>
                                    </>
                                  )}
                                </div>
                              ))}
                          </div>
                        )}
                      </div>

                      <div>
                        <div className="font-semibold text-sm mb-2 text-red-600">
                          諛섏쓽??                        </div>
                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            await handleSaveAntonymToDB();
                          }}
                          className="p-2 mb-2 border-b"
                        >
                          <div className="flex gap-1">
                            <input
                              type="text"
                              value={customAntonym}
                              onChange={(e) => setCustomAntonym(e.target.value)}
                              placeholder="반의어 입력 (쉼표로 구분)"
                              className="flex-1 px-2 py-1 text-xs border rounded"
                            />
                            <button
                              type="submit"
                              className="px-2 py-1 text-xs bg-red-500 text-white rounded hover:bg-red-600 whitespace-nowrap"
                            >
                              DB+?붾㈃異붽?
                            </button>
                          </div>
                        </form>
                        {antonyms.length > 0 && (
                          <div className="mt-2">
                            <div className="flex items-center gap-1 mb-1">
                              <div className="text-xs text-gray-500">
                                寃?됰맂 諛섏쓽??                              </div>
                              <input
                                type="text"
                                value={antonymFilter}
                                onChange={(e) =>
                                  setAntonymFilter(e.target.value)
                                }
                                placeholder="필터..."
                                className="flex-1 px-1.5 py-0.5 text-xs border rounded"
                                style={{ minWidth: 0 }}
                              />
                              {antonymFilter && (
                                <button
                                  onClick={() => setAntonymFilter("")}
                                  className="text-xs text-gray-400 hover:text-gray-600 flex-shrink-0"
                                >
                                  ??                                </button>
                              )}
                            </div>
                            {antonyms
                              .filter((r) =>
                                antonymFilter.trim()
                                  ? r.words.some((w) =>
                                      w
                                        .toLowerCase()
                                        .includes(
                                          antonymFilter.trim().toLowerCase(),
                                        ),
                                    )
                                  : true,
                              )
                              .map((result, index) => (
                                <div
                                  key={`ant-${index}`}
                                  className="context-menu-item vocabulary"
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "4px",
                                  }}
                                >
                                  {editingAntonymId === result.id ? (
                                    <>
                                      <input
                                        type="text"
                                        value={editingAntonymWords}
                                        onChange={(e) =>
                                          setEditingAntonymWords(e.target.value)
                                        }
                                        className="flex-1 px-1 py-0.5 text-xs border rounded"
                                        autoFocus
                                        onKeyDown={(e) => {
                                          if (e.key === "Enter")
                                            handleUpdateAntonymInDB(result.id!);
                                          if (e.key === "Escape")
                                            setEditingAntonymId(null);
                                        }}
                                      />
                                      <button
                                        onClick={() =>
                                          handleUpdateAntonymInDB(result.id!)
                                        }
                                        className="px-1 py-0.5 text-xs bg-red-500 text-white rounded"
                                      >
                                        ???                                      </button>
                                      <button
                                        onClick={() =>
                                          setEditingAntonymId(null)
                                        }
                                        className="px-1 py-0.5 text-xs bg-gray-400 text-white rounded"
                                      >
                                        痍⑥냼
                                      </button>
                                    </>
                                  ) : (
                                    <>
                                      <div
                                        className="words flex-1 cursor-pointer"
                                        onClick={() =>
                                          handleAntonymClick(
                                            result,
                                            grammarFormulaState.selectedKey,
                                          )
                                        }
                                      >
                                        {result.words.join(", ")}
                                      </div>
                                      <button
                                        onClick={() => {
                                          setEditingAntonymId(result.id!);
                                          setEditingAntonymWords(
                                            result.words.join(", "),
                                          );
                                        }}
                                        className="px-1 py-0.5 text-xs bg-gray-100 text-gray-600 rounded hover:bg-gray-200 flex-shrink-0"
                                        title="?몄쭛"
                                      >
                                        ??                                      </button>
                                      <button
                                        onClick={() =>
                                          handleDeleteAntonymFromDB(result.id!)
                                        }
                                        className="px-1 py-0.5 text-xs bg-red-100 text-red-600 rounded hover:bg-red-200 flex-shrink-0"
                                        title="DB?먯꽌 ??젣"
                                      >
                                        ??                                      </button>
                                    </>
                                  )}
                                </div>
                              ))}
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ?대┃?댁꽌 Picker ?リ린 */}
          <div
            className="w-full h-screen overflow-visible"
            onClick={(e) => {
              if (skipNextClickRef.current) {
                skipNextClickRef.current = false;
                return;
              }
              if (!(e.target as HTMLElement).closest(".color-picker-popover")) {
                setShowColorPicker(false);
                setSelectedWordKeys([]);
              }
              if (!(e.target as HTMLElement).closest(".sentence-tag-picker")) {
                setSentenceTagPicker((prev) =>
                  prev.visible ? { ...prev, visible: false } : prev,
                );
              }
            }}
          >
            <div className="p-1">
              {sentenceTagPicker.visible && sentenceTagPicker.sentenceIndex >= 0 && (
                <div
                  className="sentence-tag-picker"
                  style={{
                    position: "absolute",
                    left: `${sentenceTagPicker.x}px`,
                    top: `${sentenceTagPicker.y}px`,
                    background: "white",
                    border: "1px solid #ddd",
                    borderRadius: "8px",
                    boxShadow: "0 4px 16px rgba(0,0,0,0.15)",
                    zIndex: 50,
                    width: "280px",
                    padding: "8px",
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "8px",
                    }}
                  >
                    <span style={{ fontSize: "12px", color: "#374151" }}>선택지</span>
                    <button
                      type="button"
                      onClick={() =>
                        setSentenceTagPicker((prev) => ({ ...prev, visible: false }))
                      }
                      style={{
                        border: "1px solid #d1d5db",
                        background: "#f9fafb",
                        color: "#374151",
                        borderRadius: "4px",
                        fontSize: "11px",
                        padding: "1px 6px",
                        lineHeight: 1.2,
                      }}
                    >
                      닫기
                    </button>
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                    {SENTENCE_TAG_OPTIONS.map((opt) => {
                      const selected = (
                        sentenceTags[sentenceTagPicker.sentenceIndex] || []
                      ).includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            toggleSentenceTag(sentenceTagPicker.sentenceIndex, opt.id)
                          }
                          style={{
                            borderRadius: "9999px",
                            border: selected ? "1px solid #ef4444" : "1px solid #d1d5db",
                            background: selected ? "#fee2e2" : "#f9fafb",
                            color: selected ? "#dc2626" : "#374151",
                            padding: "0 7px",
                            fontSize: "11px",
                            lineHeight: 1,
                            height: "18px",
                            display: "inline-flex",
                            alignItems: "center",
                          }}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ?쒕ぉ ?낅젰 */}
              <TitleHeader
                firstLine={firstLine}
                setFirstLine={setFirstLine}
                titleText={titleText}
                setTitleText={setTitleText}
                checkboxText={checkboxText}
                setCheckboxText={setCheckboxText}
              />

              {/* ?쒓? ?곸뿭 + ?몃뜳???좏깮 */}
              <div
                className="sticky-container"
                style={{
                  position: "sticky",
                  top: "0",
                  backgroundColor: "white",
                  zIndex: 10,
                  paddingBottom: "10px",
                  borderBottom: "1px solid #eee",
                }}
              >
                <div className="mb-4">
                  <div className="flex flex-wrap gap-2">
                    {koreanSplits[selectedMatchingIndex]?.map((word, index) => (
                      <span
                        key={index}
                        className={`draggable translation ${
                          selectedTranslations.includes(word) ? "selected" : ""
                        }`}
                        draggable
                        onClick={(e) => handleTranslationClick(e, word)}
                        onDragStart={handleTranslationDragStart(word)}
                      >
                        {word}
                      </span>
                    ))}
                  </div>

                  <div className="mt-2 flex justify-end">
                    <select
                      value={selectedMatchingIndex}
                      onChange={(e) =>
                        setSelectedMatchingIndex(Number(e.target.value))
                      }
                      className="p-1 border rounded text-sm"
                      style={{ fontSize: "10px" }}
                    >
                      {data.matching?.map((_, idx) => (
                        <option key={idx} value={idx}>
                          문장 {idx + 1}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* ?곸뼱 臾몄옣??*/}
              <div>
                {data.matching?.map((item, sentenceIndex) => (
                  <div key={sentenceIndex} className="flex items-start">
                    <div
                      className={`p-2 rounded-lg cursor-pointer hover:border-blue-200 transition-colors duration-200 sensei ${
                        selectedMatchingIndex === sentenceIndex
                          ? "border-blue-400"
                          : ""
                      }`}
                      style={{
                        position: "relative",
                        width: "636px",
                        flexShrink: 0,
                      }}
                      onClick={() => setSelectedMatchingIndex(sentenceIndex)}
                    >
                      <div
                        className="sentence-container"
                        ref={(el) => {
                          if (el)
                            sentenceRefs.current[`sentence-${sentenceIndex}`] =
                              el;
                        }}
                      >
                        <span
                          style={{
                            marginRight: "8px",
                            marginTop: "14px",
                            cursor: "pointer",
                            position: "relative",
                            display: "inline-flex",
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            const rect = (
                              e.currentTarget as HTMLElement
                            ).getBoundingClientRect();
                            setSentenceTagPicker({
                              visible: true,
                              x: rect.left,
                              y: rect.bottom + window.scrollY + 4,
                              sentenceIndex,
                            });
                          }}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            toggleSentenceTopic(sentenceIndex);
                          }}
                        >
                          {sentenceTopics[sentenceIndex] && (
                            <span
                              style={{
                                position: "absolute",
                                top: "-14px",
                                left: "50%",
                                transform: "translateX(-50%)",
                                borderRadius: "9999px",
                                border: "1px solid #93c5fd",
                                background: "#eff6ff",
                                color: "#2563eb",
                                padding: "0 6px",
                                fontSize: "10px",
                                lineHeight: 1.2,
                                whiteSpace: "nowrap",
                              }}
                            >
                              주제
                            </span>
                          )}
                          {getCircledSentenceNumber(sentenceIndex)}
                        </span>
                        {item.english
                          .split(" ")
                          .map((word, wordIndex, words) => {
                            const key = createWordKey({
                              sentenceIndex,
                              wordIndex,
                            });
                            // ?댁쟾/?ㅼ쓬 ?⑥뼱??留덊겕???곌껐 ?щ? ?먮떒
                            const curStyle = selectedWordStyles[key];
                            const prevKey =
                              wordIndex > 0
                                ? createWordKey({
                                    sentenceIndex,
                                    wordIndex: wordIndex - 1,
                                  })
                                : null;
                            const nextKey =
                              wordIndex < words.length - 1
                                ? createWordKey({
                                    sentenceIndex,
                                    wordIndex: wordIndex + 1,
                                  })
                                : null;
                            const prevStyle = prevKey
                              ? selectedWordStyles[prevKey]
                              : null;
                            const nextStyle = nextKey
                              ? selectedWordStyles[nextKey]
                              : null;
                            const curHasPlainUnderline =
                              curStyle?.textDecoration === "underline";
                            const prevHasPlainUnderline =
                              prevStyle?.textDecoration === "underline";
                            const nextHasPlainUnderline =
                              nextStyle?.textDecoration === "underline";
                            const curPlainUnderlineConnected =
                              curHasPlainUnderline &&
                              curStyle?.underlineConnected === true;
                            const prevPlainUnderlineConnected =
                              prevHasPlainUnderline &&
                              prevStyle?.underlineConnected === true;
                            const nextPlainUnderlineConnected =
                              nextHasPlainUnderline &&
                              nextStyle?.underlineConnected === true;
                            const connectedLeftUnderline =
                              (curStyle?.underlineColorIndex != null &&
                                curStyle?.underlineColorIndex ===
                                  prevStyle?.underlineColorIndex) ||
                              (curPlainUnderlineConnected &&
                                prevPlainUnderlineConnected);
                            const connectedRightUnderline =
                              (curStyle?.underlineColorIndex != null &&
                                curStyle?.underlineColorIndex ===
                                  nextStyle?.underlineColorIndex) ||
                              (curPlainUnderlineConnected &&
                                nextPlainUnderlineConnected);
                            const connectedLeftDoubleUnderline1 =
                              curStyle?.doubleUnderlineColorIndex1 != null &&
                              curStyle?.doubleUnderlineColorIndex1 ===
                                prevStyle?.doubleUnderlineColorIndex1;
                            const connectedRightDoubleUnderline1 =
                              curStyle?.doubleUnderlineColorIndex1 != null &&
                              curStyle?.doubleUnderlineColorIndex1 ===
                                nextStyle?.doubleUnderlineColorIndex1;
                            const connectedLeftBox =
                              curStyle?.boxColorIndex != null &&
                              curStyle?.boxColorIndex ===
                                prevStyle?.boxColorIndex;
                            const connectedRightBox =
                              curStyle?.boxColorIndex != null &&
                              curStyle?.boxColorIndex ===
                                nextStyle?.boxColorIndex;
                            const connectedLeftHighlight =
                              curStyle?.highlightColorIndex != null &&
                              curStyle?.highlightColorIndex ===
                                prevStyle?.highlightColorIndex;
                            const connectedRightHighlight =
                              curStyle?.highlightColorIndex != null &&
                              curStyle?.highlightColorIndex ===
                                nextStyle?.highlightColorIndex;
                            const connectedLeft =
                              connectedLeftUnderline ||
                              connectedLeftDoubleUnderline1 ||
                              connectedLeftBox ||
                              connectedLeftHighlight;
                            const connectedRight =
                              connectedRightUnderline ||
                              connectedRightDoubleUnderline1 ||
                              connectedRightBox ||
                              connectedRightHighlight;

                            if (editingWordKey === key) {
                              return (
                                <div
                                  key={wordIndex}
                                  className="word-container"
                                  style={{ display: "inline-block" }}
                                >
                                  <input
                                    type="text"
                                    value={editingWordText}
                                    onChange={handleEditingWordChange}
                                    autoFocus
                                    onBlur={() =>
                                      handleEditingWordBlur(
                                        sentenceIndex,
                                        wordIndex,
                                      )
                                    }
                                    onKeyDown={handleEditingWordKeyDown(
                                      sentenceIndex,
                                      wordIndex,
                                    )}
                                    style={{
                                      width: "auto",
                                      fontSize: "13px",
                                      marginRight: "3px",
                                    }}
                                  />
                                </div>
                              );
                            }
                            return (
                              <div
                                key={wordIndex}
                                className="word-container"
                                style={
                                  curStyle?.underlineColorIndex != null ||
                                  curStyle?.doubleUnderlineColorIndex1 != null ||
                                  curStyle?.textDecoration === "underline" ||
                                  curStyle?.boxColorIndex != null ||
                                  curStyle?.highlightColorIndex != null
                                    ? {
                                        paddingLeft: connectedLeft
                                          ? "0px"
                                          : undefined,
                                        paddingRight: connectedRight
                                          ? "0px"
                                          : undefined,
                                      }
                                    : undefined
                                }
                                onDragOver={handleDragOver}
                                onDragLeave={handleDragLeave}
                                onDrop={(e) => {
                                  if (draggedGrammar) {
                                    handleDrop(
                                      sentenceIndex,
                                      word,
                                      wordIndex,
                                    )(e);
                                  } else if (draggedGrammarPoint) {
                                    handleGrammarPointDrop(
                                      sentenceIndex,
                                      word,
                                      wordIndex,
                                    )(e);
                                  } else {
                                    handleTranslationDrop(
                                      sentenceIndex,
                                      word,
                                      wordIndex,
                                    )(e);
                                  }
                                }}
                                onContextMenu={(e) =>
                                  handleWordContextMenu(e, word, key)
                                }
                              >
                                {wordGrammarPoints[key] && (
                                  <span
                                    className="grammar-point-label"
                                    style={{
                                      fontFamily: "GangwonEdu",
                                      fontSize: "13px",
                                      color: "#000000",
                                      backgroundColor: "transparent",
                                    }}
                                    draggable
                                    onDragStart={handleGrammarPointDragStart(
                                      key,
                                    )}
                                    onClick={() => handleGrammarPointClick(key)}
                                    title="Click to remove"
                                  >
                                    {(() => {
                                      const point =
                                        wordGrammarPoints[key] || "";
                                      const starCount = point.startsWith("★★")
                                        ? 2
                                        : point.startsWith("★")
                                          ? 1
                                          : 0;
                                      const text = point
                                        .replace(/^★★\s*/, "")
                                        .replace(/^★\s*/, "");
                                      return (
                                        <>
                                          {Array.from({
                                            length: starCount,
                                          }).map((_, i) => (
                                            <img
                                              key={i}
                                              src="/star.png"
                                              alt="star"
                                              style={{
                                                display: "inline-block",
                                                width: "auto",
                                                height: "11px",
                                                verticalAlign: "middle",
                                                marginRight:
                                                  i === 1 ? "1px" : "-2px",
                                                marginBottom: "2px",
                                              }}
                                            />
                                          ))}
                                          {text &&
                                            (starCount > 0 ? ` ${text}` : text)}
                                        </>
                                      );
                                    })()}
                                  </span>
                                )}
                                {/* ?곸뼱 吏臾?*/}
                                <span
                                  className="word-text"
                                  style={{
                                    ...(() => {
                                      const s = selectedWordStyles[key];
                                      if (!s) return {};
                                      const {
                                        underlineColorIndex,
                                        doubleUnderlineColorIndex1,
                                        boxColorIndex,
                                        highlightColorIndex,
                                        textDecoration,
                                        ...base
                                      } = s;
                                      const markup: React.CSSProperties = {};
                                      // ?뺢킅??(理쒗븯??- 諛곌꼍??
                                      if (highlightColorIndex != null) {
                                        const c =
                                          MARKUP_COLORS.highlight[
                                            highlightColorIndex
                                          ];
                                        markup.backgroundColor = c.color;
                                        markup.borderRadius = "0px";
                                        markup.paddingLeft =
                                          connectedLeftHighlight
                                            ? "3px"
                                            : "1px";
                                        markup.paddingRight =
                                          connectedRightHighlight
                                            ? "3px"
                                            : "1px";
                                      }
                                      // 諛뺤뒪 (以묎컙 - ?뚮몢由?+ 諛곌꼍??
                                      if (boxColorIndex != null) {
                                        const c =
                                          MARKUP_COLORS.box[boxColorIndex];
                                        markup.borderTop = `1.5px solid ${c.border}`;
                                        markup.borderBottom = `1.5px solid ${c.border}`;
                                        markup.borderLeft = connectedLeftBox
                                          ? "none"
                                          : `1.5px solid ${c.border}`;
                                        markup.borderRight = connectedRightBox
                                          ? "none"
                                          : `1.5px solid ${c.border}`;
                                        markup.backgroundColor = c.bg;
                                        markup.borderRadius = "0px";
                                        markup.paddingTop = "0px";
                                        markup.paddingBottom = "0px";
                                        markup.paddingLeft = connectedLeftBox
                                          ? "2px"
                                          : "1px";
                                        markup.paddingRight = connectedRightBox
                                          ? "2px"
                                          : "1px";
                                      }
                                      // 諛묒쨪 (理쒖긽??- ?섎떒 ?뚮몢由?
                                      if (
                                        (underlineColorIndex != null ||
                                          textDecoration === "underline") &&
                                        doubleUnderlineColorIndex1 == null
                                      ) {
                                        const underlineColor =
                                          underlineColorIndex != null
                                            ? MARKUP_COLORS.underline[
                                                underlineColorIndex
                                              ].color
                                            : "#000000";
                                        const underlineWidth =
                                          underlineColorIndex != null
                                            ? "2px"
                                            : "1.5px";
                                        markup.borderBottom = `${underlineWidth} solid ${underlineColor}`;
                                        markup.paddingBottom = "0px";
                                        if (
                                          boxColorIndex == null &&
                                          highlightColorIndex == null
                                        ) {
                                          markup.borderRadius = "0px";
                                        }
                                        if (!markup.paddingLeft) {
                                          markup.paddingLeft =
                                            connectedLeftUnderline
                                              ? "3px"
                                              : "1px";
                                        }
                                        if (!markup.paddingRight) {
                                          markup.paddingRight =
                                            connectedRightUnderline
                                              ? "3px"
                                              : "1px";
                                        }
                                      }
                                      if (doubleUnderlineColorIndex1 != null) {
                                        const c2 =
                                          MARKUP_COLORS.underline[
                                            doubleUnderlineColorIndex1
                                          ];
                                        const baseUnderlineWidthPx =
                                          underlineColorIndex != null
                                            ? 2
                                            : textDecoration === "underline"
                                              ? 1.5
                                              : 1.5;
                                        const line1Color =
                                          underlineColorIndex != null
                                            ? MARKUP_COLORS.underline[
                                                underlineColorIndex
                                              ].color
                                            : "#000000";
                                        const line2Color = c2.color;
                                        markup.borderBottom = `${baseUnderlineWidthPx}px solid ${line1Color}`;
                                        markup.backgroundImage = `linear-gradient(${line2Color}, ${line2Color})`;
                                        markup.backgroundRepeat = "no-repeat";
                                        markup.backgroundSize = `100% ${baseUnderlineWidthPx}px`;
                                        // Place underline2 flush against underline1 (border-bottom).
                                        markup.backgroundPosition = `left calc(100% - ${baseUnderlineWidthPx - 0.8}px)`;
                                        if (!markup.paddingLeft) {
                                          markup.paddingLeft =
                                            connectedLeftDoubleUnderline1 ||
                                            connectedLeftUnderline
                                              ? "3px"
                                              : "1px";
                                        }
                                        if (!markup.paddingRight) {
                                          markup.paddingRight =
                                            connectedRightDoubleUnderline1 ||
                                            connectedRightUnderline
                                              ? "3px"
                                              : "1px";
                                        }
                                      }
                                      return { ...base, ...markup };
                                    })(),
                                    fontSize: "15px",
                                    color: "#000000",
                                  }}
                                  onMouseDown={(e) =>
                                    handleWordMouseDown(key, e)
                                  }
                                  onMouseEnter={() => handleWordMouseEnter(key)}
                                  onMouseUp={(e) => handleWordMouseUp(key, e)}
                                  onDoubleClick={(e) =>
                                    handleWordDoubleClick(key, word, e)
                                  }
                                  onContextMenu={(e) =>
                                    handleWordContextMenu(e, word, key)
                                  }
                                  {...(selectedWordKeys.length > 1 &&
                                  selectedWordKeys.includes(key)
                                    ? {
                                        "data-selected": "true",
                                      }
                                    : {})}
                                >
                                  {word}
                                  {(connectedRightUnderline ||
                                    connectedRightDoubleUnderline1) &&
                                  "\u00A0"}
                                </span>
                                {wordGrammars[key] && (
                                  <div
                                    className="grammar-label"
                                    style={{
                                      fontFamily: "GangwonEdu",
                                      fontSize: "13px",
                                      color: "#000000",
                                      backgroundColor: "transparent",
                                    }}
                                  >
                                    {wordGrammars[key].map((grammar, idx) => (
                                      <span
                                        key={idx}
                                        onClick={() =>
                                          handleGrammarClick(key, grammar)
                                        }
                                        title="Click to remove"
                                      >
                                        {grammar}
                                        {idx < wordGrammars[key].length - 1
                                          ? ", "
                                          : ""}
                                      </span>
                                    ))}
                                  </div>
                                )}
                                {wordTranslations[key] && (
                                  <span
                                    className="translation-label cursor-pointer hover:text-red-500"
                                    style={{
                                      fontFamily: "GangwonEdu",
                                      fontSize: "13px",
                                      color: "#000000",
                                      backgroundColor: "transparent",
                                    }}
                                    onClick={() => {
                                      const newTranslations = {
                                        ...wordTranslations,
                                      };
                                      delete newTranslations[key];
                                      setWordTranslations(newTranslations);
                                    }}
                                    title="?대┃?섏뿬 ??젣"
                                  >
                                    {wordTranslations[key]}
                                  </span>
                                )}
                                {wordReferences[key] &&
                                  wordReferences[key].length > 0 && (
                                    <div
                                      style={{
                                        position: "absolute",
                                        bottom: "2px",
                                        left: 0,
                                        fontFamily: "GangwonEdu",
                                        fontSize: "11px",
                                        color: "#555",
                                        whiteSpace: "nowrap",
                                        lineHeight: "1.3",
                                        zIndex: 5,
                                      }}
                                    >
                                      {(() => {
                                        const synonyms = wordReferences[
                                          key
                                        ].filter((r) => r.type === "synonym");
                                        const antonymList = wordReferences[
                                          key
                                        ].filter((r) => r.type === "antonym");
                                        const parts: React.ReactNode[] = [];
                                        synonyms.forEach((ref, idx) => {
                                          parts.push(
                                            <span
                                              key={`syn-${idx}`}
                                              style={{ cursor: "pointer" }}
                                              onClick={() =>
                                                handleReferenceDelete(
                                                  key,
                                                  wordReferences[key].indexOf(
                                                    ref,
                                                  ),
                                                )
                                              }
                                              title="?대┃?섏뿬 ??젣"
                                            >
                                              {idx === 0 ? "= " : ", "}
                                              {ref.words.join(", ")}
                                            </span>,
                                          );
                                        });
                                        antonymList.forEach((ref, idx) => {
                                          parts.push(
                                            <span
                                              key={`ant-${idx}`}
                                              style={{ cursor: "pointer" }}
                                              onClick={() =>
                                                handleReferenceDelete(
                                                  key,
                                                  wordReferences[key].indexOf(
                                                    ref,
                                                  ),
                                                )
                                              }
                                              title="?대┃?섏뿬 ??젣"
                                            >
                                              {idx === 0 ? " ??" : ", "}
                                              {ref.words.join(", ")}
                                            </span>,
                                          );
                                        });
                                        return parts;
                                      })()}
                                    </div>
                                  )}
                              </div>
                            );
                          })}
                      </div>
                      <div
                        className={`text-gray-700 cursor-pointer hover:text-red-500 ${
                          item.isStrikethrough
                            ? "line-through strikethrough-text"
                            : ""
                        }`}
                        style={{
                          fontSize: "13px",
                          color: "#000000",
                          display: item.korean ? "block" : "none",
                        }}
                        onClick={() => {
                          const newData = JSON.parse(JSON.stringify(data));
                          const index = data.matching.findIndex(
                            (m) => m === item,
                          );
                          if (index !== -1) {
                            newData.matching[index].isStrikethrough =
                              !item.isStrikethrough;
                            setData(newData);
                          }
                        }}
                        title={`?대┃?섏뿬 ${
                          item.isStrikethrough ? "蹂듭썝" : "??젣"
                        }`}
                      >
                        <span
                          className={item.isStrikethrough ? "line-through" : ""}
                        >
                          {item.korean}
                        </span>
                      </div>
                    </div>
                    {/* Logic Flow ?곸뿭 (臾몄옣蹂? */}
                    <div
                      style={{
                        width: "159px",
                        flexShrink: 0,
                        paddingLeft: "6px",
                        paddingTop: "6px",
                      }}
                    >
                      <div
                        style={{
                          minHeight: "22px",
                          display: "flex",
                          flexWrap: "wrap",
                          gap: "4px",
                          marginBottom: "6px",
                          alignItems: "flex-start",
                        }}
                      >
                        {(sentenceTags[sentenceIndex] || []).map((tagId) => (
                          tagId === "topic" ? null :
                          <button
                            key={`side-${sentenceIndex}-${tagId}`}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleSentenceTag(sentenceIndex, tagId);
                            }}
                            style={{
                              borderRadius: "9999px",
                              border: "1px solid #fca5a5",
                              background: "#fef2f2",
                              color: "#ef4444",
                              padding: "0 6px",
                              fontSize: "11px",
                              lineHeight: 1,
                              height: "16px",
                              display: "inline-flex",
                              alignItems: "center",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {getSentenceTagLabel(tagId)}
                          </button>
                        ))}
                      </div>
                      {logicFlows[sentenceIndex] ? (
                        <div style={{ position: "relative" }}>
                          <button
                            className="logic-flow-controls"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeLogicFlow(sentenceIndex);
                            }}
                            title="Logic Flow 제거"
                            style={{
                              position: "absolute",
                              top: "-2px",
                              right: "0px",
                              width: "16px",
                              height: "16px",
                              fontSize: "11px",
                              lineHeight: "1",
                              borderRadius: "50%",
                              border: "1px solid #ccc",
                              backgroundColor: "#f5f5f5",
                              color: "#888",
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              zIndex: 2,
                            }}
                          >
                            -
                          </button>
                          <LogicFlow
                            data={logicFlows[sentenceIndex]}
                            onChange={(d) => updateLogicFlow(sentenceIndex, d)}
                            sentenceIndex={sentenceIndex}
                          />
                        </div>
                      ) : (
                        <button
                          className="logic-flow-controls"
                          onClick={(e) => {
                            e.stopPropagation();
                            addLogicFlow(sentenceIndex);
                          }}
                          title="Logic Flow 異붽?"
                          style={{
                            width: "22px",
                            height: "22px",
                            fontSize: "14px",
                            lineHeight: "1",
                            borderRadius: "50%",
                            border: "1px solid #bbb",
                            backgroundColor: "white",
                            color: "#aaa",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            marginTop: "4px",
                          }}
                        >
                          +
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default JSONRenderer;
