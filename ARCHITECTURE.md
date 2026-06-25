# Pingvi frontend architecture

## file structure

```
src/
├── domain/           # Слой 1 — бизнес-типы и правила (нет зависимостей от React/либ)
│   ├── trading/
│   │   └── entities.ts     # Asset, CandleDataset, OrderBook, History, Operation
│   ├── messenger/
│   │   └── entities.ts     # Channel, Group, PersonalChat, Message, Topic, MessageType
│   └── auth/
│       └── entities.ts     # UserProfile, UserSession, Sessions
│
├── data/             # Слой 2 — источники данных (моки → реальный API)
│   ├── mock/
│   │   ├── messenger.mock.ts   # Моковые данные мессенджера
│   │   └── trading.mock.ts     # Моковые данные торговли
│   └── repositories/
│       ├── messenger.repository.ts  # CRUD для чатов/сообщений
│       └── trading.repository.ts    # CRUD для активов/свечей
│
├── application/      # Слой 3 — use-cases в виде React-хуков
│   ├── messenger/
│   │   └── useChat.ts       # useChat, useTopics, useCommunities
│   ├── trading/
│   │   └── useTradingPair.ts  # useTradingPair (свечи + пара)
│   └── wallet/
│       └── useWallet.ts     # useWallet (активы + история + PnL)
│
└── infrastructure/   # Слой 4 — сторонние зависимости и конфиги
    ├── store/
    │   ├── tradingPair.store.ts         # Zustand: текущая торговая пара
    │   ├── navigation.store.ts          # Zustand: активный экран
    │   └── chartSettingsModal.store.ts  # Zustand: видимость модалки
    └── theme/
        └── theme.ts    # Colors, AppColors, Fonts, CustomFont
```

## Правило зависимостей

```
UI (app/ + components/)
    ↓ использует
application/ (хуки)
    ↓ использует
data/ (репозитории)
    ↓ использует
domain/ (типы) ← никогда ничего не импортирует
```

**Внутренний слой никогда не знает о внешнем.** `domain/` — ни одного импорта из React или либ.

## Как подключить реальный API

1. Открыть нужный файл в `src/data/repositories/`
2. Заменить возврат мока на `fetch`/`axios`-вызов
3. UI и хуки не меняются

Пример (`messenger.repository.ts`):
```ts
// Было:
async getMessages(chatId: string) {
  return mockMessages(chatId);
}

// Стало:
async getMessages(chatId: string) {
  const res = await fetch(`${API_URL}/messages?chatId=${chatId}`);
  return res.json() as Promise<Message[]>;
}
```

## Как добавить новую фичу

1. **Тип** → `src/domain/<feature>/entities.ts`
2. **Данные** → `src/data/mock/<feature>.mock.ts` + `src/data/repositories/<feature>.repository.ts`
3. **Логика** → `src/application/<feature>/use<Feature>.ts`
4. **UI** → `components/ui/<feature>/` (только вызывает хук из шага 3)

## Старые файлы (обратная совместимость)

Старые `dto/`, `store/` и `components/ui/*/mockData.ts` пока остаются для обратной совместимости.
Постепенно переводите импорты на `src/`:

| Старый путь | Новый путь |
|---|---|
| `@/dto/dto` | `@/src/domain/trading/entities` |
| `@/dto/messenger` | `@/src/domain/messenger/entities` |
| `@/store/useTradingPairStore` | `@/src/infrastructure/store/tradingPair.store` |
| `@/store/useNavigationStore` | `@/src/infrastructure/store/navigation.store` |
| `@/store/useVisibleChartSettingsModal` | `@/src/infrastructure/store/chartSettingsModal.store` |
| `@/constants/theme` | `@/src/infrastructure/theme/theme` |
| `@/components/ui/communities/mockData` | `@/src/data/mock/messenger.mock` |
