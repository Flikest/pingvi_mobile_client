import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useCallback, useState } from 'react';
import {
    Alert, Modal, Pressable, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import {
    EXCHANGE_IDS, EXCHANGE_NAMES, ExchangeId,
    getExchangeApiKeys, removeExchangeApiKeys, saveExchangeApiKeys,
} from '../../../utils/exchange/exchangeApiStorage';

/**
 * ExchangeApiSection — секция настроек для добавления API-ключей
 * централизованных бирж (OKX, ByBit).
 *
 * Ключи (apiKey + secretKey) сохраняются во внутреннем хранилище (MMKV,
 * см. utils/exchange/exchangeApiStorage.ts) и используются в режиме CeFi
 * на экране Wallet для отображения балансов биржи.
 *
 * Secret-ключ показывается замаскированным, значения можно удалить.
 */
export const ExchangeApiSection: React.FC = () => {
    const [editedExchange, setEditedExchange] = useState<ExchangeId | null>(null);
    const [apiKey, setApiKey] = useState('');
    const [secretKey, setSecretKey] = useState('');

    // Перечитываем хранилище на каждый рендер — данные меняются только
    // через модалку ниже, а запись в MMKV синхронная
    const keysByExchange = EXCHANGE_IDS.reduce((acc, exchange) => {
        acc[exchange] = getExchangeApiKeys(exchange);
        return acc;
    }, {} as Record<ExchangeId, ReturnType<typeof getExchangeApiKeys>>);

    const openEditor = useCallback((exchange: ExchangeId) => {
        const saved = getExchangeApiKeys(exchange);
        setApiKey(saved?.apiKey ?? '');
        setSecretKey(saved?.secretKey ?? '');
        setEditedExchange(exchange);
    }, []);

    const closeEditor = useCallback(() => {
        setEditedExchange(null);
        setApiKey('');
        setSecretKey('');
    }, []);

    const handleSave = useCallback(() => {
        if (!editedExchange) return;

        const trimmedApiKey = apiKey.trim();
        const trimmedSecret = secretKey.trim();

        if (!trimmedApiKey || !trimmedSecret) {
            Alert.alert('Error', 'Both API key and Secret key are required');
            return;
        }

        saveExchangeApiKeys(editedExchange, trimmedApiKey, trimmedSecret);
        closeEditor();
    }, [editedExchange, apiKey, secretKey, closeEditor]);

    const handleRemove = useCallback((exchange: ExchangeId) => {
        Alert.alert(
            'Remove API keys',
            `Remove ${EXCHANGE_NAMES[exchange]} API keys from internal storage?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Remove',
                    style: 'destructive',
                    onPress: () => removeExchangeApiKeys(exchange),
                },
            ]
        );
    }, []);

    const maskSecret = (secret: string): string => {
        if (secret.length <= 4) return '••••';
        return `••••••••${secret.slice(-4)}`;
    };

    return (
        <>
            <View style={styles.hintContainer}>
                <Text style={styles.hint}>
                    Keys are stored in the app's internal storage and are used to show
                    exchange balances in the CeFi account of the Wallet.
                </Text>
            </View>


            {EXCHANGE_IDS.map((exchange, index) => {
                const saved = keysByExchange[exchange];
                return (
                    <View key={exchange}>
                        {index > 0 && <View style={styles.divider} />}
                        <TouchableOpacity
                            style={styles.row}
                            activeOpacity={0.7}
                            onPress={() => openEditor(exchange)}
                        >
                            <View style={styles.exchangeBadge}>
                                <Text style={styles.exchangeBadgeText}>
                                    {EXCHANGE_NAMES[exchange].charAt(0)}
                                </Text>
                            </View>
                            <View style={styles.rowInfo}>
                                <Text style={styles.rowLabel}>{EXCHANGE_NAMES[exchange]}</Text>
                                <Text style={styles.rowDescription}>
                                    {saved
                                        ? `API key: ${saved.apiKey.slice(0, 4)}•••• · Secret: ${maskSecret(saved.secretKey)}`
                                        : 'API keys are not added'}
                                </Text>
                            </View>
                            {saved ? (
                                <TouchableOpacity hitSlop={8} onPress={() => handleRemove(exchange)}>
                                    <Ionicons name="trash-outline" size={20} color="#e05555" />
                                </TouchableOpacity>
                            ) : (
                                <Ionicons name="add-circle-outline" size={22} color="#5288c1" />
                            )}
                        </TouchableOpacity>
                    </View>
                );
            })}

            <Modal
                visible={editedExchange !== null}
                transparent
                animationType="fade"
                onRequestClose={closeEditor}
            >
                <Pressable style={styles.backdrop} onPress={closeEditor}>
                    <Pressable style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
                        <Text style={styles.modalTitle}>
                            {editedExchange ? EXCHANGE_NAMES[editedExchange] : ''} API keys
                        </Text>
                        <Text style={styles.modalDescription}>
                            Create keys with read permission in your exchange account settings.
                        </Text>

                        <Text style={styles.inputLabel}>API key</Text>
                        <TextInput
                            style={styles.input}
                            value={apiKey}
                            onChangeText={setApiKey}
                            placeholder="Enter API key"
                            placeholderTextColor="#707579"
                            autoCapitalize="none"
                            autoCorrect={false}
                        />

                        <Text style={styles.inputLabel}>Secret key</Text>
                        <TextInput
                            style={styles.input}
                            value={secretKey}
                            onChangeText={setSecretKey}
                            placeholder="Enter secret key"
                            placeholderTextColor="#707579"
                            autoCapitalize="none"
                            autoCorrect={false}
                            secureTextEntry
                        />

                        <View style={styles.modalButtons}>
                            <TouchableOpacity style={styles.cancelButton} onPress={closeEditor}>
                                <Text style={styles.cancelButtonText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
                                <Text style={styles.saveButtonText}>Save</Text>
                            </TouchableOpacity>
                        </View>
                    </Pressable>
                </Pressable>
            </Modal>
        </>
    );
};

const styles = StyleSheet.create({
    hintContainer: {
        paddingBottom: 8,
    },

    hint: {
        color: '#707579',
        fontSize: 12,
        lineHeight: 16,
    },

    row: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        gap: 12,
    },

    exchangeBadge: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#24303f',
        justifyContent: 'center',
        alignItems: 'center',
    },

    exchangeBadgeText: {
        color: '#5288c1',
        fontSize: 16,
        fontWeight: '700',
    },

    rowInfo: {
        flex: 1,
    },

    rowLabel: {
        color: '#f5f5f5',
        fontSize: 15,
    },

    rowDescription: {
        color: '#707579',
        fontSize: 12,
        marginTop: 2,
    },

    divider: {
        height: 1,
        backgroundColor: '#24303f',
    },

    backdrop: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        justifyContent: 'center',
        paddingHorizontal: 24,
    },

    modalCard: {
        backgroundColor: '#17212b',
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#24303f',
        padding: 20,
    },

    modalTitle: {
        color: '#f5f5f5',
        fontSize: 18,
        fontWeight: '600',
    },

    modalDescription: {
        color: '#707579',
        fontSize: 12,
        marginTop: 4,
        marginBottom: 12,
    },

    inputLabel: {
        color: '#707579',
        fontSize: 12,
        marginBottom: 6,
    },

    input: {
        backgroundColor: '#0e1621',
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#24303f',
        color: '#f5f5f5',
        fontSize: 14,
        paddingHorizontal: 12,
        paddingVertical: 10,
        marginBottom: 12,
    },

    modalButtons: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 10,
        marginTop: 4,
    },

    cancelButton: {
        paddingVertical: 10,
        paddingHorizontal: 16,
        borderRadius: 10,
    },

    cancelButtonText: {
        color: '#707579',
        fontSize: 14,
    },

    saveButton: {
        backgroundColor: '#5288c1',
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 10,
    },

    saveButtonText: {
        color: '#ffffff',
        fontSize: 14,
        fontWeight: '600',
    },
});
