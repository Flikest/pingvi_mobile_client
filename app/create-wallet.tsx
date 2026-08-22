import { useState } from "react"
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native"
import { generateSeedPhrase } from "../utils/seed/generateSeedPhrase"
import { generateWalletKeys, WalletKeys } from "../utils/seed/generateWalletKeys"
import { saveWalletToKeychain } from "../utils/seed/walletStorage"

enum WalletStep {
  INFO = 1,
  SEED_PHRASE = 2,
  CREATE_WALLET = 3
}

function CreateWallet({ navigation }: any) {
  const [currentStep, setCurrentStep] = useState<WalletStep>(WalletStep.INFO)
  const [mnemonic, setMnemonic] = useState<string>("")
  const [walletKeys, setWalletKeys] = useState<WalletKeys | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(false)

  // Шаг 1: Генерация только сид-фразы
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

  // Шаг 2: Создание кошелька из сид-фразы
  const createWallet = async () => {
    try {
      setIsLoading(true)
      console.log("Creating wallet from mnemonic...")
      
      // Генерируем ключи из сид-фразы
      const keys = generateWalletKeys(mnemonic)
      setWalletKeys(keys)
      
      // Сохраняем в Keychain
      const saved = await saveWalletToKeychain(
        keys.privateKey,
        keys.mnemonic,
        keys.address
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
    navigation.navigate('Wallet')
  }

  // Рендер первого шага
  const renderInfoStep = () => {
    return (
      <View style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.header}>
            <Text style={styles.title}>Non-Custodial Wallet</Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Step 1 of 3</Text>
            </View>
          </View>

          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>What is a Non-Custodial Wallet?</Text>
            <Text style={styles.infoText}>
              A non-custodial wallet gives you full control and ownership of your 
              digital assets. Unlike custodial wallets (like exchanges), only YOU 
              have access to your private keys and funds.
            </Text>
          </View>

          <View style={styles.warningCard}>
            <Text style={styles.warningTitle}>⚠️ Important Security Notice</Text>
            <Text style={styles.warningText}>
              • You are solely responsible for the security of your assets{'\n'}
              • We do NOT store or have access to your private keys{'\n'}
              • If you lose your seed phrase, your funds are irrecoverable{'\n'}
              • Never share your private keys or seed phrase with anyone{'\n'}
              • Always use secure networks when accessing your wallet
            </Text>
          </View>

          <View style={styles.responsibilityCard}>
            <Text style={styles.responsibilityTitle}>Your Responsibilities:</Text>
            <Text style={styles.responsibilityText}>
              1. Keep your seed phrase safe and private{'\n'}
              2. Backup your wallet regularly{'\n'}
              3. Use strong passwords and 2FA{'\n'}
              4. Be cautious of phishing attempts{'\n'}
              5. Update your security practices regularly
            </Text>
          </View>

          <TouchableOpacity 
            style={styles.nextButton} 
            onPress={generateSeed}
            disabled={isLoading}
          >
            <Text style={styles.buttonText}>
              {isLoading ? "Generating..." : "Continue →"}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    )
  }

  // Рендер второго шага
  const renderSeedPhraseStep = () => {
    return (
      <View style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.header}>
            <Text style={styles.title}>Backup Your Wallet</Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Step 2 of 3</Text>
            </View>
          </View>

          <View style={styles.seedContainer}>
            <Text style={styles.seedTitle}>Your Recovery Phrase</Text>
            <View style={styles.seedBox}>
              <Text style={styles.seedText}>{mnemonic}</Text>
            </View>
          </View>

          <View style={styles.securityCard}>
            <Text style={styles.securityTitle}>🔐 Store Your Keys Securely</Text>
            <Text style={styles.securityText}>
              Write down your recovery phrase and store it in a safe place. 
              Recommended methods:
            </Text>
            <View style={styles.securityMethods}>
              <Text style={styles.methodText}>📝 • Write on paper</Text>
              <Text style={styles.methodText}>📓 • Store in a notebook</Text>
              <Text style={styles.methodText}>🔒 • Use a hardware wallet</Text>
              <Text style={styles.methodText}>🏦 • Keep in a safe deposit box</Text>
            </View>
          </View>

          <View style={styles.warningCard}>
            <Text style={styles.warningTitle}>⚠️ Never Share Your Seed Phrase</Text>
            <Text style={styles.warningText}>
              • Never take screenshots or photos{'\n'}
              • Dont store it digitally (Google Drive, iCloud, etc.){'\n'}
              • Keep multiple physical copies in different locations{'\n'}
              • If someone gets your seed phrase, they have your funds
            </Text>
          </View>

          <View style={styles.confirmationBox}>
            <Text style={styles.confirmationText}>
              ✓ I have written down my recovery phrase
            </Text>
            <TouchableOpacity 
              style={styles.nextButton} 
              onPress={createWallet}
              disabled={isLoading}
            >
              <Text style={styles.buttonText}>
                {isLoading ? "Creating Wallet..." : "Confirm & Create Wallet →"}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    )
  }

  // Рендер третьего шага
  const renderCreateWalletStep = () => {
    return (
      <View style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.header}>
            <Text style={styles.title}>Wallet Created!</Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Step 3 of 3</Text>
            </View>
          </View>

          <View style={styles.successCard}>
            <Text style={styles.successIcon}>✅</Text>
            <Text style={styles.successTitle}>Wallet Successfully Created</Text>
            <Text style={styles.successText}>
              Your non-custodial wallet is now ready to use. 
              You have full control over your assets.
            </Text>
          </View>

          <View style={styles.walletInfoCard}>
            <Text style={styles.walletInfoTitle}>Wallet Details:</Text>
            <View style={styles.walletDetail}>
              <Text style={styles.detailLabel}>Address:</Text>
              <Text style={styles.detailValue}>
                {walletKeys?.address.slice(0, 6)}...{walletKeys?.address.slice(-4)}
              </Text>
            </View>
            <View style={styles.walletDetail}>
              <Text style={styles.detailLabel}>Network:</Text>
              <Text style={styles.detailValue}>Ethereum</Text>
            </View>
          </View>

          <View style={styles.securityReminder}>
            <Text style={styles.securityReminderTitle}>Security Reminder:</Text>
            <Text style={styles.securityReminderText}>
              • Keep your seed phrase and private key safe{'\n'}
              • Never share your private keys with anyone{'\n'}
              • Always verify transaction details before signing
            </Text>
          </View>

          <TouchableOpacity 
            style={styles.goToWalletButton} 
            onPress={goToWallet}
          >
            <Text style={styles.buttonText}>Go to Wallet →</Text>
          </TouchableOpacity>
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
    <View style={styles.wrapper}>
      {renderStep()}
    </View>
  )
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: '#ffffff'
  },
  container: {
    flex: 1,
    backgroundColor: '#f5f7fa'
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1a1a2e'
  },
  badge: {
    backgroundColor: '#4a90e2',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600'
  },
  infoCard: {
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a2e',
    marginBottom: 8
  },
  infoText: {
    fontSize: 16,
    color: '#4a4a6a',
    lineHeight: 24
  },
  warningCard: {
    backgroundColor: '#fef3c7',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#f59e0b'
  },
  warningTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#92400e',
    marginBottom: 8
  },
  warningText: {
    fontSize: 14,
    color: '#78350f',
    lineHeight: 22
  },
  responsibilityCard: {
    backgroundColor: '#e0e7ff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20
  },
  responsibilityTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#3730a3',
    marginBottom: 8
  },
  responsibilityText: {
    fontSize: 14,
    color: '#312e81',
    lineHeight: 22
  },
  nextButton: {
    backgroundColor: '#4a90e2',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center'
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600'
  },
  seedContainer: {
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3
  },
  seedTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a2e',
    marginBottom: 12,
    textAlign: 'center'
  },
  seedBox: {
    backgroundColor: '#f0f2f5',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0'
  },
  seedText: {
    fontSize: 16,
    color: '#1a1a2e',
    textAlign: 'center',
    lineHeight: 28
  },
  securityCard: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3
  },
  securityTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a2e',
    marginBottom: 8
  },
  securityText: {
    fontSize: 14,
    color: '#4a4a6a',
    marginBottom: 8
  },
  securityMethods: {
    paddingLeft: 8
  },
  methodText: {
    fontSize: 14,
    color: '#4a4a6a',
    marginBottom: 4
  },
  confirmationBox: {
    backgroundColor: '#d1fae5',
    padding: 16,
    borderRadius: 12,
    marginTop: 8
  },
  confirmationText: {
    fontSize: 14,
    color: '#065f46',
    marginBottom: 12,
    textAlign: 'center',
    fontWeight: '500'
  },
  successCard: {
    backgroundColor: '#d1fae5',
    padding: 24,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20
  },
  successIcon: {
    fontSize: 48,
    marginBottom: 12
  },
  successTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#065f46',
    marginBottom: 8
  },
  successText: {
    fontSize: 16,
    color: '#065f46',
    textAlign: 'center'
  },
  walletInfoCard: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3
  },
  walletInfoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a2e',
    marginBottom: 12
  },
  walletDetail: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8
  },
  detailLabel: {
    fontSize: 14,
    color: '#4a4a6a'
  },
  detailValue: {
    fontSize: 14,
    color: '#1a1a2e',
    fontWeight: '500'
  },
  securityReminder: {
    backgroundColor: '#fef3c7',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20
  },
  securityReminderTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#92400e',
    marginBottom: 8
  },
  securityReminderText: {
    fontSize: 14,
    color: '#78350f',
    lineHeight: 22
  },
  goToWalletButton: {
    backgroundColor: '#10b981',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center'
  }
})

export default CreateWallet
