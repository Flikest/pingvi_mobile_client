import { Audio, AVPlaybackStatus } from 'expo-av';
import { VideoPlayer } from 'expo-video';
import { create } from 'zustand';

export type MediaType = 'voice' | 'audio' | 'videoRing';

export interface ActiveMedia {
  id: string;
  uri: string;
  type: MediaType;
  title?: string;
  chatId: string;
}

interface MediaStore {
  activeMedia: ActiveMedia | null;
  isPlaying: boolean;
  isLoading: boolean;
  position: number;
  duration: number;
  isChatFocused: boolean;

  // Инстансы плееров
  soundInstance: Audio.Sound | null;
  videoPlayerInstance: VideoPlayer | null;

  // Действия
  setChatFocused: (focused: boolean) => void;
  setVideoPlayerInstance: (player: VideoPlayer | null) => void;
  playMedia: (media: ActiveMedia) => Promise<void>;
  togglePlayPause: () => Promise<void>;
  seekTo: (millis: number) => Promise<void>;
  stopAndClose: () => Promise<void>;
  updateProgress: (position: number, duration: number, isPlaying: boolean) => void;
}

export const useMediaStore = create<MediaStore>((set, get) => ({
  activeMedia: null,
  isPlaying: false,
  isLoading: false,
  position: 0,
  duration: 0,
  isChatFocused: false,
  soundInstance: null,
  videoPlayerInstance: null,

  setChatFocused: (focused) => set({ isChatFocused: focused }),
  setVideoPlayerInstance: (player) => set({ videoPlayerInstance: player }),
  updateProgress: (position, duration, isPlaying) => set({ position, duration, isPlaying }),

  playMedia: async (media) => {
    const { activeMedia, soundInstance, videoPlayerInstance, togglePlayPause } = get();

    // Если нажали на уже активный трек — просто пауза/плей
    if (activeMedia?.id === media.id && activeMedia?.uri === media.uri) {
      await togglePlayPause();
      return;
    }

    // Останавливаем предыдущее аудио, если было
    if (soundInstance) {
      await soundInstance.unloadAsync();
      set({ soundInstance: null });
    }

    // Останавливаем предыдущее видео, если было
    if (videoPlayerInstance && media.type !== 'videoRing') {
      videoPlayerInstance.pause();
    }

    set({
      activeMedia: media,
      isLoading: true,
      position: 0,
      duration: 0,
      isPlaying: false,
    });

    // Логика для голосовых и аудио
    if (media.type === 'voice' || media.type === 'audio') {
      try {
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: false,
          playsInSilentModeIOS: true,
          staysActiveInBackground: true, // Чтобы играло при сворачивании приложения
        });

        const { sound } = await Audio.Sound.createAsync(
          { uri: media.uri },
          { shouldPlay: true },
          (status: AVPlaybackStatus) => {
            if (!status.isLoaded) return;
            set({
              position: status.positionMillis,
              duration: status.durationMillis || 0,
              isPlaying: status.isPlaying,
            });
            if (status.didJustFinish) {
              set({ isPlaying: false, position: 0 });
              sound.setPositionAsync(0);
            }
          }
        );

        set({ soundInstance: sound, isLoading: false, isPlaying: true });
      } catch (e) {
        console.error('Ошибка запуска аудио:', e);
        set({ isLoading: false, activeMedia: null });
      }
    } else if (media.type === 'videoRing') {
      // Для видеокружочка плеер подхватит новый uri в GlobalMediaOverlay
      set({ isLoading: false, isPlaying: true });
    }
  },

  togglePlayPause: async () => {
    const { activeMedia, soundInstance, videoPlayerInstance, isPlaying } = get();
    if (!activeMedia) return;

    if (activeMedia.type === 'voice' || activeMedia.type === 'audio') {
      if (!soundInstance) return;
      if (isPlaying) {
        await soundInstance.pauseAsync();
      } else {
        await soundInstance.playAsync();
      }
    } else if (activeMedia.type === 'videoRing' && videoPlayerInstance) {
      if (videoPlayerInstance.playing) {
        videoPlayerInstance.pause();
        set({ isPlaying: false });
      } else {
        videoPlayerInstance.play();
        set({ isPlaying: true });
      }
    }
  },

  seekTo: async (millis) => {
    const { activeMedia, soundInstance, videoPlayerInstance } = get();
    if (!activeMedia) return;

    if ((activeMedia.type === 'voice' || activeMedia.type === 'audio') && soundInstance) {
      set({ position: millis });
      await soundInstance.setPositionAsync(millis);
    } else if (activeMedia.type === 'videoRing' && videoPlayerInstance) {
      videoPlayerInstance.currentTime = millis / 1000;
      set({ position: millis });
    }
  },

  stopAndClose: async () => {
    const { soundInstance, videoPlayerInstance } = get();
    if (soundInstance) {
      await soundInstance.unloadAsync();
    }
    if (videoPlayerInstance) {
      videoPlayerInstance.pause();
    }
    set({
      activeMedia: null,
      isPlaying: false,
      position: 0,
      duration: 0,
      soundInstance: null,
    });
  },
}));
