import { Ionicons } from "@expo/vector-icons";
import { Image, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { TouchableOpacity } from "react-native-gesture-handler";
import VideoThumbPlayer from "./VideoThumbPlayer";

interface FileBlockProps {
    block: {
        message: string;
        uri?: string;
        media?: ("photo" | "video")[];
        isGif?: boolean;
        width?: number;
        height?: number;
    };
    isMyMessage: boolean;
}

export default function FileBlock({ block, isMyMessage }: FileBlockProps) {
    const { width: SCREEN_WIDTH } = useWindowDimensions();
    const isGif = block.isGif === true;

    const media = Array.isArray(block.media) && block.media.length > 0 ? block.media : [];
    const uris = Array.isArray(block.message) ? block.message : [block.message];
    const firstUri = uris[0] || block.message;

    if (isGif && firstUri) {
        return (
            <TouchableOpacity
                style={styles.gifContainer}
                activeOpacity={0.9}
                onPress={() => {}}
            >
                <Image
                    source={{ uri: firstUri }}
                    style={[styles.gifImage, { width: SCREEN_WIDTH * 0.7, height: SCREEN_WIDTH * 0.4 }]}
                    resizeMode="contain"
                />
                <View style={styles.gifOverlay}>
                    <Ionicons name="gift-outline" size={14} color="#fff" />
                    <Text style={styles.gifLabel}>GIF</Text>
                </View>
            </TouchableOpacity>
        );
    }

    if (media.length > 0) {
        return <ImageMessageGallery key={0} uris={uris} media={media} />;
    }

    if (firstUri) {
        return (
            <TouchableOpacity
                style={styles.fileContainer}
                activeOpacity={0.8}
                onPress={() => {}}
            >
                <VideoThumbPlayer
                    uri={firstUri}
                    thumbnail={block.uri || ""}
                    fallbackTitle={block.message || "Файл"}
                    isGif={isGif}
                    style={styles.fileThumbnail}
                />
                <View style={styles.fileInfo}>
                    <Text style={styles.fileName} numberOfLines={1}>
                        {block.message || "Файл"}
                    </Text>
                    {block.width && block.height && (
                        <Text style={styles.fileSize}>
                            {block.width}x{block.height}
                        </Text>
                    )}
                </View>
            </TouchableOpacity>
        );
    }

    return (
        <View style={styles.filePlaceholder}>
            <Ionicons name="document-text" size={32} color="#666" />
            <Text style={styles.filePlaceholderText}>Файл</Text>
        </View>
    );
}

function ImageMessageGallery({ uris, media }: { uris?: string[]; media?: ("photo" | "video")[] }) {
    const items = Array.isArray(uris) ? uris : [];
    if (items.length === 0) return null;

    return (
        <View style={styles.galleryContainer}>
            {items.map((uri, index) => (
                <TouchableOpacity
                    key={index}
                    style={styles.galleryItem}
                    activeOpacity={0.9}
                    onPress={() => {}}
                >
                    <VideoThumbPlayer
                        uri={uri}
                        thumbnail={undefined}
                        isGif={media?.[index] === "video"}
                        style={styles.galleryItemImage}
                    />
                </TouchableOpacity>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    gifContainer: {
        borderRadius: 12,
        overflow: "hidden",
        backgroundColor: "#1c1c1e",
        marginVertical: 4,
    },
    gifImage: {
        width: "100%",
        height: "100%",
    },
    gifOverlay: {
        position: "absolute",
        bottom: 8,
        right: 8,
        backgroundColor: "rgba(0,0,0,0.5)",
        borderRadius: 4,
        paddingHorizontal: 6,
        paddingVertical: 3,
    },
    gifLabel: {
        color: "#fff",
        fontSize: 10,
        fontWeight: "600",
    },
    fileContainer: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#1c1c1e",
        borderRadius: 12,
        overflow: "hidden",
        marginVertical: 4,
    },
    fileThumbnail: {
        width: 80,
        height: 80,
        borderRadius: 8,
        marginHorizontal: 8,
    },
    fileInfo: {
        flex: 1,
        padding: 8,
    },
    fileName: {
        color: "#fff",
        fontSize: 13,
        fontWeight: "600",
        marginBottom: 2,
    },
    fileSize: {
        color: "#888",
        fontSize: 11,
    },
    filePlaceholder: {
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
        height: 100,
        backgroundColor: "#1c1c1e",
        borderRadius: 12,
        marginVertical: 4,
    },
    filePlaceholderText: {
        color: "#666",
        fontSize: 12,
        marginTop: 6,
    },
    galleryContainer: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 2,
    },
    galleryItem: {
        borderRadius: 8,
        overflow: "hidden",
        backgroundColor: "#1c1c1e",
        marginBottom: 2,
    },
    galleryItemImage: {
        width: 80,
        height: 80,
    },
});
