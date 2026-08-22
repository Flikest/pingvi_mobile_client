export interface Emoji {
  emoji: string;
  code: string;
  skin_tone_support: boolean;
  name: string;
  slug: string;
  lottie_url: string | null;
}

export interface EmojiCategory {
  name: string;
  slug: string;
  emojis: Emoji[];
}

export interface Sticker {
  id: string;
  name: string;
  slug: string;
  lottie_url: string;
  category_id: string;
}

export interface StickerCategory {
  id: string;
  name: string;
  slug: string;
  stickers: Sticker[];
}
