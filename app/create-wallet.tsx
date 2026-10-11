import { Ionicons } from "@expo/vector-icons"
import { linkTo } from "expo-router/build/global-state/routing"
import { useEffect, useRef, useState } from "react"
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context"
import SystemNavigationBar from "react-native-system-navigation-bar"
import { generateSeedPhrase } from "../utils/seed/generateSeedPhrase"
import { generateWalletBtcKeys, generateWalletEvmBnbKeys, generateWalletSolKeys, WalletKeys } from "../utils/seed/generateWalletKeys"
import { saveWalletToKeychain } from "../utils/seed/walletStorage"

enum WalletStep {
  INFO = 1,
  SEED_PHRASE = 2,
  CREATE_WALLET = 3
}

function CreateWallet() {
  const [currentStep, setCurrentStep] = useState<WalletStep>(WalletStep.INFO)
  const [mnemonic, setMnemonic] = useState<string>("")
  const [walletKeys, setWalletKeys] = useState<WalletKeys | null>(null)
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

  const generateSeed = async () => {
    try {
      setIsLoading(true)
      console.log("Generating seed phrase...")
      const seed = await generateSeedPhrase()
      console.log("Seed phrase generated successfully")
      setMnemonic(seed)
      setCurrentStep(WalletStep.SEED_PHRASE)
    } catch (error) {
      console.error("Error in generateSeed:", error)
      Alert.alert(
        "Error", 
        "Failed to generate seed phrase. Please try again.",
        [{ text: "OK" }]
      )
    } finally {
      setIsLoading(false)
    }
  }

  const createWallet = async () => {
    try {
      setIsLoading(true)
      console.log("Creating wallet from mnemonic...")
      
      const btcKeys = generateWalletBtcKeys(mnemonic)
      const envKeys = generateWalletEvmBnbKeys(mnemonic)
      const solKeys = generateWalletSolKeys(mnemonic)
      setWalletKeys(keys)
      
      const saved = await saveWalletToKeychain(
        keys.privateKey,
        keys.mnemonic,
        keys.address,
        keys.publicKey
      )
      
      if (!saved) {
        throw new Error("Failed to save wallet to Keychain")
      }
      
      console.log("Wallet created successfully:", keys.address)
      setCurrentStep(WalletStep.CREATE_WALLET)
    } catch (error) {
      console.error("Error in createWallet:", error)
      Alert.alert(
        "Error", 
        "Failed to create wallet. Please try again.",
        [{ text: "OK" }]
      )
    } finally {
      setIsLoading(false)
    }
  }

  const goToWallet = () => {
    linkTo('/wallet')
  }

  // Рендер первого шага
  const renderInfoStep = () => {
    return (
      <View style={styles.container}>
        <ScrollView ref={scrollRef} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <Text style={styles.tagline}>PINGVI WALLET</Text>
            <Text style={styles.title}>Create Wallet</Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Step 1 of 3</Text>
            </View>
          </View>

          <View style={styles.featureRow}>
            <View style={styles.featureIconWrap}>
              <Ionicons name="key" size={20} color="#4ecdc4" />
            </View>
            <Text style={styles.featureText}>You fully own and control your funds</Text>
          </View>

          <View style={styles.featureRow}>
            <View style={styles.featureIconWrap}>
              <Ionicons name="shield-checkmark" size={20} color="#4ecdc4" />
            </View>
            <Text style={styles.featureText}>Your keys never leave your device</Text>
          </View>

          <View style={styles.featureRow}>
            <View style={styles.featureIconWrap}>
              <Ionicons name="cloud-offline" size={20} color="#4ecdc4" />
            </View>
            <Text style={styles.featureText}>No third parties have access to your money</Text>
          </View>

          <Pressable
            style={({ pressed }) => [styles.primaryButton, pressed && styles.buttonPressed]}
            onPress={generateSeed}
            disabled={isLoading}
          >
            <Text style={styles.primaryButtonText}>
              {isLoading ? "Generating..." : "Continue"}
            </Text>
          </Pressable>
        </ScrollView>
      </View>
    )
  }

  // Рендер второго шага
  const renderSeedPhraseStep = () => {
    return (
      <View style={styles.container}>
        <ScrollView ref={scrollRef} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <Text style={styles.tagline}>BACKUP</Text>
            <Text style={styles.title}>Recovery Phrase</Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Step 2 of 3</Text>
            </View>
          </View>

          <View style={styles.seedBox}>
            <Text style={styles.seedText}>{mnemonic}</Text>
          </View>

          <Text style={styles.hint}>
            Write these words down and keep them offline. This is the only way to restore your wallet.
          </Text>

          <Pressable
            style={({ pressed }) => [styles.primaryButton, pressed && styles.buttonPressed]}
            onPress={createWallet}
            disabled={isLoading}
          >
            <Text style={styles.primaryButtonText}>
              {isLoading ? "Creating Wallet..." : "I've Saved It"}
            </Text>
          </Pressable>
        </ScrollView>
      </View>
    )
  }

  // Рендер третьего шага
  const renderCreateWalletStep = () => {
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
            <Text style={styles.successTitle}>Wallet Created</Text>
            <Text style={styles.successText}>
              Welcome to true ownership. Your wallet is ready to use.
            </Text>
          </View>

          {walletKeys && (
            <View style={styles.card}>
              <Text style={styles.addressLabel}>YOUR ADDRESS</Text>
              <Text style={styles.addressValue}>
                {walletKeys.address.slice(0, 10)}...{walletKeys.address.slice(-8)}
              </Text>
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
      case WalletStep.INFO:
        return renderInfoStep()
      case WalletStep.SEED_PHRASE:
        return renderSeedPhraseStep()
      case WalletStep.CREATE_WALLET:
        return renderCreateWalletStep()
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
    textAlign: 'center',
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
  card: {
    backgroundColor: '#1a1c20',
    padding: 18,
    borderRadius: 24,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(78, 205, 196, 0.25)'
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
  seedBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(78, 205, 196, 0.4)',
    marginBottom: 20
  },
  seedText: {
    fontFamily: 'MyCustomFont',
    fontSize: 18,
    color: '#ffffff',
    textAlign: 'center',
    lineHeight: 30
  },
  hint: {
    fontFamily: 'MyCustomFont',
    fontSize: 13,
    color: '#8b8f9c',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 28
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
    borderColor: '#ff9f7c'
  },
  primaryButtonText: {
    fontFamily: 'MyCustomFont',
    fontSize: 16,
    color: '#ffffff',
    fontWeight: 'bold',
    letterSpacing: 1.5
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

export default CreateWallet
