import { Skia, useFont } from "@shopify/react-native-skia";
import { Image } from "react-native";
import { useEffect, useMemo, useState } from "react";

/** Шрифт всех подписей на графике: цены, даты, объекты рисования. */
const CHART_FONT_SOURCE = require('@/assets/fonts/Eitai.otf');

/** Сколько раз пробуем прочитать шрифт, прежде чем сдаться. */
const MAX_ATTEMPTS = 5;

/** Паузы между попытками (мс) — с затуханием, чтобы не долбить дев-сервер. */
const RETRY_DELAYS_MS = [250, 500, 1000, 2000, 4000];

type Typeface = ReturnType<typeof Skia.Typeface.MakeFreeTypeFaceFromData>;

let typefaceCache: Typeface = null;
let pendingTypeface: Promise<Typeface> | null = null;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const readTypeface = async (): Promise<Typeface> => {
    const uri = Image.resolveAssetSource(CHART_FONT_SOURCE)?.uri;
    if (!uri) {
        return null;
    }

    const data = await Skia.Data.fromURI(uri);
    return Skia.Typeface.MakeFreeTypeFaceFromData(data);
};

/**
 * Читает шрифт графика с ретраями.
 *
 * Зачем это нужно: `useFont` из Skia делает ровно ОДНУ попытку загрузки ассета
 * (`useEffect(..., [source])` внутри `useRawData`). Если в момент монтирования
 * компонента файл недоступен — дев-сервер ещё не поднялся, слетел
 * `adb reverse tcp:8081 tcp:8081`, нет сети, — то запрос падает и `font`
 * навсегда остаётся `null`. Все подписи на графике (цены и даты) при этом
 * пропадают до перезапуска приложения.
 *
 * Здесь загрузка повторяется с затухающими паузами, а результат кэшируется
 * на уровне модуля, поэтому файл скачивается один раз на всё приложение,
 * даже если шрифт нужен сразу нескольким компонентам.
 */
export const loadChartTypeface = (): Promise<Typeface> => {
    if (typefaceCache) {
        return Promise.resolve(typefaceCache);
    }

    if (pendingTypeface) {
        return pendingTypeface;
    }

    pendingTypeface = (async () => {
        for (let attempt = 0; attempt <= MAX_ATTEMPTS; attempt++) {
            try {
                const typeface = await readTypeface();

                if (typeface) {
                    typefaceCache = typeface;
                    pendingTypeface = null;
                    return typeface;
                }
            } catch (error) {
                console.warn(
                    `[chartFont] шрифт не прочитан, попытка ${attempt + 1}/${MAX_ATTEMPTS + 1}:`,
                    error
                );
            }

            if (attempt < MAX_ATTEMPTS) {
                await wait(RETRY_DELAYS_MS[attempt]);
            }
        }

        pendingTypeface = null;
        return null;
    })();

    return pendingTypeface;
};

/**
 * Шрифт графика нужного кегля. Работает как `useFont`, но не «сдаётся» после
 * одной неудачной загрузки: значение появляется само, как только файл удалось
 * прочитать. Пока шрифта нет, возвращается `null` — вызывающий код обязан
 * уметь отрисовать графику и без текста.
 */
export function useChartFont(size: number): ReturnType<typeof useFont> {
    const [typeface, setTypeface] = useState<Typeface>(typefaceCache);

    useEffect(() => {
        let isActive = true;

        loadChartTypeface().then((loadedTypeface) => {
            if (isActive) {
                setTypeface(loadedTypeface);
            }
        });

        return () => {
            isActive = false;
        };
    }, []);

    return useMemo(
        () => (typeface ? Skia.Font(typeface, size) : null),
        [typeface, size]
    );
}

/**
 * Ширина текста. Пока шрифт не загружен, берём грубую оценку по длине строки,
 * чтобы сетка и отступы не «прыгали» и после появления шрифта.
 */
export const measureChartText = (
    font: ReturnType<typeof useFont>,
    text: string,
    fontSize: number
): number => {
    if (font) {
        return font.measureText(text)?.width ?? 0;
    }

    return text.length * fontSize * 0.55;
};