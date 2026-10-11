import 'react-native-get-random-values'

import { Ionicons } from "@expo/vector-icons"
import Clipboard from "@react-native-clipboard/clipboard"
import { ethers } from "ethers"
import { linkTo } from "expo-router/build/global-state/routing"
import { useEffect, useRef, useState } from "react"
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native"
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context"
import SystemNavigationBar from "react-native-system-navigation-bar"
import { AllWalletKeys, WalletKeys, generateAllWalletKeys } from "../utils/seed/generateWalletKeys"
import { saveWalletToKeychain } from "../utils/seed/walletStorage"
import { saveWalletToMmkv } from "../utils/seed/walletMmkvStorage"

// Допустимые длины BIP39 сид-фразы (в словах)
const VALID_SEED_LENGTHS = [12, 15, 18, 21, 24]

enum RestoreStep {
  INFO = 1,
  ENTER_SEED = 2,
  RESTORED = 3
}

function RestoreWallet() {
  const [currentStep, setCurrentStep] = useState<RestoreStep>(RestoreStep.INFO)
  const [seedInput, setSeedInput] = useState<string>("")
  const [inputError, setInputError] = useState<string>("")
  const [walletKeys, setWalletKeys] = useState<AllWalletKeys | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const scrollRef = useRef<ScrollView>(null)

  // Прячем системные кнопки и верхнюю панель, как на остальных экранах приложения
  useEffect(() => {
    if (Platform.OS === "android") {
      SystemNavigationBar.fullScreen(true).catch(() => {})
      SystemNavigationBar.stickyImmersive().catch(() => {})
    }
  }, [])

  // При смене шага страница возвращается в начало
  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false })
  }, [currentStep])

  const wordCount = seedInput.trim().split(/\s+/).filter(Boolean).length

  const goToWallet = () => {
    linkTo('/wallet')
  }

  const pasteFromClipboard = async () => {
    try {
      const text = await Clipboard.getString()
      if (text && text.trim()) {
        setSeedInput(text.trim())
        setInputError("")
      }
    } catch (error) {
      console.error("Error reading clipboard:", error)
    }
  }

  /**
   * Проверяет сид-фразу: количество слов и валидность контрольной суммы BIP39
   */
  const validateSeedPhrase = (phrase: string): boolean => {
    const words = phrase.trim().split(/\s+/).filter(Boolean)

    if (words.length === 0) {
      setInputError("Enter your seed phrase to continue")
      return false
    }

    if (!VALID_SEED_LENGTHS.includes(words.length)) {
      setInputError(`Seed phrase must contain ${VALID_SEED_LENGTHS.join(", ")} words. You entered ${words.length}.`)
      return false
    }

    if (!ethers.Mnemonic.isValidMnemonic(phrase)) {
      setInputError("Invalid seed phrase. Check the words and their order.")
      return false
    }

    setInputError("")
    return true
  }

  const restoreWallet = async () => {
    const phrase = seedInput.trim().replace(/\s+/g, " ")

    if (!validateSeedPhrase(phrase)) {
      return
    }

    try {
      setIsLoading(true)
      console.log("Restoring wallet from seed phrase...")

      // Генерируем ключи всех поддерживаемых сетей из одной сид-фразы
      const keys = generateAllWalletKeys(phrase)
      setWalletKeys(keys)

      // EVM — основная сеть в Keychain (обратная совместимость со старыми читателями)
      const saved = await saveWalletToKeychain(
        keys.evm.privateKey,
        keys.evm.mnemonic,
        keys.evm.address,
        keys.evm.publicKey
      )

      if (!saved) {
        throw new Error("Failed to save wallet to Keychain")
      }

      // Все данные всех сетей (EVM, Solana, Bitcoin) сохраняем в MMKV
      const mmkvSaved = saveWalletToMmkv(keys)
      if (!mmkvSaved) {
        throw new Error("Failed to save wallet to MMKV")
      }

      console.log("Wallet restored successfully:", keys.evm.address)
      setCurrentStep(RestoreStep.RESTORED)
    } catch (error) {
      console.error("Error in restoreWallet:", error)
      Alert.alert(
        "Error",
        "Failed to restore wallet. Please check your seed phrase and try again.",
        [{ text: "OK" }]
      )
    } finally {
      setIsLoading(false)
    }
  }


  const onSeedInputChange = (text: string) => {
    setSeedInput(text)
    if (inputError) {
      setInputError("")
    }
  }

  // Рендер первого шага
  const renderInfoStep = () => {
    return (
      <View style={styles.container}>
        <ScrollView ref={scrollRef} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <Text style={styles.tagline}>PINGVI WALLET</Text>
            <Text style={styles.title}>Restore Wallet</Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Step 1 of 2</Text>
            </View>
          </View>

          <View style={styles.featureRow}>
            <View style={styles.featureIconWrap}>
              <Ionicons name="key" size={20} color="#4ecdc4" />
            </View>
            <Text style={styles.featureText}>Enter your seed phrase to recover your keys</Text>
          </View>

          <View style={styles.featureRow}>
            <View style={styles.featureIconWrap}>
              <Ionicons name="shield-checkmark" size={20} color="#4ecdc4" />
            </View>
            <Text style={styles.featureText}>Your keys never leave your device</Text>
          </View>

          <View style={styles.featureRow}>
            <View style={styles.featureIconWrap}>
              <Ionicons name="alert-circle" size={20} color="#ff6b35" />
            </View>
            <Text style={styles.featureText}>
              Never share your seed phrase with anyone. PingVi team will never ask for it
            </Text>
          </View>

          <Pressable
            style={({ pressed }) => [styles.primaryButton, pressed && styles.buttonPressed]}
            onPress={() => setCurrentStep(RestoreStep.ENTER_SEED)}
          >
            <Text style={styles.primaryButtonText}>Continue</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.secondaryButton, pressed && styles.buttonPressed]}
            onPress={goToWallet}
          >
            <Text style={styles.secondaryButtonText}>Back to Wallet</Text>
          </Pressable>
        </ScrollView>
      </View>
    )
  }

  // Рендер второго шага
  const renderEnterSeedStep = () => {
    return (
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <Text style={styles.tagline}>RECOVERY</Text>
            <Text style={styles.title}>Seed Phrase</Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Step 2 of 2</Text>
            </View>
          </View>

          <View style={styles.inputBox}>
            <TextInput
              style={styles.input}
              placeholder="Enter your seed phrase, words separated by spaces"
              placeholderTextColor="#8b8f9c"
              value={seedInput}
              onChangeText={onSeedInputChange}
              multiline
              autoCapitalize="none"
              autoCorrect={false}
              spellCheck={false}
            />
            <View style={styles.inputFooter}>
              <Text style={styles.wordCount}>
                {wordCount} {wordCount === 1 ? "word" : "words"}
              </Text>
              <Pressable onPress={pasteFromClipboard} hitSlop={8}>
                <View style={styles.pasteButton}>
                  <Ionicons name="clipboard" size={14} color="#4ecdc4" />
                  <Text style={styles.pasteButtonText}>Paste</Text>
                </View>
              </Pressable>
            </View>
          </View>

          {inputError ? (
            <Text style={styles.errorText}>{inputError}</Text>
          ) : (
            <Text style={styles.hint}>
              Supported phrase lengths: {VALID_SEED_LENGTHS.join(", ")} words. Restore is case-insensitive.
            </Text>
          )}

          <Pressable
            style={({ pressed }) => [
              styles.primaryButton,
              !seedInput.trim() && styles.buttonDisabled,
              pressed && styles.buttonPressed
            ]}
            onPress={restoreWallet}
            disabled={isLoading || !seedInput.trim()}
          >
            <Text style={styles.primaryButtonText}>
              {isLoading ? "Restoring..." : "Restore Wallet"}
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    )
  }

  // Рендер третьего шага
  const renderRestoredStep = () => {
    return (
      <View style={styles.container}>
        <ScrollView ref={scrollRef} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <Text style={styles.tagline}>ALL SET</Text>
          </View>

          <View style={styles.successCard}>
            <View style={styles.successIcon}>
              <Ionicons name="checkmark-circle" size={72} color="#4ecdc4" />
            </View>
            <Text style={styles.successTitle}>Wallet Restored</Text>
            <Text style={styles.successText}>
              Your keys have been recovered and saved on this device.
            </Text>
          </View>

          {walletKeys && (
            <View>
              <Text style={styles.addressLabel}>YOUR ADDRESSES</Text>
              {([
                { name: "EVM (Ethereum / BNB)", keys: walletKeys.evm },
                { name: "Solana", keys: walletKeys.sol },
                { name: "Bitcoin", keys: walletKeys.btc },
              ] as { name: string; keys: WalletKeys }[]).map(({ name, keys }) => (
                <View key={name} style={styles.card}>
                  <Text style={styles.networkName}>{name}</Text>
                  <Text style={styles.addressLabel}>ADDRESS</Text>
                  <Text style={styles.addressValue}>
                    {keys.address.slice(0, 12)}...{keys.address.slice(-10)}
                  </Text>
                  <Text style={styles.publicKeyLabel}>PUBLIC KEY</Text>
                  <Text style={styles.addressValue}>
                    {keys.publicKey.slice(0, 16)}...{keys.publicKey.slice(-12)}
                  </Text>
                </View>
              ))}
            </View>
          )}

          <Pressable
            style={({ pressed }) => [styles.primaryButton, pressed && styles.buttonPressed]}
            onPress={goToWallet}
          >
            <Text style={styles.primaryButtonText}>Go to Wallet</Text>
          </Pressable>
        </ScrollView>
      </View>
    )
  }

  const renderStep = () => {
    switch(currentStep) {
      case RestoreStep.INFO:
        return renderInfoStep()
      case RestoreStep.ENTER_SEED:
        return renderEnterSeedStep()
      case RestoreStep.RESTORED:
        return renderRestoredStep()
      default:
        return renderInfoStep()
    }
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.wrapper} edges={["top", "bottom"]}>
        <View style={styles.container}>
          {renderStep()}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  )
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: '#0a0c10'
  },
  container: {
    flex: 1,
    backgroundColor: '#0a0c10'
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 40
  },
  header: {
    alignItems: 'center',
    marginBottom: 40
  },
  tagline: {
    fontFamily: 'MyCustomFont',
    fontSize: 12,
    color: '#4ecdc4',
    letterSpacing: 3,
    fontWeight: '600',
    marginBottom: 14
  },
  title: {
    fontFamily: 'MyCustomFont',
    fontSize: 30,
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 16,
    fontWeight: '700'
  },
  badge: {
    backgroundColor: 'rgba(78, 205, 196, 0.15)',
    borderWidth: 1,
    borderColor: '#4ecdc4',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20
  },
  badgeText: {
    fontFamily: 'MyCustomFont',
    color: '#4ecdc4',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 18
  },
  featureIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(78, 205, 196, 0.12)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  featureText: {
    fontFamily: 'MyCustomFont',
    flex: 1,
    fontSize: 15,
    color: '#ffffff',
    lineHeight: 22
  },
  inputBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(78, 205, 196, 0.4)',
    padding: 16,
    marginBottom: 16
  },
  input: {
    fontFamily: 'MyCustomFont',
    fontSize: 16,
    color: '#ffffff',
    lineHeight: 26,
    minHeight: 100,
    textAlignVertical: 'top'
  },
  inputFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10
  },
  wordCount: {
    fontFamily: 'MyCustomFont',
    fontSize: 12,
    color: '#8b8f9c',
    letterSpacing: 1
  },
  pasteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(78, 205, 196, 0.12)',
    borderWidth: 1,
    borderColor: '#4ecdc4',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 6
  },
  pasteButtonText: {
    fontFamily: 'MyCustomFont',
    fontSize: 12,
    color: '#4ecdc4',
    fontWeight: '600',
    letterSpacing: 1
  },
  errorText: {
    fontFamily: 'MyCustomFont',
    fontSize: 13,
    color: '#ff6b35',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24
  },
  hint: {
    fontFamily: 'MyCustomFont',
    fontSize: 13,
    color: '#8b8f9c',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 28
  },
  card: {
    backgroundColor: '#1a1c20',
    padding: 18,
    borderRadius: 24,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(78, 205, 196, 0.25)'
  },
  addressLabel: {
    fontFamily: 'MyCustomFont',
    fontSize: 12,
    color: '#8b8f9c',
    letterSpacing: 1,
    marginBottom: 6,
    textAlign: 'center'
  },
  addressValue: {
    fontFamily: 'MyCustomFont',
    fontSize: 14,
    color: '#4ecdc4',
    textAlign: 'center',
    lineHeight: 20
  },
  networkName: {
    fontFamily: 'MyCustomFont',
    fontSize: 15,
    color: '#ffffff',
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 12
  },
  publicKeyLabel: {
    fontFamily: 'MyCustomFont',
    fontSize: 12,
    color: '#8b8f9c',
    letterSpacing: 1,
    marginBottom: 6,
    marginTop: 14,
    textAlign: 'center'
  },
  primaryButton: {
    backgroundColor: '#ff6b35',
    paddingVertical: 18,
    paddingHorizontal: 32,
    borderRadius: 60,
    alignItems: 'center',
    width: '100%',
    shadowColor: '#ff6b35',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 10,
    borderWidth: 1,
    borderColor: '#ff9f7c',
    marginBottom: 14
  },
  primaryButtonText: {
    fontFamily: 'MyCustomFont',
    fontSize: 16,
    color: '#ffffff',
    fontWeight: 'bold',
    letterSpacing: 1.5
  },
  secondaryButton: {
    backgroundColor: 'rgba(78, 205, 196, 0.15)',
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 60,
    alignItems: 'center',
    width: '80%',
    alignSelf: 'center',
    borderWidth: 2,
    borderColor: '#4ecdc4'
  },
  secondaryButtonText: {
    fontFamily: 'MyCustomFont',
    fontSize: 14,
    color: '#4ecdc4',
    fontWeight: '600',
    letterSpacing: 1
  },
  buttonDisabled: {
    opacity: 0.4,
    shadowOpacity: 0.1,
    elevation: 2
  },
  buttonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.96 }],
    shadowOpacity: 0.2,
    elevation: 5
  },
  successCard: {
    backgroundColor: 'rgba(78, 205, 196, 0.12)',
    padding: 28,
    borderRadius: 24,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#4ecdc4'
  },
  successIcon: {
    marginBottom: 16
  },
  successTitle: {
    fontFamily: 'MyCustomFont',
    fontSize: 22,
    fontWeight: '700',
    color: '#4ecdc4',
    marginBottom: 10,
    textAlign: 'center'
  },
  successText: {
    fontFamily: 'MyCustomFont',
    fontSize: 15,
    color: '#aaaaaa',
    textAlign: 'center',
    lineHeight: 22
  }
})

export default RestoreWallet
