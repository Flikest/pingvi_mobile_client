// Infrastructure: Zustand стор видимости модального окна настроек чарта
// Перенесён из store/useVisibleChartSettingsModal.ts

import { create } from "zustand";

interface ChartSettingsModalState {
  modalVisible: boolean;
  setModalVisible: (visibility: boolean) => void;
}

export const useChartSettingsModal = create<ChartSettingsModalState>((set) => ({
  modalVisible: false,
  setModalVisible: (visibility) => set({ modalVisible: visibility }),
}));
