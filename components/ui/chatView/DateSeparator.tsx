import dayjs from "dayjs";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

export const DateSeparator = ({ date }: { date: string | number }) => {
    if (!date) return null;

    // Проверяем, состоит ли значение только из цифр (Unix timestamp)
    const isNumeric = !isNaN(Number(date)) && String(date).trim() !== '';
    
    // Если это число, берем его, иначе передаем строку напрямую в dayjs
    const parsedDate = isNumeric ? dayjs(Number(date)) : dayjs(date);

    // Защита от битых дат, чтобы не выводить "Invalid Date" в интерфейс
    if (!parsedDate.isValid()) {
        console.warn('Некорректный формат даты в DateSeparator:', date);
        return null;
    }

    const formattedDate = parsedDate.format('D MMMM YYYY');
    const today = dayjs().format('D MMMM YYYY');
    const yesterday = dayjs().subtract(1, 'day').format('D MMMM YYYY');

    let displayDate = formattedDate;
    if (formattedDate === today) {
        displayDate = 'Today';
    } else if (formattedDate === yesterday) {
        displayDate = 'Yesterday';
    }

    return (
        <View style={styles.dateSeparatorContainer}>
            <View style={styles.dateSeparatorLine} />
            <Text style={styles.dateSeparatorText}>{displayDate}</Text>
            <View style={styles.dateSeparatorLine} />
        </View>
    );
};


const styles = StyleSheet.create({
    dateSeparatorContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 16,
        paddingHorizontal: 12,
    },
    dateSeparatorLine: {
        flex: 1,
        height: 1,
        backgroundColor: 'rgba(148, 163, 184, 0.15)',
    },
    dateSeparatorText: {
        fontSize: 12,
        fontFamily: 'MyCustomFont',
        color: 'rgba(148, 163, 184, 0.7)',
        paddingHorizontal: 12,
        fontWeight: '500',
        letterSpacing: 0.5,
        textTransform: 'uppercase',
    },
});
