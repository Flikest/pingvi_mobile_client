/** Настройки графических параметров индикаторов: цвета, ширина линий,
 * толщина заливки полос и высота отдельной панели RSI.
 */
export const INDICATOR_STYLE = {
    /**
     * Высота панели RSI в пикселях. Занимает фиксированную полосу снизу,
     * не мешая прокрутке/зумму графика свечей и не требуя пересчёта
     * мировых координат рисунков (они привязаны к высоте канваса цен).
     */
    rsiPaneHeight: 110,
    // Цвета в стиле TradingView (HSV-подобная палитра графика)
    rsiColor: '#9B59B6',
    rsiLineWidth: 2,
    rsiOversoldLine: '#26DE81',
    rsiOverboughtLine: '#FF9F43',
    rsiOversoldLabel: '#26DE81',
    rsiOverboughtLabel: '#FF9F43',
    rsiValueLabel: '#E1E8F0',
    rsiAreaOpacity: 0.12,
    /**
     * Едва заметные линии-сетки уровней 10…90 внутри панели RSI:
     * подсветка нужна только чтобы читались подписи справа.
     */
    rsiGridLine: '#1D2431',
    /** Контрастные подписи уровней у правого края панели RSI. */
    rsiGridLabel: '#8B94A6',
    bbColor: '#2E86DE',
    bbLineWidth: 1.5,
    bbAreaOpacity: 0.08,
    bbMiddleLineWidth: 1,
    /** Линия EMA — оранжевый, чтобы не сливался с синими полосами Боллинджера. */
    emaColor: '#F7931A',
    emaLineWidth: 1.5,
    emaPeriodLabel: 'EMA 20',
    rsiPeriodLabel: 'RSI 14',
    /**
     * Панель Volume (гистограмма объёма внизу канваса). Высота фиксированная,
     * как у RSI: панель занимает полосу над строкой дат и (если включён RSI)
     * над его панелью, не меняя мировые координаты цен.
     */
    volumePaneHeight: 70,
    /** Прозрачность баров: объём лежит поверх свечей, как в TradingView. */
    volumeOpacity: 0.65,
    /** Фолбэк-цвета баров, если у графика не заданы цвета свечей. */
    volumeUpColor: '#26DE81',
    volumeDownColor: '#FF4757',
    /** Тонкая разделительная линия по верхней границе панели объёма. */
    volumePaneLine: '#5A6472',
    /** Метка индикатора слева вверху панели (как «RSI 14»). */
    volumeLabel: 'Volume',
    volumeLabelColor: '#E1E8F0',
    /** Подпись максимального объёма (шкала) у правого края панели. */
    volumeScaleLabel: '#8B94A6',
} as const;

/** Метки, отображаемые внутри панели RSI: текущее значение и границы. */
export const RSI_LABELS = {
    oversold: 'ОVERSOLD',
    overbought: 'OVERBOUGHT',
    current: 'CURRENT',
} as const;
