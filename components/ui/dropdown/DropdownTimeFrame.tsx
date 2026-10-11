import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Dropdown } from "react-native-element-dropdown";
import { useAnchoredDropdown } from "./useAnchoredDropdown";

/** minWidth выпадающей панели — по нему же хук считает её фактическую ширину. */
const PANEL_MIN_WIDTH = 100;

const OKXperiodData = [
    { label: "1 second", value: "1s" },
    { label: "1 minutes", value: "1m" },
    { label: "3 minutes", value: "3m" },
    { label: "5 minutes", value: "5m" },
    { label: "15 minutes", value: "15m" },
    { label: "30 minutes", value: "30m" },
    { label: "1 hour", value: "1h" },
    { label: "3 hour", value: "3h" },
    { label: "4 hour", value: "4h" },
    { label: "6 hour", value: "6h" },
    { label: "12 hour", value: "12h" },
    { label: "1 day", value: "1D" },
    { label: "2 day", value: "2D" },
    { label: "3 day", value: "3D" },
    { label: "5 day", value: "5D" },
    { label: "1 week", value: "1W" },
    { label: "1 month", value: "1M" },
    { label: "3 month", value: "3M" }, 
]

const BinancePeriodData = [
    { label: "1 second", value: "1s" },
    { label: "1 minutes", value: "1m" },
    { label: "3 minutes", value: "3m" },
    { label: "5 minutes", value: "5m" },
    { label: "15 minutes", value: "15m" },
    { label: "30 minutes", value: "30m" },
    { label: "1 hour", value: "1H" },
    { label: "2 hour", value: "2H" },
    { label: "4 hour", value: "4H" },
    { label: "6 hour", value: "6H" },
    { label: "8 hour", value: "8H" },
    { label: "12 hour", value: "12H" },
    { label: "1 day", value: "1D" },
    { label: "3 day", value: "3D" },
    { label: "1 week", value: "1W" },
    { label: "1 month", value: "1M" },
]

const ByBitPeriodData = [
    { label: "1 minutes", value: "1m" },
    { label: "3 minutes", value: "3m" },
    { label: "5 minutes", value: "5m" },
    { label: "15 minutes", value: "15m" },
    { label: "30 minutes", value: "30m" },
    { label: "1 hour", value: "60min" },
    { label: "2 hour", value: "120min" },
    { label: "4 hour", value: "240min" },
    { label: "6 hour", value: "360min" },
    { label: "12 hour", value: "720min" },
    { label: "1 day", value: "d" },
    { label: "1 week", value: "w" },
    { label: "1 month", value: "m" },
]

export const DropDownTimeFrame = (props: {canvasHeight: number, exchangeName: string}) => {
    const exchangeKey = String(props.exchangeName ?? "").toLowerCase();
    const [value, setValue] = useState(exchangeKey === "binance" ? BinancePeriodData[5].label : exchangeKey === "bybit" ? ByBitPeriodData[4].label : OKXperiodData[5].label);
    const { anchorRef, handleFocus, panelOffset } = useAnchoredDropdown(PANEL_MIN_WIDTH);

    return (
        <View ref={anchorRef} style={styles.container} onLayout={handleFocus}>
            <Dropdown
                style={styles.dropdown}
                placeholderStyle={styles.placeholderStyle}
                selectedTextStyle={styles.selectedTextStyle}
                iconStyle={styles.iconStyle}
                data={exchangeKey === "binance" ? BinancePeriodData : exchangeKey === "bybit" ? ByBitPeriodData : OKXperiodData}
                labelField={"label"} 
                valueField={"value"}
                value={value}
                onChange={(item) => {
                    setValue(item.label);
                }}
                onFocus={handleFocus}
                maxHeight={props.canvasHeight}
                containerStyle={[styles.dropdownContainer, panelOffset]}
                itemContainerStyle={styles.itemContainer}
                itemTextStyle={styles.itemText}
                activeColor="#2a323d"
                renderLeftIcon={() => (
                    <Text style={styles.selectedValue}>{String(value)}</Text>
                )}
                disable={false}
            />
        </View>
    )
}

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
        fontFamily: "MyCustomFont",
    },
    iconStyle: {
        display: 'none',
    },
    selectedValue: {
        fontSize: 14,
        fontWeight: '500',
        color: '#e1e8f0',
        fontFamily: "MyCustomFont",
        textAlign: 'center',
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
    itemText: {
        fontSize: 13,
        color: '#e1e8f0',
        textAlign: 'center',
        fontFamily: "MyCustomFont",
    },
});
