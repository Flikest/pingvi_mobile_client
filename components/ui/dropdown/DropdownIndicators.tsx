import { StyleSheet, Text, View } from "react-native";
import { MultiSelect } from "react-native-element-dropdown";
import { Ionicons } from "@expo/vector-icons";
import { Indikators } from "../../../assets/svg/indicators";
import { INDICATOR_META, IndicatorId } from "../../../utils/indicators";
import { IndeterminateCheckbox } from "../IndeterminateCheckbox";
import { ChartIndicators, INDICATOR_IDS, useChartIndicators } from "../state/chartIndicators";
import { useAnchoredDropdown } from "./useAnchoredDropdown";

/** minWidth выпадающей панели — по нему же хук считает её фактическую ширину. */
const PANEL_MIN_WIDTH = 200;

/** Временные иконки индикаторов (позже будут заменены дизайн-иконками). */
const INDICATOR_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
    [IndicatorId.BB]: "stats-chart-outline",
    [IndicatorId.RSI]: "speedometer-outline",
    [IndicatorId.EMA]: "trending-up-outline",
    [IndicatorId.VOLUME]: "bar-chart-outline",
};

const data = INDICATOR_META.map((meta) => ({
    label: meta.label,
    hint: meta.hint,
    value: meta.id as string,
}));

/**
 * Dropdown выбора индикаторов графика на верхней панели (settingsBar).
 *
 * Multi-select из той же библиотеки, что и остальные дропдауны графика
 * (DropdownChartType/DropDownTimeFrame). Состояние хранится в глобальном
 * store `useChartIndicators`, поэтому включение/выключение сразу
 * отражается на графике (Chart.tsx подписан на тот же store).
 */
export const DropdownIndicators = () => {
    const indicators = useChartIndicators((state) => state.indicators);
    const setIndicators = useChartIndicators((state) => state.setIndicators);
    const { anchorRef, handleFocus, panelOffset } = useAnchoredDropdown(PANEL_MIN_WIDTH);

    const value = INDICATOR_IDS.filter((id) => indicators[id]);
    const activeCount = value.length;

    const handleChange = (selectedValues: string[]) => {
        const selected = new Set(selectedValues);
        const next: ChartIndicators = { ...indicators };
        INDICATOR_IDS.forEach((id) => {
            next[id] = selected.has(id);
        });
        setIndicators(() => next);
    };

    return (
        <View ref={anchorRef} style={styles.container} onLayout={handleFocus}>
            <MultiSelect
                style={styles.dropdown}
                placeholderStyle={styles.placeholderStyle}
                selectedTextStyle={styles.selectedTextStyle}
                iconStyle={styles.iconStyle}
                data={data}
                labelField="label"
                valueField="value"
                value={value}
                onChange={handleChange}
                onFocus={handleFocus}
                maxHeight={300}
                containerStyle={[styles.dropdownContainer, panelOffset]}
                itemContainerStyle={styles.itemContainer}
                activeColor="#2a323d"
                visibleSelectedItem={false}
                renderLeftIcon={() => (
                    <View style={styles.triggerIcon}>
                        <Indikators />
                        {activeCount > 0 && <View style={styles.activeDot} />}
                    </View>
                )}
                // Чипы выбранных значений не показываем: выбранные пункты
                // и так отмечены чекбоксами внутри открытого списка.
                renderSelectedItem={() => <View style={styles.hiddenChip} />}
                renderItem={(item, selected) => (
                    <View style={styles.item}>
                        <Ionicons
                            name={INDICATOR_ICONS[item.value] ?? "pulse-outline"}
                            size={18}
                            color="#e1e8f0"
                        />
                        <View style={styles.itemText}>
                            <Text style={styles.itemLabel}>{item.label}</Text>
                            <Text style={styles.itemHint}>{item.hint}</Text>
                        </View>
                        {/* pointerEvents="none": выбор переключает вся строка,
                            чекбокс здесь только визуальный индикатор. */}
                        <View pointerEvents="none">
                            <IndeterminateCheckbox selected={selected} />
                        </View>
                    </View>
                )}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        alignSelf: 'stretch',
        alignItems: 'center',
    },
    dropdown: {
        backgroundColor: 'transparent',
        paddingHorizontal: 0,
        minWidth: 40,
        height: 'auto',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    placeholderStyle: {
        display: 'none',
    },
    selectedTextStyle: {
        display: 'none',
    },
    iconStyle: {
        display: 'none',
    },
    triggerIcon: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    activeDot: {
        position: 'absolute',
        right: -3,
        top: -1,
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: '#2e86de',
    },
    hiddenChip: {
        width: 0,
        height: 0,
    },
    dropdownContainer: {
        backgroundColor: '#1e252f',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#2a323d',
        overflow: 'hidden',
        minWidth: PANEL_MIN_WIDTH,
    },
    itemContainer: {
        backgroundColor: '#1e252f',
        borderBottomWidth: 1,
        borderBottomColor: '#2a323d',
        paddingVertical: 8,
    },
    item: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        gap: 10,
    },
    itemText: {
        flex: 1,
    },
    itemLabel: {
        fontSize: 14,
        color: '#e1e8f0',
    },
    itemHint: {
        fontSize: 11,
        color: '#6a7280',
        marginTop: 2,
    },
});