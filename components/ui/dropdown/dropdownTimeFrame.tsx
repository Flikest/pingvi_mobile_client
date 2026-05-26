import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Dropdown } from "react-native-element-dropdown";

const periodData = [
    { label: "1s", value: "1 second" },
    { label: "5s", value: "5 second" },
    { label: "10s", value: "10 second" },
    { label: "15s", value: "15 second" },
    { label: "30s", value: "30 second" },
    { label: "45s", value: "45 second" },
    { label: "1m", value: "1 minutes" },
    { label: "2m", value: "2 minutes" },
    { label: "3m", value: "3 minutes" },
    { label: "5m", value: "5 minutes" },
    { label: "10m", value: "10 minutes" },
    { label: "15m", value: "15 minutes" },
    { label: "30m", value: "30 minutes" },
    { label: "45m", value: "45 minutes" },
    { label: "1h", value: "1 hour" },
    { label: "2h", value: "2 hour" },
    { label: "3h", value: "3 hour" },
    { label: "4h", value: "4 hour" },
    { label: "1D", value: "1 day" },
    { label: "1W", value: "1 week" },
    { label: "1M", value: "1 month" },
    { label: "3M", value: "3 month" },
    { label: "6M", value: "6 month" },
    { label: "12M", value: "12 month" },  
];

export const DropDownTimeFrame = (props: {canvasHeight: number}) => {
    const [value, setValue] = useState(periodData[19].value);

    return (
        <View style={styles.container}>
            <Dropdown
                style={styles.dropdown}
                placeholderStyle={styles.placeholderStyle}
                selectedTextStyle={styles.selectedTextStyle}
                iconStyle={styles.iconStyle}
                data={periodData} 
                labelField={"label"} 
                valueField={"value"}
                value={value}
                onChange={(item) => {
                    setValue(item.value);
                }}
                maxHeight={props.canvasHeight}
                containerStyle={styles.dropdownContainer}
                itemContainerStyle={styles.itemContainer}
                itemTextStyle={styles.itemText}
                activeColor="#2a323d"
                renderLeftIcon={() => (
                    <Text style={styles.selectedValue}>{value}</Text>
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
        marginTop: 4,
        minWidth: 100,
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
