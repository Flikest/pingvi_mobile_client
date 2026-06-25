# Исправление: Динамические даты на свечном графике

## Проблема
Даты под свечами были статичны и не менялись при zoom (изменении `scaleX`), что делало график нечитаемым при масштабировании.

## Решение

### 1. Передача `scaleX` как `SharedValue`
В `candlesChart.tsx` передаём `scaleX` (SharedValue) напрямую в `DatesBar`:

```tsx
<DatesBar 
    data={props.data} 
    timeframe={timeframe}
    scaleX={scaleX}  // SharedValue из reanimated
    // ... остальные props
/>
```

### 2. Динамический расчёт видимых меток
В `datesBar.tsx` вычисляем `effectiveBarWidth` на каждом рендере:

```tsx
const currentScale = props.scaleX?.value ?? 1;
const effectiveBarWidth = (props.candleWidth + props.spacing) * currentScale;
const interval = getOptimalInterval(effectiveBarWidth, props.timeframe);
```

### 3. Адаптивная плотность меток
`getOptimalInterval` возвращает разную частоту в зависимости от ширины бара:

- **scaleX < 0.5** (сжатый график): показываем каждую 20-ю метку
- **scaleX = 1** (нормально): каждую 6-ю метку
- **scaleX > 2** (увеличенный): каждую 3-ю метку

### 4. Динамическая минимальная дистанция
Минимальное расстояние между метками тоже зависит от масштаба:

```tsx
const minDistance = effectiveBarWidth < 30 ? 40 : effectiveBarWidth < 50 ? 55 : 70;
```

## Использование в coin-page.tsx

```tsx
// Передайте timeframe при создании графика
<CandleChart data={mockData1s} timeframe="1s" />  // секундный
<CandleChart data={mockData1m} timeframe="1m" />  // минутный
<CandleChart data={mockData1h} timeframe="1h" />  // часовой
<CandleChart data={mockData1D} timeframe="1D" />  // дневной
```

## Поддерживаемые timeframe
- Секунды: `1s`, `5s`, `10s`, `15s`, `30s`, `45s`
- Минуты: `1m`, `2m`, `3m`, `5m`, `10m`, `15m`, `30m`, `45m`
- Часы: `1h`, `2h`, `3h`, `4h`
- Дни/недели: `1D`, `1W`
- Месяцы: `1M`, `3M`, `6M`, `12M`

## Приоритет меток
1. **Major** — начало часа/дня/месяца (белый цвет, толще линия)
2. **Minor** — промежуточные значения (серый цвет, тоньше линия)

При масштабировании major-метки имеют приоритет и вытесняют minor.

## Формат дат по timeframe
| Timeframe | Формат | Пример |
|-----------|--------|--------|
| 1s - 45s  | HH:mm:ss | 14:23:45 |
| 1m - 45m  | HH:mm | 14:23 |
| 1h - 4h   | HH:00 | 14:00 |
| 1D, 1W    | DD MMM | 15 Jan |
| 1M+       | MMM YYYY | Jan 2024 |

Major-метки могут показывать год/квартал вместо обычного формата.
