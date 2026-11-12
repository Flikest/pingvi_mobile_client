export enum blockType {
    Message = "text",
    Voice = "voice",
    Audio = "audio",
    Ring = "ring",
    Video = "video",
    Image = "image",
    File = "file",
    Sticker = "sticker",
    Geo = "geo",
    Contact = "contact",
    assets = "assets",
    MathChart = "math chart",
    InvestChart = "invest chart"

}

export enum CurrentMessageTypeImage {
    Message = "https://cdn-icons-png.flaticon.com/512/6492/6492707.png",
    Voice = "https://icons.veryicon.com/png/o/business/time-management-merge-daily-diary/voice-283.png",
    Video = "https://cdn-icons-png.flaticon.com/512/2956/2956744.png",
    Sticker = "https://papik.pro/grafic/uploads/posts/2023-04/thumbs/1682142642_papik-pro-p-ikonki-stikeri-vektor-14.png",
    File = "https://cdn-icons-png.flaticon.com/512/660/660400.png"
}

export interface TextBlock {
    type: 'text';
    message: string;
}

export interface StickerBlock {
    type: 'sticker';
    uri: string;
    width?: number;
    height?: number;
}

export interface VoiceBlock {
    type: 'voice';
    uri: string;
    duration: number;
}

export interface VideoBlock {
    type: 'video';
    uri: string;
    thumbnail?: string;
}

export interface RingBlock {
    type: 'ring';
    uri: string;
    duration: number;
}

export interface FileBlock {
    type: 'file';
    message: string;
    uri?: string;
    media?: ('photo' | 'video')[];
    isGif?: boolean;
    width?: number;
    height?: number;
}
