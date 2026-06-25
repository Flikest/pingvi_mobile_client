# Quick Start Guide — PingVi Frontend

## Структура проекта

```
src/
├── domain/          → Типы (Asset, Message, Channel...)
├── data/            → Моки и репозитории (для подключения API)
├── application/     → Хуки с бизнес-логикой (useChat, useWallet...)
└── infrastructure/  → Стор (Zustand), тема, конфиги

app/                 → Экраны (routes)
components/ui/       → UI-компоненты (только рендер!)
```

## Как добавить фичу

1. **Создать тип** → `src/domain/<feature>/entities.ts`
2. **Создать мок** → `src/data/mock/<feature>.mock.ts`
3. **Создать репозиторий** → `src/data/repositories/<feature>.repository.ts`
4. **Создать хук** → `src/application/<feature>/use<Feature>.ts`
5. **Создать UI** → `components/ui/<feature>/` (вызывает хук из п.4)

## Как подключить реальный API

Открой нужный репозиторий в `src/data/repositories/`, замени мок на `fetch`:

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

UI и хуки не меняются!

## Важные правила

- Компоненты **только рендерят** — вся логика в хуках из `application/`
- `domain/` — ноль импортов из React или либ (чистые типы)
- Цвета только из `AppColors` (не хардкодить `#fff`)
- Шрифт только `CustomFont` (не хардкодить `"MyCustomFont"`)
- Стили через `StyleSheet.create()` внизу файла
- `SharedValue` передавать как есть, не `.value` (Skia сам прочитает)

## Частые импорты

```tsx
// Типы
import { Message, Channel } from "@/src/domain/messenger/entities";
import { Asset, CandleDataset } from "@/src/domain/trading/entities";

// Хуки
import { useChat } from "@/src/application/messenger/useChat";
import { useWallet } from "@/src/application/wallet/useWallet";

// Тема
import { AppColors, CustomFont } from "@/src/infrastructure/theme/theme";

// Стор
import { useTradingPairStore } from "@/src/infrastructure/store/tradingPair.store";
```

## Старые пути (для обратной совместимости)

| Старый | Новый |
|--------|-------|
| `@/dto/dto` | `@/src/domain/trading/entities` |
| `@/dto/messenger` | `@/src/domain/messenger/entities` |
| `@/store/useTradingPairStore` | `@/src/infrastructure/store/tradingPair.store` |
| `@/constants/theme` | `@/src/infrastructure/theme/theme` |

## Команды

```bash
npm install               # Установить зависимости
npx expo start            # Запустить dev-сервер
expo run:android          # Собрать Android
expo run:ios              # Собрать iOS
expo lint                 # Проверить код
```

## Подробнее

- Архитектура: `ARCHITECTURE.md`
- Гайдлайны: `.amazonq/rules/memory-bank/guidelines.md`
- Фикс дат на графике: `CHART_DATES_FIX.md`
- Фикс цен на графике: `CHART_PRICE_FIX.md`
