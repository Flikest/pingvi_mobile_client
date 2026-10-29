import React from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { MediaUploadItem } from '@/hooks/useMediaUpload';

interface Props {
    uploads: MediaUploadItem[];
    onRemove: (id: string) => void;
    onRetry: (id: string) => void;
}

/**
 * Индикатор загрузки медиафайлов в S3.
 * Показывает строки для файлов в статусе uploading / error.
 * Готовые (done) строки убираются родителем через clearDone(),
 * поэтому здесь рендерятся только активные / ошибочные.
 */
export default function MediaUploadProgress({ uploads, onRemove, onRetry }: Props) {
    const active = uploads.filter(item => item.status === 'uploading' || item.status === 'error');
    if (active.length === 0) return null;

    return (
        <View style={styles.container}>
            {active.map(item => (
                <View key={item.id} style={styles.row}>
                    <View style={styles.previewWrap}>
                        {item.kind === 'video' ? (
                            <Ionicons name="videocam" size={24} color="#4ecdc4" />
                        ) : (
                            <Image
                                source={{ uri: item.previewUri }}
                                style={styles.preview}
                            />
                        )}
                        {item.status === 'error' && (
                            <View style={styles.errorBadge}>
                                <Ionicons name="alert-circle" size={14} color="#ff6b6b" />
                            </View>
                        )}
                    </View>

                    <View style={styles.infoWrap}>
                        <Text style={styles.fileName}>{item.fileName}</Text>
                        <View style={styles.barWrap}>
                            <View
                                style={[styles.bar, { width: `${item.progress}%` }]}
                            />
                        </View>
                        <Text style={styles.percentText}>
                            {item.status === 'error' ? 'Ошибка' : `${item.progress}%`}
                        </Text>
                    </View>

                    <View style={styles.actionsWrap}>
                        {item.status === 'error' ? (
                            <>
                                <TouchableOpacity
                                    style={styles.iconButton}
                                    onPress={() => onRetry(item.id)}
                                    activeOpacity={0.7}
                                >
                                    <Ionicons name="refresh" size={18} color="#4ecdc4" />
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={styles.iconButton}
                                    onPress={() => onRemove(item.id)}
                                    activeOpacity={0.7}
                                >
                                    <Ionicons name="trash" size={18} color="#ff6b6b" />
                                </TouchableOpacity>
                            </>
                        ) : (
                            <ActivityIndicator size="small" color="#4ecdc4" />
                        )}
                    </View>
                </View>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginTop: 6,
        paddingHorizontal: 12,
        gap: 8,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: '#1c1c1e',
        borderRadius: 10,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderWidth: 1,
        borderColor: '#333',
    },
    previewWrap: {
        width: 40,
        height: 40,
        borderRadius: 8,
        overflow: 'hidden',
        backgroundColor: '#0f0f10',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
    },
    preview: {
        width: '100%',
        height: '100%',
    },
    errorBadge: {
        position: 'absolute',
        top: 2,
        right: 2,
        backgroundColor: 'rgba(255, 107, 107, 0.9)',
        borderRadius: 7,
        width: 14,
        height: 14,
        alignItems: 'center',
        justifyContent: 'center',
    },
    infoWrap: {
        flex: 1,
        gap: 2,
    },
    fileName: {
        color: '#fff',
        fontSize: 13,
        fontWeight: '600',
        maxWidth: 180,
    },
    barWrap: {
        height: 6,
        backgroundColor: '#333',
        borderRadius: 3,
        overflow: 'hidden',
        marginTop: 2,
    },
    bar: {
        height: '100%',
        backgroundColor: '#4ecdc4',
        borderRadius: 3,
    },
    percentText: {
        color: '#888',
        fontSize: 11,
        marginTop: 2,
    },
    actionsWrap: {
        width: 60,
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 6,
    },
    iconButton: {
        padding: 4,
    },
});
