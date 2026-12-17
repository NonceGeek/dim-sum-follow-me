import { create } from "zustand";

interface QuestionState {
  questions: [] | null;
  setQuestions: (questions: []) => Promise<void>;
  currentQuestion: any | null;
  setCurrentQuestion: (question: any) => Promise<void>;
  /**
   * Active corpus / lib category_name (e.g. dianxin, wanjui).
   * Used when confirming OSS uploads so visit_count can be bumped.
   */
  categoryName: string | null;
  setCategoryName: (categoryName: string | null) => void;
}

export const useQuestionStore = create<QuestionState>((set) => ({
  questions: null,
  setQuestions: async (questions: [] | null) => {
    set({ questions });
  },
  currentQuestion: null,
  setCurrentQuestion: async (question: any) =>
    set({ currentQuestion: question }),
  categoryName: null,
  setCategoryName: (categoryName) =>
    set({ categoryName: categoryName?.trim() || null }),
}));
