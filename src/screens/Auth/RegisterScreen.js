import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../store/authStore';
import { useDeviceRegistration } from '../../hooks/useDeviceRegistration';
import {
  validateRegisterForm,
  validatePasswordMatch,
} from '../../utils/validators';

const colors = {
  // Primary - Doré Barberia
  primary: '#c39c56',
  primaryLight: '#d4b875',
  primaryDark: '#b8893d',

  // Secondary
  secondary: '#f59e0b',
  secondaryLight: '#fbbf24',
  secondaryDark: '#d97706',

  // Background & Surface - Dark theme
  background: '#0B0B0F',
  surface: '#1C1C1E',
  surfaceLight: '#2C2C2E',
  surfaceElevated: '#3C3C3E',
  card: '#1E293B',

  // Text Colors
  white: '#FFFFFF',
  text: '#F1F5F9',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  textDisabled: '#475569',

  // Neutral/Gray
  black: '#000000',
  gray50: '#f9fafb',
  gray100: '#f3f4f6',
  gray200: '#e5e7eb',
  gray300: '#d1d5db',
  gray400: '#9ca3af',
  gray500: '#6b7280',
  gray600: '#4b5563',
  gray700: '#374151',
  gray800: '#1f2937',
  gray900: '#111827',

  // Status Colors
  success: '#10B981',
  successLight: '#d1fae5',
  successDark: '#065f46',

  error: '#EF4444',
  errorLight: '#fee2e2',
  errorDark: '#7f1d1d',

  warning: '#F59E0B',
  warningLight: '#fef3c7',
  warningDark: '#92400e',

  info: '#3B82F6',
  infoLight: '#dbeafe',
  infoDark: '#1e3a8a',

  // Border & Divider
  border: '#2C2C2E',
  borderLight: '#3C3C3E',
  divider: '#2C2C2E',

  // Transparent
  transparent: 'rgba(0, 0, 0, 0)',
  overlay: 'rgba(0, 0, 0, 0.7)',
  shadow: 'rgba(0, 0, 0, 0.25)',

  // Gradient
  gradientStart: '#c39c56',
  gradientEnd: '#f59e0b',
};

const RegisterScreen = ({ navigation }) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [formErrors, setFormErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const scrollViewRef = useRef(null);
  const { register, loading } = useAuthStore();
  const { registerDevice } = useDeviceRegistration();

  const handleRegister = async () => {
    console.log('[RegisterScreen] 🚀 handleRegister appelé');
    
    try {
      // Réinitialiser les erreurs
      setFormErrors({});
      setGeneralError('');

      // Log les données du formulaire
      console.log('[RegisterScreen] 📝 Données du formulaire:', {
        fullName,
        email,
        phoneNumber,
        password: password ? '***' : '',
        confirmPassword: confirmPassword ? '***' : '',
      });

      // Validation côté client
      console.log('[RegisterScreen] 🔍 Appel validateRegisterForm...');
      const validationErrors = validateRegisterForm({
        name: fullName,
        phone: phoneNumber,
        email,
        password,
        confirmPassword,
      });

      console.log('[RegisterScreen] 🔍 Résultat validateRegisterForm:', validationErrors);

      if (validationErrors) {
        console.log('[RegisterScreen] ❌ Erreurs de validation détaillées:', {
          errorsObject: validationErrors,
          errorsKeys: Object.keys(validationErrors),
          errorsMessages: Object.entries(validationErrors).map(([key, value]) => `${key}: ${value}`),
        });
        setFormErrors(validationErrors);
        // Scroll vers le haut pour voir les erreurs
        scrollViewRef.current?.scrollTo({ y: 0, animated: true });
        return;
      }

      console.log('[RegisterScreen] ✅ Validation réussie, appel API...');

      // Appel API pour l'inscription
      const result = await register({
        name: fullName,
        phone: phoneNumber,
        email: email.trim().length > 0 ? email : undefined,
        password,
      });

      console.log('[RegisterScreen] 📤 Réponse API:', result);

      if (result.success) {
        // Succès - Enregistrer le device en arrière-plan
        console.log('[RegisterScreen] ✅ Inscription réussie, enregistrement du device...');
        await registerDevice({ silent: true });

        // Navigation vers l'écran suivant
        console.log('[RegisterScreen] 🚀 Navigation vers Home');
        navigation.replace('Home'); // À adapter selon votre flow de navigation
      } else {
        // Erreur backend
        console.log('[RegisterScreen] ❌ Erreur inscription:', result);
        if (result.errors && Object.keys(result.errors).length > 0) {
          setFormErrors(result.errors);
        } else {
          setGeneralError(
            result.errors?.general || 'Une erreur est survenue. Veuillez réessayer.'
          );
        }
        scrollViewRef.current?.scrollTo({ y: 0, animated: true });
      }
    } catch (exception) {
      console.error('[RegisterScreen] 💥 Exception non capturée:', {
        message: exception.message,
        stack: exception.stack,
      });
      setGeneralError('Une erreur inattendue est survenue: ' + exception.message);
    }
  };

  const handleLoginLink = () => {
    navigation.navigate('Login');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          ref={scrollViewRef}
          style={styles.scrollView}
          contentContainerStyle={styles.contentContainer}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.container}>
          {/* Message d'erreur générale */}
          {generalError ? (
            <View style={styles.errorAlert}>
              <Text style={styles.errorAlertText}>{generalError}</Text>
            </View>
          ) : null}

          {/* Titre */}
          <View style={styles.header}>
            <Text style={styles.title}>Créer un compte</Text>
            <Text style={styles.subtitle}>
              Rejoignez coifly pour réserver vos services beauté
            </Text>
          </View>

          {/* Formulaire */}
          <View style={styles.form}>
            {/* Champ Nom complet */}
            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Nom complet *</Text>
              <TextInput
                style={[styles.input, formErrors.name && styles.inputError]}
                placeholder="Votre nom complet"
                placeholderTextColor={colors.textMuted}
                value={fullName}
                onChangeText={setFullName}
                editable={!loading}
                maxLength={100}
              />
              {formErrors.name ? (
                <Text style={styles.errorText}>{formErrors.name}</Text>
              ) : null}
            </View>

            {/* Champ Téléphone */}
            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Téléphone *</Text>
              <TextInput
                style={[styles.input, formErrors.phone && styles.inputError]}
                placeholder="06 12 34 56 78"
                placeholderTextColor={colors.textMuted}
                keyboardType="phone-pad"
                value={phoneNumber}
                onChangeText={setPhoneNumber}
                editable={!loading}
              />
              {formErrors.phone ? (
                <Text style={styles.errorText}>{formErrors.phone}</Text>
              ) : null}
            </View>

            {/* Champ Email (optionnel) */}
            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Email (optionnel)</Text>
              <TextInput
                style={[styles.input, formErrors.email && styles.inputError]}
                placeholder="votre@email.com"
                placeholderTextColor={colors.textMuted}
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
                editable={!loading}
                maxLength={100}
              />
              {formErrors.email ? (
                <Text style={styles.errorText}>{formErrors.email}</Text>
              ) : null}
            </View>

            {/* Champ Mot de passe */}
            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Mot de passe *</Text>
              <View style={[styles.passwordInputWrapper, formErrors.password && styles.passwordInputWrapperError]}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder="••••••••"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={setPassword}
                  editable={!loading}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  disabled={loading}
                  style={styles.showPasswordButton}
                >
                  <Text style={styles.eyeIcon}>
                    {showPassword ? '👁️' : '👁️‍🗨️'}
                  </Text>
                </TouchableOpacity>
              </View>
              {formErrors.password ? (
                <Text style={styles.errorText}>{formErrors.password}</Text>
              ) : null}
            </View>

            {/* Champ Confirmer mot de passe */}
            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Confirmer le mot de passe *</Text>
              <View style={[styles.passwordInputWrapper, formErrors.confirmPassword && styles.passwordInputWrapperError]}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder="••••••••"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry={!showConfirmPassword}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  editable={!loading}
                />
                <TouchableOpacity
                  onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                  disabled={loading}
                  style={styles.showPasswordButton}
                >
                  <Text style={styles.eyeIcon}>
                    {showConfirmPassword ? '👁️' : '👁️‍🗨️'}
                  </Text>
                </TouchableOpacity>
              </View>
              {formErrors.confirmPassword ? (
                <Text style={styles.errorText}>{formErrors.confirmPassword}</Text>
              ) : null}
            </View>

            {/* Bouton S'inscrire */}
            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled]}
              activeOpacity={0.8}
              onPress={handleRegister}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Text style={styles.buttonText}>S'inscrire</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Lien vers connexion */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Vous avez un compte ? </Text>
            <TouchableOpacity onPress={handleLoginLink} disabled={loading}>
              <Text style={styles.linkText}>Se connecter</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
    backgroundColor: colors.background,
  },
  contentContainer: {
    flexGrow: 1,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  errorAlert: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderLeftWidth: 4,
    borderLeftColor: colors.error,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 4,
    marginBottom: 16,
  },
  errorAlertText: {
    fontSize: 14,
    color: colors.error,
    fontWeight: '500',
  },
  header: {
    marginTop: 24,
    marginBottom: 40,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: colors.white,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  form: {
    flex: 1,
  },
  fieldContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  input: {
    width: '100%',
    height: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 16,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.surface,
  },
  inputError: {
    borderColor: colors.error,
    borderWidth: 1.5,
  },
  passwordInputWrapper: {
    width: '100%',
    height: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  passwordInputWrapperError: {
    borderColor: colors.error,
    borderWidth: 1.5,
  },
  passwordInput: {
    flex: 1,
    fontSize: 16,
    color: colors.text,
  },
  showPasswordButton: {
    paddingLeft: 8,
  },
  inputWithIcon: {
    flex: 1,
    fontSize: 16,
    color: colors.text,
    paddingHorizontal: 16,
  },
  eyeIcon: {
    fontSize: 20,
    paddingHorizontal: 12,
  },
  errorText: {
    fontSize: 12,
    color: colors.error,
    marginTop: 6,
    fontWeight: '500',
  },
  button: {
    width: '100%',
    height: 56,
    backgroundColor: colors.primary,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 32,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.white,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 20,
  },
  footerText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  linkText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
});

export default RegisterScreen;
