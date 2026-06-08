import { Bars } from "@/assets/svg/bars";
import { BaseLine } from "@/assets/svg/baseLine";
import { ClusterVolume } from "@/assets/svg/clusterVolume";
import { Columns } from "@/assets/svg/columns";
import { EmptyCandle } from "@/assets/svg/emptyСandles";
import { HeikkenAshi } from "@/assets/svg/heikenAshi";
import { JapaneseCandles } from "@/assets/svg/japaneseCandles";
import { Kagi } from "@/assets/svg/kagi";
import { LineSVG } from "@/assets/svg/line";
import { LinearBreakthrough } from "@/assets/svg/linearBreakthrough";
import { LineWithDots } from "@/assets/svg/lineWithDots";
import { MinMax } from "@/assets/svg/minMax";
import { Range } from "@/assets/svg/range";
import { Renko } from "@/assets/svg/renko";
import { Scope } from "@/assets/svg/scope";
import { ScopeHLC } from "@/assets/svg/scopeHLC";
import { SessionVolumeProfile } from "@/assets/svg/sessionVolumeProfile";
import { SteppedLine } from "@/assets/svg/steppedLine";
import { TimePriceOpportunity } from "@/assets/svg/timePriceOpportunity";
import { VolumeCandles } from "@/assets/svg/volumeCandles";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Dropdown } from "react-native-element-dropdown";
import { JSX } from "react/jsx-runtime";

enum ChartType {
    BARS,
    JAPANESE_CANDLES,
    EMPTY_CANDLES,
    VOLUME_CANDLES,
    LINE,
    LINE_WITH_DOTS,
    STEPPED_LINE,
    SCOPE,
    SCOPE_HLC,
    BASE_LINE,
    COLUMNS,
    MIN_MAX,
    CLUSTER_VOLUME,
    TIME_PRICE_OPPORTUNITY,
    SESSION_VOLUME_PROFILE,
    HEIKEN_ASHI,
    RENKO,
    LINEAR_BREAKTHROUGH,
    KAGI,
    RANGE
};

const chartTypeConfig: Record<ChartType, { svg: () => JSX.Element, label: string }> = {
    [ChartType.BARS]: { svg: Bars, label: "Bars" },
    [ChartType.JAPANESE_CANDLES]: { svg: JapaneseCandles, label: "Japanese Candles" },
    [ChartType.EMPTY_CANDLES]: { svg: EmptyCandle, label: "Empty Candles" },
    [ChartType.VOLUME_CANDLES]: { svg: VolumeCandles, label: "Volume Candles" },
    [ChartType.LINE]: { svg: LineSVG, label: "Line" },
    [ChartType.LINE_WITH_DOTS]: { svg: LineWithDots, label: "Line With Dots" },
    [ChartType.STEPPED_LINE]: { svg: SteppedLine, label: "Stepped Line" },
    [ChartType.SCOPE]: { svg: Scope, label: "Scope" },
    [ChartType.SCOPE_HLC]: { svg: ScopeHLC, label: "Scope HLC" },
    [ChartType.BASE_LINE]: { svg: BaseLine, label: "Base Line" },
    [ChartType.COLUMNS]: { svg: Columns, label: "Columns" },
    [ChartType.MIN_MAX]: { svg: MinMax, label: "Min Max" },
    [ChartType.CLUSTER_VOLUME]: { svg: ClusterVolume, label: "Cluster Volume" },
    [ChartType.TIME_PRICE_OPPORTUNITY]: { svg: TimePriceOpportunity, label: "Time Price Opportunity" },
    [ChartType.SESSION_VOLUME_PROFILE]: { svg: SessionVolumeProfile, label: "Session Volume Profile" },
    [ChartType.HEIKEN_ASHI]: { svg: HeikkenAshi, label: "Heiken Ashi" },
    [ChartType.RENKO]: { svg: Renko, label: "Renko" },
    [ChartType.LINEAR_BREAKTHROUGH]: { svg: LinearBreakthrough, label: "Linear Breakthrough" },
    [ChartType.KAGI]: { svg: Kagi, label: "Kagi" },
    [ChartType.RANGE]: { svg: Range, label: "Range" },
};

const data = Object.entries(chartTypeConfig).map(([key, config]) => ({
    label: config.label,
    value: Number(key) as ChartType,
    svg: config.svg
}));

export const DropdownChartType = () => {
    const [value, setValue] = useState(data[1].value);
    
    const selectedItem = data.find(item => item.value === value);

    return (
        <View style={styles.container}>
            <Dropdown
                style={styles.dropdown}
                placeholderStyle={styles.placeholderStyle}
                selectedTextStyle={styles.selectedTextStyle}
                iconStyle={styles.iconStyle}
                data={data}
                labelField="label"
                valueField="value"
                value={value}
                onChange={(item) => setValue(item.value)}
                maxHeight={300}
                containerStyle={styles.dropdownContainer}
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
        marginTop: 4,
        minWidth: 150,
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
