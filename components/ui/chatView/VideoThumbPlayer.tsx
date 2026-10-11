import { useEvent } from 'expo';
import { VideoView, useVideoPlayer } from 'expo-video';
import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

export default function VideoThumbPlayer({ uri }: { uri: string }) {
    const player = useVideoPlayer(uri, (instance) => {
        instance.muted = true;
        instance.loop = true;
        instance.pause();
    });

    const { status } = useEvent(player, 'statusChange', { status: player.status });
    const isLoading = status === 'loading' || status === 'idle';

    return (
        <View style={styles.container}>
            <VideoView
                style={StyleSheet.absoluteFillObject}
                player={player}
                nativeControls={false}
                contentFit="cover"
            />
            {isLoading && (
                <View style={styles.loadingOverlay}>
                    <ActivityIndicator size="small" color="#FFFFFF" />
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        width: '100%',
        height: '100%',
        position: 'relative',
        backgroundColor: '#000000',
    },
    loadingOverlay: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.25)',
    },
});
