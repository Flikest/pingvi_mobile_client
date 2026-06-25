# Development Guidelines

## Code Quality Standards

### TypeScript Strictness
- Use explicit typing for all function parameters and return types
- Prefer `type` over `interface` for domain entities (consistency with existing codebase)
- Use enums for closed sets of values: `enum Operation { buy = "BUY", sell = "SELL" }`
- Never use `any` — always define proper types in `src/domain/`

### Naming Conventions
- **Files**: kebab-case for components (`chat-view.tsx`), camelCase for utilities (`useChat.ts`)
- **Components**: PascalCase (`ChatView`, `DatesBar`)
- **Functions/variables**: camelCase (`loadMessages`, `currentScaleX`)
- **Constants**: UPPER_SNAKE_CASE (`CURRENT_USER_ID`, `DRAWER_WIDTH`)
- **Types**: PascalCase (`CandleDataset`, `OrderBookEntry`)

### File Structure
```tsx
// 1. External imports (React, libraries)
import { useState, useEffect } from "react";
import dayjs from "dayjs";

// 2. Internal domain imports
import { Message, Channel } from "@/src/domain/messenger/entities";

// 3. Application layer imports
import { useChat } from "@/src/application/messenger/useChat";

// 4. Infrastructure imports
import { AppColors, CustomFont } from "@/src/infrastructure/theme/theme";

// 5. Component imports
import { Header } from "../header/header";

// 6. Types/interfaces
type Props = { ... };

// 7. Component
export function ChatView(props: Props) { ... }

// 8. Styles at bottom
const styles = StyleSheet.create({ ... });
```

## Architectural Patterns

### Clean Architecture Layers
```
Presentation (UI) → Application (hooks) → Data (repositories) → Domain (entities)
```

**Rule**: Inner layers never import from outer layers. `domain/` has zero imports from React/libs.

### Component Pattern
Components **only render**. Business logic lives in hooks from `application/`:

```tsx
// ❌ BAD: logic in component
export function Wallet() {
  const [assets, setAssets] = useState([]);
  
  useEffect(() => {
    TradingRepository.getAssets().then(setAssets);
  }, []);
  
  return <YourAssets assets={assets} />;
}

// ✅ GOOD: logic in hook
export function Wallet() {
  const { assets, isLoading } = useWallet(); // hook from application/
  return <YourAssets assets={assets} />;
}
```

### Repository Pattern
All data fetching goes through repositories. To connect real API, only change repository body:

```ts
// src/data/repositories/messenger.repository.ts
export const MessengerRepository = {
  async getMessages(chatId: string): Promise<Message[]> {
    // Replace mock with real API:
    // const res = await fetch(`${API_URL}/messages?chatId=${chatId}`);
    // return res.json();
    return mockMessages(chatId);
  }
};
```

### State Management
- **Local UI state**: `useState` in component
- **Cross-screen state**: Zustand store in `src/infrastructure/store/`
- **Server state**: React hooks in `application/` with optimistic updates

## React Native Patterns

### StyleSheet Usage
Always use `StyleSheet.create()` at file bottom (not inline styles):

```tsx
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: AppColors.background,
  },
  text: {
    fontFamily: CustomFont,
    color: AppColors.textPrimary,
  },
});
```

### Theme Colors
Use centralized colors from `src/infrastructure/theme/theme`:

```tsx
import { AppColors, CustomFont } from "@/src/infrastructure/theme/theme";

// ✅ GOOD
backgroundColor: AppColors.background,
color: AppColors.textPrimary,

// ❌ BAD
backgroundColor: "#0a0c10",  // hardcoded
```

### Custom Font
```tsx
fontFamily: CustomFont,  // from theme.ts → "MyCustomFont"
```

### Gesture Handling
Use `react-native-gesture-handler` for complex gestures:

```tsx
const pan = Gesture.Pan()
  .onStart(() => { "worklet"; ... })
  .onUpdate((e) => { "worklet"; ... });

<GestureDetector gesture={pan}>
  <Canvas>...</Canvas>
</GestureDetector>
```

**Important**: Mark worklets with `"worklet"` directive for Reanimated.

### Animations
Use `react-native-reanimated` for smooth animations:

```tsx
const scaleX = useSharedValue(1);

const transform = useDerivedValue(() => [
  { scaleX: scaleX.value }
]);

<Group transform={transform}>...</Group>
```

## Skia Charts Patterns

### Canvas Size Hook
```tsx
const { ref, size } = useCanvasSize();

<Canvas ref={ref} style={{ width: '100%', height: 400 }}>
  <Candles canvasWidth={size.width} canvasHeight={size.height} />
</Canvas>
```

### SharedValue in Skia Props
Pass `SharedValue` directly — Skia reads `.value` internally:

```tsx
const scaleX = useSharedValue(1);

// ✅ GOOD: pass SharedValue
<DatesBar scaleX={scaleX} />

// ❌ BAD: pass .value (not reactive)
<DatesBar scaleX={scaleX.value} />
```

Inside component:
```tsx
function DatesBar(props: { scaleX?: SharedValue<number> }) {
  const current = props.scaleX?.value ?? 1; // read in render
  // ...
}
```

### Price-to-Y Coordinate Mapping
```ts
private priceToY(price: number): number {
  const priceRange = this.maxPrice - this.minPrice;
  const relativePrice = (price - this.minPrice) / priceRange;
  return this.canvasHeight * -relativePrice; // negative for Skia's top-origin
}
```

### Dynamic Scaling with Scale-Dependent Intervals
```ts
const effectiveBarWidth = (candleWidth + spacing) * scaleX.value;
const interval = getOptimalInterval(effectiveBarWidth, timeframe);
```

## Messenger Patterns

### Message Structure (JSON Blocks)
Messages stored as JSON string with typed blocks:

```ts
message: JSON.stringify([
  { type: "text", message: "Hello" },
  { type: "voice", message: "audio_url" },
])
```

Parse in component:
```tsx
const blocks: Block[] = JSON.parse(message.message);
blocks.map(block => {
  if (block.type === "text") return <Text>{block.message}</Text>;
  if (block.type === "voice") return <VoicePlayer />;
});
```

### Markdown Rendering
Use `encodingMarkdown` from `markdownParser/`:

```tsx
import { encodingMarkdown } from "@/markdownParser/markdownParser";

<Text>{encodingMarkdown(block.message)}</Text>
```

Supported syntax:
- `**bold**` → bold
- `__italic__` → italic
- `` `code` `` → monospace
- `~~strike~~` → strikethrough
- `||spoiler||` → hidden text (tap to reveal)
- ` ```code``` ` → syntax-highlighted block

### Channel Topics with Swipe Drawer
```tsx
const drawerAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;

const panResponder = PanResponder.create({
  onMoveShouldSetPanResponder: (_, gestureState) => 
    Math.abs(gestureState.dx) > 20 && gestureState.dx > 0,
  onPanResponderRelease: (_, gestureState) => {
    if (gestureState.dx > 50) openDrawer();
    else if (gestureState.dx < -50) closeDrawer();
  },
});
```

### Grouping Topics by Directory
```ts
const groupTopicsByDirectory = () => {
  const directories: { [key: string]: Topic[] } = {};
  
  channelTopics.forEach(topic => {
    const lastSlashIndex = topic.name.lastIndexOf('/');
    let directory = "general";
    
    if (lastSlashIndex !== -1) {
      directory = topic.name.substring(0, lastSlashIndex);
    }
    
    if (!directories[directory]) directories[directory] = [];
    directories[directory].push(topic);
  });
  
  return directories;
};
```

## Trading/Wallet Patterns

### Date Grouping for History
```ts
import dayjs from 'dayjs';

const groupByDate = (data: History[]) => {
  const groups: { [key: string]: History[] } = {};
  
  data.forEach(item => {
    const dateKey = dayjs(item.date).format('YYYY-MM-DD');
    if (!groups[dateKey]) groups[dateKey] = [];
    groups[dateKey].push(item);
  });
  
  return Object.entries(groups).sort((a, b) => 
    dayjs(b[0]).unix() - dayjs(a[0]).unix()
  );
};
```

### Operation Color Coding
```ts
const getOperationColors = (operation: Operation) => {
  if (operation === Operation.buy) {
    return { bg: 'rgba(78, 205, 196, 0.1)', text: '#4ecdc4' };
  }
  return { bg: 'rgba(255, 107, 107, 0.1)', text: '#ff6b6b' };
};
```

### Number Formatting
```ts
const formatNumber = (num: number) => {
  return new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
};
```

## Common Hooks

### useEffect Dependencies
```tsx
// ✅ GOOD: all dependencies listed
useEffect(() => {
  loadMessages();
}, [chatId, selectedTopicId]);

// ❌ BAD: missing dependencies
useEffect(() => {
  loadMessages(); // uses chatId but it's not in deps
}, []);
```

### Cleanup in useEffect
```tsx
useEffect(() => {
  let cancelled = false;
  
  fetchData().then(data => {
    if (!cancelled) setData(data);
  });
  
  return () => { cancelled = true; };
}, []);
```

### BackHandler
```tsx
useEffect(() => {
  const backAction = () => {
    if (isDrawerVisible) {
      closeDrawer();
      return true; // handled
    }
    props.onBack();
    return true;
  };

  BackHandler.addEventListener("hardwareBackPress", backAction);
  return () => BackHandler.removeEventListener("hardwareBackPress", backAction);
}, [isDrawerVisible]);
```

## Testing & Debugging

### Mock Data Location
All mocks in `src/data/mock/*.mock.ts`:
- `messenger.mock.ts` — communities, topics, messages
- `trading.mock.ts` — assets, candles, history

### Console Logging
```tsx
// ✅ GOOD: structured logging
console.log('Message sent:', { chatId, senderId, text });

// ❌ BAD: unclear
console.log(message);
```

### Error Handling
```tsx
try {
  await MessengerRepository.sendMessage(message);
} catch (error) {
  console.error('Failed to send message:', error);
  Alert.alert('Error', 'Failed to send message');
}
```

## Performance

### useMemo for Expensive Calculations
```tsx
const sortedData = useMemo(() => 
  data.sort((a, b) => dayjs(b.date).unix() - dayjs(a.date).unix()),
  [data]
);
```

### FlatList for Long Lists
```tsx
<FlatList
  data={messages}
  renderItem={({ item }) => <MessageCard message={item} />}
  keyExtractor={item => item.id}
  initialNumToRender={10}
  maxToRenderPerBatch={10}
/>
```

### Worklet Performance
Mark reanimated callbacks with `"worklet"` to run on UI thread:

```tsx
const pan = Gesture.Pan().onUpdate((e) => {
  "worklet"; // runs on UI thread
  cameraX.value = e.translationX;
});
```

## Comments & Documentation

### When to Comment
- Complex business logic (not obvious from code)
- Workarounds for bugs in libraries
- TODOs with context

```tsx
// TODO: Replace mock with API when backend is ready
const data = mockMessages(chatId);

// Workaround: Skia doesn't support negative scaleY for vertical flip
const adjustedY = -price * coefficient;
```

### When NOT to Comment
```tsx
// ❌ BAD: obvious from code
// Set the background color to black
backgroundColor: "#000000"

// ❌ BAD: outdated comment
// This fetches from API (actually returns mock)
return mockData;
```

## Common Mistakes to Avoid

### ❌ Mixing Domain Types
```ts
// BAD: mixing trading and messenger in one file
type Asset = { ... };
type Message = { ... };
```
Split into `domain/trading/` and `domain/messenger/`.

### ❌ Business Logic in Components
```tsx
// BAD
export function Wallet() {
  const [assets, setAssets] = useState([]);
  useEffect(() => {
    fetch('/api/assets').then(r => r.json()).then(setAssets);
  }, []);
  // ...
}
```
Move to `application/wallet/useWallet.ts`.

### ❌ Hardcoded Colors
```tsx
// BAD
backgroundColor: "#0a0c10"

// GOOD
backgroundColor: AppColors.background
```

### ❌ Inline Styles
```tsx
// BAD
<View style={{ flex: 1, backgroundColor: "#000" }}>

// GOOD
<View style={styles.container}>

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: AppColors.background }
});
```

### ❌ Reading SharedValue Outside Worklet
```tsx
// BAD: reads on JS thread, not reactive
const x = scaleX.value;

// GOOD: read in worklet or useDerivedValue
const x = useDerivedValue(() => scaleX.value);
```

## Git Workflow

### Commit Messages
```
feat: add swipe drawer for channel topics
fix: dynamic date labels on candlestick chart
refactor: extract useChat hook from ChatView component
docs: update architecture guide
```

### Branch Naming
- `feature/messenger-reactions`
- `fix/chart-scale-bug`
- `refactor/clean-architecture`
