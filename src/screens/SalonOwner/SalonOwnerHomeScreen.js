import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Animatable from 'react-native-animatable';
import { useSalonOwnerData } from '../../hooks/useSalonOwnerData';
import { useAuthStore } from '../../store/authStore';

// ═══════════════════════════════════════════════════════════════
// ── CONSTANTS ───────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const { width: SCREEN_WIDTH } = Dimensions.get('window');

const COLORS = {
  // — Brand Core —
  primary: '#D4A84B',
  primaryLight: '#F0C96A',
  primaryDark: '#B8903A',

  // — Fonds & Surfaces —
  background: '#000000',
  surface: '#1E1E1E',
  surfaceElevated: '#2A2A2A',
  card: '#1E1E1E',

  // — Textes —
  white: '#ffffff',
  text: '#ffffff',
  textSecondary: '#9A8F88',
  textMuted: '#6B6460',
  textDisabled: '#4A4440',

  // — Statuts —
  success: '#2ECC71',
  successLight: 'rgba(46, 204, 113, 0.12)',
  error: '#C44B2B',
  errorLight: 'rgba(196, 75, 43, 0.12)',
  warning: '#F0C96A',
  info: '#1A6B6B',

  // — Accents —
  teal: '#1A6B6B',
  copper: '#C44B2B',
  black: '#0D0D0D',

  // — Bordures & Séparateurs —
  border: '#2A2A2A',
  borderLight: '#333333',
  divider: '#2A2A2A',

  // — Utilitaires —
  transparent: 'rgba(0, 0, 0, 0)',
  overlay: 'rgba(13, 13, 13, 0.82)',
  shadow: 'rgba(0, 0, 0, 0.45)',

  // Compatibilité locale écran
  surfaceLight: '#2A2A2A',
  secondary: '#F0C96A',
  secondaryLight: 'rgba(240, 201, 106, 0.16)',
  secondaryDark: '#B8903A',
  warningLight: 'rgba(240, 201, 106, 0.16)',
};

// ═══════════════════════════════════════════════════════════════
// ── HELPER FUNCTIONS ────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════

/**
 * Vérifie si le salon est actuellement ouvert basé sur les horaires
 * @param {Object} salon - Objet salon contenant l'info et le schedule
 * @returns {Object} { isOpen: boolean, openTime: string, closeTime: string }
 */
const checkSalonStatus = (salon) => {
  if (!salon?.schedule || !Array.isArray(salon.schedule)) {
    return { isOpen: false, openTime: '09:00', closeTime: '19:00' };
  }

  try {
    // Mapping des jours de la semaine JavaScript (0-6) vers les jours en français de l'API
    const dayNames = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
    
    // Obtenir le jour actuel
    const now = new Date();
    const dayOfWeek = now.getDay(); // 0 = Dimanche, 1 = Lundi, etc.
    const todayName = dayNames[dayOfWeek];
    
    // Trouver le schedule du jour
    const todaySchedule = salon.schedule.find((s) => s.day === todayName);
    
    if (!todaySchedule || todaySchedule.is_closed) {
      console.log(`🕐 [checkSalonStatus] Salon fermé - Jour: ${todayName}, Fermé: ${todaySchedule?.is_closed}`);
      return { isOpen: false, openTime: '09:00', closeTime: '19:00' };
    }

    // Obtenir l'heure actuelle en format HH:MM
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const currentTime = `${hours}:${minutes}`;

    // Comparer les heures (format string : "09:00" < "14:30")
    const isOpen = currentTime >= todaySchedule.hours_start && currentTime < todaySchedule.hours_end;

    console.log(`🕐 [checkSalonStatus] Jour: ${todayName}, Heure actuelle: ${currentTime}, Horaires: ${todaySchedule.hours_start}-${todaySchedule.hours_end}, Ouvert: ${isOpen}`);

    return {
      isOpen,
      openTime: todaySchedule.hours_start,
      closeTime: todaySchedule.hours_end,
    };
  } catch (error) {
    console.error('❌ [checkSalonStatus] Erreur lors de la vérification du statut:', error);
    return { isOpen: false, openTime: '09:00', closeTime: '19:00' };
  }
};

const parseTimeToMinutes = (timeValue) => {
  if (!timeValue) return null;
  const match = String(timeValue).match(/(\d{1,2}):(\d{2})/);
  if (!match) return null;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return null;
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;

  return hours * 60 + minutes;
};

// ── Données de test ─────────────────────────────────────────
const MOCK_SALON = {
  name: 'Beauty Luxe',
  photo: null,
  status: 'open',
  openTime: '09:00',
  closeTime: '19:00',
};

const MOCK_STATS = {
  todayBookings: 6,
  todayRevenue: 1200,
  pendingCount: 2,
};

const MOCK_NEXT_BOOKING = {
  id: 'next1',
  time: '10:00',
  client: 'Salma',
  service: 'Brushing',
  duration: 45,
  price: 100,
};

const MOCK_BOOKINGS = [
  { id: 'b1', time: '10:00', client: 'Salma', service: 'Brushing', status: 'confirmed', price: 100 },
  { id: 'b2', time: '11:00', client: 'Lina', service: 'Coupe', status: 'pending', price: 80 },
  { id: 'b3', time: '13:00', client: 'Sara', service: 'Coloration', status: 'confirmed', price: 200 },
  { id: 'b4', time: '15:00', client: 'Nadia', service: 'Manucure', status: 'pending', price: 80 },
];

const MOCK_NOTIFICATIONS = [
  { id: 'n1', text: 'Nouveau RDV reçu', time: 'Il y a 5 min', icon: 'calendar', type: 'booking' },
  { id: 'n2', text: 'Client a laissé un avis', time: 'Il y a 1h', icon: 'star', type: 'review' },
];

const QUICK_ACTIONS = [
  { id: 'staff', label: 'Gestion\ndes staff', icon: 'users', color: COLORS.primary, bgColor: 'rgba(212,168,75,0.15)', glowColor: 'rgba(212,168,75,0.25)' },
  { id: 'services', label: 'Gérer\nservices', icon: 'scissors', color: COLORS.info, bgColor: 'rgba(59, 130, 246, 0.12)', glowColor: 'rgba(59, 130, 246, 0.2)' },
  { id: 'hours', label: 'Horaires', icon: 'clock', color: COLORS.warning, bgColor: 'rgba(245, 158, 11, 0.12)', glowColor: 'rgba(245, 158, 11, 0.2)' },
  { id: 'bookings', label: 'Réservations', icon: 'calendar', color: COLORS.success, bgColor: 'rgba(16, 185, 129, 0.12)', glowColor: 'rgba(16, 185, 129, 0.2)' },
];

const MENU_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: 'home', screen: null },
  { id: 'bookings', label: 'Réservations', icon: 'calendar', screen: 'SalonBookings' },
  { id: 'services', label: 'Services', icon: 'scissors', screen: 'SalonServices' },
  { id: 'hours', label: 'Horaires', icon: 'clock', screen: 'SalonHours' },
  { id: 'staff', label: 'Staff', icon: 'users', screen: 'SalonOwnerStaff' },
  { id: 'clients', label: 'Clients', icon: 'user-check', screen: 'SalonClients' },
  { id: 'salon', label: 'Mon salon', icon: 'map-pin', screen: 'SalonDetails' },
  { id: 'reviews', label: 'Avis', icon: 'star', screen: 'SalonReviews' },
  { id: 'settings', label: 'Paramètres', icon: 'settings', screen: 'SalonSettings' },
];

// ═══════════════════════════════════════════════════════════════
// ── DRAWER MENU ─────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const DrawerMenu = ({ visible, onClose, salon, activeItem, onNavigate, onLogout, onSwitchToClient }) => {
  const slideAnim = useRef(new Animated.Value(-SCREEN_WIDTH * 0.82)).current;
  const overlayAnim = useRef(new Animated.Value(0)).current;

  // Guard against null or invalid salon object
  if (!salon || typeof salon !== 'object' || !salon.name) {
    return null;
  }

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideAnim, { toValue: 0, friction: 10, tension: 50, useNativeDriver: true }),
        Animated.timing(overlayAnim, { toValue: 1, duration: 250, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, { toValue: -SCREEN_WIDTH * 0.82, duration: 220, useNativeDriver: true }),
        Animated.timing(overlayAnim, { toValue: 0, duration: 220, useNativeDriver: true }),
      ]).start();
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {/* Overlay */}
      <TouchableOpacity
        style={StyleSheet.absoluteFill}
        activeOpacity={1}
        onPress={onClose}
      >
        <Animated.View style={[styles.drawerOverlay, { opacity: overlayAnim }]} />
      </TouchableOpacity>

      {/* Drawer panel */}
      <Animated.View style={[styles.drawerPanel, { transform: [{ translateX: slideAnim }] }]}>
        {/* Gold accent line at top */}
        <View style={styles.drawerAccentLine} />

        {/* Drawer header */}
        <View style={styles.drawerHeader}>
          <View style={styles.drawerAvatarRow}>
            {/* Avatar with gold ring */}
            <View style={styles.drawerAvatarRing}>
              <View style={styles.drawerAvatar}>
                <Text style={styles.drawerAvatarText}>{salon.name.charAt(0)}</Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.drawerCloseBtn}>
              <Feather name="x" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>
          <Text style={styles.drawerSalonName}>{salon.name}</Text>
          <View style={styles.drawerStatusRow}>
            <View style={[styles.drawerStatusDot, salon.status === 'open' ? styles.drawerStatusOpen : styles.drawerStatusClosed]} />
            <Text style={[styles.drawerStatusText, salon.status === 'open' && { color: COLORS.success }]}>
              {salon.status === 'open' ? 'Ouvert maintenant' : 'Fermé'}
            </Text>
          </View>
          {/* Salon role badge */}
          <View style={styles.drawerRoleBadge}>
            <Feather name="briefcase" size={11} color={COLORS.primaryDark} />
            <Text style={styles.drawerRoleBadgeText}>Propriétaire</Text>
          </View>
        </View>

        {/* Elegant Divider */}
        <View style={styles.drawerDividerWrap}>
          <View style={styles.drawerDividerLine} />
          <View style={styles.drawerDividerDot} />
          <View style={styles.drawerDividerLine} />
        </View>

        {/* Menu items */}
        <ScrollView
          style={styles.drawerItemsScroll}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 10 }}
        >
          {MENU_ITEMS.map((item, index) => {
            const isActive = item.id === activeItem;
            return (
              <Animatable.View
                key={item.id}
                animation="fadeInLeft"
                delay={50 + index * 35}
                duration={300}
                useNativeDriver
              >
                <TouchableOpacity
                  style={[styles.drawerItem, isActive && styles.drawerItemActive]}
                  activeOpacity={0.6}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    onNavigate(item);
                  }}
                >
                  <View style={[styles.drawerItemIcon, isActive && styles.drawerItemIconActive]}>
                    <Feather name={item.icon} size={18} color={isActive ? COLORS.white : COLORS.textMuted} />
                  </View>
                  <Text style={[styles.drawerItemLabel, isActive && styles.drawerItemLabelActive]}>
                    {item.label}
                  </Text>
                  {isActive ? (
                    <View style={styles.drawerItemActiveDot} />
                  ) : (
                    <Feather name="chevron-right" size={16} color="rgba(195,156,86,0.2)" />
                  )}
                </TouchableOpacity>
              </Animatable.View>
            );
          })}

          {/* ── Espace Client ────────────────────────────── */}
          <Animatable.View animation="fadeInLeft" delay={380} duration={300} useNativeDriver>
            <View style={styles.clientSpaceSeparator} />
            <TouchableOpacity
              style={styles.clientSpaceBtn}
              activeOpacity={0.7}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onSwitchToClient?.();
              }}
            >
              <View style={styles.clientSpaceIconWrap}>
                <Feather name="arrow-left" size={16} color={COLORS.teal} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.clientSpaceLabel}>Espace Client</Text>
                <Text style={styles.clientSpaceSubLabel}>Revenir à l'accueil client</Text>
              </View>
              <Feather name="chevron-right" size={16} color={COLORS.teal} />
            </TouchableOpacity>
          </Animatable.View>
        </ScrollView>

        {/* Elegant Divider */}
        <View style={styles.drawerDividerWrap}>
          <View style={styles.drawerDividerLine} />
          <View style={styles.drawerDividerDot} />
          <View style={styles.drawerDividerLine} />
        </View>

        {/* Logout button */}
        <Animatable.View animation="fadeIn" delay={400} duration={300} useNativeDriver>
          <TouchableOpacity
            style={styles.drawerLogout}
            activeOpacity={0.6}
            onPress={onLogout}
          >
            <View style={styles.drawerLogoutIconWrap}>
              <Feather name="log-out" size={16} color={COLORS.error} />
            </View>
            <Text style={styles.drawerLogoutText}>Se déconnecter</Text>
          </TouchableOpacity>
        </Animatable.View>

        {/* Footer branding */}
        <View style={styles.drawerFooter}>
          <Text style={styles.drawerFooterBrand}>COIFLY</Text>
          <Text style={styles.drawerVersion}>v1.0 · MVP</Text>
        </View>
      </Animated.View>
    </View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── PENDING VALIDATION SCREEN ───────────────────────────────
// ═══════════════════════════════════════════════════════════════
const PendingValidationScreen = () => {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.1, duration: 1000, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
      ])
    );
    
    const rotate = Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 3000,
        useNativeDriver: true,
      })
    );

    pulse.start();
    rotate.start();
    
    return () => {
      pulse.stop();
      rotate.stop();
    };
  }, []);

  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={styles.pendingContainer}>
      <Animatable.View
        animation="fadeIn"
        duration={800}
        style={styles.pendingContent}
      >
        {/* Animated rings */}
        <View style={styles.pendingRingsContainer}>
          <Animated.View
            style={[
              styles.pendingRingOuter,
              { transform: [{ rotate: spin }, { scale: pulseAnim }] },
            ]}
          />
          <View style={styles.pendingRingMiddle} />
          <View style={styles.pendingIconCircle}>
            <Feather name="clock" size={40} color={COLORS.primary} />
          </View>
        </View>

        {/* Text content */}
        <Animatable.Text
          animation="fadeInUp"
          delay={400}
          style={styles.pendingTitle}
        >
          En attente de validation
        </Animatable.Text>
        
        <Animatable.Text
          animation="fadeInUp"
          delay={600}
          style={styles.pendingSubtitle}
        >
          Votre salon est en cours de vérification par notre équipe.
        </Animatable.Text>

        <Animatable.View
          animation="fadeInUp"
          delay={800}
          style={styles.pendingInfoBox}
        >
          <View style={styles.pendingInfoIcon}>
            <Feather name="info" size={16} color={COLORS.info} />
          </View>
          <Text style={styles.pendingInfoText}>
            Vous recevrez une notification dès que votre salon sera approuvé. Cela prend généralement 24-48 heures.
          </Text>
        </Animatable.View>

        {/* Loading dots */}
        <View style={styles.pendingDotsContainer}>
          {[0, 1, 2].map((i) => (
            <Animatable.View
              key={i}
              animation="pulse"
              iterationCount="infinite"
              delay={i * 200}
              duration={1200}
              style={styles.pendingDot}
            />
          ))}
        </View>
      </Animatable.View>
    </View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── SKELETON COMPONENTS ─────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const SkeletonBox = ({ width, height, borderRadius = 8, style }) => {
  const opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.7, duration: 800, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.3, duration: 800, useNativeDriver: true }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, []);

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: COLORS.border,
          opacity,
        },
        style,
      ]}
    />
  );
};

const DashboardSkeleton = () => (
  <View style={styles.skeletonContainer}>
    {/* Header skeleton */}
    <View style={styles.skeletonHeader}>
      <View style={{ gap: 8 }}>
        <SkeletonBox width={140} height={20} />
        <SkeletonBox width={180} height={14} />
      </View>
      <SkeletonBox width={44} height={44} borderRadius={22} />
    </View>

    {/* Stats skeleton */}
    <View style={styles.skeletonStatsRow}>
      <SkeletonBox width={(SCREEN_WIDTH - 56) / 3} height={90} borderRadius={16} />
      <SkeletonBox width={(SCREEN_WIDTH - 56) / 3} height={90} borderRadius={16} />
      <SkeletonBox width={(SCREEN_WIDTH - 56) / 3} height={90} borderRadius={16} />
    </View>

    {/* Next booking skeleton */}
    <SkeletonBox width={SCREEN_WIDTH - 40} height={140} borderRadius={16} style={{ marginTop: 20, alignSelf: 'center' }} />

    {/* Bookings skeleton */}
    {[1, 2, 3].map((i) => (
      <SkeletonBox key={i} width={SCREEN_WIDTH - 40} height={72} borderRadius={12} style={{ marginTop: 12, alignSelf: 'center' }} />
    ))}
  </View>
);

// ═══════════════════════════════════════════════════════════════
// ── STAT CARD ───────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const StatCard = ({ icon, label, value, suffix = '', color, bgColor, delay }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.95, duration: 80, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, friction: 4, useNativeDriver: true }),
    ]).start();
  };

  return (
    <Animatable.View animation="fadeInUp" delay={delay} duration={450} useNativeDriver style={{ flex: 1 }}>
      <Animated.View style={{ transform: [{ scale: scaleAnim }], flex: 1 }}>
        <TouchableOpacity
          style={styles.statCard}
          activeOpacity={0.85}
          onPress={handlePress}
        >
          {/* Top accent bar */}
          <View style={[styles.statAccentBar, { backgroundColor: color }]} />

          {/* Icon badge */}
          <View style={styles.statCardInner}>
            <View style={[styles.statIconBadge, { backgroundColor: bgColor }]}>
              <View style={[styles.statIconGlow, { shadowColor: color }]}>
                <Feather name={icon} size={18} color={color} />
              </View>
            </View>

            {/* Value */}
            <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
              {value}
            </Text>
            {suffix ? (
              <Text style={[styles.statSuffix, { color }]}>{suffix}</Text>
            ) : null}

            {/* Label */}
            <Text style={styles.statLabel} numberOfLines={2}>{label}</Text>
          </View>

          {/* Corner glow */}
          <View style={[styles.statCardTint, { backgroundColor: color }]} />
        </TouchableOpacity>
      </Animated.View>
    </Animatable.View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── BOOKING CARD (today list) ───────────────────────────────
// ═══════════════════════════════════════════════════════════════
const BookingRow = ({ booking, delay }) => {
  const statusMap = {
    confirmed: { label: 'Confirmé', color: COLORS.success, bgStyle: styles.statusConfirmed },
    pending: { label: 'En attente', color: COLORS.warning, bgStyle: styles.statusPending },
    cancelled: { label: 'Annulé', color: COLORS.error, bgStyle: styles.statusCancelled },
    completed: { label: 'Terminé', color: COLORS.info, bgStyle: styles.statusCompleted },
  };
  const status = statusMap[booking.status] || statusMap.pending;

  return (
    <Animatable.View animation="fadeInUp" delay={delay} duration={350} useNativeDriver>
      <View style={styles.bookingRow}>
        {/* Time */}
        <View style={styles.bookingTimeWrap}>
          <Text style={styles.bookingTime}>{booking.time}</Text>
        </View>

        {/* Info */}
        <View style={styles.bookingInfo}>
          <Text style={styles.bookingClient}>{booking.client?.name || booking.client || 'Client'}</Text>
          <Text style={styles.bookingService}>{booking.service?.name || booking.service || 'Service'}</Text>
        </View>

        {/* Status */}
        <View style={[styles.statusBadge, status.bgStyle]}>
          <View style={[styles.statusDot, { backgroundColor: status.color }]} />
          <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
        </View>
      </View>
    </Animatable.View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── QUICK ACTION BUTTON ─────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const QuickAction = ({ action, onPress, delay }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.92, duration: 80, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, friction: 4, useNativeDriver: true }),
    ]).start();
    onPress(action.id);
  };

  return (
    <Animatable.View animation="fadeInUp" delay={delay} duration={400} useNativeDriver>
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <TouchableOpacity
          style={styles.quickActionBtn}
          onPress={handlePress}
          activeOpacity={0.7}
        >
          {/* Top accent */}
          <View style={[styles.quickActionAccent, { backgroundColor: action.color }]} />
          <View style={[styles.quickActionIcon, { backgroundColor: action.bgColor }]}>
            <View style={{ shadowColor: action.color, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.4, shadowRadius: 6, elevation: 3 }}>
              <Feather name={action.icon} size={22} color={action.color} />
            </View>
          </View>
          <Text style={styles.quickActionLabel}>{action.label}</Text>
          {/* Corner glow */}
          <View style={[styles.quickActionGlow, { backgroundColor: action.color }]} />
        </TouchableOpacity>
      </Animated.View>
    </Animatable.View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── NOTIFICATION ITEM ───────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const NotifItem = ({ notif, delay }) => (
  <Animatable.View animation="fadeInUp" delay={delay} duration={350} useNativeDriver>
    <View style={styles.notifRow}>
      <View style={styles.notifIconWrap}>
        <View style={{ shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.3, shadowRadius: 4, elevation: 2 }}>
          <Feather name={notif.icon} size={16} color={COLORS.primary} />
        </View>
      </View>
      <View style={styles.notifInfo}>
        <Text style={styles.notifText}>{notif.text}</Text>
        <Text style={styles.notifTime}>{notif.time}</Text>
      </View>
      <View style={styles.notifArrow}>
        <Feather name="chevron-right" size={16} color="rgba(195,156,86,0.3)" />
      </View>
    </View>
  </Animatable.View>
);

// ═══════════════════════════════════════════════════════════════
// ── EMPTY STATE ─────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const EmptyState = ({ onAddSlot }) => (
  <Animatable.View animation="fadeIn" duration={500} useNativeDriver>
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIconRing}>
        <View style={styles.emptyIconWrap}>
          <Feather name="calendar" size={40} color={COLORS.primary} />
        </View>
      </View>
      <Text style={styles.emptyTitle}>Aucun rendez-vous aujourd'hui</Text>
      <Text style={styles.emptySubtitle}>
        Ajoutez des disponibilités pour recevoir des réservations.
      </Text>
      <TouchableOpacity style={styles.emptyButton} onPress={onAddSlot} activeOpacity={0.7}>
        <Feather name="plus" size={18} color={COLORS.white} />
        <Text style={styles.emptyButtonText}>Ajouter disponibilité</Text>
      </TouchableOpacity>
    </View>
  </Animatable.View>
);

// ═══════════════════════════════════════════════════════════════
// ── MAIN COMPONENT ──────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const SalonOwnerHomeScreen = ({ route, navigation }) => {
  const { salonId } = route?.params || {};
  const [refreshing, setRefreshing] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const scrollRef = useRef(null);

  // Logs au montage
  useEffect(() => {
    console.log('\n╔════════════════════════════════════════════════════════════════╗');
    console.log('║  📱 SALON OWNER HOME SCREEN MOUNTED                             ║');
    console.log('╚════════════════════════════════════════════════════════════════╝');
    console.log('Route params:', route?.params);
    console.log('Salon ID:', salonId);
  }, [salonId]);

  // Récupérer les données via le hook personnalisé
  const {
    salonInfo,
    bookings,
    stats,
    notifications,
    loading,
    error,
    refreshAll,
  } = useSalonOwnerData(salonId);

  // Afficher une erreur si salonId est manquant
  useEffect(() => {
    if (!salonId) {
      Alert.alert(
        'Erreur',
        'ID du salon manquant. Veuillez réessayer.',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    }
  }, [salonId, navigation]);

  // Logs pour le statut du loading
  useEffect(() => {
    if (loading) {
      console.log('⏳ [SalonOwnerHomeScreen] Chargement en cours...');
    } else {
      console.log('✅ [SalonOwnerHomeScreen] Chargement terminé');
      console.log('   Données disponibles:', {
        salonInfo: !!salonInfo,
        bookings: bookings?.length || 0,
        stats: !!stats,
        notifications: notifications?.length || 0,
      });
    }
  }, [loading, salonInfo, bookings, stats, notifications]);

  // Pull-to-refresh
  const onRefresh = useCallback(async () => {
    console.log('\n🔄 [SalonOwnerHomeScreen] Pull-to-refresh activé');
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await refreshAll();
      console.log('✅ [SalonOwnerHomeScreen] Refresh terminé avec succès');
    } catch (err) {
      console.error('❌ [SalonOwnerHomeScreen] Erreur refresh:', err);
    } finally {
      setRefreshing(false);
    }
  }, [refreshAll]);

  // ── Drawer handlers ─────────────────────────────────────
  const handleOpenDrawer = () => {
    console.log('👆 [SalonOwnerHomeScreen] Ouverture du drawer');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setDrawerOpen(true);
  };

  const handleCloseDrawer = () => {
    console.log('👆 [SalonOwnerHomeScreen] Fermeture du drawer');
    setDrawerOpen(false);
  };

  const handleDrawerNavigate = (item) => {
    console.log('👆 [SalonOwnerHomeScreen] Navigation menu:', item.label, '→', item.screen);
    setDrawerOpen(false);
    if (item.id === 'dashboard') return; // already on dashboard
    if (item.screen) {
      setTimeout(() => navigation.navigate(item.screen, { salonId }), 250);
    } else {
      setTimeout(() => {
        Alert.alert(item.label, 'Fonctionnalité à venir dans la prochaine version.');
      }, 250);
    }
  };

  const handleLogout = () => {
    console.log('👆 [SalonOwnerHomeScreen] Tentative de déconnexion');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setDrawerOpen(false);
    setTimeout(() => {
      Alert.alert(
        'Se déconnecter',
        'Voulez-vous vraiment vous déconnecter ?',
        [
          { text: 'Non', style: 'cancel' },
          { 
            text: 'Oui', 
            style: 'destructive', 
            onPress: async () => {
              console.log('👆 [SalonOwnerHomeScreen] Déconnexion confirmée');
              const logout = useAuthStore.getState().logout;
              await logout();
              setTimeout(() => {
                navigation.reset({ index: 0, routes: [{ name: 'Welcome' }] });
              }, 500);
            } 
          },
        ]
      );
    }, 250);
  };

  const handleQuickAction = (actionId) => {
    console.log('👆 [SalonOwnerHomeScreen] Action rapide:', actionId);
    switch (actionId) {
      case 'staff':
        console.log('   → Navigation vers SalonOwnerStaff');
        navigation.navigate('SalonOwnerStaff', { salonId });
        break;
      case 'services':
        console.log('   → Navigation vers SalonServices');
        navigation.navigate('SalonServices', { salonId });
        break;
      case 'hours':
        console.log('   → Navigation vers SalonHours');
        navigation.navigate('SalonHours', { salonId });
        break;
      case 'bookings':
        console.log('   → Navigation vers SalonBookings');
        navigation.navigate('SalonBookings', { salonId });
        break;
      case 'notifications':
        console.log('   → Navigation vers SalonNotifications');
        navigation.navigate('SalonNotifications', { salonId });
        break;
    }
  };

  const handleNotificationPress = () => {
    console.log('👆 [SalonOwnerHomeScreen] Ouvrir notifications');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate('SalonNotifications', { salonId });
  };

  // Afficher une erreur si applicable
  useEffect(() => {
    if (error) {
      console.error('❌ [SalonOwnerHomeScreen] Erreur globale:', error);
    }
  }, [error]);

  // ── Données pour affichage ───────────────────────────
  // Calculer le statut du salon basé sur les horaires réels
  const salonStatusInfo = salonInfo ? checkSalonStatus(salonInfo) : { isOpen: false, openTime: '09:00', closeTime: '19:00' };
  
  const displaySalon = {
    ...(salonInfo || MOCK_SALON),
    status: salonStatusInfo.isOpen ? 'open' : 'closed',
    openTime: salonStatusInfo.openTime,
    closeTime: salonStatusInfo.closeTime,
  };
  
  const displayBookings = bookings || [];
  const displayStats = stats || MOCK_STATS;
  const displayNotifications = notifications || [];
  
  // Prochain RDV: plus proche dans le futur (tri par heure), sans actions owner.
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const activeBookings = (bookings || []).filter((b) => b.status !== 'cancelled' && b.status !== 'completed');
  const bookingsWithTime = activeBookings
    .map((b) => ({ booking: b, minutes: parseTimeToMinutes(b.time) }))
    .filter((item) => item.minutes !== null);
  const futureSortedBookings = bookingsWithTime
    .filter((item) => item.minutes > currentMinutes)
    .sort((a, b) => a.minutes - b.minutes);
  const nextPendingBooking = futureSortedBookings[0]?.booking || null;
  
  const showEmpty = displayBookings.length === 0;

  // Ensure stat values are numbers (defensive against unexpected object values)
  const statTodayBookings = typeof displayStats?.total_bookings_today === 'number' ? displayStats.total_bookings_today : (displayStats?.todayBookings || 0);
  const statRevenue = typeof displayStats?.total_revenue === 'number' ? displayStats.total_revenue : (displayStats?.todayRevenue || 0);
  const statPending = typeof displayStats?.pending_bookings === 'number' ? displayStats.pending_bookings : (displayStats?.pendingCount || 0);

  // Logs d'affichage
  useEffect(() => {
    console.log('\n📊 [SalonOwnerHomeScreen] État de l\'écran:');
    console.log('   Loading:', loading);
    console.log('   Salon:', displaySalon?.name || '?');
    console.log('   Réservations:', displayBookings?.length || 0);
    console.log('   Revenus:', statRevenue);
    console.log('   En attente:', statPending);
    console.log('');
  }, [loading, displaySalon, displayBookings, statRevenue, statPending]);

  // ═══════════════════════════════════════════════════════════
  // ── RENDER ────────────────────────────────────────────────
  // ═══════════════════════════════════════════════════════════
  if (loading) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />
        <DashboardSkeleton />
      </View>
    );
  }

  // Vérifier si le salon n'existe pas (en attente de validation)
  if (error && (error.includes('salon_not_found') || error.includes('n\'existe pas') || error.includes('Le salon n\'existe pas'))) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />
        <PendingValidationScreen />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />

      {/* ── HEADER ──────────────────────────────────────── */}
      <Animatable.View animation="fadeInDown" duration={400} useNativeDriver>
        <View style={styles.header}>
          {/* Top gold accent */}
          <View style={styles.headerAccent} />
          <View style={styles.headerContent}>
            <View style={styles.headerLeft}>
              {/* Hamburger menu button */}
              <TouchableOpacity
                style={styles.hamburgerBtn}
                onPress={handleOpenDrawer}
                activeOpacity={0.7}
              >
                <View style={styles.hamburgerLines}>
                  <View style={styles.hamburgerLine} />
                  <View style={[styles.hamburgerLine, styles.hamburgerLineShort]} />
                  <View style={styles.hamburgerLine} />
                </View>
              </TouchableOpacity>
              {/* Salon avatar with gold ring */}
              <View style={styles.salonAvatarRing}>
                <View style={styles.salonAvatar}>
                  <Text style={styles.salonAvatarText}>
                    {displaySalon?.name?.charAt(0) || 'S'}
                  </Text>
                </View>
              </View>
              <View style={styles.headerInfo}>
                <Text style={styles.salonName}>{displaySalon?.name || 'Mon Salon'}</Text>
                <View style={styles.statusRow}>
                  <View style={[styles.statusIndicator, displaySalon?.status === 'open' ? styles.statusOpen : styles.statusClosed]} />
                  <Text style={[styles.statusLabel, displaySalon?.status === 'open' && { color: COLORS.success }]}>
                    {displaySalon?.status === 'open'
                      ? `Ouvert · ${displaySalon?.openTime || '09:00'} – ${displaySalon?.closeTime || '19:00'}`
                      : 'Fermé'}
                  </Text>
                </View>
              </View>
            </View>

            {/* Notification bell */}
            <TouchableOpacity
              style={styles.notifButton}
              onPress={handleNotificationPress}
              activeOpacity={0.7}
            >
              <Feather name="bell" size={20} color={COLORS.primary} />
              {statPending > 0 && (
                <View style={styles.notifBadge}>
                  <Text style={styles.notifBadgeText}>{statPending}</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Animatable.View>

      {/* ── BODY ────────────────────────────────────────── */}
      <ScrollView
        ref={scrollRef}
        style={styles.body}
        contentContainerStyle={styles.bodyContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
        }
      >
        {/* ── STAT CARDS ──────────────────────────────── */}
        <View style={styles.statsRow}>
          <StatCard
            icon="calendar"
            label="RDV aujourd'hui"
            value={statTodayBookings}
            color={COLORS.primary}
            bgColor={COLORS.primaryLight}
            delay={100}
          />
          
          <StatCard
            icon="clock"
            label="En attente"
            value={statPending}
            color={COLORS.warning}
            bgColor={COLORS.warningLight}
            delay={300}
          />
        </View>

        {showEmpty ? (
          <EmptyState onAddSlot={() => handleQuickAction('slot')} />
        ) : (
          <>
            {/* ── PROCHAIN RDV ──────────────────────────── */}
            {nextPendingBooking && (
              <Animatable.View animation="fadeInUp" delay={350} duration={400} useNativeDriver>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Prochain rendez-vous</Text>
                </View>

                <View style={styles.nextBookingCard}>
                  {/* Time badge */}
                  <View style={styles.nextBookingTop}>
                    <View style={styles.nextTimeBadge}>
                      <Feather name="clock" size={14} color={COLORS.primary} />
                      <Text style={styles.nextTimeText}>{nextPendingBooking?.time || '10:00'}</Text>
                    </View>
                    <Text style={styles.nextPrice}>{nextPendingBooking?.service?.price || nextPendingBooking?.price || 100} MAD</Text>
                  </View>

                  {/* Client info */}
                  <View style={styles.nextClientRow}>
                    <View style={styles.nextClientAvatar}>
                      <Text style={styles.nextClientAvatarText}>
                        {(nextPendingBooking?.client?.name || 'C').charAt(0)}
                      </Text>
                    </View>
                    <View style={styles.nextClientInfo}>
                      <Text style={styles.nextClientName}>{nextPendingBooking?.client?.name || 'Client'}</Text>
                      <Text style={styles.nextServiceName}>{nextPendingBooking?.service?.name || 'Service'}</Text>
                    </View>
                  </View>

                  <View style={[styles.statusBadge, nextPendingBooking?.status === 'confirmed' ? styles.statusConfirmed : styles.statusPending]}>
                    <View style={[styles.statusDot, { backgroundColor: nextPendingBooking?.status === 'confirmed' ? COLORS.success : COLORS.warning }]} />
                    <Text style={[styles.statusText, { color: nextPendingBooking?.status === 'confirmed' ? COLORS.success : COLORS.warning }]}>
                      {nextPendingBooking?.status === 'confirmed' ? 'Confirmé' : 'En attente'}
                    </Text>
                  </View>
                </View>
              </Animatable.View>
            )}

            {/* ── RDV DU JOUR ──────────────────────────── */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Rendez-vous du jour</Text>
              <Text style={styles.sectionCount}>{displayBookings.length} RDV</Text>
            </View>

            <View style={styles.bookingsList}>
              {displayBookings.map((booking, index) => (
                <BookingRow
                  key={booking.id}
                  booking={booking}
                  delay={400 + index * 60}
                />
              ))}
            </View>
          </>
        )}

        {/* ── ACTIONS RAPIDES ──────────────────────────── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Actions rapides</Text>
        </View>

        <View style={styles.quickActionsGrid}>
          {QUICK_ACTIONS.map((action, index) => (
            <QuickAction
              key={action.id}
              action={action}
              onPress={handleQuickAction}
              delay={500 + index * 60}
            />
          ))}
        </View>

        {/* ── NOTIFICATIONS ────────────────────────────── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Notifications</Text>
          <TouchableOpacity onPress={handleNotificationPress} activeOpacity={0.6}>
            <Text style={styles.seeAllLink}>Voir tout</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.notifsCard}>
          {displayNotifications.map((notif, index) => (
            <NotifItem key={notif.id} notif={notif} delay={600 + index * 60} />
          ))}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* ── DRAWER MENU ─────────────────────────────────── */}
      <DrawerMenu
        visible={drawerOpen}
        onClose={handleCloseDrawer}
        salon={displaySalon}
        activeItem="dashboard"
        onNavigate={handleDrawerNavigate}
        onLogout={handleLogout}
        onSwitchToClient={() => {
          handleCloseDrawer();
          setTimeout(() => navigation.navigate('Home'), 250);
        }}
      />
    </View>
  );
  
  // Logs pour indiquer que le rendu s'affiche
  console.log('✨ [SalonOwnerHomeScreen] RENDU COMPLET - Page affichée');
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

  // ── Pending Validation ─────────────────────────────
  pendingContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
  },
  pendingContent: {
    alignItems: 'center',
    width: '100%',
  },
  pendingRingsContainer: {
    width: 180,
    height: 180,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 40,
  },
  pendingRingOuter: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    borderWidth: 2,
    borderColor: `${COLORS.primary}40`,
    borderStyle: 'dashed',
  },
  pendingRingMiddle: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 2,
    borderColor: `${COLORS.primary}30`,
    backgroundColor: `${COLORS.primary}05`,
  },
  pendingIconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: `${COLORS.primary}15`,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: `${COLORS.primary}40`,
  },
  pendingTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 12,
    letterSpacing: 0.3,
  },
  pendingSubtitle: {
    fontSize: 15,
    fontWeight: '500',
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 30,
  },
  pendingInfoBox: {
    flexDirection: 'row',
    backgroundColor: `${COLORS.info}10`,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: `${COLORS.info}30`,
    gap: 12,
    width: '100%',
  },
  pendingInfoIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: `${COLORS.info}20`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pendingInfoText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.textSecondary,
    lineHeight: 19,
  },
  pendingDotsContainer: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 30,
  },
  pendingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
  },

  // ── Header ─────────────────────────────────────────
  header: {
    backgroundColor: '#111118',
    paddingTop: 50,
    paddingBottom: 0,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(195, 156, 86, 0.12)',
    overflow: 'hidden',
  },
  headerAccent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 2.5,
    backgroundColor: COLORS.primary,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  hamburgerBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(195, 156, 86, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(195, 156, 86, 0.15)',
  },
  hamburgerLines: {
    gap: 5,
    alignItems: 'flex-start',
  },
  hamburgerLine: {
    width: 18,
    height: 2,
    borderRadius: 1,
    backgroundColor: COLORS.primary,
  },
  hamburgerLineShort: {
    width: 12,
  },
  salonAvatarRing: {
    width: 46,
    height: 46,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  salonAvatar: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#1E1E2E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  salonAvatarText: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.primary,
  },
  headerInfo: {
    gap: 4,
    flex: 1,
  },
  salonName: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.white,
    letterSpacing: -0.3,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusIndicator: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusOpen: {
    backgroundColor: COLORS.success,
    shadowColor: COLORS.success,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 4,
    elevation: 2,
  },
  statusClosed: {
    backgroundColor: COLORS.error,
  },
  statusLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  notifButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(195, 156, 86, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderWidth: 1,
    borderColor: 'rgba(195, 156, 86, 0.15)',
  },
  notifBadge: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.error,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#111118',
    shadowColor: COLORS.error,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 4,
    elevation: 3,
  },
  notifBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.white,
  },

  // ── Body ───────────────────────────────────────────
  body: {
    flex: 1,
  },
  bodyContent: {
    paddingHorizontal: 18,
    paddingTop: 22,
  },

  // ── Stats ──────────────────────────────────────────
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 26,
    width: '100%',
  },
  statCard: {
    flex: 1,
    backgroundColor: '#151520',
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.04)',
  },
  statAccentBar: {
    height: 3,
    width: '100%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  statCardInner: {
    padding: 14,
    paddingTop: 14,
    alignItems: 'flex-start',
  },
  statIconBadge: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  statIconGlow: {
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 6,
    elevation: 3,
  },
  statCardTint: {
    position: 'absolute',
    bottom: -10,
    right: -10,
    width: 60,
    height: 60,
    borderRadius: 30,
    opacity: 0.08,
  },
  statValue: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.white,
    letterSpacing: -1,
    lineHeight: 30,
  },
  statSuffix: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginTop: 2,
    textTransform: 'uppercase',
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.textMuted,
    marginTop: 4,
    lineHeight: 15,
  },

  // ── Section Headers ────────────────────────────────
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    marginTop: 6,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.white,
    letterSpacing: -0.2,
  },
  sectionCount: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
    backgroundColor: 'rgba(195, 156, 86, 0.1)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
    overflow: 'hidden',
  },
  seeAllLink: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },

  // ── Next Booking Card ──────────────────────────────
  nextBookingCard: {
    backgroundColor: '#151520',
    borderRadius: 20,
    padding: 20,
    marginBottom: 24,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
    borderWidth: 1,
    borderColor: 'rgba(195, 156, 86, 0.12)',
  },
  nextBookingTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  nextTimeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(195, 156, 86, 0.12)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(195, 156, 86, 0.2)',
  },
  nextTimeText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
  },
  nextPrice: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.white,
  },
  nextClientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 18,
  },
  nextClientAvatar: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(195, 156, 86, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(195, 156, 86, 0.15)',
  },
  nextClientAvatarText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
  },
  nextClientInfo: {
    gap: 3,
  },
  nextClientName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.white,
  },
  nextServiceName: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.textMuted,
  },
  nextActions: {
    flexDirection: 'row',
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.2)',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.error,
  },
  confirmBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: COLORS.success,
    shadowColor: COLORS.success,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  confirmBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.white,
  },

  // ── Bookings List ──────────────────────────────────
  bookingsList: {
    backgroundColor: '#151520',
    borderRadius: 18,
    overflow: 'hidden',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 3,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.04)',
  },
  bookingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.04)',
  },
  bookingTimeWrap: {
    width: 66,
    paddingVertical: 7,
    paddingHorizontal: 10,
    backgroundColor: 'rgba(195, 156, 86, 0.08)',
    borderRadius: 10,
    alignItems: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: 'rgba(195, 156, 86, 0.12)',
  },
  bookingTime: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  bookingInfo: {
    flex: 1,
    gap: 3,
  },
  bookingClient: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.white,
  },
  bookingService: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.textMuted,
  },
  bookingActions: {
    flexDirection: 'row',
    gap: 7,
  },
  confirmMiniBtn: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: COLORS.success,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.success,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  cancelMiniBtn: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.25)',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  statusConfirmed: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.2)',
  },
  statusPending: {
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.2)',
  },
  statusCancelled: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.2)',
  },
  statusCompleted: {
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.2)',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },

  // ── Quick Actions ──────────────────────────────────
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 26,
  },
  quickActionBtn: {
    width: (SCREEN_WIDTH - 46) / 2,
    backgroundColor: '#151520',
    borderRadius: 18,
    padding: 18,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 3,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.04)',
    overflow: 'hidden',
  },
  quickActionAccent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 2.5,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
  },
  quickActionIcon: {
    width: 52,
    height: 52,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  quickActionLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 17,
  },
  quickActionGlow: {
    position: 'absolute',
    bottom: -15,
    right: -15,
    width: 50,
    height: 50,
    borderRadius: 25,
    opacity: 0.06,
  },

  // ── Notifications ──────────────────────────────────
  notifsCard: {
    backgroundColor: '#151520',
    borderRadius: 18,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 3,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.04)',
  },
  notifRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.04)',
  },
  notifIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(195, 156, 86, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: 'rgba(195, 156, 86, 0.15)',
  },
  notifInfo: {
    flex: 1,
    gap: 3,
  },
  notifText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.white,
  },
  notifTime: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.textMuted,
  },
  notifArrow: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(195, 156, 86, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Empty State ────────────────────────────────────
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 44,
    paddingHorizontal: 24,
  },
  emptyIconRing: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 2,
    borderColor: 'rgba(195, 156, 86, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
  },
  emptyIconWrap: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: 'rgba(195, 156, 86, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.white,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 26,
    paddingVertical: 14,
    borderRadius: 14,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  emptyButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.white,
  },

  // ── Skeleton ───────────────────────────────────────
  skeletonContainer: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 54,
    backgroundColor: COLORS.background,
  },
  skeletonHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 30,
  },
  skeletonStatsRow: {
    flexDirection: 'row',
    gap: 10,
  },

  // ── Drawer ─────────────────────────────────────────
  drawerOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  drawerPanel: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: SCREEN_WIDTH * 0.82,
    height: '100%',
    backgroundColor: '#111118',
    paddingTop: 54,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 12,
  },
  drawerAccentLine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: COLORS.primary,
  },
  drawerHeader: {
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  drawerAvatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  drawerAvatarRing: {
    width: 62,
    height: 62,
    borderRadius: 20,
    borderWidth: 2.5,
    borderColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  drawerAvatar: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: '#1E1E2E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerAvatarText: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.primary,
  },
  drawerCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  drawerSalonName: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.white,
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  drawerStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 14,
  },
  drawerStatusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  drawerStatusOpen: {
    backgroundColor: COLORS.success,
    shadowColor: COLORS.success,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 4,
    elevation: 2,
  },
  drawerStatusClosed: {
    backgroundColor: COLORS.error,
  },
  drawerStatusText: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.textMuted,
  },
  drawerRoleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(195, 156, 86, 0.12)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    gap: 6,
  },
  drawerRoleBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.primaryLight,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  drawerDividerWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginVertical: 8,
  },
  drawerDividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(195, 156, 86, 0.1)',
  },
  drawerDividerDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(195, 156, 86, 0.3)',
    marginHorizontal: 10,
  },
  drawerItemsScroll: {
    flex: 1,
    paddingTop: 6,
  },
  drawerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginHorizontal: 12,
    marginVertical: 2,
    borderRadius: 14,
  },
  drawerItemActive: {
    backgroundColor: 'rgba(195, 156, 86, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(195, 156, 86, 0.2)',
  },
  drawerItemIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  drawerItemIconActive: {
    backgroundColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 4,
  },
  drawerItemLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  drawerItemLabelActive: {
    color: COLORS.white,
    fontWeight: '700',
  },
  drawerItemActiveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.primary,
  },
  drawerLogout: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 13,
    marginHorizontal: 12,
    marginVertical: 4,
    borderRadius: 14,
    backgroundColor: 'rgba(239, 68, 68, 0.07)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.1)',
  },
  drawerLogoutIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerLogoutText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.error,
  },

  // ── Client Space Button ────────────────────────────────────
  clientSpaceSeparator: {
    height: 1,
    backgroundColor: 'rgba(26,107,107,0.2)',
    marginHorizontal: 24,
    marginVertical: 6,
  },
  clientSpaceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 12,
    marginBottom: 6,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(26,107,107,0.35)',
    backgroundColor: 'rgba(26,107,107,0.08)',
    gap: 12,
  },
  clientSpaceIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: 'rgba(26,107,107,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  clientSpaceLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  clientSpaceSubLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  drawerFooter: {
    alignItems: 'center',
    paddingVertical: 16,
    paddingBottom: 28,
  },
  drawerFooterBrand: {
    fontSize: 14,
    fontWeight: '800',
    color: 'rgba(195, 156, 86, 0.25)',
    letterSpacing: 4,
    textTransform: 'uppercase',
  },
  drawerVersion: {
    fontSize: 10,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.12)',
    textAlign: 'center',
    marginTop: 4,
  },
});

export default SalonOwnerHomeScreen;
