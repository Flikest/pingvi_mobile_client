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
        'rgba(43, 82, 120, 0.7)',  
        'rgba(29, 161, 242, 0.7)', 
        'rgba(37, 211, 102, 0.7)', 
        'rgba(255, 107, 107, 0.7)',
        'rgba(255, 159, 67, 0.7)', 
        'rgba(108, 92, 231, 0.7)', 
        'rgba(0, 206, 201, 0.7)',  
        'rgba(253, 121, 168, 0.7)',
        'rgba(253, 203, 110, 0.7)',
        'rgba(0, 184, 148, 0.7)',  
        'rgba(225, 112, 85, 0.7)', 
        'rgba(9, 132, 227, 0.7)' 
    ],
    text: [
        '#FFFFFF', '#F5F5F5', '#E0E0E0', '#B0B5BB', '#FFD93D',
        '#FF6B6B', '#6C5CE7', '#00CEC9', '#FF9F43', '#A29BFE'
    ],
    charts: [
        '#00B894', '#2e86de', '#26DE81', '#6c5ce7',
        '#ffffff', '#9b59b6', '#f1c40f', '#EB3B5A'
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
