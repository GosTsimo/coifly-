import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  StatusBar,
  Alert,
  RefreshControl,
} from 'react-native';
import { MaterialIcons, Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Animatable from 'react-native-animatable';
import { useAuthStore } from '../../store/authStore';
import profileService from '../../services/profileService';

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
// ── MAIN SCREEN ─────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const ProfileScreen = ({ navigation }) => {
  const [user, setUser] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const logout = useAuthStore((state) => state.logout);

  // ─── Load User Profile Data ────────────────────────────────────────────
  useEffect(() => {
    loadUserProfile();
  }, []);

  const loadUserProfile = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await profileService.getUserProfile();
      console.log('[ProfileScreen] Profil utilisateur chargé:', data.name);
      setUser(data);
    } catch (err) {
      console.error('[ProfileScreen] Erreur loadUserProfile:', err.message);
      setError('Impossible de charger votre profil');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadUserProfile().then(() => setRefreshing(false));
  }, []);

  // ── Handlers ────────────────────────────
  const handleEditProfile = () => {
    Alert.alert('Modifier profil', 'Fonctionnalité à venir');
  };

  const handleBookings = () => {
    navigation.navigate('MyBookings');
  };

  const handleFavorites = () => {
    Alert.alert('Favoris', 'Fonctionnalité à venir');
  };

  const handleNotifications = () => {
    Alert.alert('Notifications', 'Fonctionnalité à venir');
  };

  const handleLanguage = () => {
    Alert.alert('Langue', 'Fonctionnalité à venir');
  };

  const handleHelp = () => {
    Alert.alert('Aide', 'Fonctionnalité à venir');
  };

  const handleTerms = () => {
    Alert.alert('Conditions', 'Fonctionnalité à venir');
  };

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
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
            try {
              await logout();
            } catch {
              // déjà géré dans le store
            }
          },
        },
      ]
    );
  };

  // ── Initiales avatar fallback ───────────
  const getInitials = (name) => {
    const parts = name.split(' ');
    return parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : name.substring(0, 2).toUpperCase();
  };

// ═══════════════════════════════════════════════════════════════
// ── SKELETON ────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const SkeletonProfile = () => (
  <View style={styles.skeletonContainer}>
    <View style={styles.skeletonAvatar} />
    <View style={[styles.skeletonLine, { width: '50%', marginTop: 14 }]} />
    <View style={[styles.skeletonLine, { width: '60%', marginTop: 8 }]} />
    <View style={[styles.skeletonLine, { width: '40%', marginTop: 8 }]} />
  </View>
);

// ═══════════════════════════════════════════════════════════════
// ── MENU ITEM ───────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
// ── MENU ITEM ───────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const MenuItem = ({ icon, iconFamily, label, sublabel, onPress, badge, isDestructive, delay }) => (
  <Animatable.View animation="fadeInUp" delay={delay} duration={400} useNativeDriver>
    <TouchableOpacity
      style={[styles.menuItem, isDestructive && styles.menuItemDestructive]}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      activeOpacity={0.7}
    >
      <View
        style={[
          styles.menuIconWrapper,
          isDestructive
            ? { backgroundColor: COLORS.errorLight }
            : { backgroundColor: `${COLORS.primary}12` },
        ]}
      >
        {iconFamily === 'feather' ? (
          <Feather
            name={icon}
            size={19}
            color={isDestructive ? COLORS.error : COLORS.primary}
          />
        ) : (
          <MaterialIcons
            name={icon}
            size={20}
            color={isDestructive ? COLORS.error : COLORS.primary}
          />
        )}
      </View>

      <View style={styles.menuTextBlock}>
        <Text
          style={[
            styles.menuLabel,
            isDestructive && { color: COLORS.error },
          ]}
        >
          {label}
        </Text>
        {sublabel && <Text style={styles.menuSublabel}>{sublabel}</Text>}
      </View>

      {badge ? (
        <View style={styles.menuBadge}>
          <Text style={styles.menuBadgeText}>{badge}</Text>
        </View>
      ) : (
        !isDestructive && (
          <MaterialIcons name="chevron-right" size={22} color={COLORS.border} />
        )
      )}
    </TouchableOpacity>
  </Animatable.View>
);

// ═══════════════════════════════════════════════════════════════
// ── MAIN SCREEN ─────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const ProfileScreen = ({ navigation }) => {
  const [user, setUser] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const logout = useAuthStore((state) => state.logout);

  // ─── Load User Profile Data ────────────────────────────────────────────
  useEffect(() => {
    loadUserProfile();
  }, []);

  const loadUserProfile = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await profileService.getUserProfile();
      console.log('[ProfileScreen] Profil utilisateur chargé:', data.name);
      setUser(data);
    } catch (err) {
      console.error('[ProfileScreen] Erreur loadUserProfile:', err.message);
      setError('Impossible de charger votre profil');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadUserProfile().then(() => setRefreshing(false));
  }, []);

  // ── Handlers ────────────────────────────
  const handleEditProfile = () => {
    Alert.alert('Modifier profil', 'Fonctionnalité à venir');
  };

  const handleBookings = () => {
    navigation.navigate('MyBookings');
  };

  const handleFavorites = () => {
    Alert.alert('Favoris', 'Fonctionnalité à venir');
  };

  const handleNotifications = () => {
    Alert.alert('Notifications', 'Fonctionnalité à venir');
  };

  const handleLanguage = () => {
    Alert.alert('Langue', 'Fonctionnalité à venir');
  };

  const handleHelp = () => {
    Alert.alert('Aide', 'Fonctionnalité à venir');
  };

  const handleTerms = () => {
    Alert.alert('Conditions', 'Fonctionnalité à venir');
  };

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
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
            try {
              await logout();
            } catch {
              // déjà géré dans le store
            }
          },
        },
      ]
    );
  };

  // ── Initiales avatar fallback ───────────
  const getInitials = (name) => {
    const parts = name.split(' ');
    return parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : name.substring(0, 2).toUpperCase();
  };

  if (loading || !user) {
    return (
      <View style={styles.screen}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
        <SkeletonProfile />
      </View>
    );
  }

  // ─── Error State ──────────────────────────
  if (error && !loading) {
    return (
      <View style={styles.screen}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
        <View style={styles.errorContainer}>
          <MaterialIcons name="error-outline" size={60} color={COLORS.error} />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={loadUserProfile}>
            <Text style={styles.retryBtnText}>Réessayer</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }
    return (
      <View style={styles.screen}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
        <SkeletonProfile />
      </View>
    );
  }

  // ─── Error State ──────────────────────────
  if (error && !loading) {
    return (
      <View style={styles.screen}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
        <View style={styles.errorContainer}>
          <MaterialIcons name="error-outline" size={60} color={COLORS.error} />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={loadUserProfile}>
            <Text style={styles.retryBtnText}>Réessayer</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // ─── Null User Check ──────────────────────
  if (!user) {
    return (
      <View style={styles.screen}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
        <View style={styles.errorContainer}>
          <MaterialIcons name="person-off" size={60} color={COLORS.textMuted} />
          <Text style={styles.errorText}>Impossible de charger vos données</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={loadUserProfile}>
            <Text style={styles.retryBtnText}>Réessayer</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
      >
        {/* ── HEADER PROFILE ─────────────────── */}
        <View style={styles.headerBlock}>
          {/* Back button */}
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <MaterialIcons name="arrow-back" size={24} color={COLORS.text} />
          </TouchableOpacity>

          <Animatable.View animation="fadeIn" duration={500} style={styles.avatarSection}>
            {/* Avatar */}
            {user?.avatar ? (
              <Image source={{ uri: user.avatar }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarFallback}>
                <Text style={styles.avatarInitials}>{getInitials(user?.name || 'U')}</Text>
              </View>
            )}

            {/* Infos */}
            <Text style={styles.userName}>{user?.name || ''}</Text>

            <View style={styles.infoRow}>
              <MaterialIcons name="email" size={14} color={COLORS.textMuted} />
              <Text style={styles.infoText}>{user?.email || ''}</Text>
            </View>

            <View style={styles.infoRow}>
              <MaterialIcons name="phone" size={14} color={COLORS.textMuted} />
              <Text style={styles.infoText}>{user?.phone || ''}</Text>
            </View>

            {/* Bouton modifier */}
            <TouchableOpacity
              style={styles.editProfileBtn}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                handleEditProfile();
              }}
              activeOpacity={0.8}
            >
              <Feather name="edit-2" size={14} color={COLORS.white} />
              <Text style={styles.editProfileBtnText}>Modifier profil</Text>
            </TouchableOpacity>
          </Animatable.View>
        </View>

        {/* ── STATS RAPIDES ──────────────────── */}
        <Animatable.View animation="fadeInUp" delay={100} duration={400} style={styles.statsRow}>
          <TouchableOpacity
            style={styles.statCard}
            onPress={handleBookings}
            activeOpacity={0.7}
          >
            <MaterialIcons name="event" size={22} color={COLORS.primary} />
            <Text style={styles.statNumber}>{user.statistics?.total_bookings || 0}</Text>
            <Text style={styles.statLabel}>Rendez-vous</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.statCard}
            onPress={handleFavorites}
            activeOpacity={0.7}
          >
            <MaterialIcons name="favorite" size={22} color={COLORS.primary} />
            <Text style={styles.statNumber}>{user.statistics?.total_favorites || 0}</Text>
            <Text style={styles.statLabel}>Favoris</Text>
          </TouchableOpacity>
        </Animatable.View>

        {/* ── ACTIONS PRINCIPALES ────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Accès rapide</Text>
          <View style={styles.menuGroup}>
            <MenuItem
              icon="event"
              label="Mes rendez-vous"
              sublabel={`${user.statistics?.total_bookings || 0} réservation${(user.statistics?.total_bookings || 0) > 1 ? 's' : ''}`}
              onPress={handleBookings}
              delay={150}
            />
            <MenuItem
              icon="favorite-border"
              label="Salons favoris"
              sublabel={`${user?.favorites_count || 0} salon${(user?.favorites_count || 0) > 1 ? 's' : ''}`}
              onPress={handleFavorites}
              delay={200}
            />
            <MenuItem
              icon="notifications-none"
              label="Notifications"
              onPress={handleNotifications}
              badge="3"
              delay={250}
            />
          </View>
        </View>

        {/* ── PARAMÈTRES ─────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Paramètres</Text>
          <View style={styles.menuGroup}>
            <MenuItem
              icon="person-outline"
              label="Modifier profil"
              onPress={handleEditProfile}
              delay={300}
            />
            <MenuItem
              icon="language"
              label="Langue"
              sublabel="Français"
              onPress={handleLanguage}
              delay={350}
            />
            <MenuItem
              icon="help-outline"
              label="Aide & Support"
              onPress={handleHelp}
              delay={400}
            />
            <MenuItem
              icon="description"
              label="Conditions d'utilisation"
              onPress={handleTerms}
              delay={450}
            />
          </View>
        </View>

        {/* ── DÉCONNEXION ────────────────────── */}
        <View style={styles.section}>
          <View style={styles.menuGroup}>
            <MenuItem
              icon="log-out"
              iconFamily="feather"
              label="Se déconnecter"
              onPress={handleLogout}
              isDestructive
              delay={500}
            />
          </View>
        </View>

        {/* Version */}
        <Animatable.Text animation="fadeIn" delay={600} style={styles.versionText}>
          coifly v1.0.0
        </Animatable.Text>
      </ScrollView>
    </View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── STYLES ──────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingBottom: 40,
  },

  // ── Header Profile ────────────────────
  headerBlock: {
    backgroundColor: COLORS.card,
    paddingTop: 48,
    paddingBottom: 28,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
  },
  backButton: {
    position: 'absolute',
    top: 48,
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  avatarSection: {
    alignItems: 'center',
    paddingTop: 8,
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 3,
    borderColor: `${COLORS.primary}30`,
  },
  avatarFallback: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: `${COLORS.primary}18`,
    borderWidth: 3,
    borderColor: `${COLORS.primary}30`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.primary,
  },
  userName: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 14,
    letterSpacing: -0.3,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 5,
  },
  infoText: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  editProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    paddingHorizontal: 22,
    borderRadius: 12,
    marginTop: 18,
  },
  editProfileBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.white,
  },

  // ── Stats ─────────────────────────────
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    marginTop: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
    gap: 4,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },
  statNumber: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.textMuted,
  },

  // ── Sections ──────────────────────────
  section: {
    marginTop: 24,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
    marginLeft: 4,
  },
  menuGroup: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },

  // ── Menu Item ─────────────────────────
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  menuItemDestructive: {
    borderBottomWidth: 0,
  },
  menuIconWrapper: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  menuTextBlock: {
    flex: 1,
  },
  menuLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
  menuSublabel: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  menuBadge: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    minWidth: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  menuBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.white,
  },

  // ── Skeleton ──────────────────────────
  skeletonContainer: {
    alignItems: 'center',
    paddingTop: 80,
  },
  skeletonAvatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: COLORS.border,
  },
  skeletonLine: {
    height: 14,
    borderRadius: 7,
    backgroundColor: COLORS.border,
  },

  // ── Error & Loading States ─────────────
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    gap: 16,
  },
  errorText: {
    fontSize: 16,
    color: COLORS.text,
    textAlign: 'center',
    fontWeight: '500',
    marginHorizontal: 20,
  },
  retryBtn: {
    paddingHorizontal: 28,
    paddingVertical: 12,
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    marginTop: 8,
  },
  retryBtnText: {
    color: COLORS.white,
    fontWeight: '600',
    fontSize: 15,
  },

  // ── Version ───────────────────────────
  versionText: {
    fontSize: 12,
    color: COLORS.border,
    textAlign: 'center',
    marginTop: 28,
  },
});

export default ProfileScreen;
