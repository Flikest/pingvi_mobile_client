import { create } from "zustand";

interface VisitbeChartSettingsModal {
    modalVisible: boolean;
    setModalVisible: (visibility: boolean) => void;
};

export const useVisitbeChartSettingsModal = create<VisitbeChartSettingsModal>((set) => ({
    modalVisible: false,
    setModalVisible: (visibility) => set({ modalVisible: visibility }),
}));
