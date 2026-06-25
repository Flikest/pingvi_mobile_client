// Infrastructure: тема приложения
// Перенесена из constants/theme.ts

import { Platform } from "react-native";

export const Colors = {
  light: {
    text: "#11181C",
    background: "#fff",
    tint: "#0a7ea4",
    icon: "#687076",
    tabIconDefault: "#687076",
    tabIconSelected: "#0a7ea4",
  },
  dark: {
    text: "#ECEDEE",
    background: "#151718",
    tint: "#fff",
    icon: "#9BA1A6",
    tabIconDefault: "#9BA1A6",
    tabIconSelected: "#fff",
  },
};

/** Основной тёмный фон приложения */
export const AppColors = {
  background: "#0a0c10",
  surface: "#14181f",
  surfaceElevated: "#1a1f26",
  primary: "#4ecdc4",
  danger: "#ff6b6b",
  textPrimary: "#ffffff",
  textSecondary: "#8b8f9c",
  textMuted: "#6b7280",
  border: "rgba(255, 255, 255, 0.05)",
  borderLight: "rgba(255, 255, 255, 0.08)",
};

export const Fonts = Platform.select({
  ios: {
    sans: "system-ui",
    serif: "ui-serif",
    rounded: "ui-rounded",
    mono: "ui-monospace",
  },
  default: {
    sans: "normal",
    serif: "serif",
    rounded: "normal",
    mono: "monospace",
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});

export const CustomFont = "MyCustomFont";
