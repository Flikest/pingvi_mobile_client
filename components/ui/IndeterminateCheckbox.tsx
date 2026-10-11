import { Pressable, StyleProp, StyleSheet, Text, ViewStyle } from 'react-native';

/**
 * Чекбокс в стиле TradingView: квадрат с рамкой и галочкой, когда выбран.
 * Используется в списке индикаторов графика (DropdownIndicators).
 */
export interface IndeterminateCheckboxProps {
    /** Выбран ли пункт. */
    selected?: boolean;
    /** Неопределённое состояние (галочка заменена на прочерк). */
    indeterminate?: boolean;
    onPress?: () => void;
    style?: StyleProp<ViewStyle>;
}

export function IndeterminateCheckbox({
    selected = false,
    indeterminate = false,
    onPress,
    style,
}: IndeterminateCheckboxProps) {
    const checked = selected || indeterminate;

    return (
        <Pressable
            onPress={onPress}
            hitSlop={6}
            style={({ pressed }) => [styles.box, checked && styles.boxChecked, style, { opacity: pressed ? 0.7 : 1 }]}
        >
            {checked && (
                <Text style={[styles.mark, indeterminate && styles.markIndeterminate]}>
                    {indeterminate ? '–' : '✓'}
                </Text>
            )}
        </Pressable>
    );
}

const styles = StyleSheet.create({
    box: {
        width: 18,
        height: 18,
        borderRadius: 4,
        borderWidth: 1.5,
        borderColor: 'rgba(255,255,255,0.35)',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'transparent',
    },
    boxChecked: {
        borderColor: '#2e86de',
        backgroundColor: '#2e86de',
    },
    mark: {
        color: '#ffffff',
        fontSize: 12,
        lineHeight: 14,
        fontWeight: '700',
    },
    markIndeterminate: {
        fontSize: 14,
    },
});