import { create } from "zustand";

type VoiceState = {
  activeRoomId: string | null;
  roomLabel: string | null;
  isFullscreenOpen: boolean;
  joinedAt: number | null;
  /** Готовность LiveKit Room (onConnected). Используется для безопасного рендера useParticipants(). */
  isRoomReady: boolean;

  join: (roomId: string, label: string) => Promise<void>;
  switchRoom: (roomId: string, label: string) => Promise<void>;
  leave: () => Promise<void>;
  openFullscreen: () => void;
  closeFullscreen: () => void;
  /** Установить готовность комнаты (из VoiceRoomProvider onConnected/onDisconnected). */
  setRoomReady: (ready: boolean) => void;
  _setActive: (roomId: string, label: string) => void;
  _clear: () => void;
};

export const useVoiceStore = create<VoiceState>((set, get) => ({
  activeRoomId: null,
  roomLabel: null,
  isFullscreenOpen: false,
  joinedAt: null,
  isRoomReady: false,

  _setActive: (roomId, label) =>
    set({
      activeRoomId: roomId,
      roomLabel: label,
      joinedAt: Date.now(),
      isFullscreenOpen: false,
      isRoomReady: false,
    }),

  _clear: () =>
    set({
      activeRoomId: null,
      roomLabel: null,
      joinedAt: null,
      isFullscreenOpen: false,
      isRoomReady: false,
    }),

  join: async (roomId, label) => {
    const { activeRoomId } = get();
    if (activeRoomId === roomId) return;
    if (activeRoomId) {
      await get().switchRoom(roomId, label);
      return;
    }
    get()._setActive(roomId, label);
  },

  switchRoom: async (roomId, label) => {
    const { activeRoomId } = get();
    if (activeRoomId === roomId) return;
    get()._clear();
    await new Promise((r) => setTimeout(r, 0));
    get()._setActive(roomId, label);
  },

  leave: async () => {
    const { activeRoomId } = get();
    if (!activeRoomId) return;
    get()._clear();
  },

  openFullscreen: () => set({ isFullscreenOpen: true }),
  closeFullscreen: () => set({ isFullscreenOpen: false }),

  setRoomReady: (ready) => set({ isRoomReady: ready }),
}));
