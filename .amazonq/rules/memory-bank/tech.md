# Technology Stack

## Core
- **React Native** ^0.83.1 with **React** ^19.2.5
- **Expo** ~54.0.33 (managed + bare workflow, has android/ and ios/ native dirs)
- **Expo Router** ~6.0.23 — file-based navigation
- **TypeScript** ~5.9.3

## Navigation
- `expo-router` (Stack navigator in `(tabs)/_layout.tsx`)
- `@react-navigation/native`, `@react-navigation/bottom-tabs`

## State Management
- **Zustand** ^5.0.11 — global stores in `store/`

## Charts & Graphics
- **@shopify/react-native-skia** 2.2.12 — custom canvas-based charts (candles, order book, etc.)
- **react-native-wagmi-charts** ^2.9.0 — wagmi-style chart components
- **react-native-chart-kit** ^6.12.0
- **lightweight-charts** ^5.1.0 — TradingView charts (web)
- **react-native-svg** ^15.15.4 + **react-native-svg-transformer** — SVG icon components

## UI & Styling
- **react-native-linear-gradient** ^2.8.3
- **react-native-reanimated** ~4.1.1
- **react-native-gesture-handler** ~2.28.0
- **react-native-element-dropdown** ^2.12.4
- **expo-image** ~3.0.11
- **expo-video** ~3.0.16
- **StyleSheet** (React Native inline styles, no CSS-in-JS library)
- Theme: `constants/theme.ts` exports `Colors` (light/dark) and `Fonts` (platform-specific)
- Custom font: `Eitai.otf` via `expo-font`

## Crypto / Wallet
- **@scure/bip39** ^2.2.0 — BIP39 seed phrase generation
- **react-native-keychain** ^10.0.0 — secure storage
- **@react-native-async-storage/async-storage** ^3.0.2
- **react-native-qrcode-svg** ^6.3.21

## Media & Haptics
- **expo-image-picker** ~17.0.11
- **expo-haptics** ~15.0.8
- **react-native-haptic-feedback** ^2.3.3
- **react-native-nitro-sound** ^0.2.15
- **expo-speech** ~14.0.8

## Utilities
- **dayjs** ^1.11.20 — date formatting
- **react-native-webview** 13.15.0
- **react-native-worklets** 0.5.1
- **expo-screen-orientation** ~9.0.9
- **react-native-simple-worldmap** ^1.0.7 + **react-native-flags**, **flag-icons**

## Development Commands
```bash
npm install          # Install dependencies
npx expo start       # Start dev server (Expo Go / dev build)
expo run:android     # Build and run on Android
expo run:ios         # Build and run on iOS
expo start --web     # Run in browser
expo lint            # ESLint
node scripts/reset-project.js  # Reset to blank starter
```

## Build Config
- `app.json` — Expo app config (name: PingVi, slug: pingvi)
- `metro.config.js` — Metro bundler (SVG transformer enabled)
- `tsconfig.json` — path alias `@/` → project root
- `eslint.config.js` — eslint-config-expo
- Android: `android/` with Gradle; iOS: `ios/` with CocoaPods (`Podfile`)
