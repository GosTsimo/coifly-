import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
  StyleSheet,
  StatusBar,
  Alert,
  RefreshControl,
  Animated,
} from 'react-native';
import { MaterialIcons, Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Animatable from 'react-native-animatable';
import { useAuthStore } from '../../store/authStore';

// ═══════════════════════════════════════════════════════════════
// ── PALETTE ─────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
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

// ═══════════════════════════════════════════════════════════════
// ── DONNÉES TEST ────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const DEFAULT_SETTINGS = {
  notifications_push: true,
  notifications_reminder: true,
  emails: false,
  language: 'Français',
  currency: 'MAD',
  faceId: false,
};

// ═══════════════════════════════════════════════════════════════
// ── SKELETON LOADER ─────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const SkeletonRow = ({ delay = 0 }) => {
  const pulseAnim = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0.3, duration: 800, useNativeDriver: true }),
      ])
    );
    const timeout = setTimeout(() => pulse.start(), delay);
    return () => { clearTimeout(timeout); pulse.stop(); };
  }, []);

  return (
    <Animated.View style={[styles.skeletonRow, { opacity: pulseAnim }]}>
      <View style={styles.skeletonIcon} />
      <View style={styles.skeletonTextBlock}>
        <View style={styles.skeletonLabel} />
        <View style={styles.skeletonSub} />
      </View>
      <View style={styles.skeletonToggle} />
    </Animated.View>
  );
};

const SkeletonSection = ({ count = 3, baseDelay = 0 }) => (
  <View style={styles.sectionCard}>
    {Array.from({ length: count }).map((_, i) => (
      <React.Fragment key={i}>
        <SkeletonRow delay={baseDelay + i * 120} />
        {i < count - 1 && <View style={styles.divider} />}
      </React.Fragment>
    ))}
  </View>
);

// ═══════════════════════════════════════════════════════════════
// ── TOGGLE ROW ──────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const ToggleRow = ({ icon, iconFamily, label, sublabel, value, onValueChange, delay }) => (
  <Animatable.View animation="fadeInUp" delay={delay} duration={400} useNativeDriver>
    <View style={styles.settingRow}>
      <View style={styles.rowLeft}>
        <View style={styles.iconWrapper}>
          {iconFamily === 'feather' ? (
            <Feather name={icon} size={18} color={COLORS.primary} />
          ) : (
            <MaterialIcons name={icon} size={20} color={COLORS.primary} />
          )}
        </View>
        <View style={styles.rowTextBlock}>
          <Text style={styles.rowLabel}>{label}</Text>
          {sublabel && <Text style={styles.rowSublabel}>{sublabel}</Text>}
        </View>
      </View>
      <Switch
        value={value}
        onValueChange={(v) => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onValueChange(v);
        }}
        trackColor={{ false: COLORS.border, true: `${COLORS.primary}60` }}
        thumbColor={value ? COLORS.primary : '#CCCCCC'}
        ios_backgroundColor={COLORS.border}
      />
    </View>
  </Animatable.View>
);

// ═══════════════════════════════════════════════════════════════
// ── NAV ROW ─────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const NavRow = ({ icon, iconFamily, label, sublabel, value, onPress, isDestructive, delay }) => (
  <Animatable.View animation="fadeInUp" delay={delay} duration={400} useNativeDriver>
    <TouchableOpacity
      style={styles.settingRow}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      activeOpacity={0.7}
    >
      <View style={styles.rowLeft}>
        <View style={[styles.iconWrapper, isDestructive && { backgroundColor: COLORS.errorLight }]}>
          {iconFamily === 'feather' ? (
            <Feather name={icon} size={18} color={isDestructive ? COLORS.error : COLORS.primary} />
          ) : (
            <MaterialIcons name={icon} size={20} color={isDestructive ? COLORS.error : COLORS.primary} />
          )}
        </View>
        <View style={styles.rowTextBlock}>
          <Text style={[styles.rowLabel, isDestructive && { color: COLORS.error }]}>{label}</Text>
          {sublabel && <Text style={styles.rowSublabel}>{sublabel}</Text>}
        </View>
      </View>
      <View style={styles.rowRight}>
        {value && <Text style={styles.rowValue}>{value}</Text>}
        {!isDestructive && (
          <MaterialIcons name="chevron-right" size={22} color={COLORS.border} />
        )}
      </View>
    </TouchableOpacity>
  </Animatable.View>
);

// ═══════════════════════════════════════════════════════════════
// ── SECTION HEADER ──────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const SectionHeader = ({ icon, title, delay }) => (
  <Animatable.View animation="fadeIn" delay={delay} duration={400} useNativeDriver>
    <View style={styles.sectionHeader}>
      <Feather name={icon} size={15} color={COLORS.primary} />
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
  </Animatable.View>
);

// ═══════════════════════════════════════════════════════════════
// ── ÉCRAN PRINCIPAL ─────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const SettingsScreen = ({ navigation }) => {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(false);

  const logout = useAuthStore((state) => state.logout);

  // ── Update setting helper ───────────────────────────────
  const updateSetting = useCallback((key, value) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  }, []);

  // ── Pull to refresh ─────────────────────────────────────
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setTimeout(() => {
      setSettings(DEFAULT_SETTINGS);
      setRefreshing(false);
    }, 1000);
  }, []);

  // ── Language picker ─────────────────────────────────────
  const handleChangeLanguage = () => {
    Alert.alert('Langue', 'Choisissez votre langue', [
      { text: 'Français', onPress: () => updateSetting('language', 'Français') },
      { text: 'العربية', onPress: () => updateSetting('language', 'العربية') },
      { text: 'English', onPress: () => updateSetting('language', 'English') },
      { text: 'Annuler', style: 'cancel' },
    ]);
  };

  // ── Currency picker ─────────────────────────────────────
  const handleChangeCurrency = () => {
    Alert.alert('Devise', 'Choisissez votre devise', [
      { text: 'MAD (DH)', onPress: () => updateSetting('currency', 'MAD') },
      { text: 'EUR (€)', onPress: () => updateSetting('currency', 'EUR') },
      { text: 'USD ($)', onPress: () => updateSetting('currency', 'USD') },
      { text: 'Annuler', style: 'cancel' },
    ]);
  };

  // ── Change password ─────────────────────────────────────
  const handleChangePassword = () => {
    Alert.alert(
      'Changer le mot de passe',
      'Un email de réinitialisation sera envoyé à votre adresse.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Envoyer',
          onPress: () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            Alert.alert('Envoyé ✓', 'Vérifiez votre boîte mail.');
          },
        },
      ]
    );
  };

  // ── Logout ──────────────────────────────────────────────
  const handleLogout = () => {
    Alert.alert(
      'Déconnexion',
      'Êtes-vous sûr(e) de vouloir vous déconnecter ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Se déconnecter',
          style: 'destructive',
          onPress: async () => {
            try {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
              await logout();
              setTimeout(() => {
                navigation.reset({ index: 0, routes: [{ name: 'Welcome' }] });
              }, 500);
            } catch (error) {
              Alert.alert('Erreur', 'Une erreur est survenue. Veuillez réessayer.');
            }
          },
        },
      ]
    );
  };

  // ── Loading state ───────────────────────────────────────
  if (loading) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Feather name="arrow-left" size={22} color={COLORS.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Paramètres</Text>
          <View style={{ width: 40 }} />
        </View>
        <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: 40 }}>
          <SkeletonSection count={3} baseDelay={0} />
          <SkeletonSection count={2} baseDelay={300} />
          <SkeletonSection count={2} baseDelay={500} />
        </ScrollView>
      </View>
    );
  }

  // ── Main render ─────────────────────────────────────────
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />

      {/* ── HEADER ──────────────────────────────────────── */}
      <Animatable.View animation="fadeInDown" duration={400} useNativeDriver>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              navigation.goBack();
            }}
          >
            <Feather name="arrow-left" size={22} color={COLORS.text} />
          </TouchableOpacity>

          <View style={styles.headerCenter}>
            <View style={styles.headerTitleRow}>
              <Feather name="settings" size={18} color={COLORS.primary} style={{ marginRight: 8 }} />
              <Text style={styles.headerTitle}>Paramètres</Text>
            </View>
            <Text style={styles.headerSubtitle}>Gérez votre application</Text>
          </View>

          <View style={{ width: 40 }} />
        </View>
      </Animatable.View>

      {/* ── BODY ────────────────────────────────────────── */}
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
      >
        {/* ── NOTIFICATIONS ─────────────────────────────── */}
        <SectionHeader icon="bell" title="Notifications" delay={100} />
        <Animatable.View animation="fadeInUp" delay={150} duration={400} useNativeDriver>
          <View style={styles.sectionCard}>
            <ToggleRow
              icon="notifications-active"
              iconFamily="material"
              label="Notifications push"
              sublabel="Alertes en temps réel"
              value={settings.notifications_push}
              onValueChange={(v) => updateSetting('notifications_push', v)}
              delay={200}
            />
            <View style={styles.divider} />
            <ToggleRow
              icon="clock"
              iconFamily="feather"
              label="Rappels RDV"
              sublabel="24h et 1h avant"
              value={settings.notifications_reminder}
              onValueChange={(v) => updateSetting('notifications_reminder', v)}
              delay={260}
            />
            <View style={styles.divider} />
            <ToggleRow
              icon="mail"
              iconFamily="feather"
              label="Emails"
              sublabel="Résumés et confirmations"
              value={settings.emails}
              onValueChange={(v) => updateSetting('emails', v)}
              delay={320}
            />
          </View>
        </Animatable.View>

        {/* ── PRÉFÉRENCES APP ───────────────────────────── */}
        <SectionHeader icon="globe" title="Préférences" delay={350} />
        <Animatable.View animation="fadeInUp" delay={380} duration={400} useNativeDriver>
          <View style={styles.sectionCard}>
            <NavRow
              icon="globe"
              iconFamily="feather"
              label="Langue"
              sublabel="Langue de l'application"
              value={settings.language}
              onPress={handleChangeLanguage}
              delay={400}
            />
            <View style={styles.divider} />
            <NavRow
              icon="dollar-sign"
              iconFamily="feather"
              label="Devise"
              sublabel="Devise d'affichage"
              value={settings.currency}
              onPress={handleChangeCurrency}
              delay={460}
            />
          </View>
        </Animatable.View>

        {/* ── SÉCURITÉ ──────────────────────────────────── */}
        <SectionHeader icon="lock" title="Sécurité" delay={500} />
        <Animatable.View animation="fadeInUp" delay={530} duration={400} useNativeDriver>
          <View style={styles.sectionCard}>
            <NavRow
              icon="lock"
              iconFamily="feather"
              label="Changer le mot de passe"
              sublabel="Réinitialiser par email"
              onPress={handleChangePassword}
              delay={550}
            />
            <View style={styles.divider} />
            <ToggleRow
              icon="smartphone"
              iconFamily="feather"
              label="Face ID / Biométrique"
              sublabel="Connexion rapide"
              value={settings.faceId}
              onValueChange={(v) => updateSetting('faceId', v)}
              delay={610}
            />
          </View>
        </Animatable.View>

        {/* ── SUPPORT ───────────────────────────────────── */}
        <SectionHeader icon="life-buoy" title="Support" delay={650} />
        <Animatable.View animation="fadeInUp" delay={680} duration={400} useNativeDriver>
          <View style={styles.sectionCard}>
            <NavRow
              icon="help-circle"
              iconFamily="feather"
              label="Centre d'aide"
              sublabel="FAQ et guides"
              onPress={() => navigation.navigate('Help')}
              delay={700}
            />
            <View style={styles.divider} />
            <NavRow
              icon="message-circle"
              iconFamily="feather"
              label="Contacter le support"
              sublabel="Réponse sous 24h"
              onPress={() => Alert.alert('Support', 'Envoyez-nous un email à support@coifly.ma')}
              delay={760}
            />
          </View>
        </Animatable.View>

        {/* ── LÉGAL ─────────────────────────────────────── */}
        <SectionHeader icon="file-text" title="Légal" delay={800} />
        <Animatable.View animation="fadeInUp" delay={830} duration={400} useNativeDriver>
          <View style={styles.sectionCard}>
            <NavRow
              icon="file-text"
              iconFamily="feather"
              label="Conditions d'utilisation"
              onPress={() => Alert.alert('CGU', 'Les conditions d\'utilisation seront disponibles prochainement.')}
              delay={850}
            />
            <View style={styles.divider} />
            <NavRow
              icon="shield"
              iconFamily="feather"
              label="Politique de confidentialité"
              onPress={() => Alert.alert('Confidentialité', 'La politique de confidentialité sera disponible prochainement.')}
              delay={910}
            />
          </View>
        </Animatable.View>

        {/* ── DÉCONNEXION ───────────────────────────────── */}
        <Animatable.View animation="fadeInUp" delay={950} duration={400} useNativeDriver>
          <TouchableOpacity
            style={styles.logoutButton}
            onPress={handleLogout}
            activeOpacity={0.7}
          >
            <Feather name="log-out" size={18} color={COLORS.error} />
            <Text style={styles.logoutText}>Se déconnecter</Text>
          </TouchableOpacity>
        </Animatable.View>

        {/* ── Footer ────────────────────────────────────── */}
        <Animatable.View animation="fadeIn" delay={1000} duration={600} useNativeDriver>
          <Text style={styles.versionText}>coifly v1.0.0</Text>
        </Animatable.View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── STYLES ──────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const styles = StyleSheet.create({
  // ── Container ──────────────────────────────────────
  container: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },

  // ── Header ─────────────────────────────────────────
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 50,
    paddingBottom: 16,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    letterSpacing: 0.3,
  },
  headerSubtitle: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 2,
  },

  // ── Content ────────────────────────────────────────
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 40,
  },

  // ── Section header ────────────────────────────────
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 8,
    marginLeft: 4,
    gap: 6,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },

  // ── Section card ──────────────────────────────────
  sectionCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },

  // ── Setting row ───────────────────────────────────
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconWrapper: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rowTextBlock: {
    flex: 1,
  },
  rowLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
  rowSublabel: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rowValue: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.primary,
    marginRight: 4,
  },

  // ── Divider ───────────────────────────────────────
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginLeft: 66,
  },

  // ── Logout button ─────────────────────────────────
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.errorLight,
    marginTop: 28,
    paddingVertical: 16,
    borderRadius: 16,
    gap: 8,
  },
  logoutText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.error,
  },

  // ── Version ───────────────────────────────────────
  versionText: {
    textAlign: 'center',
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 20,
  },

  // ── Skeleton ──────────────────────────────────────
  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  skeletonIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.border,
    marginRight: 12,
  },
  skeletonTextBlock: {
    flex: 1,
    gap: 6,
  },
  skeletonLabel: {
    width: '55%',
    height: 14,
    borderRadius: 7,
    backgroundColor: COLORS.border,
  },
  skeletonSub: {
    width: '35%',
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.border,
  },
  skeletonToggle: {
    width: 44,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.border,
  },
});

export default SettingsScreen;
