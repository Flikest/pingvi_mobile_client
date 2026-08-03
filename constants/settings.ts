import { ColorPickerType, SettingsState } from '../dto/settings';

export const STORAGE_KEYS = {
    MY_MESSAGE_COLOR: 'my_message_color',
    OTHER_MESSAGE_COLOR: 'other_message_color',
    MY_MESSAGE_TEXT_COLOR: 'my_message_text_color',
    OTHER_MESSAGE_TEXT_COLOR: 'other_message_text_color',
    FONT_SIZE: 'font_size',
    BULLISH_BAR_COLOR: 'bullish_bar_color',
    BEARISH_BAR_COLOR: 'bearish_bar_color',
} as const;

// Убираем as const, чтобы массивы были изменяемыми
export const COLOR_PALETTE = {
    messages: [
        '#2B5278', '#1DA1F2', '#25D366', '#FF6B6B', '#FF9F43',
        '#6C5CE7', '#00CEC9', '#FD79A8', '#FDCB6E', '#00B894', '#E17055', '#0984E3'
    ],
    text: [
        '#FFFFFF', '#F5F5F5', '#E0E0E0', '#B0B5BB', '#FFD93D',
        '#FF6B6B', '#6C5CE7', '#00CEC9', '#FF9F43', '#A29BFE'
    ],
    charts: [
        '#00B894', '#00D2D3', '#26DE81', '#20BF6B',
        '#FF6B6B', '#E17055', '#FC5C65', '#EB3B5A'
    ],
};

export const DEFAULT_SETTINGS: SettingsState = {
    myMessageColor: '#2B5278',
    otherMessageColor: '#1F2C38',
    myMessageTextColor: '#FFFFFF',
    otherMessageTextColor: '#F5F5F5',
    fontSize: 16,
    bullishBarColor: '#00B894',
    bearishBarColor: '#FF6B6B',
};

export const getPaletteByType = (type: ColorPickerType): string[] => {
    switch (type) {
        case 'myMessage':
        case 'otherMessage':
            return COLOR_PALETTE.messages;
        case 'myText':
        case 'otherText':
            return COLOR_PALETTE.text;
        case 'bullish':
        case 'bearish':
            return COLOR_PALETTE.charts;
        default:
            return COLOR_PALETTE.messages;
    }
};
