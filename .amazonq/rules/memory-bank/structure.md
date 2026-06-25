# Project Structure

## Directory Layout

```
PingVi_frontend/
├── app/                        # Expo Router file-based routes
│   ├── (tabs)/_layout.tsx      # Stack navigator (coin-page, login, register, messenger, etc.)
│   ├── index.tsx               # Root screen: communities list + chat view entry point
│   ├── market.tsx              # Market/trading screen
│   ├── wallet.tsx              # Crypto wallet screen
│   ├── profile.tsx             # User profile
│   ├── login.tsx / register.tsx
│   ├── coin-page.tsx           # Individual coin detail + chart
│   ├── quiz-page.tsx           # Onboarding quiz
│   └── ...
├── components/
│   ├── ta/                     # Technical analysis component
│   └── ui/                     # All UI components, grouped by feature
│       ├── charts/             # Candlestick, bezier, histogram, order book, price bar, ring diagram, dates bar
│       ├── chatView/           # Full chat UI (personal/group/channel) + mockData
│       ├── communities/        # Community list + mockData
│       ├── cursors/            # Chart drawing tools (crosshair, cursor, eraser, magic)
│       ├── dropdown/           # Chart type & timeframe selectors
│       ├── forms/              # Login and register forms
│       ├── header/             # App header
│       ├── history/            # Transaction history
│       ├── home/               # Home screen content
│       ├── modals/             # Chart settings, create community, crypto modals
│       ├── tabBars/            # Custom tab bars for investing/coin pages
│       ├── toolbar/            # Chart toolbar
│       ├── tools/              # Drawing tools panel
│       ├── trade/              # Trade UI
│       ├── userInfo/           # User info display
│       ├── userSession/        # Active session display
│       ├── workspaces/         # Workspace switcher
│       └── yourAssets/         # Portfolio assets list
├── api/                        # API call modules (channels, groups, messages, roles, sso, topics, verification)
├── dto/                        # TypeScript type definitions
│   ├── dto.ts                  # Finance domain types (Asset, CandleDataset, History, UserProfile, etc.)
│   └── messenger.ts            # Messenger types (Channel, Group, PersonalChat, Message, Topic, etc.)
├── store/                      # Zustand global state stores
│   ├── useNavigationStore.ts   # Active screen + scroll state
│   ├── useTradingPairStore.ts  # Selected trading pair
│   └── useVisibleChartSettingsModal.ts
├── constants/
│   └── theme.ts                # Colors (light/dark) and Fonts (platform-specific)
├── hooks/                      # Custom hooks (useColorScheme, useThemeColor)
├── assets/                     # Fonts (Eitai.otf), images, SVG icon components, videos
│   └── svg/                    # Chart type icons as React Native SVG components
├── markdownParser/             # Markdown renderer + SpoilerText component
├── messageParser/              # Message block parser
├── shared/                     # Shared messenger component
├── utils/seed/                 # BIP39 seed phrase generation and storage
└── scripts/                    # reset-project.js
```

## Architectural Patterns

- **File-based routing** via Expo Router; `(tabs)/_layout.tsx` is a Stack navigator, not a tab bar
- **Feature-folder components**: each UI feature lives in `components/ui/<feature>/` with its own file and optional `mockData.ts`
- **DTO-first typing**: all data shapes defined in `dto/` and imported across components and API modules
- **Zustand for global state**: lightweight stores for navigation, trading pair, and modal visibility
- **Mock data co-located**: `mockData.ts` files sit next to components for easy replacement with real API calls
- **Conditional screen rendering**: root `index.tsx` uses state (`currentChatId`) to switch between list and chat views instead of navigation push
- **Custom font**: `Eitai.otf` loaded via `expo-font` with splash screen delay until ready
