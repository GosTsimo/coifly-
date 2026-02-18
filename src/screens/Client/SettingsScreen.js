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
  white: '#FFFFFF',
  background: '#F5F5F5',
  rosePastel: '#E8B4B4',
  roseAccent: '#E06E6E',
  roseFonce: '#B33A3A',
  roseLight: '#FDF0F0',
  grisFonce: '#333333',
  grisMoyen: '#777777',
  grisLight: '#E5E5E5',
  red: '#E74C3C',
  redLight: '#FDEDEC',
  green: '#27AE60',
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
            <Feather name={icon} size={18} color={COLORS.roseAccent} />
          ) : (
            <MaterialIcons name={icon} size={20} color={COLORS.roseAccent} />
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
        trackColor={{ false: COLORS.grisLight, true: `${COLORS.roseAccent}60` }}
        thumbColor={value ? COLORS.roseAccent : '#CCCCCC'}
        ios_backgroundColor={COLORS.grisLight}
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
        <View style={[styles.iconWrapper, isDestructive && { backgroundColor: COLORS.redLight }]}>
          {iconFamily === 'feather' ? (
            <Feather name={icon} size={18} color={isDestructive ? COLORS.red : COLORS.roseAccent} />
          ) : (
            <MaterialIcons name={icon} size={20} color={isDestructive ? COLORS.red : COLORS.roseAccent} />
          )}
        </View>
        <View style={styles.rowTextBlock}>
          <Text style={[styles.rowLabel, isDestructive && { color: COLORS.red }]}>{label}</Text>
          {sublabel && <Text style={styles.rowSublabel}>{sublabel}</Text>}
        </View>
      </View>
      <View style={styles.rowRight}>
        {value && <Text style={styles.rowValue}>{value}</Text>}
        {!isDestructive && (
          <MaterialIcons name="chevron-right" size={22} color={COLORS.grisLight} />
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
      <Feather name={icon} size={15} color={COLORS.roseAccent} />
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
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Feather name="arrow-left" size={22} color={COLORS.grisFonce} />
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
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />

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
            <Feather name="arrow-left" size={22} color={COLORS.grisFonce} />
          </TouchableOpacity>

          <View style={styles.headerCenter}>
            <View style={styles.headerTitleRow}>
              <Feather name="settings" size={18} color={COLORS.roseAccent} style={{ marginRight: 8 }} />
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
            colors={[COLORS.roseAccent]}
            tintColor={COLORS.roseAccent}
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
              onPress={() => Alert.alert('Support', 'Envoyez-nous un email à support@beautybooking.ma')}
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
            <Feather name="log-out" size={18} color={COLORS.red} />
            <Text style={styles.logoutText}>Se déconnecter</Text>
          </TouchableOpacity>
        </Animatable.View>

        {/* ── Footer ────────────────────────────────────── */}
        <Animatable.View animation="fadeIn" delay={1000} duration={600} useNativeDriver>
          <Text style={styles.versionText}>BeautyBooking v1.0.0</Text>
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
    backgroundColor: COLORS.background,
  },

  // ── Header ─────────────────────────────────────────
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 50,
    paddingBottom: 16,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.grisLight,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.background,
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
    color: COLORS.grisFonce,
    letterSpacing: 0.3,
  },
  headerSubtitle: {
    fontSize: 13,
    color: COLORS.grisMoyen,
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
    color: COLORS.grisMoyen,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },

  // ── Section card ──────────────────────────────────
  sectionCard: {
    backgroundColor: COLORS.white,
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
    backgroundColor: COLORS.roseLight,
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
    color: COLORS.grisFonce,
  },
  rowSublabel: {
    fontSize: 12,
    color: COLORS.grisMoyen,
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
    color: COLORS.roseAccent,
    marginRight: 4,
  },

  // ── Divider ───────────────────────────────────────
  divider: {
    height: 1,
    backgroundColor: COLORS.grisLight,
    marginLeft: 66,
  },

  // ── Logout button ─────────────────────────────────
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.redLight,
    marginTop: 28,
    paddingVertical: 16,
    borderRadius: 16,
    gap: 8,
  },
  logoutText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.red,
  },

  // ── Version ───────────────────────────────────────
  versionText: {
    textAlign: 'center',
    fontSize: 12,
    color: COLORS.grisMoyen,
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
    backgroundColor: COLORS.grisLight,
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
    backgroundColor: COLORS.grisLight,
  },
  skeletonSub: {
    width: '35%',
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.grisLight,
  },
  skeletonToggle: {
    width: 44,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.grisLight,
  },
});

export default SettingsScreen;
