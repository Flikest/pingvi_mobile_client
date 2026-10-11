import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Dropdown } from "react-native-element-dropdown";
import { JSX } from "react/jsx-runtime";
import { Bars } from "../../../assets/svg/bars";
import { EmptyCandle } from "../../../assets/svg/emptyСandles";
import { JapaneseCandles } from "../../../assets/svg/japaneseCandles";
import { useAnchoredDropdown } from "./useAnchoredDropdown";

/** minWidth выпадающей панели — по нему же хук считает её фактическую ширину. */
const PANEL_MIN_WIDTH = 150;

export enum ChartType {
    BARS = "bars",
    JAPANESE_CANDLES = "japanese_candles",
    EMPTY_CANDLES = "empty_candles",
};

const chartTypeConfig: Record<ChartType, { svg: () => JSX.Element, label: string }> = {
    [ChartType.BARS]: { svg: Bars, label: "Bars" },
    [ChartType.JAPANESE_CANDLES]: { svg: JapaneseCandles, label: "Japanese Candles" },
    [ChartType.EMPTY_CANDLES]: { svg: EmptyCandle, label: "Empty Candles" },
};

const data = Object.entries(chartTypeConfig).map(([key, config]) => ({
    label: config.label,
    value: key as ChartType,
    svg: config.svg
}));

interface DropdownChartTypeProps {
    onTypeChange: (selectedType: ChartType) => void;
}

export const DropdownChartType = ({ onTypeChange }: DropdownChartTypeProps) => {
    const [value, setValue] = useState(data[1].value);
    const { anchorRef, handleFocus, panelOffset } = useAnchoredDropdown(PANEL_MIN_WIDTH);
    
    const selectedItem = data.find(item => item.value === value);

    return (
        <View ref={anchorRef} style={styles.container} onLayout={handleFocus}>
            <Dropdown
                style={styles.dropdown}
                placeholderStyle={styles.placeholderStyle}
                selectedTextStyle={styles.selectedTextStyle}
                iconStyle={styles.iconStyle}
                data={data}
                labelField="label"
                valueField="value"
                value={value}
                onChange={(item) => {
                    setValue(item.value);
                    onTypeChange(item.value);
                }}
                onFocus={handleFocus}
                maxHeight={300}
                containerStyle={[styles.dropdownContainer, panelOffset]}
                itemContainerStyle={styles.itemContainer}
                activeColor="#2a323d"
                renderLeftIcon={() => (
                    <View style={styles.selectedContainer}>
                        {selectedItem && <selectedItem.svg />}
                    </View>
                )}
                renderItem={(item) => (
                    <View style={styles.item}>
                        <item.svg />
                        <Text style={styles.itemLabel}>{item.label}</Text>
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
    selectedContainer: {
        alignItems: 'center',
        justifyContent: 'center',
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
        gap: 12,
    },
    itemLabel: {
        fontSize: 14,
        color: '#e1e8f0',
        flex: 1,
    },
});
