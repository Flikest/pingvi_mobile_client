# PingVi Frontend — Обзор изменений

## 🎯 Что сделано

### 1️⃣ Внедрена Clean Architecture

Проект реорганизован в 4 слоя с чёткими зависимостями:

```
src/
├── domain/          → Чистые типы (без React/библиотек)
├── data/            → Репозитории и моки
├── application/     → Хуки с бизнес-логикой
└── infrastructure/  → Стор, тема, конфиги
```

**Преимущества:**
- ✅ Легко подключить real API — меняется только `repositories/`
- ✅ Вся логика в хуках — компоненты только рендерят
- ✅ Типы изолированы — нет циклических зависимостей
- ✅ Новый разработчик разберётся за 10 минут

📖 Подробнее: `ARCHITECTURE.md`

### 2️⃣ Исправлены даты на свечном графике

**Было:**
- Даты не менялись при zoom
- Непонятно, к какой свече относится метка
- Слишком мало/много меток

**Стало:**
- Даты адаптируются к `scaleX` (масштабу)
- Динамический интервал: при zoom-in больше меток, при zoom-out меньше
- Красивые форматы: `14:23:45` для секунд, `Jan 2024` для месяцев
- Приоритет major-меток (начало часа/дня)

📖 Подробнее: `CHART_DATES_FIX.md`

### 3️⃣ Исправлены цены на графике

**Было:**
- Фиксированное количество меток (100 / scaleY)
- Огромные промежутки — непонятно промежуточное значение
- Некрасивые цифры: `98.7346`

**Стало:**
- Динамическое количество меток (зависит от `scaleY`)
- Минимум 50px между метками — всегда читаемо
- Красивые значения: `100.00`, `95.00`, `90.00`
- Адаптивные знаки после запятой (2-5 в зависимости от шага)

📖 Подробнее: `CHART_PRICE_FIX.md`

## 🚀 Быстрый старт

```bash
# Установить зависимости
npm install

# Запустить dev-сервер
npx expo start

# Собрать для Android
expo run:android

# Собрать для iOS
expo run:ios
```

📖 Подробнее: `QUICKSTART.md`

## 📁 Структура документации

| Файл | Описание |
|------|----------|
| `QUICKSTART.md` | Быстрый старт для новых разработчиков |
| `ARCHITECTURE.md` | Структура слоёв, правила зависимостей |
| `CHART_DATES_FIX.md` | Как работают адаптивные даты на графике |
| `CHART_PRICE_FIX.md` | Как работают адаптивные цены на графике |
| `.amazonq/rules/memory-bank/` | Паттерны и гайдлайны (для AI) |

## 🔧 Как подключить реальный API

1. Открой нужный репозиторий в `src/data/repositories/`
2. Замени мок на `fetch`:

```ts
// Было:
async getMessages(chatId: string) {
  return mockMessages(chatId);
}

// Стало:
async getMessages(chatId: string) {
  const res = await fetch(`${API_URL}/messages?chatId=${chatId}`);
  return res.json();
}
```

3. Всё! UI и хуки не меняются.

## 🏗️ Как добавить новую фичу

1. **Тип** → `src/domain/<feature>/entities.ts`
2. **Мок** → `src/data/mock/<feature>.mock.ts`
3. **Репозиторий** → `src/data/repositories/<feature>.repository.ts`
4. **Хук** → `src/application/<feature>/use<Feature>.ts`
5. **UI** → `components/ui/<feature>/` (вызывает хук)

## ⚠️ Важные правила

- Компоненты **только рендерят** — вся логика в хуках
- `domain/` — ноль импортов из React или библиотек
- Цвета только из `AppColors`, шрифт только `CustomFont`
- `SharedValue` передавать напрямую, не `.value`
- Стили через `StyleSheet.create()` внизу файла

## 📦 Обратная совместимость

Старые пути продолжают работать:

| Старый путь | Новый путь |
|-------------|-----------|
| `@/dto/dto` | `@/src/domain/trading/entities` |
| `@/dto/messenger` | `@/src/domain/messenger/entities` |
| `@/store/*` | `@/src/infrastructure/store/*` |
| `@/constants/theme` | `@/src/infrastructure/theme/theme` |

Переводи импорты на `src/` постепенно.

## 🎨 Основные стеки

- **UI**: React Native, Expo SDK 54
- **Навигация**: Expo Router (file-based)
- **Графики**: @shopify/react-native-skia 2.2.12
- **Анимации**: react-native-reanimated 4.1.1
- **Стейт**: Zustand 5.0.11
- **Жесты**: react-native-gesture-handler 2.28.0
- **Даты**: dayjs 1.11.20

## 🤝 Команда

Если что-то непонятно:
1. Читай `QUICKSTART.md`
2. Смотри примеры в `src/application/` и `components/ui/`
3. Проверяй паттерны в `.amazonq/rules/memory-bank/guidelines.md`

Все типы в `src/domain/`, вся логика в `src/application/`, весь UI в `components/`.

---

**Версия**: 2.0 (Clean Architecture)  
**Последнее обновление**: Январь 2025
