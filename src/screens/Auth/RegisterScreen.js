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
import {
  validateRegisterForm,
  validatePasswordMatch,
} from '../../utils/validators';

const colors = {
  white: '#FFFFFF',
  rosePastel: '#E06E6E',
  roseFonce: '#B33A3A',
  grisClair: '#E5E5E5',
  grisMoyen: '#777777',
  grisFonce: '#222222',
  rouge: '#D32F2F',
  vert: '#388E3C',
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
            <Text style={styles.title}>Créer un compte</Text>
            <Text style={styles.subtitle}>
              Rejoignez BeautyBooking pour réserver vos services beauté
            </Text>
          </View>

          {/* Formulaire */}
          <View style={styles.form}>
            {/* Champ Nom complet */}
            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Nom complet *</Text>
              <TextInput
                style={[styles.input, formErrors.name && styles.inputError]}
                placeholder="Jean Dupont"
                placeholderTextColor={colors.grisMoyen}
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
                placeholder="+33 6 12 34 56 78"
                placeholderTextColor={colors.grisMoyen}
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
                placeholderTextColor={colors.grisMoyen}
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

            {/* Champ Confirmer mot de passe */}
            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Confirmer le mot de passe *</Text>
              <View style={[styles.passwordInputWrapper, formErrors.confirmPassword && styles.passwordInputWrapperError]}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder="••••••••"
                  placeholderTextColor={colors.grisMoyen}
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
  inputWithIcon: {
    flex: 1,
    fontSize: 16,
    color: colors.grisFonce,
    paddingHorizontal: 16,
  },
  eyeIcon: {
    fontSize: 20,
    paddingHorizontal: 12,
  },
  errorText: {
    fontSize: 12,
    color: colors.rouge,
    marginTop: 6,
    fontWeight: '500',
  },
  button: {
    width: '100%',
    height: 56,
    backgroundColor: colors.rosePastel,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 32,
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

export default RegisterScreen;
