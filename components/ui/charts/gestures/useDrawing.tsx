import { drawingsStorage } from "@/constants/drawingsStorage";
import { Drawing } from "@/dto/drawings";
import { Skia, SkPath } from "@shopify/react-native-skia";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSharedValue, type SharedValue } from "react-native-reanimated";
import { Tools } from "../../toolbar/toolbar";

export interface DrawingState {
  paths: SkPath[];
  // Активный (незавершённый) штрих кисти. Передаётся в Skia-компонент <Path> как
  // анимированный prop: Skia сама перестраивает picture на UI-потоке при каждом
  // изменении значения (Reanimated-mapper в Skia Container), поэтому штрих
  // отрисовывается в реальном времени и без React-ре-рендера всего Chart.
  livePath: SharedValue<SkPath>;
  drawings: Drawing[];
  tempPoint: { x: number; y: number } | null;
  tempDrawing: Drawing | null;
}

// Сглаживание штриха кисти: квадратичные кривые Безье через середины отрезков.
// Точка last — уже добавленная в путь опорная точка (середина предыдущего сегмента).
// Возвращает новую опорную точку (середину текущего сегмента).
const smoothLineTo = (
  path: SkPath,
  last: { x: number; y: number },
  point: { x: number; y: number }
) => {
  const midX = (last.x + point.x) / 2;
  const midY = (last.y + point.y) / 2;
  path.quadTo(last.x, last.y, midX, midY);
  return { x: midX, y: midY };
};

// Построение сглаженного пути из массива точек (для завершённых brush-рисунков)
export const buildSmoothPath = (points: { x: number; y: number }[]): SkPath => {
  const path = Skia.Path.Make();
  if (points.length === 0) return path;
  if (points.length === 1) {
    path.moveTo(points[0].x, points[0].y);
    path.lineTo(points[0].x + 0.01, points[0].y + 0.01);
    return path;
  }

  path.moveTo(points[0].x, points[0].y);
  let last = points[0];
  for (let i = 1; i < points.length; i++) {
    last = smoothLineTo(path, last, points[i]);
  }
  // Замыкаем штрих до последней точки
  path.lineTo(points[points.length - 1].x, points[points.length - 1].y);
  return path;
};

const TOOL_CONFIG = {
  brush: {
    color: "#2962FF",
    strokeWidth: 5,
    strokeCap: "round" as const,
    strokeJoin: "round" as const,
  },
  line: {
    color: "#2962FF",
    strokeWidth: 2,
    extendLeft: false,
    extendRight: false,
  },
  XABCD: {
    color: "#FF6B6B",
    strokeWidth: 2,
  },
  fibonacci: {
    color: "#2962FF",
    strokeWidth: 2,
    levels: [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1],
    mode: "tradingview",
  },
  "long position": {
    color: "#26a69a",
    strokeWidth: 2,
  },
  text: {
    color: "#FFFFFF",
    fontSize: 14,
  },
};

export const useDrawing = (options?: { storageKey?: string }) => {
  const [paths, setPaths] = useState<SkPath[]>([]);
  const [drawings, setDrawings] = useState<Drawing[]>([]);
  const [tempPoint, setTempPoint] = useState<{ x: number; y: number } | null>(null);
  const [tempDrawing, setTempDrawing] = useState<Drawing | null>(null);
  const [brushActive, setBrushActive] = useState(false);

  // Живой путь кисти (пустой, пока пользователь не рисует). Именно SharedValue
  // заставляет Skia перерисовать канвас на UI-потоке без ре-рендера React.
  const livePath = useSharedValue<SkPath>(
    useMemo(() => Skia.Path.Make(), [])
  );

  // Refs для временных данных
  const tempDrawingRef = useRef<Drawing | null>(null);
  const isDrawingRef = useRef<boolean>(false);
  const lastUpdateTimeRef = useRef<number>(0);
  const coordinatesBufferRef = useRef<{ x: number; y: number }[]>([]);
  // Индекс последней точки, уже попавшей в живой путь
  const lastRenderedIndexRef = useRef<number>(0);
  // rAF-цикл плавной отрисовки активного штриха
  const renderLoopRef = useRef<number | null>(null);

  // --- Локальное сохранение рисунков (MMKV) ---
  // На диск пишется только drawings (обычный JSON). Skia-пути кисти (paths) не
  // сериализуемы и пересобираются из координат через buildSmoothPath при загрузке,
  // поэтому инвариант «paths[i] ↔ i-й brush-рисунок» сохраняется и после рестарта.
  const storageKey = options?.storageKey;
  // true — из хранилища уже загружено (защита от перезаписи пустым стартовым состоянием)
  const loadedRef = useRef(false);
  // Последний использованный ключ — нужен флашу при размонтировании
  const storageKeyRef = useRef<string | undefined>(storageKey);
  // Актуальные drawings в ref — чтобы флаш/отложенная запись брали свежее состояние
  const drawingsRef = useRef<Drawing[]>(drawings);

  useEffect(() => {
    drawingsRef.current = drawings;
  }, [drawings]);

  // Загрузка: при появлении/смене ключа читаем рисунки и восстанавливаем пути кисти
  useEffect(() => {
    loadedRef.current = false;
    storageKeyRef.current = storageKey;

    if (!storageKey) {
      loadedRef.current = true;
      return;
    }

    try {
      const raw = drawingsStorage.getString(storageKey);
      const parsed = raw ? (JSON.parse(raw) as Drawing[]) : [];
      const safe = Array.isArray(parsed) ? parsed : [];

      setDrawings(safe);
      setPaths(safe.filter(d => d.type === "brush").map(d => buildSmoothPath(d.coordinates)));
    } catch (error) {
      console.warn("Failed to load drawings from storage:", error);
      setDrawings([]);
      setPaths([]);
    } finally {
      loadedRef.current = true;
    }
  }, [storageKey]);

  // Сохранение: с debounce, чтобы не писать на диск на каждое изменение координат
  useEffect(() => {
    if (!storageKey || !loadedRef.current) {
      return;
    }

    const timeout = setTimeout(() => {
      try {
        drawingsStorage.set(storageKey, JSON.stringify(drawingsRef.current));
      } catch (error) {
        console.warn("Failed to save drawings to storage:", error);
      }
    }, 400);

    return () => clearTimeout(timeout);
  }, [drawings, storageKey]);

  // Флаш последнего состояния при размонтировании — чтобы не потерять изменения,
  // если пользователь быстро уходит с экрана до срабатывания debounce.
  useEffect(() => {
    return () => {
      const key = storageKeyRef.current;
      if (key && loadedRef.current) {
        try {
          drawingsStorage.set(key, JSON.stringify(drawingsRef.current));
        } catch (error) {
          console.warn("Failed to flush drawings to storage:", error);
        }
      }
    };
  }, []);

  // Остановка render-цикла
  const stopRenderLoop = useCallback(() => {
    if (renderLoopRef.current !== null) {
      // @ts-ignore — cancelAnimationFrame доступен в RN
      cancelAnimationFrame(renderLoopRef.current);
      renderLoopRef.current = null;
    }
  }, []);

  // Render-цикл: на каждом кадре дочитывает новые точки из буфера, собирает
  // сглаженный путь и публикует его в livePath (SharedValue). Skia на UI-потоке
  // применяет новое значение и перестраивает picture, поэтому штрих рисуется
  // плавно и в реальном времени даже при неравномерном приходе событий жеста.
  const startRenderLoop = useCallback(() => {
    stopRenderLoop();
    lastRenderedIndexRef.current = 0;

    const frame = () => {
      const buffer = coordinatesBufferRef.current;
      if (lastRenderedIndexRef.current !== buffer.length) {
        lastRenderedIndexRef.current = buffer.length;
        livePath.value = buildSmoothPath(buffer);
      }
      renderLoopRef.current = requestAnimationFrame(frame);
    };

    renderLoopRef.current = requestAnimationFrame(frame);
  }, [stopRenderLoop, livePath]);


  const startDrawing = useCallback((x: number, y: number, tool: Tools) => {
    if (tool === Tools.brush) {
      const drawing: Drawing = {
        type: "brush",
        coordinates: [{ x, y }],
        payload: JSON.stringify(TOOL_CONFIG.brush),
      };

      tempDrawingRef.current = drawing;
      isDrawingRef.current = true;
      coordinatesBufferRef.current = [{ x, y }];
      lastRenderedIndexRef.current = 0;

      // Сразу показываем первую точку: путь из одной точки с round-cap даёт точку под пальцем
      livePath.value = buildSmoothPath([{ x, y }]);

      // Резервируем место в paths для завершённого штриха: индексы paths и
      // brush-рисунков должны совпадать — на этом построено removeDrawing.
      setPaths(prev => [...prev, buildSmoothPath([{ x, y }])]);
      setDrawings(prev => [...prev, drawing]);
      setTempPoint(null);
      setBrushActive(true);

      // Запускаем rAF-цикл плавной отрисовки штриха
      startRenderLoop();
    } else if (tool === Tools.line) {
      const drawing: Drawing = {
        type: "trend line",
        coordinates: [{ x, y }],
        payload: JSON.stringify(TOOL_CONFIG.line),
      };

      tempDrawingRef.current = drawing;
      isDrawingRef.current = true;

      // Сохраняем и в состояние — нужно для предпросмотра линии в реальном времени
      setTempDrawing(drawing);
      setTempPoint({ x, y });
    } else if (tool === Tools.XABCD) {
      const drawing: Drawing = {
        type: "XABCD",
        coordinates: [{ x, y }],
        payload: JSON.stringify(TOOL_CONFIG.XABCD),
      };

      tempDrawingRef.current = drawing;
      isDrawingRef.current = true;

      // Сохраняем в состояние — нужно для предпросмотра паттерна в реальном времени
      setTempDrawing(drawing);
      setTempPoint({ x, y });
    } else if (tool === Tools.fibonacci) {
      const drawing: Drawing = {
        type: "fibonacci levels",
        coordinates: [{ x, y }],
        payload: JSON.stringify(TOOL_CONFIG.fibonacci),
      };

      tempDrawingRef.current = drawing;
      isDrawingRef.current = true;

      setTempDrawing(drawing);
      setTempPoint({ x, y });
    } else if (tool === Tools["long position"]) {
      const drawing: Drawing = {
        type: "position length",
        coordinates: [{ x, y }],
        payload: JSON.stringify(TOOL_CONFIG["long position"]),
      };

      tempDrawingRef.current = drawing;
      isDrawingRef.current = true;

      setTempDrawing(drawing);
      setTempPoint({ x, y });
    }
  }, [startRenderLoop, livePath]);

  const updateDrawing = useCallback((x: number, y: number, tool: Tools) => {
    if (tool === Tools.brush && isDrawingRef.current) {
      // Только буферизация: путь собирает render-цикл (rAF) с фиксированной
      // кадровой частотой — штрих отрисовывается плавно, без привязки к темпу событий
      coordinatesBufferRef.current.push({ x, y });

      // ВАЖНО: не вызываем setState во время рисования — живой штрих уже
      // отображается из livePath (SharedValue), а setState каждые 16 мс вызывает
      // полный re-render Chart и просаживает FPS.
      // Финальные координаты сохраняются в endDrawing.
    } else if (tool === Tools.line && isDrawingRef.current) {
      setTempPoint({ x, y });
    } else if (tool === Tools.XABCD && isDrawingRef.current) {
      setTempPoint({ x, y });
    } else if (tool === Tools.fibonacci && isDrawingRef.current) {
      setTempPoint({ x, y });
    } else if (tool === Tools["long position"] && isDrawingRef.current) {
      setTempPoint({ x, y });
    }
  }, []);

  const endDrawing = useCallback((tool: Tools): Drawing | null => {
    if (tool === Tools.brush) {
      const drawing = tempDrawingRef.current;
      const coordinates = [...coordinatesBufferRef.current];
      setBrushActive(false);
      stopRenderLoop();

      // Сбрасываем состояние активного штриха и гасим живой путь —
      // завершённый штрих рисуется из paths/drawings.
      livePath.value = Skia.Path.Make();
      tempDrawingRef.current = null;
      isDrawingRef.current = false;
      coordinatesBufferRef.current = [];
      lastRenderedIndexRef.current = 0;

      if (drawing && coordinates.length > 0) {
        // Создаем финальную копию с последними координатами
        const finalDrawing: Drawing = {
          ...drawing,
          coordinates,
        };

        // Заменяем placeholder-путь завершённым (индекс совпадает с drawings)
        setPaths(prev => {
          const updated = [...prev];
          updated[updated.length - 1] = buildSmoothPath(coordinates);
          return updated;
        });

        setDrawings(prev => {
          const updated = [...prev];
          updated[updated.length - 1] = finalDrawing;
          return updated;
        });

        return finalDrawing;
      }

      return null;
    } else if (tool === Tools.line) {
      const drawing = tempDrawingRef.current;

      if (drawing && drawing.coordinates.length === 1) {
        tempDrawingRef.current = null;
        isDrawingRef.current = false;
        setTempDrawing(null);
        setTempPoint(null);
        return null;
      }

      tempDrawingRef.current = null;
      isDrawingRef.current = false;
      setTempDrawing(null);
      setTempPoint(null);

      return drawing || null;
    } else if (tool === Tools.XABCD) {
      const drawing = tempDrawingRef.current;

      if (drawing && drawing.coordinates.length < 5) {
        tempDrawingRef.current = null;
        isDrawingRef.current = false;
        setTempPoint(null);
        return null;
      }

      tempDrawingRef.current = null;
      isDrawingRef.current = false;
      setTempPoint(null);

      return drawing || null;
    } else if (tool === Tools.fibonacci) {
      const drawing = tempDrawingRef.current;

      if (drawing && drawing.coordinates.length === 1) {
        tempDrawingRef.current = null;
        isDrawingRef.current = false;
        setTempDrawing(null);
        setTempPoint(null);
        return null;
      }

      tempDrawingRef.current = null;
      isDrawingRef.current = false;
      setTempDrawing(null);
      setTempPoint(null);

      return drawing || null;
    } else if (tool === Tools["long position"]) {
      const drawing = tempDrawingRef.current;

      if (drawing && drawing.coordinates.length === 1) {
        tempDrawingRef.current = null;
        isDrawingRef.current = false;
        setTempDrawing(null);
        setTempPoint(null);
        return null;
      }

      tempDrawingRef.current = null;
      isDrawingRef.current = false;
      setTempDrawing(null);
      setTempPoint(null);

      return drawing || null;
    }
    return null;
  }, [stopRenderLoop, livePath]);

  const completeTrendLine = useCallback(
    (x: number, y: number): Drawing | null => {
      const drawing = tempDrawingRef.current;
      if (drawing && drawing.type === "trend line" && drawing.coordinates.length === 1) {
        // Создаем новую Drawing с двумя точками
        const completedDrawing: Drawing = {
          ...drawing,
          coordinates: [drawing.coordinates[0], { x, y }],
        };

        setDrawings(prev => [...prev, completedDrawing]);
        setTempDrawing(null);
        setTempPoint(null);

        tempDrawingRef.current = null;
        isDrawingRef.current = false;

        return completedDrawing;
      }
      return null;
    },
    []
  );

  const completeFibonacci = useCallback(
    (x: number, y: number): Drawing | null => {
      const drawing = tempDrawingRef.current;
      if (drawing && drawing.type === "fibonacci levels" && drawing.coordinates.length === 1) {
        // Создаем Drawing с двумя точками
        const completedDrawing: Drawing = {
          ...drawing,
          coordinates: [drawing.coordinates[0], { x, y }],
        };

        setDrawings(prev => [...prev, completedDrawing]);
        setTempDrawing(null);
        setTempPoint(null);

        tempDrawingRef.current = null;
        isDrawingRef.current = false;

        return completedDrawing;
      }
      return null;
    },
    []
  );

  const completePositionLength = useCallback(
    (x: number, y: number): Drawing | null => {
      const drawing = tempDrawingRef.current;
      if (drawing && drawing.type === "position length" && drawing.coordinates.length === 1) {
        // Создаем Drawing с двумя точками: entry (первый клик) и tp (второй клик)
        const completedDrawing: Drawing = {
          ...drawing,
          coordinates: [drawing.coordinates[0], { x, y }],
        };

        setDrawings(prev => [...prev, completedDrawing]);
        setTempDrawing(null);
        setTempPoint(null);

        tempDrawingRef.current = null;
        isDrawingRef.current = false;

        return completedDrawing;
      }
      return null;
    },
    []
  );

  const addXABCDPoint = useCallback(
    (x: number, y: number): Drawing | null => {
      const drawing = tempDrawingRef.current;
      if (drawing && drawing.type === "XABCD") {
        // Добавляем новую точку к существующему паттерну
        const updatedDrawing: Drawing = {
          ...drawing,
          coordinates: [...drawing.coordinates, { x, y }],
        };

        tempDrawingRef.current = updatedDrawing;
        
        // Если это 5-я точка, завершаем паттерн
        if (updatedDrawing.coordinates.length === 5) {
          setDrawings(prev => [...prev, updatedDrawing]);
          setTempDrawing(null);
          setTempPoint(null);
          tempDrawingRef.current = null;
          isDrawingRef.current = false;
          return updatedDrawing;
        } else {
          // ��бновляем временную точку для следующего клика
          // Обновляем временную точку для следующего клика
          // (tempDrawing нужен для предпросмотра паттерна в реальном времени)
          setTempDrawing(updatedDrawing);
          setTempPoint({ x, y });
          return null;
        }
      }
      return null;
    },
    []
  );

  const addTextDrawing = useCallback((x: number, y: number, text: string) => {
    const drawing: Drawing = {
      type: "text",
      coordinates: [{ x, y }],
      payload: text,
    };

    setDrawings(prev => [...prev, drawing]);
    return drawing;
  }, []);

  // Добавление смайлика (эмодзи) в мировых координатах. Позиция хранится в координатах графика,
  // а поверх канваса рисуется RN-оверлеем из компонента ChartEmoji.
  const addEmojiDrawing = useCallback((x: number, y: number, emoji: string) => {
    const drawing: Drawing = {
      type: "smile",
      coordinates: [{ x, y }],
      payload: emoji,
    };

    setDrawings(prev => [...prev, drawing]);
    return drawing;
  }, []);

  const clearDrawings = useCallback(() => {
    stopRenderLoop();
    tempDrawingRef.current = null;
    isDrawingRef.current = false;
    lastUpdateTimeRef.current = 0;
    coordinatesBufferRef.current = [];
    lastRenderedIndexRef.current = 0;

    livePath.value = Skia.Path.Make();
    setPaths([]);
    setDrawings([]);
    setTempDrawing(null);
    setTempPoint(null);
    setBrushActive(false);
  }, [stopRenderLoop, livePath]);

  // Удаление конкретного рисунка (по ссылке из массива drawings).
  // Для кисти дополнительно удаляется соответствующий SkPath: пути и brush-рисунки
  // добавляются парами в одинаковом порядке, поэтому индекс пути = количество
  // brush-рисунков перед удаляемым.
  const removeDrawing = useCallback(
    (target: Drawing) => {
      const idx = drawings.indexOf(target);
      if (idx === -1) {
        return;
      }

      if (target.type === "brush") {
        const pathIndex = drawings.slice(0, idx).filter(d => d.type === "brush").length;
        setPaths(prev => prev.filter((_, i) => i !== pathIndex));
      }

      setDrawings(prev => prev.filter((_, i) => i !== idx));
    },
    [drawings]
  );

  // Перенос рисунка на дельту в мировых координатах (long press → drag на графике).
  // Новые координаты считаются от текущего состояния, а SkPath кисти (он хранится
  // отдельно в paths) пересобирается по новым координатам.
  const moveDrawing = useCallback(
    (target: Drawing, dx: number, dy: number) => {
      if (dx === 0 && dy === 0) {
        return;
      }

      const movedCoordinates = target.coordinates.map(c => ({ x: c.x + dx, y: c.y + dy }));

      if (target.type === "brush") {
        const idx = drawings.indexOf(target);
        if (idx !== -1) {
          // Индекс пути = количество brush-рисунков перед целевым (см. removeDrawing)
          const pathIndex = drawings.slice(0, idx).filter(d => d.type === "brush").length;
          setPaths(prev => {
            if (pathIndex >= prev.length) {
              return prev;
            }
            const updated = [...prev];
            updated[pathIndex] = buildSmoothPath(movedCoordinates);
            return updated;
          });
        }
      }

      setDrawings(prev =>
        prev.map(d => (d === target ? { ...d, coordinates: movedCoordinates } : d))
      );
    },
    [drawings]
  );

  return {
    drawingState: {
      paths,
      livePath,
      drawings,
      tempPoint,
      tempDrawing,
    },
    startDrawing,
    updateDrawing,
    endDrawing,
    completeTrendLine,
    completeFibonacci,
    completePositionLength,
    addXABCDPoint,
    addTextDrawing,
    addEmojiDrawing,
    removeDrawing,
    moveDrawing,
    clearDrawings,
    brushActive,
  };
};
