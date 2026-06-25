// Infrastructure: Zustand стор навигации
// Перенесён из store/useNavigationStore.ts

import { create } from "zustand";

interface NavigationState {
  activeScreen: string;
  isScrolling: boolean;
  setActiveScreen: (screen: string) => void;
  setIsScrolling: (scrolling: boolean) => void;
}

export const useNavigationStore = create<NavigationState>((set) => ({
  activeScreen: "/",
  isScrolling: false,
  setActiveScreen: (screen) => set({ activeScreen: screen }),
  setIsScrolling: (scrolling) => set({ isScrolling: scrolling }),
}));
