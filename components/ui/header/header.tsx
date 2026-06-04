import { Link, usePathname } from "expo-router";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";

export function Header() {
    const pathname = usePathname();

    const isActive = (path: string) => {
        if (path === '/' && pathname === '/') return true;
        if (path === '/wallet' && pathname === '/wallet') return true;
        if (path === '/market' && pathname === '/merket') return true;
        if (path === '/profile' && pathname === '/profile') return true;
        return false;
    };

    return (
        <View style={headerStyles.headerContainer}>
            <View style={headerStyles.headerContent}>
                <Link href="/" asChild>
                    <TouchableOpacity activeOpacity={0.7}>
                        <View style={headerStyles.navButton}>
                            <Image 
                                source={require("@/assets/images/PingVi.png")}
                                style={headerStyles.logoIcon}
                            />
                            <Text style={[
                                headerStyles.logoText,
                                isActive('/') && headerStyles.logoTextActive
                            ]}>
                                PingVi
                            </Text>
                        </View>
                    </TouchableOpacity>
                </Link>

                <Link href="/wallet" asChild>
                    <TouchableOpacity activeOpacity={0.7}>
                        <View style={headerStyles.navButton}>
                            <View style={[
                                headerStyles.navIcon,
                                isActive('/wallet') && headerStyles.navIconActive
                            ]}>
                                <Text style={[
                                    headerStyles.navIconText,
                                    isActive('/wallet') && headerStyles.navIconTextActive
                                ]}>
                                    <Image style={headerStyles.navImg} source={{uri: "https://static.vecteezy.com/system/resources/previews/026/187/850/non_2x/wallet-icon-simple-vector.jpg"}}></Image>
                                </Text>
                            </View>
                            <Text style={[
                                headerStyles.navLabel,
                                isActive('/wallet') && headerStyles.navLabelActive
                            ]}>
                                Wallet
                            </Text>
                        </View>
                    </TouchableOpacity>
                </Link>

                <Link href="/market" asChild>
                    <TouchableOpacity activeOpacity={0.7}>
                        <View style={headerStyles.navButton}>
                            <View style={[
                                headerStyles.navIcon,
                                isActive('/market') && headerStyles.navIconActive
                            ]}>
                                <Text style={[
                                    headerStyles.navIconText,
                                    isActive('/market') && headerStyles.navIconTextActive
                                ]}>
                                    <Image style={headerStyles.navImg} source={{uri: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ-JNYXMeic55CSrzwfabbJxQ4wWPu7kgD7mQ&s"}}></Image>
                                </Text>
                            </View>
                            <Text style={[
                                headerStyles.navLabel,
                                isActive('/market') && headerStyles.navLabelActive
                            ]}>
                                market
                            </Text>
                        </View>
                    </TouchableOpacity>
                </Link>

                <Link href="/profile" asChild>
                    <TouchableOpacity activeOpacity={0.7}>
                        <View style={headerStyles.navButton}>
                            <View style={[
                                headerStyles.navIcon,
                                isActive('/profile') && headerStyles.navIconActive
                            ]}>
                                <Text style={[
                                    headerStyles.navIconText,
                                    isActive('/profile') && headerStyles.navIconTextActive
                                ]}>
                                    <Image style={headerStyles.navImg} source={{uri: "https://static.vecteezy.com/system/resources/previews/046/905/841/non_2x/penguin-silhouette-art-illustration-vector.jpg"}}></Image>
                                </Text>
                            </View>
                            <Text style={[
                                headerStyles.navLabel,
                                isActive('/profile') && headerStyles.navLabelActive
                            ]}>
                                Profile
                            </Text>
                        </View>
                    </TouchableOpacity>
                </Link>
            </View>
        </View>
    );
}

const headerStyles = StyleSheet.create({
    headerContainer: {
        backgroundColor: '#14181f',
        borderBottomLeftRadius: 28,
        borderBottomRightRadius: 28,
        paddingTop: 48,
        paddingBottom: 20,
        paddingHorizontal: 24,
        position: 'absolute',
        width: "100%",
        top: 0,
        zIndex: 100,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 4,
        },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 5,
    },

    navImg: {
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
    },

    headerContent: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
    },

    navButton: {
        alignItems: 'center',
        gap: 8,
    },

    logoIcon: {
        width: 48,
        height: 48,
        borderRadius: 14,
    },

    logoText: {
        fontSize: 12,
        fontFamily: 'MyCustomFont',
        color: '#8b8f9c',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },

    logoTextActive: {
        color: '#c2a521',
    },

    navIcon: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: 'rgba(255, 255, 255, 0.03)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.08)',
    },

    navIconActive: {
        backgroundColor: 'rgba(194, 165, 33, 0.1)',
        borderColor: 'rgba(194, 165, 33, 0.3)',
    },

    navIconText: {
        fontSize: 20,
        fontFamily: 'MyCustomFont',
        color: '#8b8f9c',
        fontWeight: '600',
    },

    navIconTextActive: {
        color: '#c2a521',
    },

    navLabel: {
        fontSize: 12,
        fontFamily: 'MyCustomFont',
        color: '#8b8f9c',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },

    navLabelActive: {
        color: '#c2a521',
    },
});
