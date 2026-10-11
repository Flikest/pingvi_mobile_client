import { useCallback, useRef, useState } from "react";
import { Dimensions, StatusBar, View, ViewStyle } from "react-native";

/** Желаемый зазор между кнопкой-триггером и выпадающей панелью, px. */
const PANEL_GAP = 4;

/** Зазор, который библиотека сама добавляет сверхх между кнопкой и панелью (+2 в формуле top). */
const LIBRARY_TOP_OFFSET = 2;

/**
 * Позиционирование выпадающих панелей (react-native-element-dropdown) по кнопке-триггеру.
 *
 * Библиотека рисует панель в Modal с `left = pageX` (левый край кнопки), поэтому
 * панель, которая шире кнопки, выезжает вправо. Хук центрирует панель по кнопке
 * и, если она не влезает, прижимает к ближайшему краю экрана.
 *
 * Дополнительно компенсируется смещение вниз на Android: в проекте включён
 * edge-to-edge (android/gradle.properties, edgeToEdgeEnabled=true), в этом режиме
 * measureInWindow уже возвращает координаты окна, а библиотека всё равно
 * прибавляет StatusBar.currentHeight к top. На iOS StatusBar.currentHeight
 * равен 0, поэтому там поправка равна нулю и панель позиционируется как раньше.
 *
 * @param panelMinWidth minWidth панели из containerStyle: фактическая ширина
 * панели — max(ширина кнопки, panelMinWidth).
 */
export const useAnchoredDropdown = (panelMinWidth: number) => {
    const anchorRef = useRef<View>(null);
    const [marginLeft, setMarginLeft] = useState(0);

    /** Пересчитывает сдвиг панели. Вызывается при открытии панели (onFocus) и при лейауте кнопки. */
    const handleFocus = useCallback(() => {
        anchorRef.current?.measureInWindow((x, _y, width) => {
            const panelWidth = Math.max(width, panelMinWidth);
            const windowWidth = Dimensions.get("window").width;

            // Центрируем панель по кнопке: сдвиг влево на половину разницы ширин.
            let offset = (width - panelWidth) / 2;

            // Не даём панели выйти за края экрана: прижимаем к ближайшему краю.
            const left = x + offset;
            if (left < 0) {
                offset -= left;
            } else if (left + panelWidth > windowWidth) {
                offset -= left + panelWidth - windowWidth;
            }

            setMarginLeft(Math.round(offset));
        });
    }, [panelMinWidth]);

    const panelOffset: ViewStyle = {
        marginLeft,
        // Компенсирует +StatusBar.currentHeight у библиотеки (см. док. выше),
        // оставляя зазор PANEL_GAP между кнопкой и панелью.
        marginTop: PANEL_GAP - LIBRARY_TOP_OFFSET - (StatusBar.currentHeight ?? 0),
    };

    return { anchorRef, handleFocus, panelOffset };
};
