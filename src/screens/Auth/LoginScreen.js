import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../store/authStore';
import { useDeviceRegistration } from '../../hooks/useDeviceRegistration';
import { validateLoginForm } from '../../utils/validators';

const colors = {
  white: '#FFFFFF',
  rosePastel: '#E06E6E',
  roseFonce: '#B33A3A',
  grisClair: '#E5E5E5',
  grisMoyen: '#777777',
  grisFonce: '#222222',
  rouge: '#D32F2F',
};

const LoginScreen = ({ navigation }) => {
  const [emailOrPhone, setEmailOrPhone] = useState('');
  const [password, setPassword] = useState('');
  const [formErrors, setFormErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const scrollViewRef = useRef(null);
  const { login, loading } = useAuthStore();
  const { registerDevice } = useDeviceRegistration();

  const handleLogin = async () => {
    // Réinitialiser les erreurs
    setFormErrors({});
    setGeneralError('');

    // Validation côté client
    const validationErrors = validateLoginForm({
      email_or_phone: emailOrPhone,
      password,
    });

    if (validationErrors) {
      setFormErrors(validationErrors);
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
      return;
    }

    // Appel API pour la connexion
    const result = await login(emailOrPhone, password);

    if (result.success) {
      // Succès - Enregistrer le device en arrière-plan
      console.log('[LoginScreen] Connexion réussie, enregistrement du device...');
      await registerDevice({ silent: true });

      // Navigation vers l'écran suivant
      // À adapter selon votre flow de navigation et rôles
      navigation.replace('Home'); // Remplacer par le bon écran
    } else {
      // Erreur backend
      if (result.errors && Object.keys(result.errors).length > 0) {
        setFormErrors(result.errors);
      } else {
        setGeneralError(
          result.errors?.general || 'Une erreur est survenue. Veuillez réessayer.'
        );
      }
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
    }
  };

  const handleRegisterLink = () => {
    navigation.navigate('Register');
  };

  const handleForgotPassword = () => {
    // TODO: Implémenter la réinitialisation du mot de passe
    alert('Fonctionnalité en cours de développement');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        ref={scrollViewRef}
        style={styles.scrollView}
        contentContainerStyle={styles.contentContainer}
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
            <Text style={styles.title}>Connexion</Text>
            <Text style={styles.subtitle}>
              Accédez à votre compte BeautyBooking
            </Text>
          </View>

          {/* Formulaire */}
          <View style={styles.form}>
            {/* Champ Email ou Téléphone */}
            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Email ou téléphone *</Text>
              <TextInput
                style={[
                  styles.input,
                  formErrors.email_or_phone && styles.inputError,
                ]}
                placeholder="Email ou téléphone"
                placeholderTextColor={colors.grisMoyen}
                keyboardType="default"
                value={emailOrPhone}
                onChangeText={setEmailOrPhone}
                editable={!loading}
                maxLength={100}
              />
              {formErrors.email_or_phone ? (
                <Text style={styles.errorText}>
                  {formErrors.email_or_phone}
                </Text>
              ) : null}
            </View>

            {/* Champ Mot de passe */}
            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Mot de passe *</Text>
              <View
                style={[
                  styles.passwordInputWrapper,
                  formErrors.password && styles.passwordInputWrapperError,
                ]}
              >
                <TextInput
                  style={styles.passwordInput}
                  placeholder="••••••••"
                  placeholderTextColor={colors.grisMoyen}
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

            {/* Lien Mot de passe oublié */}
            <TouchableOpacity
              onPress={handleForgotPassword}
              disabled={loading}
              style={styles.forgotPasswordContainer}
            >
              <Text style={styles.forgotPasswordText}>Mot de passe oublié ?</Text>
            </TouchableOpacity>

            {/* Bouton Se connecter */}
            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled]}
              activeOpacity={0.8}
              onPress={handleLogin}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Text style={styles.buttonText}>Se connecter</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Lien vers inscription */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Pas encore de compte ? </Text>
            <TouchableOpacity onPress={handleRegisterLink} disabled={loading}>
              <Text style={styles.linkText}>S'inscrire</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.white,
  },
  scrollView: {
    flex: 1,
    backgroundColor: colors.white,
  },
  contentContainer: {
    flexGrow: 1,
  },
  container: {
    flex: 1,
    backgroundColor: colors.white,
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  errorAlert: {
    backgroundColor: '#FFEBEE',
    borderLeftWidth: 4,
    borderLeftColor: colors.rouge,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 4,
    marginBottom: 16,
  },
  errorAlertText: {
    fontSize: 14,
    color: colors.rouge,
    fontWeight: '500',
  },
  header: {
    marginTop: 24,
    marginBottom: 40,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: colors.grisFonce,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: colors.grisMoyen,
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
    color: colors.grisFonce,
    marginBottom: 8,
  },
  input: {
    width: '100%',
    height: 48,
    borderWidth: 1,
    borderColor: colors.grisClair,
    borderRadius: 8,
    paddingHorizontal: 16,
    fontSize: 16,
    color: colors.grisFonce,
    backgroundColor: colors.grisClair,
  },
  inputError: {
    borderColor: colors.rouge,
    borderWidth: 1.5,
  },
  passwordInputWrapper: {
    width: '100%',
    height: 48,
    borderWidth: 1,
    borderColor: colors.grisClair,
    borderRadius: 8,
    backgroundColor: colors.grisClair,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  passwordInputWrapperError: {
    borderColor: colors.rouge,
    borderWidth: 1.5,
  },
  passwordInput: {
    flex: 1,
    fontSize: 16,
    color: colors.grisFonce,
  },
  showPasswordButton: {
    paddingLeft: 8,
  },
  eyeIcon: {
    fontSize: 20,
  },
  errorText: {
    fontSize: 12,
    color: colors.rouge,
    marginTop: 6,
    fontWeight: '500',
  },
  forgotPasswordContainer: {
    alignSelf: 'flex-end',
    marginBottom: 32,
  },
  forgotPasswordText: {
    fontSize: 14,
    color: colors.rosePastel,
    fontWeight: '600',
  },
  button: {
    width: '100%',
    height: 56,
    backgroundColor: colors.rosePastel,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.rosePastel,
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
    color: colors.grisMoyen,
  },
  linkText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.rosePastel,
  },
});

export default LoginScreen;
