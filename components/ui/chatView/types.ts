import { Topic } from "../../../dto/messenger";


export const CURRENT_USER_ID = "123-123-123";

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

export const CHANNEL_TOPICS: Topic[] = [
    {
        id: "0000-0000-0000-0000",
        channel_id: "channel_1",
        name: "general chat",
        topic_type: "text",
        position: 0,
        is_private: false,
        created_at: "",
        updated_at: "",
    },
    {
        id: "0000-0000-0000-0001",
        channel_id: "channel_1",
        name: "general voice chat",
        topic_type: "voice",
        position: 1,
        is_private: false,
        created_at: "",
        updated_at: "",
    },
    {
        id: "0000-0000-0000-0002",
        channel_id: "channel_1",
        name: "news/новости проекта",
        topic_type: "text",
        position: 2,
        is_private: false,
        created_at: "",
        updated_at: "",
    },
    {
        id: "0000-0000-0000-0003",
        channel_id: "channel_1",
        name: "feedback/обратная связь",
        topic_type: "text",
        position: 3,
        is_private: false,
        created_at: "",
        updated_at: "",
    },
];
