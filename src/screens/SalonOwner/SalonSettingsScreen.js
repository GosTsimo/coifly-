import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Switch,
  Modal,
  Animated as RNAnimated,
  Platform,
  StatusBar,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Animatable from 'react-native-animatable';
import * as Haptics from 'expo-haptics';
import { useAuthStore } from '../../store/authStore';

// ─── COULEURS ────────────────────────────────────────────────
const COLORS = {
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

// ─── SKELETON ────────────────────────────────────────────────
const SkeletonBox = ({ width: w, height: h, borderRadius = 8, style }) => {
  const animValue = useRef(new RNAnimated.Value(0.3)).current;

  useEffect(() => {
    const loop = RNAnimated.loop(
      RNAnimated.sequence([
        RNAnimated.timing(animValue, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        RNAnimated.timing(animValue, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  return (
    <RNAnimated.View
      style={[
        {
          width: w,
          height: h,
          borderRadius,
          backgroundColor: COLORS.border,
          opacity: animValue,
        },
        style,
      ]}
    />
  );
};

const SkeletonSection = () => (
  <View style={styles.skeletonSection}>
    <SkeletonBox width={120} height={12} borderRadius={4} style={{ marginBottom: 12 }} />
    <View style={styles.skeletonCard}>
      {[1, 2, 3].map((i) => (
        <View key={i} style={styles.skeletonRow}>
          <SkeletonBox width={36} height={36} borderRadius={18} />
          <SkeletonBox width={160} height={14} borderRadius={4} style={{ marginLeft: 14 }} />
          <View style={{ flex: 1 }} />
          <SkeletonBox width={44} height={24} borderRadius={12} />
        </View>
      ))}
    </View>
  </View>
);

// ─── TOAST ───────────────────────────────────────────────────
const Toast = ({ visible, message, type = 'success' }) => {
  if (!visible) return null;

  const bgColor =
    type === 'success' ? COLORS.success : type === 'error' ? COLORS.error : COLORS.warning;
  const icon =
    type === 'success' ? 'check-circle' : type === 'error' ? 'alert-circle' : 'info';

  return (
    <Animatable.View
      animation="fadeInDown"
      duration={300}
      style={[styles.toast, { backgroundColor: bgColor }]}
    >
      <Feather name={icon} size={18} color={COLORS.white} />
      <Text style={styles.toastText}>{message}</Text>
    </Animatable.View>
  );
};

// ═══════════════════════════════════════════════════════════════
// COMPOSANT PRINCIPAL
// ═══════════════════════════════════════════════════════════════
export default function SalonSettingsScreen({ navigation }) {
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState({ visible: false, message: '', type: 'success' });
  const [logoutModalVisible, setLogoutModalVisible] = useState(false);

  // ─── Notification toggles ────────────────────────────────
  const [notifSettings, setNotifSettings] = useState({
    booking_notifications: true,
    cancel_notifications: true,
    review_notifications: true,
    email_notifications: false,
  });

  // ─── Chargement initial ──────────────────────────────────
  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 800);
    return () => clearTimeout(timer);
  }, []);

  // ─── Toast ───────────────────────────────────────────────
  const showToast = useCallback((message, type = 'success') => {
    setToast({ visible: true, message, type });
    setTimeout(() => setToast({ visible: false, message: '', type: 'success' }), 2200);
  }, []);

  // ─── Toggle handler ──────────────────────────────────────
  const handleToggle = useCallback(
    (key) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setNotifSettings((prev) => {
        const updated = { ...prev, [key]: !prev[key] };
        return updated;
      });
      showToast('Préférence sauvegardée');
    },
    [showToast]
  );

  // ─── Menu item tap ──────────────────────────────────────
  const handleMenuTap = useCallback(
    (action) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      switch (action) {
        // Compte salon
        case 'salon_details':
          navigation.navigate('SalonDetails');
          break;
        case 'salon_services':
          navigation.navigate('SalonServices');
          break;
        case 'salon_hours':
          navigation.navigate('SalonHours');
          break;
        // Sécurité
        case 'change_password':
          Alert.alert('Mot de passe', 'Un email de réinitialisation sera envoyé à votre adresse.');
          break;
        case 'biometric':
          Alert.alert('Biométrie', 'Cette fonctionnalité sera disponible prochainement.');
          break;
        case 'devices':
          Alert.alert('Appareils', '1 appareil connecté (cet appareil).');
          break;
        // Préférences
        case 'language':
          Alert.alert('Langue', 'Français est la seule langue disponible pour le moment.');
          break;
        case 'currency':
          Alert.alert('Devise', 'MAD (Dirham marocain) est la devise par défaut.');
          break;
        // Support
        case 'help_center':
          Alert.alert('Aide', 'Le centre d\'aide sera disponible prochainement.');
          break;
        case 'contact_support':
          Alert.alert('Support', 'Envoyez un email à support@coifly.ma');
          break;
        case 'faq':
          Alert.alert('FAQ', 'La FAQ sera disponible prochainement.');
          break;
        // Légal
        case 'terms':
          Alert.alert('Conditions', 'Conditions générales d\'utilisation coifly.');
          break;
        case 'privacy':
          Alert.alert('Confidentialité', 'Politique de confidentialité coifly.');
          break;
        default:
          break;
      }
    },
    [navigation]
  );

  // ─── Logout ──────────────────────────────────────────────
  const handleLogout = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    setLogoutModalVisible(true);
  }, []);

  const confirmLogout = useCallback(async () => {
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setLogoutModalVisible(false);
      // Appel logout du store
      const { logout } = useAuthStore.getState();
      await logout();
      // Navigation vers Welcome / Auth
      setTimeout(() => {
        navigation.reset({ index: 0, routes: [{ name: 'Welcome' }] });
      }, 500);
    } catch (error) {
      console.error('❌ [SalonSettingsScreen] Erreur logout:', error);
      Alert.alert('Erreur', 'Une erreur est survenue. Veuillez réessayer.');
    }
  }, [navigation]);

  // ═════════════════════════════════════════════════════════
  // RENDER HELPERS
  // ═════════════════════════════════════════════════════════

  // ── Section Header ───────────────────────────────────────
  const SectionHeader = ({ icon, title }) => (
    <View style={styles.sectionHeader}>
      <Feather name={icon} size={14} color={COLORS.textMuted} />
      <Text style={styles.sectionHeaderText}>{title}</Text>
    </View>
  );

  // ── Menu Row (navigation) ────────────────────────────────
  const MenuRow = ({ icon, iconColor, iconBg, label, subtitle, onPress, isLast }) => (
    <TouchableOpacity
      style={[styles.menuRow, !isLast && styles.menuRowBorder]}
      onPress={onPress}
      activeOpacity={0.6}
    >
      <View style={[styles.menuIcon, { backgroundColor: iconBg }]}>
        <Feather name={icon} size={18} color={iconColor} />
      </View>
      <View style={styles.menuContent}>
        <Text style={styles.menuLabel}>{label}</Text>
        {subtitle && <Text style={styles.menuSubtitle}>{subtitle}</Text>}
      </View>
      <Feather name="chevron-right" size={18} color={COLORS.border} />
    </TouchableOpacity>
  );

  // ── Toggle Row ───────────────────────────────────────────
  const ToggleRow = ({ icon, iconColor, iconBg, label, value, toggleKey, isLast }) => (
    <View style={[styles.menuRow, !isLast && styles.menuRowBorder]}>
      <View style={[styles.menuIcon, { backgroundColor: iconBg }]}>
        <Feather name={icon} size={18} color={iconColor} />
      </View>
      <View style={styles.menuContent}>
        <Text style={styles.menuLabel}>{label}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={() => handleToggle(toggleKey)}
        trackColor={{ false: COLORS.border, true: COLORS.primary }}
        thumbColor={COLORS.white}
        ios_backgroundColor={COLORS.border}
        style={Platform.OS === 'ios' ? { transform: [{ scaleX: 0.85 }, { scaleY: 0.85 }] } : {}}
      />
    </View>
  );

  // ═════════════════════════════════════════════════════════
  // RENDER PRINCIPAL
  // ═════════════════════════════════════════════════════════
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />

      {/* Toast */}
      <Toast visible={toast.visible} message={toast.message} type={toast.type} />

      {/* ── HEADER ──────────────────────────────────────── */}
      <Animatable.View animation="fadeInDown" duration={500} style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Feather name="arrow-left" size={22} color={COLORS.text} />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <View style={styles.headerTitleRow}>
            <Feather name="settings" size={20} color={COLORS.text} />
            <Text style={styles.headerTitle}>Paramètres</Text>
          </View>
          <Text style={styles.headerSubtitle}>Configuration du salon</Text>
        </View>
      </Animatable.View>

      {/* ── CONTENU ─────────────────────────────────────── */}
      {loading ? (
        <View style={styles.skeletonContainer}>
          {[1, 2, 3].map((i) => (
            <Animatable.View key={i} animation="fadeIn" delay={i * 120}>
              <SkeletonSection />
            </Animatable.View>
          ))}
        </View>
      ) : (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* ── SECTION NOTIFICATIONS ──────────────────── */}
          <Animatable.View animation="fadeInUp" duration={400} delay={100}>
            <SectionHeader icon="bell" title="NOTIFICATIONS" />
            <View style={styles.card}>
              <ToggleRow
                icon="calendar"
                iconColor={COLORS.success}
                iconBg={COLORS.successLight}
                label="Nouveaux rendez-vous"
                value={notifSettings.booking_notifications}
                toggleKey="booking_notifications"
              />
              <ToggleRow
                icon="x-circle"
                iconColor={COLORS.error}
                iconBg={COLORS.errorLight}
                label="Annulations"
                value={notifSettings.cancel_notifications}
                toggleKey="cancel_notifications"
              />
              <ToggleRow
                icon="star"
                iconColor={COLORS.warning}
                iconBg={COLORS.warningLight}
                label="Avis clients"
                value={notifSettings.review_notifications}
                toggleKey="review_notifications"
              />
              <ToggleRow
                icon="mail"
                iconColor={COLORS.info}
                iconBg={COLORS.infoLight}
                label="Notifications email"
                value={notifSettings.email_notifications}
                toggleKey="email_notifications"
                isLast
              />
            </View>
          </Animatable.View>

          {/* ── SECTION SÉCURITÉ ───────────────────────── */}
          <Animatable.View animation="fadeInUp" duration={400} delay={200}>
            <SectionHeader icon="shield" title="SÉCURITÉ" />
            <View style={styles.card}>
              <MenuRow
                icon="lock"
                iconColor={COLORS.primary}
                iconBg={COLORS.primaryLight}
                label="Changer mot de passe"
                subtitle="Modifier votre mot de passe"
                onPress={() => handleMenuTap('change_password')}
              />
              <MenuRow
                icon="smartphone"
                iconColor={COLORS.info}
                iconBg={COLORS.infoLight}
                label="Biométrie"
                subtitle="Face ID / Empreinte"
                onPress={() => handleMenuTap('biometric')}
              />
              <MenuRow
                icon="monitor"
                iconColor={COLORS.textMuted}
                iconBg={COLORS.surfaceLight}
                label="Appareils connectés"
                subtitle="1 appareil"
                onPress={() => handleMenuTap('devices')}
                isLast
              />
            </View>
          </Animatable.View>

          {/* ── SECTION COMPTE SALON ───────────────────── */}
          <Animatable.View animation="fadeInUp" duration={400} delay={300}>
            <SectionHeader icon="briefcase" title="COMPTE SALON" />
            <View style={styles.card}>
              <MenuRow
                icon="home"
                iconColor={COLORS.primary}
                iconBg={COLORS.primaryLight}
                label="Infos du salon"
                subtitle="Nom, adresse, photos"
                onPress={() => handleMenuTap('salon_details')}
              />
              <MenuRow
                icon="scissors"
                iconColor={COLORS.success}
                iconBg={COLORS.successLight}
                label="Services"
                subtitle="Gérer vos prestations"
                onPress={() => handleMenuTap('salon_services')}
              />
              <MenuRow
                icon="clock"
                iconColor={COLORS.warning}
                iconBg={COLORS.warningLight}
                label="Horaires"
                subtitle="Heures d'ouverture"
                onPress={() => handleMenuTap('salon_hours')}
                isLast
              />
            </View>
          </Animatable.View>

          {/* ── SECTION PRÉFÉRENCES ────────────────────── */}
          <Animatable.View animation="fadeInUp" duration={400} delay={400}>
            <SectionHeader icon="globe" title="PRÉFÉRENCES" />
            <View style={styles.card}>
              <MenuRow
                icon="type"
                iconColor={COLORS.info}
                iconBg={COLORS.infoLight}
                label="Langue"
                subtitle="Français"
                onPress={() => handleMenuTap('language')}
              />
              <MenuRow
                icon="dollar-sign"
                iconColor={COLORS.success}
                iconBg={COLORS.successLight}
                label="Devise"
                subtitle="MAD (Dirham)"
                onPress={() => handleMenuTap('currency')}
                isLast
              />
            </View>
          </Animatable.View>

          {/* ── SECTION SUPPORT ────────────────────────── */}
          <Animatable.View animation="fadeInUp" duration={400} delay={500}>
            <SectionHeader icon="life-buoy" title="SUPPORT" />
            <View style={styles.card}>
              <MenuRow
                icon="help-circle"
                iconColor={COLORS.info}
                iconBg={COLORS.infoLight}
                label="Centre d'aide"
                onPress={() => handleMenuTap('help_center')}
              />
              <MenuRow
                icon="message-circle"
                iconColor={COLORS.success}
                iconBg={COLORS.successLight}
                label="Contacter le support"
                onPress={() => handleMenuTap('contact_support')}
              />
              <MenuRow
                icon="book-open"
                iconColor={COLORS.warning}
                iconBg={COLORS.warningLight}
                label="FAQ"
                onPress={() => handleMenuTap('faq')}
                isLast
              />
            </View>
          </Animatable.View>

          {/* ── SECTION LÉGAL ──────────────────────────── */}
          <Animatable.View animation="fadeInUp" duration={400} delay={600}>
            <SectionHeader icon="file-text" title="LÉGAL" />
            <View style={styles.card}>
              <MenuRow
                icon="file"
                iconColor={COLORS.textMuted}
                iconBg={COLORS.surfaceLight}
                label="Conditions d'utilisation"
                onPress={() => handleMenuTap('terms')}
              />
              <MenuRow
                icon="eye"
                iconColor={COLORS.textMuted}
                iconBg={COLORS.surfaceLight}
                label="Politique de confidentialité"
                onPress={() => handleMenuTap('privacy')}
                isLast
              />
            </View>
          </Animatable.View>

          {/* ── VERSION ────────────────────────────────── */}
          <Animatable.View animation="fadeIn" duration={400} delay={700}>
            <Text style={styles.versionText}>coifly v1.0.0</Text>
          </Animatable.View>

          {/* Spacer pour le bouton sticky */}
          <View style={{ height: 100 }} />
        </ScrollView>
      )}

      {/* ── BOUTON DÉCONNEXION (sticky bottom) ──────────── */}
      {!loading && (
        <Animatable.View animation="fadeInUp" duration={400} delay={800} style={styles.logoutContainer}>
          <TouchableOpacity
            style={styles.logoutButton}
            onPress={handleLogout}
            activeOpacity={0.7}
          >
            <Feather name="log-out" size={18} color={COLORS.error} />
            <Text style={styles.logoutText}>Se déconnecter</Text>
          </TouchableOpacity>
        </Animatable.View>
      )}

      {/* ── MODAL DÉCONNEXION ───────────────────────────── */}
      <Modal
        visible={logoutModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setLogoutModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Animatable.View
            animation="zoomIn"
            duration={300}
            style={styles.logoutModal}
          >
            {/* Icon */}
            <View style={styles.logoutModalIcon}>
              <Feather name="log-out" size={28} color={COLORS.error} />
            </View>

            <Text style={styles.logoutModalTitle}>Se déconnecter ?</Text>
            <Text style={styles.logoutModalMessage}>
              Vous serez redirigé vers l'écran d'accueil. Vos données sont sauvegardées.
            </Text>

            <View style={styles.logoutModalActions}>
              <TouchableOpacity
                style={styles.logoutModalCancel}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setLogoutModalVisible(false);
                }}
                activeOpacity={0.7}
              >
                <Text style={styles.logoutModalCancelText}>Annuler</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.logoutModalConfirm}
                onPress={confirmLogout}
                activeOpacity={0.7}
              >
                <Feather name="log-out" size={16} color={COLORS.white} />
                <Text style={styles.logoutModalConfirmText}>Déconnexion</Text>
              </TouchableOpacity>
            </View>
          </Animatable.View>
        </View>
      </Modal>
    </View>
  );
}

// ═══════════════════════════════════════════════════════════════
// STYLES
// ═══════════════════════════════════════════════════════════════
const styles = StyleSheet.create({
  // ── Container ─────────────────────────────────────────
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  // ── Header ────────────────────────────────────────────
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 60 : 48,
    paddingBottom: 16,
    paddingHorizontal: 20,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceLight,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerCenter: {
    flex: 1,
    marginLeft: 14,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 2,
  },

  // ── ScrollView ────────────────────────────────────────
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },

  // ── Section Header ────────────────────────────────────
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
    marginTop: 8,
    paddingHorizontal: 4,
  },
  sectionHeaderText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
    letterSpacing: 1,
  },

  // ── Card ──────────────────────────────────────────────
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
    overflow: 'hidden',
  },

  // ── Menu Row ──────────────────────────────────────────
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  menuRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceLight,
  },
  menuIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuContent: {
    flex: 1,
    marginLeft: 14,
  },
  menuLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
  menuSubtitle: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },

  // ── Version ───────────────────────────────────────────
  versionText: {
    textAlign: 'center',
    fontSize: 12,
    color: COLORS.border,
    marginTop: 8,
    marginBottom: 8,
  },

  // ── Logout Button (sticky) ────────────────────────────
  logoutContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
    paddingTop: 12,
    backgroundColor: COLORS.background,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceLight,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: COLORS.errorLight,
    paddingVertical: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(231, 76, 60, 0.15)',
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.error,
  },

  // ── Logout Modal ──────────────────────────────────────
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },
  logoutModal: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 28,
    width: '100%',
    alignItems: 'center',
  },
  logoutModalIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.errorLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  logoutModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
  },
  logoutModalMessage: {
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  logoutModalActions: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  logoutModalCancel: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutModalCancelText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
  logoutModalConfirm: {
    flex: 1,
    flexDirection: 'row',
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: COLORS.error,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logoutModalConfirmText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.white,
  },

  // ── Skeleton ──────────────────────────────────────────
  skeletonContainer: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  skeletonSection: {
    marginBottom: 20,
  },
  skeletonCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
  },
  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },

  // ── Toast ─────────────────────────────────────────────
  toast: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 40,
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    zIndex: 9999,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  toastText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.white,
    flex: 1,
  },
});
