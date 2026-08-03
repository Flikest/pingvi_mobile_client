import { useEffect, useState } from 'react';
import { createMMKV } from 'react-native-mmkv';
import { DEFAULT_SETTINGS, getPaletteByType, STORAGE_KEYS } from '../constants/settings';
import { ColorPickerType, SettingsState } from '../dto/settings';

const storage = createMMKV();

// МАППИНГ - связываем ключи SettingsState с ключами STORAGE_KEYS
const keyMapping: Record<keyof SettingsState, keyof typeof STORAGE_KEYS> = {
    myMessageColor: 'MY_MESSAGE_COLOR',
    otherMessageColor: 'OTHER_MESSAGE_COLOR',
    myMessageTextColor: 'MY_MESSAGE_TEXT_COLOR',
    otherMessageTextColor: 'OTHER_MESSAGE_TEXT_COLOR',
    fontSize: 'FONT_SIZE',  // <-- КЛЮЧЕВОЙ МОМЕНТ: fontSize -> FONT_SIZE
    bullishBarColor: 'BULLISH_BAR_COLOR',
    bearishBarColor: 'BEARISH_BAR_COLOR',
};

export const useSettings = () => {
    const [settings, setSettings] = useState<SettingsState>(DEFAULT_SETTINGS);
    const [colorPicker, setColorPicker] = useState<{
        type: ColorPickerType | null;
        palette: readonly string[];
    }>({ type: null, palette: [] });

    const loadSettings = () => {
        try {
            const loadedSettings: Partial<SettingsState> = {};
            
            // Перебираем все ключи SettingsState
            (Object.keys(DEFAULT_SETTINGS) as (keyof SettingsState)[]).forEach((key) => {
                const storageKey = STORAGE_KEYS[keyMapping[key]];
                const value = storage.getString(storageKey);
                if (value !== undefined && value !== null) {
                    if (key === 'fontSize') {
                        loadedSettings[key] = parseInt(value, 10) as any;
                    } else {
                        loadedSettings[key] = value as any;
                    }
                }
            });

            setSettings(prev => ({
                ...prev,
                ...loadedSettings,
            }));
        } catch (error) {
            console.error('Failed to load settings:', error);
        }
    };

    const saveSetting = <K extends keyof SettingsState>(
        key: K,
        value: SettingsState[K]
    ) => {
        try {
            const storageKey = STORAGE_KEYS[keyMapping[key]];
            
            if (!storageKey) {
                console.error(`No storage key found for setting: ${String(key)}`);
                return;
            }
            
            storage.set(storageKey, String(value));
            setSettings(prev => ({ ...prev, [key]: value }));
        } catch (error) {
            console.error('Failed to save setting:', error);
        }
    };

    const updateSetting = <K extends keyof SettingsState>(
        key: K,
        value: SettingsState[K]
    ) => {
        saveSetting(key, value);
    };

    const openColorPicker = (type: ColorPickerType) => {
        setColorPicker({
            type,
            palette: getPaletteByType(type),
        });
    };

    const closeColorPicker = () => {
        setColorPicker({ type: null, palette: [] });
    };

    const resetSettings = () => {
        try {
            (Object.keys(STORAGE_KEYS) as (keyof typeof STORAGE_KEYS)[]).forEach((key) => {
                storage.remove(STORAGE_KEYS[key]);
            });
            setSettings(DEFAULT_SETTINGS);
        } catch (error) {
            console.error('Failed to reset settings:', error);
        }
    };

    useEffect(() => {
        loadSettings();
    }, []);

    return {
        settings,
        colorPicker,
        updateSetting,
        openColorPicker,
        closeColorPicker,
        resetSettings,
    };
};
