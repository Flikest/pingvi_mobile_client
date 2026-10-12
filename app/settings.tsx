import { linkTo } from 'expo-router/build/global-state/routing';
import React from 'react';
import { SafeAreaView, ScrollView, StatusBar, StyleSheet, View } from 'react-native';
import { ColorPicker } from '../components/ui/settings/ColorPicker';
import { ColorRow } from '../components/ui/settings/ColorRows';
import { ExchangeApiSection } from '../components/ui/settings/ExchangeApiSection';
import { FontSizeControl } from '../components/ui/settings/FontSizeControl';
import { ResetButton } from '../components/ui/settings/ResetButton';
import { SettingsHeader } from '../components/ui/settings/SettingsHeader';
import { SettingsSection } from '../components/ui/settings/SettingsSession';
import { useSettings } from '../hooks/useSettings';


const SettingsScreen: React.FC = () => {
    const {
        settings,
        colorPicker,
        updateSetting,
        openColorPicker,
        closeColorPicker,
        resetSettings,
    } = useSettings();

    const getCurrentColor = () => {
        if (!colorPicker.type) return '#FFFFFF';
        switch (colorPicker.type) {
            case 'myMessage': return settings.myMessageColor;
            case 'otherMessage': return settings.otherMessageColor;
            case 'myText': return settings.myMessageTextColor;
            case 'otherText': return settings.otherMessageTextColor;
            case 'bullish': return settings.bullishBarColor;
            case 'bearish': return settings.bearishBarColor;
            default: return '#FFFFFF';
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor="#0e1621" />
            
            <SettingsHeader onBack={() => linkTo("/")} />

            <ScrollView 
                style={styles.scrollView}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                <SettingsSection title="Communication" icon="chatbubbles-outline">
                    <ColorRow
                        label="My messages"
                        color={settings.myMessageColor}
                        description="Background color of my messages"
                        onPress={() => openColorPicker('myMessage')}
                    />
                    <ColorRow
                        label="Other people's messages"
                        color={settings.otherMessageColor}
                        description="Background color of other people's messages"
                        onPress={() => openColorPicker('otherMessage')}
                    />
                    <View style={styles.divider} />
                    <ColorRow
                        label="Text color (mine)"
                        color={settings.myMessageTextColor}
                        description="Text color in my messages"
                        onPress={() => openColorPicker('myText')}
                    />
                    <ColorRow
                        label="Text color (others)"
                        color={settings.otherMessageTextColor}
                        description="Text color in messages from others"
                        onPress={() => openColorPicker('otherText')}
                    />
                    <View style={styles.divider} />
                    <FontSizeControl
                        fontSize={settings.fontSize}
                        onFontSizeChange={(size) => updateSetting('fontSize', size)}
                    />
                </SettingsSection>

                <SettingsSection title="Charts" icon="trending-up-outline">
                    <ColorRow
                        label="Bullish bar"
                        color={settings.bullishBarColor}
                        description="Color of the growing candles"
                        onPress={() => openColorPicker('bullish')}
                    />
                    <ColorRow
                        label="Bear Bar"
                        color={settings.bearishBarColor}
                        description="Color of falling candles"
                        onPress={() => openColorPicker('bearish')}
                    />
                </SettingsSection>

                <SettingsSection title="Exchange API (CeFi)" icon="business-outline">
                    <ExchangeApiSection />
                </SettingsSection>

                <ResetButton onReset={resetSettings} />
            </ScrollView>

            <ColorPicker
                colorPicker={colorPicker}
                currentColor={getCurrentColor()}
                onSelect={(color) => {
                    if (!colorPicker.type) return;
                    const keyMap = {
                        myMessage: 'myMessageColor',
                        otherMessage: 'otherMessageColor',
                        myText: 'myMessageTextColor',
                        otherText: 'otherMessageTextColor',
                        bullish: 'bullishBarColor',
                        bearish: 'bearishBarColor',
                    } as const;
                    const settingKey = keyMap[colorPicker.type];
                    if (settingKey) {
                        updateSetting(settingKey, color);
                        closeColorPicker();
                    }
                }}
                onClose={closeColorPicker}
            />
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0e1621',
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingBottom: 40,
    },
    divider: {
        height: 1,
        backgroundColor: '#24303f',
        marginVertical: 4,
    },
});

export default SettingsScreen;
