import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  RefreshControl,
  Alert,
  Animated,
  Modal,
  Linking,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Animatable from 'react-native-animatable';
import { Swipeable } from 'react-native-gesture-handler';
import { useSalonBookings } from '../../hooks/useSalonBookings';

// ═══════════════════════════════════════════════════════════════
// ── CONSTANTS ───────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const { width: SCREEN_WIDTH } = Dimensions.get('window');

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

const FILTERS = [
  { id: 'today', label: "Aujourd'hui" },
  { id: 'tomorrow', label: 'Demain' },
  { id: 'week', label: 'Semaine' },
  { id: 'pending', label: 'En attente' },
];

// ── Données test ─────────────────────────────────────────
const MOCK_BOOKINGS_TODAY = [
  {
    id: 1,
    time: '10:00',
    client: 'Salma',
    phone: '+212 6 12 34 56 78',
    service: 'Brushing',
    price: 120,
    status: 'confirmed',
    notes: 'Cheveux longs, préfère un brushing lisse.',
  },
  {
    id: 2,
    time: '11:00',
    client: 'Lina',
    phone: '+212 6 98 76 54 32',
    service: 'Coupe',
    price: 80,
    status: 'pending',
    notes: '',
  },
  {
    id: 3,
    time: '13:30',
    client: 'Sara',
    phone: '+212 6 55 44 33 22',
    service: 'Coloration',
    price: 300,
    status: 'confirmed',
    notes: 'Coloration blond doré, déjà venue.',
  },
  {
    id: 4,
    time: '15:00',
    client: 'Nadia',
    phone: '+212 6 77 88 99 00',
    service: 'Manucure',
    price: 150,
    status: 'pending',
    notes: 'Première visite.',
  },
];

const MOCK_BOOKINGS_TOMORROW = [
  {
    id: 5,
    time: '09:30',
    client: 'Amina',
    phone: '+212 6 11 22 33 44',
    service: 'Soin capillaire',
    price: 200,
    status: 'confirmed',
    notes: '',
  },
  {
    id: 6,
    time: '14:00',
    client: 'Fatima',
    phone: '+212 6 55 66 77 88',
    service: 'Brushing + Coupe',
    price: 180,
    status: 'pending',
    notes: 'Souhaite une coupe courte.',
  },
];

const MOCK_BOOKINGS_WEEK = [
  ...MOCK_BOOKINGS_TODAY,
  ...MOCK_BOOKINGS_TOMORROW,
  {
    id: 7,
    time: '10:00',
    client: 'Yasmine',
    phone: '+212 6 22 33 44 55',
    service: 'Maquillage',
    price: 250,
    status: 'confirmed',
    notes: 'Maquillage pour mariage.',
  },
];

// ── Calendar mock data ──────────────────────────────────────
const generateWeekDays = () => {
  const days = [];
  const dayNames = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
  const today = new Date();
  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    days.push({
      id: i,
      dayName: dayNames[d.getDay()],
      dayNum: d.getDate(),
      isToday: i === 0,
    });
  }
  return days;
};

const WEEK_DAYS = generateWeekDays();

// ═══════════════════════════════════════════════════════════════
// ── SKELETON ────────────────────────────────────────────────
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
        { width, height, borderRadius, backgroundColor: COLORS.border, opacity },
        style,
      ]}
    />
  );
};

const BookingsSkeleton = () => (
  <View style={styles.skeletonContainer}>
    {/* Filter skeleton */}
    <View style={styles.skeletonFilters}>
      {[1, 2, 3, 4].map((i) => (
        <SkeletonBox key={i} width={85} height={36} borderRadius={20} />
      ))}
    </View>
    {/* Cards skeleton */}
    {[1, 2, 3, 4].map((i) => (
      <SkeletonBox
        key={i}
        width={SCREEN_WIDTH - 40}
        height={120}
        borderRadius={16}
        style={{ marginBottom: 12, alignSelf: 'center' }}
      />
    ))}
  </View>
);

// ═══════════════════════════════════════════════════════════════
// ── EMPTY STATE ─────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const EmptyBookings = ({ onAddSlot }) => (
  <Animatable.View animation="fadeIn" duration={500} useNativeDriver>
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIconRing}>
        <View style={styles.emptyIconWrap}>
          <Feather name="calendar" size={44} color={COLORS.primary} />
        </View>
      </View>
      <Text style={styles.emptyTitle}>Aucune réservation</Text>
      <Text style={styles.emptySubtitle}>
        Aucun rendez-vous pour cette période.{'\n'}Ajoutez des créneaux pour recevoir des réservations.
      </Text>
      <TouchableOpacity style={styles.emptyButton} onPress={onAddSlot} activeOpacity={0.8}>
        <Feather name="plus" size={18} color={COLORS.white} />
        <Text style={styles.emptyButtonText}>Ajouter créneau</Text>
      </TouchableOpacity>
    </View>
  </Animatable.View>
);

// ═══════════════════════════════════════════════════════════════
// ── BOOKING CARD ────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const BookingCard = ({ booking, onConfirm, onCancel, onDetail, delay }) => {
  const swipeRef = useRef(null);
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const isConfirmed = booking.status === 'confirmed';
  const isPending = booking.status === 'pending';
  const isCancelled = booking.status === 'cancelled';

  const statusColor = isConfirmed
    ? COLORS.success
    : isPending
    ? COLORS.warning
    : COLORS.error;

  const statusBg = isConfirmed
    ? COLORS.successLight
    : isPending
    ? COLORS.warningLight
    : COLORS.errorLight;

  const statusLabel = isConfirmed
    ? 'Confirmé'
    : isPending
    ? 'En attente'
    : 'Annulé';

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.97, duration: 80, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, friction: 4, useNativeDriver: true }),
    ]).start();
    onDetail(booking);
  };

  // ── Swipe right → Confirm ───────────────────────────
  const renderLeftActions = (progress) => {
    if (!isPending) return null;
    const translateX = progress.interpolate({
      inputRange: [0, 1],
      outputRange: [-80, 0],
    });
    return (
      <Animated.View style={[styles.swipeAction, styles.swipeConfirm, { transform: [{ translateX }] }]}>
        <Feather name="check" size={22} color={COLORS.white} />
        <Text style={styles.swipeActionText}>Confirmer</Text>
      </Animated.View>
    );
  };

  // ── Swipe left → Cancel ─────────────────────────────
  const renderRightActions = (progress) => {
    if (!isPending) return null;
    const translateX = progress.interpolate({
      inputRange: [0, 1],
      outputRange: [80, 0],
    });
    return (
      <Animated.View style={[styles.swipeAction, styles.swipeCancel, { transform: [{ translateX }] }]}>
        <Feather name="x" size={22} color={COLORS.white} />
        <Text style={styles.swipeActionText}>Annuler</Text>
      </Animated.View>
    );
  };

  const handleSwipeLeft = () => {
    if (isPending) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onConfirm(booking.id);
      swipeRef.current?.close();
    }
  };

  const handleSwipeRight = () => {
    if (isPending) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      onCancel(booking.id);
      swipeRef.current?.close();
    }
  };

  const cardContent = (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <TouchableOpacity
        style={styles.bookingCard}
        onPress={handlePress}
        activeOpacity={0.85}
      >
        {/* Accent bar */}
        <View style={[styles.cardAccentBar, { backgroundColor: statusColor }]} />

        {/* Row 1: Time + Status */}
        <View style={styles.cardTopRow}>
          <View style={styles.cardTimeWrap}>
            <View style={styles.cardTimeIconWrap}>
              <Feather name="clock" size={13} color={COLORS.primary} />
            </View>
            <Text style={styles.cardTime}>{booking.time}</Text>
          </View>
          <View style={[styles.cardStatusBadge, { backgroundColor: `${statusColor}18` }]}>
            <View style={[styles.cardStatusDot, { backgroundColor: statusColor, shadowColor: statusColor, shadowOpacity: 0.6, shadowRadius: 3 }]} />
            <Text style={[styles.cardStatusText, { color: statusColor }]}>{statusLabel}</Text>
          </View>
        </View>

        {/* Row 2: Client + Service + Price */}
        <View style={styles.cardMiddleRow}>
          <View style={styles.cardAvatarRing}>
            <View style={styles.cardClientAvatar}>
              <Text style={styles.cardClientAvatarText}>
                {(typeof booking.client === 'string' 
                  ? booking.client 
                  : booking.client?.name || 'N').charAt(0).toUpperCase()}
              </Text>
            </View>
          </View>
          <View style={styles.cardClientInfo}>
            <Text style={styles.cardClientName}>
              {typeof booking.client === 'string' 
                ? booking.client 
                : booking.client?.name || 'Client inconnu'}
            </Text>
            <View style={styles.cardServiceRow}>
              <Feather name="scissors" size={11} color={COLORS.textMuted} />
              <Text style={styles.cardServiceName}>
                {typeof booking.service === 'string' 
                  ? booking.service 
                  : booking.service?.name || 'Service inconnu'}
              </Text>
            </View>
          </View>
          <View style={styles.cardPriceWrap}>
            <Text style={styles.cardPrice}>{booking.price}</Text>
            <Text style={styles.cardPriceCurrency}>MAD</Text>
          </View>
        </View>

        {/* Row 3: Actions (pending only) */}
        {isPending && (
          <View style={styles.cardActions}>
            <TouchableOpacity
              style={styles.cardConfirmBtn}
              onPress={() => {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                onConfirm(booking.id);
              }}
              activeOpacity={0.7}
            >
              <Feather name="check" size={16} color={COLORS.white} />
              <Text style={styles.cardConfirmBtnText}>Confirmer</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cardCancelBtn}
              onPress={() => onCancel(booking.id)}
              activeOpacity={0.7}
            >
              <Feather name="x" size={16} color={COLORS.error} />
              <Text style={styles.cardCancelBtnText}>Annuler</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cardDetailBtn}
              onPress={() => onDetail(booking)}
              activeOpacity={0.7}
            >
              <Feather name="eye" size={16} color={COLORS.primary} />
              <Text style={styles.cardDetailBtnText}>Détails</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Corner glow */}
        <View style={[styles.cardCornerGlow, { backgroundColor: statusColor }]} />
      </TouchableOpacity>
    </Animated.View>
  );

  return (
    <Animatable.View animation="fadeInUp" delay={delay} duration={350} useNativeDriver>
      {isPending ? (
        <Swipeable
          ref={swipeRef}
          renderLeftActions={renderLeftActions}
          renderRightActions={renderRightActions}
          onSwipeableOpen={(direction) => {
            if (direction === 'left') handleSwipeLeft();
            else handleSwipeRight();
          }}
          overshootLeft={false}
          overshootRight={false}
          friction={2}
        >
          {cardContent}
        </Swipeable>
      ) : (
        cardContent
      )}
    </Animatable.View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── DETAIL MODAL ────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const BookingDetailModal = ({ visible, booking, onClose, onConfirm, onCancel }) => {
  if (!booking) return null;

  const isConfirmed = booking.status === 'confirmed';
  const isPending = booking.status === 'pending';

  const statusColor = isConfirmed ? COLORS.success : isPending ? COLORS.warning : COLORS.error;
  const statusBg = isConfirmed ? COLORS.successLight : isPending ? COLORS.warningLight : COLORS.errorLight;
  const statusLabel = isConfirmed ? 'Confirmé' : isPending ? 'En attente' : 'Annulé';

  const handleCall = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (booking.phone) {
      Linking.openURL(`tel:${booking.phone.replace(/\s/g, '')}`);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={onClose} />
        <Animatable.View animation="slideInUp" duration={300} useNativeDriver style={styles.modalContent}>
          {/* Handle bar */}
          <View style={styles.modalHandle} />
          {/* Gold accent */}
          <View style={styles.modalAccentLine} />

          {/* Header */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Détails du rendez-vous</Text>
            <TouchableOpacity onPress={onClose} style={styles.modalCloseBtn} activeOpacity={0.7}>
              <Feather name="x" size={18} color={COLORS.primary} />
            </TouchableOpacity>
          </View>

          {/* Status badge */}
          <View style={[styles.modalStatusBadge, { backgroundColor: `${statusColor}18` }]}>
            <View style={[styles.cardStatusDot, { backgroundColor: statusColor, shadowColor: statusColor, shadowOpacity: 0.6, shadowRadius: 3 }]} />
            <Text style={[styles.modalStatusText, { color: statusColor }]}>{statusLabel}</Text>
          </View>

          {/* Client info */}
          <View style={styles.modalSection}>
            <View style={styles.modalClientRow}>
              <View style={styles.modalAvatarRing}>
              <View style={styles.modalClientAvatar}>
                <Text style={styles.modalClientAvatarText}>
                  {(typeof booking.client === 'string' 
                    ? booking.client 
                    : booking.client?.name || 'N').charAt(0).toUpperCase()}
                </Text>
              </View>
              </View>
              <View style={styles.modalClientInfo}>
                <Text style={styles.modalClientName}>
                  {typeof booking.client === 'string' 
                    ? booking.client 
                    : booking.client?.name || 'Client inconnu'}
                </Text>
                <Text style={styles.modalClientPhone}>
                  {booking.phone || (typeof booking.client === 'object' ? booking.client?.phone : 'N/A')}
                </Text>
              </View>
            </View>
          </View>

          {/* Detail rows */}
          <View style={styles.modalDetails}>
            <View style={styles.modalDetailRow}>
              <View style={styles.modalDetailIcon}>
                <Feather name="clock" size={14} color={COLORS.primary} />
              </View>
              <Text style={styles.modalDetailLabel}>Heure</Text>
              <Text style={styles.modalDetailValue}>{booking.time}</Text>
            </View>
            <View style={styles.modalDetailDivider} />
            <View style={styles.modalDetailRow}>
              <View style={styles.modalDetailIcon}>
                <Feather name="scissors" size={14} color={COLORS.primary} />
              </View>
              <Text style={styles.modalDetailLabel}>Service</Text>
              <Text style={styles.modalDetailValue}>
                {typeof booking.service === 'string' 
                  ? booking.service 
                  : booking.service?.name || 'Service inconnu'}
              </Text>
            </View>
            <View style={styles.modalDetailDivider} />
            <View style={styles.modalDetailRow}>
              <View style={styles.modalDetailIcon}>
                <Feather name="credit-card" size={14} color={COLORS.primary} />
              </View>
              <Text style={styles.modalDetailLabel}>Prix</Text>
              <Text style={styles.modalDetailValueBold}>{booking.price} MAD</Text>
            </View>
            {booking.notes ? (
              <>
                <View style={styles.modalDetailDivider} />
                <View style={styles.modalDetailRow}>
                  <View style={styles.modalDetailIcon}>
                    <Feather name="file-text" size={14} color={COLORS.primary} />
                  </View>
                  <Text style={styles.modalDetailLabel}>Notes</Text>
                  <Text style={[styles.modalDetailValue, { flex: 1, textAlign: 'right' }]} numberOfLines={2}>
                    {booking.notes}
                  </Text>
                </View>
              </>
            ) : null}
          </View>

          {/* Action buttons */}
          <View style={styles.modalActions}>
            <TouchableOpacity style={styles.modalCallBtn} onPress={handleCall} activeOpacity={0.7}>
              <Feather name="phone" size={18} color={COLORS.info} />
              <Text style={styles.modalCallBtnText}>Appeler</Text>
            </TouchableOpacity>

            {isPending && (
              <>
                <TouchableOpacity
                  style={styles.modalCancelActionBtn}
                  onPress={() => {
                    onCancel(booking.id);
                    onClose();
                  }}
                  activeOpacity={0.7}
                >
                  <Feather name="x" size={18} color={COLORS.error} />
                  <Text style={styles.modalCancelActionText}>Annuler</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.modalConfirmActionBtn}
                  onPress={() => {
                    onConfirm(booking.id);
                    onClose();
                  }}
                  activeOpacity={0.7}
                >
                  <Feather name="check" size={18} color={COLORS.white} />
                  <Text style={styles.modalConfirmActionText}>Confirmer</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </Animatable.View>
      </View>
    </Modal>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── CALENDAR VIEW ───────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const CalendarStrip = ({ selectedDay, onSelectDay }) => (
  <Animatable.View animation="fadeInDown" duration={350} useNativeDriver>
    <View style={styles.calendarStrip}>
      {WEEK_DAYS.map((day) => {
        const isSelected = selectedDay === day.id;
        return (
          <TouchableOpacity
            key={day.id}
            style={[styles.calendarDay, isSelected && styles.calendarDaySelected]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onSelectDay(day.id);
            }}
            activeOpacity={0.7}
          >
            <Text style={[styles.calendarDayName, isSelected && styles.calendarDayNameSelected]}>
              {day.dayName}
            </Text>
            <Text style={[styles.calendarDayNum, isSelected && styles.calendarDayNumSelected]}>
              {day.dayNum}
            </Text>
            {day.isToday && <View style={[styles.calendarTodayDot, isSelected && styles.calendarTodayDotSelected]} />}
          </TouchableOpacity>
        );
      })}
    </View>
  </Animatable.View>
);

// ═══════════════════════════════════════════════════════════════
// ── MAIN COMPONENT ──────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const SalonBookingsScreen = ({ navigation, route }) => {
  const { salonId } = route?.params || {};

  // Initialize hook
  const {
    bookings,
    stats,
    unreadCount,
    hasNewBookings,
    loading,
    refreshing,
    error,
    loadBookingsByFilter,
    loadBookingsByDate,
    refreshBookings,
    confirmBooking: hookConfirmBooking,
    cancelBooking: hookCancelBooking,
    getFilteredBookings,
  } = useSalonBookings(salonId);

  // Local state
  const [activeFilter, setActiveFilter] = useState('today');
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'calendar'
  const [selectedDay, setSelectedDay] = useState(0);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);

  const scrollRef = useRef(null);

  // Logs on mount
  useEffect(() => {
    console.log('\n╔════════════════════════════════════════════════════════════════╗');
    console.log('║  📱 SALON BOOKINGS SCREEN MOUNTED                                ║');
    console.log('╚════════════════════════════════════════════════════════════════╝');
    console.log('Route params:', route?.params);
    console.log('Salon ID:', salonId);
  }, [salonId]);

  // Show error if salonId is missing
  useEffect(() => {
    if (!salonId) {
      Alert.alert(
        'Erreur',
        'ID du salon manquant. Veuillez réessayer.',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    }
  }, [salonId, navigation]);

  // Show error if any
  useEffect(() => {
    if (error && !loading) {
      console.error('⚠️ [SalonBookingsScreen] Error detté:', error);
      Alert.alert(
        'Erreur',
        `Une erreur est survenue: ${error}`,
        [{ text: 'OK' }]
      );
    }
  }, [error, loading]);

  // Filter change
  const handleFilterChange = useCallback(
    (filterId) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setActiveFilter(filterId);
      console.log(`👆 [SalonBookingsScreen] Filter changed: ${filterId}`);

      // Load bookings with new filter
      loadBookingsByFilter(filterId);
    },
    [loadBookingsByFilter]
  );

  // Pull-to-refresh
  const onRefresh = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    console.log('👆 [SalonBookingsScreen] Pull-to-refresh');
    refreshBookings();
  }, [refreshBookings]);

  // ── Handlers ────────────────────────────────────────────
  const handleConfirm = useCallback(
    (bookingId) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      console.log(`👆 [SalonBookingsScreen] Confirm booking #${bookingId}`);
      hookConfirmBooking(bookingId);
    },
    [hookConfirmBooking]
  );

  const handleCancel = useCallback(
    (bookingId) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      console.log(`👆 [SalonBookingsScreen] Cancel booking #${bookingId}`);
      Alert.alert(
        'Annuler le RDV',
        'Voulez-vous vraiment annuler ce rendez-vous ?',
        [
          { text: 'Non', style: 'cancel' },
          {
            text: 'Oui, annuler',
            style: 'destructive',
            onPress: () => {
              hookCancelBooking(bookingId);
            },
          },
        ]
      );
    },
    [hookCancelBooking]
  );

  const handleOpenDetail = useCallback((booking) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedBooking(booking);
    setModalVisible(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setModalVisible(false);
    setTimeout(() => setSelectedBooking(null), 300);
  }, []);

  const toggleViewMode = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setViewMode((prev) => (prev === 'list' ? 'calendar' : 'list'));
  }, []);

  const handleAddSlot = useCallback(() => {
    Alert.alert('Ajouter créneau', 'Fonctionnalité à venir dans la prochaine version.');
  }, []);

  const handleCalendarDaySelect = useCallback(
    (dayId) => {
      setSelectedDay(dayId);
      console.log(`👆 [SalonBookingsScreen] Calendar day selected: ${dayId}`);
      
      // Load bookings for that day
      if (dayId === 0) {
        // Today
        loadBookingsByFilter('today');
      } else if (dayId === 1) {
        // Tomorrow
        loadBookingsByFilter('tomorrow');
      } else {
        // Other days
        const d = new Date();
        d.setDate(d.getDate() + dayId);
        const dateStr = d.toISOString().split('T')[0];
        loadBookingsByDate(dateStr);
      }
    },
    [loadBookingsByFilter, loadBookingsByDate]
  );

  // ── Stats summary ──────────────────────────────────────
  // Use stats from hook - ensure numeric values for display
  const totalBookings = Math.max(0, stats.total || 0);
  const pendingBookings = Math.max(0, stats.pending || 0);
  const confirmedBookings = Math.max(0, stats.confirmed || 0);

  // ═══════════════════════════════════════════════════════════
  // ── RENDER ────────────────────────────────────────────────
  // ═══════════════════════════════════════════════════════════
  if (loading) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />
        <BookingsSkeleton />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />

      {/* ── HEADER ──────────────────────────────────────── */}
      <Animatable.View animation="fadeInDown" duration={400} useNativeDriver>
        <View style={styles.header}>
          {/* Gold accent line */}
          <View style={styles.headerAccent} />
          <View style={styles.headerContent}>
            <View style={styles.headerLeft}>
              <TouchableOpacity
                style={styles.backBtn}
                onPress={() => navigation.goBack()}
                activeOpacity={0.7}
              >
                <Feather name="arrow-left" size={20} color={COLORS.primary} />
              </TouchableOpacity>
              <View>
                <Text style={styles.headerTitle}>Réservations</Text>
                <Text style={styles.headerSubtitle}>Gérez vos rendez-vous</Text>
              </View>
            </View>
            <View style={styles.headerRight}>
              {/* Calendar toggle */}
              <TouchableOpacity
                style={[styles.headerIconBtn, viewMode === 'calendar' && styles.headerIconBtnActive]}
                onPress={toggleViewMode}
                activeOpacity={0.7}
              >
                <Feather
                  name={viewMode === 'list' ? 'calendar' : 'list'}
                  size={20}
                  color={viewMode === 'calendar' ? COLORS.primary : COLORS.textSecondary}
                />
              </TouchableOpacity>
              {/* Notification badge */}
              <TouchableOpacity
                style={styles.headerIconBtn}
                onPress={() => navigation.navigate('Notifications')}
                activeOpacity={0.7}
              >
                <Feather name="bell" size={20} color={COLORS.textSecondary} />
                {unreadCount > 0 && (
                  <View style={styles.headerBadge}>
                    <Text style={styles.headerBadgeText}>{unreadCount}</Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Animatable.View>

      {/* ── FILTERS ─────────────────────────────────────── */}
      {viewMode === 'list' && (
        <Animatable.View animation="fadeInDown" delay={100} duration={350} useNativeDriver>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filtersContainer}
          >
            {FILTERS.map((filter) => {
              const isActive = activeFilter === filter.id;
              return (
                <TouchableOpacity
                  key={filter.id}
                  style={[styles.filterTab, isActive && styles.filterTabActive]}
                  onPress={() => handleFilterChange(filter.id)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.filterTabText, isActive && styles.filterTabTextActive]}>
                    {filter.label}
                  </Text>
                  {filter.id === 'pending' && pendingBookings > 0 && (
                    <View style={[styles.filterBadge, isActive && styles.filterBadgeActive]}>
                      <Text style={[styles.filterBadgeText, isActive && styles.filterBadgeTextActive]}>
                        {pendingBookings}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </Animatable.View>
      )}

      {/* ── CALENDAR STRIP ──────────────────────────────── */}
      {viewMode === 'calendar' && (
        <CalendarStrip selectedDay={selectedDay} onSelectDay={handleCalendarDaySelect} />
      )}

      {/* ── SUMMARY BAR ─────────────────────────────────── */}
      <Animatable.View animation="fadeIn" delay={200} duration={300} useNativeDriver>
        <View style={styles.summaryBar}>
          <View style={styles.summaryItem}>
            <View style={[styles.summaryIconWrap, { backgroundColor: 'rgba(195, 156, 86, 0.1)' }]}>
              <Feather name="calendar" size={14} color={COLORS.primary} />
            </View>
            <Text style={styles.summaryCount}>{totalBookings}</Text>
            <Text style={styles.summaryLabel}>Total</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <View style={[styles.summaryIconWrap, { backgroundColor: 'rgba(16, 185, 129, 0.1)' }]}>
              <Feather name="check-circle" size={14} color={COLORS.success} />
            </View>
            <Text style={[styles.summaryCount, { color: COLORS.success }]}>{confirmedBookings}</Text>
            <Text style={styles.summaryLabel}>Confirmés</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <View style={[styles.summaryIconWrap, { backgroundColor: 'rgba(245, 158, 11, 0.1)' }]}>
              <Feather name="clock" size={14} color={COLORS.warning} />
            </View>
            <Text style={[styles.summaryCount, { color: COLORS.warning }]}>{pendingBookings}</Text>
            <Text style={styles.summaryLabel}>En attente</Text>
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
        {bookings.length === 0 ? (
          <EmptyBookings onAddSlot={handleAddSlot} />
        ) : (
          bookings.map((booking, index) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              onConfirm={handleConfirm}
              onCancel={handleCancel}
              onDetail={handleOpenDetail}
              delay={150 + index * 60}
            />
          ))
        )}
        <View style={{ height: 40 }} />
      </ScrollView>

      {/* ── DETAIL MODAL ────────────────────────────────── */}
      <BookingDetailModal
        visible={modalVisible}
        booking={selectedBooking}
        onClose={handleCloseModal}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
      />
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
  },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: 'rgba(195, 156, 86, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(195, 156, 86, 0.15)',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.white,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.textMuted,
    marginTop: 2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerIconBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: 'rgba(195, 156, 86, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderWidth: 1,
    borderColor: 'rgba(195, 156, 86, 0.15)',
  },
  headerIconBtnActive: {
    backgroundColor: 'rgba(195, 156, 86, 0.18)',
    borderColor: COLORS.primary,
  },
  headerBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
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
  headerBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.white,
  },

  // ── Filters ────────────────────────────────────────
  filtersContainer: {
    paddingHorizontal: 18,
    paddingVertical: 14,
    gap: 8,
  },
  filterTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 30,
    backgroundColor: '#151520',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  filterTabActive: {
    backgroundColor: 'rgba(195, 156, 86, 0.15)',
    borderColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  filterTabText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  filterTabTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  filterBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBadgeActive: {
    backgroundColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 2,
  },
  filterBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  filterBadgeTextActive: {
    color: COLORS.white,
  },

  // ── Calendar Strip ─────────────────────────────────
  calendarStrip: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 14,
    paddingHorizontal: 10,
    backgroundColor: '#111118',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(195, 156, 86, 0.08)',
  },
  calendarDay: {
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 16,
    minWidth: 44,
  },
  calendarDaySelected: {
    backgroundColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 5,
  },
  calendarDayName: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
    marginBottom: 5,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  calendarDayNameSelected: {
    color: 'rgba(255,255,255,0.8)',
  },
  calendarDayNum: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.white,
  },
  calendarDayNumSelected: {
    color: COLORS.white,
  },
  calendarTodayDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: COLORS.primary,
    marginTop: 5,
  },
  calendarTodayDotSelected: {
    backgroundColor: 'rgba(255,255,255,0.7)',
  },

  // ── Summary Bar ────────────────────────────────────
  summaryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: '#151520',
    marginHorizontal: 18,
    marginTop: 14,
    borderRadius: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.04)',
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  summaryIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  summaryCount: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.white,
    letterSpacing: -0.5,
  },
  summaryLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.textMuted,
    marginTop: 0,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  summaryDivider: {
    width: 1,
    height: 40,
    backgroundColor: 'rgba(195, 156, 86, 0.12)',
    marginHorizontal: 4,
  },

  // ── Body ───────────────────────────────────────────
  body: {
    flex: 1,
  },
  bodyContent: {
    paddingHorizontal: 18,
    paddingTop: 18,
  },

  // ── Booking Card ───────────────────────────────────
  bookingCard: {
    backgroundColor: '#151520',
    borderRadius: 20,
    padding: 18,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.04)',
    overflow: 'hidden',
  },
  cardAccentBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 2.5,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  cardCornerGlow: {
    position: 'absolute',
    bottom: -20,
    right: -20,
    width: 60,
    height: 60,
    borderRadius: 30,
    opacity: 0.06,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  cardTimeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: 'rgba(195, 156, 86, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(195, 156, 86, 0.18)',
  },
  cardTimeIconWrap: {
    width: 22,
    height: 22,
    borderRadius: 7,
    backgroundColor: 'rgba(195, 156, 86, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTime: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 0.3,
  },
  cardStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 20,
  },
  cardStatusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  cardStatusText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  cardMiddleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardAvatarRing: {
    width: 46,
    height: 46,
    borderRadius: 15,
    borderWidth: 1.5,
    borderColor: 'rgba(195, 156, 86, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  cardClientAvatar: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(195, 156, 86, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardClientAvatarText: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.primary,
  },
  cardClientInfo: {
    flex: 1,
    gap: 4,
  },
  cardClientName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.white,
    letterSpacing: -0.2,
  },
  cardServiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  cardServiceName: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.textMuted,
  },
  cardPriceWrap: {
    alignItems: 'flex-end',
  },
  cardPrice: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.white,
    letterSpacing: -0.5,
  },
  cardPriceCurrency: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.primary,
    letterSpacing: 0.5,
    marginTop: 1,
  },

  // ── Card Actions ───────────────────────────────────
  cardActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.04)',
  },
  cardConfirmBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: COLORS.success,
    shadowColor: COLORS.success,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  cardConfirmBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.white,
  },
  cardCancelBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.2)',
  },
  cardCancelBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.error,
  },
  cardDetailBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: 'rgba(195, 156, 86, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(195, 156, 86, 0.15)',
  },
  cardDetailBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },

  // ── Swipe Actions ──────────────────────────────────
  swipeAction: {
    width: 80,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    marginBottom: 12,
  },
  swipeConfirm: {
    backgroundColor: COLORS.success,
    shadowColor: COLORS.success,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  swipeCancel: {
    backgroundColor: COLORS.error,
    shadowColor: COLORS.error,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  swipeActionText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.white,
    marginTop: 4,
  },

  // ── Empty State ────────────────────────────────────
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 50,
    paddingHorizontal: 30,
  },
  emptyIconRing: {
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 2,
    borderColor: 'rgba(195, 156, 86, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 22,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
  },
  emptyIconWrap: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: 'rgba(195, 156, 86, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.white,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 26,
  },
  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 28,
    paddingVertical: 15,
    borderRadius: 16,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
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
    paddingTop: 120,
    backgroundColor: COLORS.background,
  },
  skeletonFilters: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 24,
  },

  // ── Modal ──────────────────────────────────────────
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  modalContent: {
    backgroundColor: '#131320',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingBottom: 40,
    maxHeight: '85%',
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: 'rgba(195, 156, 86, 0.1)',
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(195, 156, 86, 0.3)',
    alignSelf: 'center',
    marginTop: 14,
    marginBottom: 8,
  },
  modalAccentLine: {
    height: 1,
    backgroundColor: 'rgba(195, 156, 86, 0.1)',
    marginBottom: 18,
    marginHorizontal: -24,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  modalTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.white,
    letterSpacing: -0.3,
  },
  modalCloseBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(195, 156, 86, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(195, 156, 86, 0.15)',
  },
  modalStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    marginBottom: 22,
  },
  modalStatusText: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  modalSection: {
    marginBottom: 22,
  },
  modalClientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  modalAvatarRing: {
    width: 56,
    height: 56,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  modalClientAvatar: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: 'rgba(195, 156, 86, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalClientAvatarText: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.primary,
  },
  modalClientInfo: {
    gap: 4,
  },
  modalClientName: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.white,
  },
  modalClientPhone: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textMuted,
  },
  modalDetails: {
    backgroundColor: 'rgba(195, 156, 86, 0.04)',
    borderRadius: 18,
    padding: 18,
    marginBottom: 26,
    borderWidth: 1,
    borderColor: 'rgba(195, 156, 86, 0.1)',
  },
  modalDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 4,
  },
  modalDetailIcon: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: 'rgba(195, 156, 86, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalDetailLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.textMuted,
  },
  modalDetailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.white,
  },
  modalDetailValueBold: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.primary,
  },
  modalDetailDivider: {
    height: 1,
    backgroundColor: 'rgba(195, 156, 86, 0.08)',
    marginVertical: 11,
  },

  // ── Modal Actions ──────────────────────────────────
  modalActions: {
    flexDirection: 'row',
    gap: 10,
  },
  modalCallBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.2)',
  },
  modalCallBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.info,
  },
  modalCancelActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.2)',
  },
  modalCancelActionText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.error,
  },
  modalConfirmActionBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: COLORS.success,
    shadowColor: COLORS.success,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  modalConfirmActionText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.white,
  },
});

export default SalonBookingsScreen;
