import { initialData } from "@/constants/initialData";
import { MatchingProps } from "@/types/vocabulary";
import { create } from "zustand";

interface ProblemState {
  data: MatchingProps;
  editableText: string;
  setData: (data: MatchingProps) => void;
  setEditableText: (text: string) => void;
}

export const useProblemStore = create<ProblemState>((set) => ({
  data: initialData,
  editableText: "",
  setData: (newData) => set({ data: newData }),
  setEditableText: (text) => set({ editableText: text }),
}));
