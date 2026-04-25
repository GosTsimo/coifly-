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
  Platform,
  Modal,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Animatable from 'react-native-animatable';
import { useAuthStore } from '../../store/authStore';
import barberHomeService from '../../services/barberHomeService';
import barberBookingsService from '../../services/barberBookingsService';

// ═══════════════════════════════════════════════════════════════
// ── CONSTANTS ───────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const { width: SCREEN_WIDTH } = Dimensions.get('window');

const COLORS = {
  // Primary - Or Marocain
  primary: '#D4A84B',
  primaryLight: '#F0C96A',
  primaryDark: '#B8893D',

  // Secondary - Or Clair
  secondary: '#F0C96A',
  secondaryLight: '#F5D990',
  secondaryDark: '#D4A84B',

  // Background & Surface - Dark theme
  background: '#0B0B0F',       // Surface 1
  surface: '#1E1E1E',          // Surface 2
  surfaceLight: '#2A2A2A',     // Surface 3
  surfaceElevated: '#383838',
  card: '#1E1E1E',             // Surface 2

  // Text Colors
  white: '#FFFFFF',
  cream: '#F5ECD7',            // Crème Sable
  text: '#ffffff',             // Crème Sable
  textSecondary: '#9A8F88',    // Gris 2
  textMuted: '#6B6460',        // Gris Chaud
  textDisabled: '#4A4240',

  // Neutral/Gray
  black: '#0D0D0D',            // Noir Abyssal
  gray50: '#F5ECD7',
  gray100: '#E8DDD0',
  gray200: '#CFC4B8',
  gray300: '#B0A49A',
  gray400: '#9A8F88',          // Gris 2
  gray500: '#6B6460',          // Gris Chaud
  gray600: '#50403A',
  gray700: '#382C28',
  gray800: '#1E1E1E',          // Surface 2
  gray900: '#0D0D0D',          // Noir Abyssal

  // Status Colors
  success: '#2ECC71',          // Vert Actif
  successLight: 'rgba(46,204,113,0.15)',
  successDark: '#1A6B6B',      // Vert Menthe

  error: '#C44B2B',            // Cuivre Rouille
  errorLight: 'rgba(196,75,43,0.15)',
  errorDark: '#922015',

  warning: '#D4A84B',          // Or Marocain
  warningLight: 'rgba(212,168,75,0.15)',
  warningDark: '#B8893D',

  info: '#1A6B6B',             // Vert Menthe
  infoLight: 'rgba(26,107,107,0.15)',
  infoDark: '#0D3838',

  // Border & Divider
  border: '#2A2A2A',           // Surface 3
  borderLight: '#383838',
  divider: '#2A2A2A',

  // Transparent
  transparent: 'rgba(0, 0, 0, 0)',
  overlay: 'rgba(0, 0, 0, 0.75)',
  shadow: 'rgba(0, 0, 0, 0.25)',

  // Gradient
  gradientStart: '#D4A84B',
  gradientEnd: '#F0C96A',
};

// ── Données de test ─────────────────────────────────────────
const MOCK_BARBER = {
  name: 'Ahmed',
  salon: 'Barber Luxe',
  photo: null,
  status: 'available',
};

const MOCK_STATS = {
  today_clients: 5,
  pending: 2,
};

const MOCK_NEXT = {
  time: '10:00',
  client: 'Yassine',
  service: 'Dégradé',
  price: 120,
};

const MOCK_BOOKINGS = [
  { id: 'b1', time: '10:00', client: 'Yassine', service: 'Dégradé', status: 'confirmed', price: 120 },
  { id: 'b2', time: '11:00', client: 'Karim', service: 'Barbe', status: 'pending', price: 80 },
  { id: 'b3', time: '13:00', client: 'Hamza', service: 'Coupe', status: 'confirmed', price: 100 },
  { id: 'b4', time: '15:00', client: 'Mehdi', service: 'Fade', status: 'pending', price: 150 },
];

const QUICK_ACTIONS = [
  { id: 'hours', label: 'Mes\nhoraires', icon: 'clock', color: COLORS.warning, bgColor: COLORS.warningLight },
  { id: 'services', label: 'Mes\nservices', icon: 'scissors', color: COLORS.info, bgColor: COLORS.infoLight },
  { id: 'clients', label: 'Mes\nclients', icon: 'users', color: COLORS.success, bgColor: COLORS.successLight },
  { id: 'planning', label: 'Voir\nplanning', icon: 'calendar', color: COLORS.primary, bgColor: COLORS.surfaceLight },
];

const MENU_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: 'home', screen: null },
  { id: 'planning', label: 'Planning', icon: 'calendar', screen: 'BarberPlanning' },
  { id: 'bookings', label: 'Réservations', icon: 'book', screen: 'BarberBookings' },
  { id: 'services', label: 'Mes services', icon: 'scissors', screen: 'BarberServices' },
  { id: 'hours', label: 'Mes horaires', icon: 'clock', screen: 'BarberHours' },
  { id: 'clients', label: 'Clients', icon: 'users', screen: 'BarberClients' },
  { id: 'reviews', label: 'Avis', icon: 'star', screen: 'BarberReviews' },
  { id: 'myProfile', label: 'Mon profil', icon: 'user', screen: 'BarberProfile' },
  { id: 'settings', label: 'Paramètres', icon: 'settings', screen: 'BarberSettings' },
];

// ═══════════════════════════════════════════════════════════════
// ── STATUS HELPER ───────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const getStatusConfig = (status) => {
  const statusMap = {
    pending: {
      label: 'En attente',
      color: COLORS.warning,
      bgColor: COLORS.warningLight,
      icon: 'clock',
    },
    confirmed: {
      label: 'Confirmé',
      color: COLORS.success,
      bgColor: COLORS.successLight,
      icon: 'check-circle',
    },
    cancelled: {
      label: 'Annulé',
      color: COLORS.error,
      bgColor: COLORS.errorLight,
      icon: 'x-circle',
    },
    completed: {
      label: 'Complété',
      color: COLORS.info,
      bgColor: COLORS.infoLight,
      icon: 'check',
    },
    no_show: {
      label: 'Absent',
      color: COLORS.error,
      bgColor: COLORS.errorLight,
      icon: 'user-x',
    },
  };
  return statusMap[status] || statusMap.pending;
};

const HIDDEN_BOOKING_STATUSES = new Set([
  'completed',
  'complete',
  'finished',
  'done',
  'cancelled',
  'canceled',
  'annule',
  'annulé',
  'termine',
  'terminé',
]);

const isVisibleBookingStatus = (status) => {
  const normalizedStatus = String(status || '').trim().toLowerCase();
  return !HIDDEN_BOOKING_STATUSES.has(normalizedStatus);
};

const resolveBookingId = (booking) => {
  if (!booking || typeof booking !== 'object') return null;
  return booking.id ?? booking.booking_id ?? booking.bookingId ?? booking.reservation_id ?? null;
};

const getTimeInMinutes = (timeValue) => {
  if (!timeValue) return null;

  // Accept formats like "16:30", "16:30:00", or any string containing "HH:mm".
  const match = String(timeValue).match(/(\d{1,2}):(\d{2})/);
  if (!match) return null;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);

  if (Number.isNaN(hours) || Number.isNaN(minutes)) return null;
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;

  return hours * 60 + minutes;
};

// ═══════════════════════════════════════════════════════════════
// ── DRAWER MENU ─────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const DrawerMenu = ({ visible, onClose, barber, activeItem, onNavigate, onLogout, onSwitchToClient }) => {
  const slideAnim = useRef(new Animated.Value(-SCREEN_WIDTH * 0.82)).current;
  const overlayAnim = useRef(new Animated.Value(0)).current;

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
        {/* Drawer header */}
        <View style={styles.drawerHeader}>
          <View style={styles.drawerAvatarRow}>
            <View style={styles.drawerAvatar}>
              <Text style={styles.drawerAvatarText}>{barber.name.charAt(0)}</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.drawerCloseBtn}>
              <Feather name="x" size={20} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>
          <Text style={styles.drawerBarberName}>{barber.name}</Text>
          <Text style={styles.drawerSalonName}>{barber.salon}</Text>
          <View style={styles.drawerStatusRow}>
            <View style={[styles.drawerStatusDot, barber.status === 'available' ? styles.statusOpen : styles.statusClosed]} />
            <Text style={styles.drawerStatusText}>
              {barber.status === 'available' ? 'Disponible aujourd\'hui' : 'Indisponible'}
            </Text>
          </View>
        </View>

        {/* Divider */}
        <View style={styles.drawerDivider} />

        {/* Menu items */}
        <ScrollView style={styles.drawerItemsScroll} showsVerticalScrollIndicator={false}>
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
                  activeOpacity={0.7}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    onNavigate(item);
                  }}
                >
                  <View style={[styles.drawerItemIcon, isActive && styles.drawerItemIconActive]}>
                    <Feather name={item.icon} size={18} color={isActive ? COLORS.primary : COLORS.textMuted} />
                  </View>
                  <Text style={[styles.drawerItemLabel, isActive && styles.drawerItemLabelActive]}>
                    {item.label}
                  </Text>
                  <Feather name="chevron-right" size={16} color={isActive ? COLORS.primary : COLORS.border} />
                </TouchableOpacity>
              </Animatable.View>
            );
          })}
          {/* ── Espace Client ───────────────────────── */}
          <Animatable.View animation="fadeInLeft" delay={350} duration={300} useNativeDriver>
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

        {/* Divider */}
        <View style={styles.drawerDivider} />

        {/* Logout */}
        <Animatable.View animation="fadeIn" delay={400} duration={300} useNativeDriver>
          <TouchableOpacity style={styles.drawerLogout} activeOpacity={0.7} onPress={onLogout}>
            <Feather name="log-out" size={18} color={COLORS.error} />
            <Text style={styles.drawerLogoutText}>Se déconnecter</Text>
          </TouchableOpacity>
        </Animatable.View>

        <Text style={styles.drawerVersion}>coifly v1.0 · Barber</Text>
      </Animated.View>
    </View>
  );
};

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
      style={[{ width, height, borderRadius, backgroundColor: COLORS.border, opacity }, style]}
    />
  );
};

const DashboardSkeleton = () => (
  <View style={styles.skeletonContainer}>
    <View style={styles.skeletonHeader}>
      <View style={{ gap: 8 }}>
        <SkeletonBox width={140} height={20} />
        <SkeletonBox width={180} height={14} />
      </View>
      <SkeletonBox width={44} height={44} borderRadius={22} />
    </View>
    <View style={styles.skeletonStatsRow}>
      <SkeletonBox width={(SCREEN_WIDTH - 48) / 2} height={90} borderRadius={16} />
      <SkeletonBox width={(SCREEN_WIDTH - 48) / 2} height={90} borderRadius={16} />
    </View>
    <SkeletonBox width={SCREEN_WIDTH - 40} height={150} borderRadius={16} style={{ marginTop: 24, alignSelf: 'center' }} />
    {[1, 2, 3].map((i) => (
      <SkeletonBox key={i} width={SCREEN_WIDTH - 40} height={72} borderRadius={12} style={{ marginTop: 12, alignSelf: 'center' }} />
    ))}
  </View>
);

// ═══════════════════════════════════════════════════════════════
// ── STAT CARD ───────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const StatCard = ({ icon, label, value, suffix = '', color, bgColor, delay }) => (
  <Animatable.View animation="fadeInUp" delay={delay} duration={400} useNativeDriver style={{ flex: 1 }}>
    <View style={[styles.statCard, { borderLeftColor: color }]}>
      <View style={[styles.statIconWrap, { backgroundColor: bgColor }]}>
        <Feather name={icon} size={18} color={color} />
      </View>
      <Text style={styles.statValue}>
        {value}
        {suffix ? <Text style={styles.statSuffix}> {suffix}</Text> : null}
      </Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  </Animatable.View>
);

// ═══════════════════════════════════════════════════════════════
// ── BOOKING ROW ─────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const BookingRow = ({ booking, onConfirm, onCancel, onComplete, onNoShow, onPress, delay }) => {
  const isConfirmed = booking.status === 'confirmed';
  const isPending = booking.status === 'pending';
  const statusConfig = getStatusConfig(booking.status);

  return (
    <Animatable.View animation="fadeInUp" delay={delay} duration={350} useNativeDriver>
      <TouchableOpacity style={styles.bookingRow} activeOpacity={0.82} onPress={onPress}>
        {/* Time */}
        <View style={styles.bookingTimeWrap}>
          <Text style={styles.bookingTime}>{booking.time}</Text>
        </View>

        {/* Info */}
        <View style={styles.bookingInfo}>
          <Text style={styles.bookingClient}>{booking.client}</Text>
          <Text style={styles.bookingService}>{booking.service}</Text>
        </View>

        {/* Status / Actions */}
        {isPending ? (
          <View style={styles.bookingActions}>
            <TouchableOpacity
              style={styles.confirmMiniBtn}
              onPress={() => onConfirm(booking.id)}
              activeOpacity={0.7}
            >
              <Feather name="check" size={16} color={COLORS.white} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cancelMiniBtn}
              onPress={() => onCancel(booking.id)}
              activeOpacity={0.7}
            >
              <Feather name="x" size={16} color={COLORS.white} />
            </TouchableOpacity>
          </View>
        ) : isConfirmed ? (
          <View style={styles.bookingActions}>
            <TouchableOpacity
              style={styles.noShowMiniBtn}
              onPress={() => onNoShow(booking.id)}
              activeOpacity={0.7}
            >
              <Feather name="user-x" size={16} color={COLORS.white} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.completeMiniBtn}
              onPress={() => onComplete(booking.id)}
              activeOpacity={0.7}
            >
              <Feather name="check-circle" size={16} color={COLORS.white} />
            </TouchableOpacity>
          </View>
        ) : (
          <View style={[styles.statusBadge, { backgroundColor: statusConfig.bgColor }]}>
            <Feather name={statusConfig.icon} size={14} color={statusConfig.color} />
            <Text style={[styles.statusText, { color: statusConfig.color }]}>
              {statusConfig.label}
            </Text>
          </View>
        )}
      </TouchableOpacity>
    </Animatable.View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── QUICK ACTION ────────────────────────────────────────────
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
        <TouchableOpacity style={styles.quickActionBtn} onPress={handlePress} activeOpacity={0.8}>
          <View style={[styles.quickActionIcon, { backgroundColor: action.bgColor }]}>
            <Feather name={action.icon} size={22} color={action.color} />
          </View>
          <Text style={styles.quickActionLabel}>{action.label}</Text>
        </TouchableOpacity>
      </Animated.View>
    </Animatable.View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── DATE/TIME HELPERS ───────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const DAYS_FR = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
const MONTHS_FR = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

const formatPrice = (p) => `${p} MAD`;
const formatDuration = (min) => {
  if (min >= 60) {
    const h = Math.floor(min / 60);
    const m = min % 60;
    return m > 0 ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`;
  }
  return `${min} min`;
};
const toYMD = (date) => {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const generateDates = () => {
  const dates = [];
  const now = new Date();
  for (let i = 0; i < 14; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() + i);
    dates.push({
      date: d,
      label: i === 0 ? "Aujourd'hui" : i === 1 ? 'Demain' : DAYS_FR[d.getDay()],
      day: d.getDate(),
      month: MONTHS_FR[d.getMonth()],
      ymd: toYMD(d),
    });
  }
  return dates;
};

// ═══════════════════════════════════════════════════════════════
// ── ADD BOOKING MODAL ───────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const MODAL_STEPS = [
  { key: 'services', label: 'Services', icon: 'scissors' },
  { key: 'time', label: 'Horaire', icon: 'clock' },
  { key: 'client', label: 'Client', icon: 'user' },
];

const ModalStepper = React.memo(({ currentStep }) => (
  <View style={modalStyles.stepper}>
    {MODAL_STEPS.map((step, index) => {
      const isActive = index === currentStep;
      const isDone = index < currentStep;
      return (
        <View key={step.key} style={modalStyles.stepItem}>
          <View style={[modalStyles.stepCircle, isActive && modalStyles.stepCircleActive, isDone && modalStyles.stepCircleDone]}>
            {isDone ? (
              <Feather name="check" size={12} color={COLORS.white} />
            ) : (
              <Feather name={step.icon} size={12} color={isActive ? COLORS.white : COLORS.textSecondary} />
            )}
          </View>
          <Text style={[modalStyles.stepLabel, isActive && modalStyles.stepLabelActive, isDone && modalStyles.stepLabelDone]}>
            {step.label}
          </Text>
          {index < MODAL_STEPS.length - 1 && (
            <View style={[modalStyles.stepLine, isDone && modalStyles.stepLineDone]} />
          )}
        </View>
      );
    })}
  </View>
));

const AddBookingModal = ({ visible, onClose, barberId, salonId, onBookingCreated }) => {
  const [step, setStep] = useState(0);
  const [services, setServices] = useState([]);
  const [selectedServices, setSelectedServices] = useState([]);
  const [dates] = useState(generateDates());
  const [selectedDate, setSelectedDate] = useState(generateDates()[0]);
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [loadingServices, setLoadingServices] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const totalPrice = selectedServices.reduce((sum, s) => sum + (s.price || 0), 0);
  const totalDuration = selectedServices.reduce((sum, s) => sum + (s.duration || 0), 0);

  // Reset when modal opens
  useEffect(() => {
    if (visible) {
      setStep(0);
      setSelectedServices([]);
      setSelectedSlot(null);
      setClientName('');
      setClientPhone('');
      loadServices();
    }
  }, [visible]);

  // Load barber services
  const loadServices = async () => {
    if (!barberId) return;
    setLoadingServices(true);
    const res = await barberHomeService.getBarberServices(barberId);
    if (res.success) {
      setServices(res.data);
    }
    setLoadingServices(false);
  };

  // Load slots when date changes on step 1
  const loadSlots = useCallback(async (dateObj) => {
    if (!salonId) return;
    setLoadingSlots(true);
    setSelectedSlot(null);
    const serviceIds = selectedServices.map((s) => s.id);
    const slotInterval = totalDuration || 15;
    const res = await barberHomeService.getAvailableSlots(salonId, serviceIds, dateObj.ymd, slotInterval);
    if (res.success) {
      let rawSlots = Array.isArray(res.data) ? res.data : [];
      // Masquer les créneaux passés si la date sélectionnée est aujourd'hui
      const todayYMD = toYMD(new Date());
      if (dateObj.ymd === todayYMD) {
        const now = new Date();
        const nowMinutes = now.getHours() * 60 + now.getMinutes();
        rawSlots = rawSlots.filter((slot) => {
          const [h, m] = (slot.time || '').split(':').map(Number);
          return h * 60 + m > nowMinutes;
        });
      }
      setSlots(rawSlots);
    } else {
      setSlots([]);
    }
    setLoadingSlots(false);
  }, [salonId, selectedServices, totalDuration]);

  useEffect(() => {
    if (step === 1 && selectedDate) {
      loadSlots(selectedDate);
    }
  }, [step, selectedDate]);

  const handleToggleService = (service) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedServices((prev) => {
      const exists = prev.find((s) => s.id === service.id);
      if (exists) return prev.filter((s) => s.id !== service.id);
      return [...prev, service];
    });
  };

  const handleSelectDate = (dateObj) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedDate(dateObj);
  };

  const handleSelectSlot = (slot) => {
    if (!slot.available) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSelectedSlot(slot);
  };

  const handleNext = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (step < 2) setStep(step + 1);
  };

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (step > 0) setStep(step - 1);
    else onClose();
  };

  const canProceed = () => {
    switch (step) {
      case 0: return selectedServices.length > 0;
      case 1: return selectedSlot !== null;
      case 2: return clientName.trim().length >= 2 && clientPhone.trim().length >= 8;
      default: return false;
    }
  };

  const handleConfirm = async () => {
    if (!canProceed()) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setSubmitting(true);
    try {
      const payload = {
        service_ids: selectedServices.map((s) => s.id),
        date: selectedDate?.ymd,
        time: selectedSlot?.time,
        client_name: clientName.trim(),
        client_phone: clientPhone.trim(),
      };
      const result = await barberHomeService.createManualBooking(barberId, payload);
      if (result.success) {
        Alert.alert('Succès', 'Rendez-vous ajouté avec succès !');
        onBookingCreated?.();
        onClose();
      } else {
        Alert.alert('Erreur', result.error || 'Impossible de créer le rendez-vous');
      }
    } catch (err) {
      Alert.alert('Erreur', 'Impossible de créer le rendez-vous');
    }
    setSubmitting(false);
  };

  // ── Step 1: Services ─────────────────────────────────
  const renderServicesStep = () => (
    <Animatable.View animation="fadeIn" duration={300} useNativeDriver style={{ flex: 1 }}>
      <Text style={modalStyles.stepTitle}>Choisissez les services</Text>
      <Text style={modalStyles.stepSubtitle}>Sélectionnez un ou plusieurs services</Text>

      {loadingServices ? (
        <View style={{ padding: 20, gap: 12 }}>
          {[1, 2, 3].map((i) => (
            <SkeletonBox key={i} width={SCREEN_WIDTH - 80} height={70} borderRadius={14} />
          ))}
        </View>
      ) : services.length === 0 ? (
        <View style={modalStyles.emptyState}>
          <Feather name="scissors" size={36} color={COLORS.surfaceElevated} />
          <Text style={modalStyles.emptyText}>Aucun service disponible</Text>
          <Text style={modalStyles.emptySubtext}>Ajoutez des services dans vos paramètres</Text>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
          {services.map((service, index) => {
            const isSelected = selectedServices.some((s) => s.id === service.id);
            return (
              <Animatable.View key={service.id} animation="fadeInUp" delay={index * 50} duration={250} useNativeDriver>
                <TouchableOpacity
                  style={[modalStyles.serviceCard, isSelected && modalStyles.serviceCardSelected]}
                  onPress={() => handleToggleService(service)}
                  activeOpacity={0.7}
                >
                  <View style={[modalStyles.serviceCheck, isSelected && modalStyles.serviceCheckSelected]}>
                    {isSelected && <Feather name="check" size={13} color={COLORS.white} />}
                  </View>
                  <View style={modalStyles.serviceInfo}>
                    <Text style={[modalStyles.serviceName, isSelected && modalStyles.serviceNameSelected]}>
                      {service.name}
                    </Text>
                    <View style={modalStyles.serviceMeta}>
                      <Feather name="clock" size={11} color={COLORS.textSecondary} />
                      <Text style={modalStyles.serviceMetaText}>{formatDuration(service.duration)}</Text>
                    </View>
                  </View>
                  <Text style={[modalStyles.servicePrice, isSelected && modalStyles.servicePriceSelected]}>
                    {formatPrice(service.price)}
                  </Text>
                </TouchableOpacity>
              </Animatable.View>
            );
          })}
        </ScrollView>
      )}

      {selectedServices.length > 0 && (
        <Animatable.View animation="fadeInUp" duration={200} useNativeDriver style={modalStyles.totalBar}>
          <View>
            <Text style={modalStyles.totalLabel}>
              {selectedServices.length} service{selectedServices.length > 1 ? 's' : ''}
            </Text>
            <Text style={modalStyles.totalDuration}>{formatDuration(totalDuration)}</Text>
          </View>
          <Text style={modalStyles.totalPrice}>{formatPrice(totalPrice)}</Text>
        </Animatable.View>
      )}
    </Animatable.View>
  );

  // ── Step 2: Date & Time ──────────────────────────────
  const renderTimeStep = () => (
    <Animatable.View animation="fadeIn" duration={300} useNativeDriver style={{ flex: 1 }}>
      <Text style={modalStyles.stepTitle}>Choisissez un créneau</Text>
      <Text style={modalStyles.stepSubtitle}>Date et heure du rendez-vous</Text>

      {/* Date strip */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={modalStyles.dateStrip}
        contentContainerStyle={{ paddingHorizontal: 4, gap: 8 }}
      >
        {dates.map((d) => {
          const isSelected = selectedDate?.ymd === d.ymd;
          return (
            <TouchableOpacity
              key={d.ymd}
              style={[modalStyles.dateChip, isSelected && modalStyles.dateChipSelected]}
              onPress={() => handleSelectDate(d)}
              activeOpacity={0.7}
            >
              <Text style={[modalStyles.dateChipLabel, isSelected && modalStyles.dateChipLabelActive]}>{d.label}</Text>
              <Text style={[modalStyles.dateChipDay, isSelected && modalStyles.dateChipDayActive]}>{d.day}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Slots */}
      <View style={{ flex: 1, marginTop: 16 }}>
        <Text style={modalStyles.slotSectionTitle}>Créneaux disponibles</Text>
        {loadingSlots ? (
          <View style={modalStyles.slotsGrid}>
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <SkeletonBox key={i} width={(SCREEN_WIDTH - 100) / 3 - 8} height={44} borderRadius={12} style={{ margin: 4 }} />
            ))}
          </View>
        ) : slots.filter((s) => s.available).length === 0 ? (
          <View style={modalStyles.emptyState}>
            <Feather name="calendar" size={32} color={COLORS.surfaceElevated} />
            <Text style={modalStyles.emptyText}>Aucun créneau disponible</Text>
            <Text style={modalStyles.emptySubtext}>Essayez une autre date</Text>
          </View>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
            <View style={modalStyles.slotsGrid}>
              {slots.map((slot, index) => {
                const isSelected = selectedSlot?.time === slot.time;
                const isDisabled = !slot.available;
                return (
                  <Animatable.View key={slot.time} animation="fadeIn" delay={index * 25} duration={200} useNativeDriver>
                    <TouchableOpacity
                      style={[modalStyles.slotChip, isSelected && modalStyles.slotChipSelected, isDisabled && modalStyles.slotChipDisabled]}
                      onPress={() => handleSelectSlot(slot)}
                      activeOpacity={isDisabled ? 1 : 0.7}
                      disabled={isDisabled}
                    >
                      <Text style={[modalStyles.slotText, isSelected && modalStyles.slotTextSelected, isDisabled && modalStyles.slotTextDisabled]}>
                        {slot.time}
                      </Text>
                    </TouchableOpacity>
                  </Animatable.View>
                );
              })}
            </View>
          </ScrollView>
        )}
      </View>
    </Animatable.View>
  );

  // ── Step 3: Client Info ──────────────────────────────
  const renderClientStep = () => (
    <Animatable.View animation="fadeIn" duration={300} useNativeDriver style={{ flex: 1 }}>
      <Text style={modalStyles.stepTitle}>Infos client</Text>
      <Text style={modalStyles.stepSubtitle}>Nom et numéro du client</Text>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        {/* Client Name */}
        <View style={modalStyles.inputGroup}>
          <Text style={modalStyles.inputLabel}>Nom du client</Text>
          <View style={modalStyles.inputWrapper}>
            <Feather name="user" size={18} color={COLORS.textMuted} style={modalStyles.inputIcon} />
            <TextInput
              style={modalStyles.textInput}
              placeholder="Ex: Mohammed"
              placeholderTextColor={COLORS.textDisabled}
              value={clientName}
              onChangeText={setClientName}
              autoCapitalize="words"
            />
          </View>
        </View>

        {/* Client Phone */}
        <View style={modalStyles.inputGroup}>
          <Text style={modalStyles.inputLabel}>Numéro de téléphone</Text>
          <View style={modalStyles.inputWrapper}>
            <Feather name="phone" size={18} color={COLORS.textMuted} style={modalStyles.inputIcon} />
            <TextInput
              style={modalStyles.textInput}
              placeholder="Ex: 0612345678"
              placeholderTextColor={COLORS.textDisabled}
              value={clientPhone}
              onChangeText={setClientPhone}
              keyboardType="phone-pad"
            />
          </View>
        </View>

        {/* Recap */}
        <View style={modalStyles.recapCard}>
          <Text style={modalStyles.recapTitle}>Récapitulatif</Text>

          <View style={modalStyles.recapRow}>
            <View style={modalStyles.recapIconWrap}>
              <Feather name="scissors" size={14} color={COLORS.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={modalStyles.recapLabel}>Services</Text>
              <Text style={modalStyles.recapValue}>{selectedServices.map((s) => s.name).join(', ')}</Text>
            </View>
          </View>

          <View style={modalStyles.recapDivider} />

          <View style={modalStyles.recapRow}>
            <View style={modalStyles.recapIconWrap}>
              <Feather name="calendar" size={14} color={COLORS.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={modalStyles.recapLabel}>Date & Heure</Text>
              <Text style={modalStyles.recapValue}>
                {selectedDate ? `${selectedDate.day} ${selectedDate.month}` : ''} à {selectedSlot?.time || ''}
              </Text>
            </View>
          </View>

          <View style={modalStyles.recapDivider} />

          <View style={modalStyles.recapRow}>
            <View style={modalStyles.recapIconWrap}>
              <Feather name="watch" size={14} color={COLORS.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={modalStyles.recapLabel}>Durée</Text>
              <Text style={modalStyles.recapValue}>{formatDuration(totalDuration)}</Text>
            </View>
          </View>

          <View style={modalStyles.recapDivider} />

          <View style={[modalStyles.recapRow, { marginBottom: 0 }]}>
            <View style={modalStyles.recapIconWrap}>
              <Feather name="tag" size={14} color={COLORS.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={modalStyles.recapLabel}>Total</Text>
              <Text style={[modalStyles.recapValue, { color: COLORS.primary, fontWeight: '800' }]}>{formatPrice(totalPrice)}</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </Animatable.View>
  );

  return (
    <Modal visible={visible} animationType="slide" transparent statusBarTranslucent>
      <View style={modalStyles.overlay}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={modalStyles.container}
        >
          {/* Header */}
          <View style={modalStyles.header}>
            <TouchableOpacity style={modalStyles.headerBtn} onPress={handleBack} activeOpacity={0.7}>
              <Feather name={step > 0 ? 'chevron-left' : 'x'} size={22} color={COLORS.text} />
            </TouchableOpacity>
            <Text style={modalStyles.headerTitle}>Ajouter un RDV</Text>
            <View style={{ width: 40 }} />
          </View>

          {/* Stepper */}
          <ModalStepper currentStep={step} />

          {/* Content */}
          <View style={modalStyles.content}>
            {step === 0 && renderServicesStep()}
            {step === 1 && renderTimeStep()}
            {step === 2 && renderClientStep()}
          </View>

          {/* Bottom CTA */}
          <View style={modalStyles.bottomBar}>
            {step < 2 ? (
              <TouchableOpacity
                style={[modalStyles.ctaBtn, !canProceed() && modalStyles.ctaBtnDisabled]}
                onPress={handleNext}
                activeOpacity={0.7}
                disabled={!canProceed()}
              >
                <Text style={modalStyles.ctaBtnText}>Continuer</Text>
                <Feather name="arrow-right" size={18} color={COLORS.white} />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[modalStyles.ctaBtn, modalStyles.ctaBtnConfirm, (!canProceed() || submitting) && modalStyles.ctaBtnDisabled]}
                onPress={handleConfirm}
                activeOpacity={0.7}
                disabled={!canProceed() || submitting}
              >
                {submitting ? (
                  <ActivityIndicator color={COLORS.white} size="small" />
                ) : (
                  <>
                    <Feather name="check" size={18} color={COLORS.white} />
                    <Text style={modalStyles.ctaBtnText}>Confirmer — {formatPrice(totalPrice)}</Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── EMPTY STATE ─────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const EmptyState = ({ onAddSlot }) => (
  <Animatable.View animation="fadeIn" duration={500} useNativeDriver>
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIconWrap}>
        <Feather name="calendar" size={48} color={COLORS.primary} />
      </View>
      <Text style={styles.emptyTitle}>Aucun client aujourd'hui</Text>
      <Text style={styles.emptySubtitle}>
        Ajoutez des disponibilités pour recevoir des réservations.
      </Text>
      <TouchableOpacity style={styles.emptyButton} onPress={onAddSlot} activeOpacity={0.8}>
        <Feather name="plus" size={18} color={COLORS.white} />
        <Text style={styles.emptyButtonText}>Ajouter disponibilité</Text>
      </TouchableOpacity>
    </View>
  </Animatable.View>
);

// ═══════════════════════════════════════════════════════════════
// ── MAIN COMPONENT ──────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
export default function BarberHomeScreen({ navigation }) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [bookings, setBookings] = useState([]);
  const [stats, setStats] = useState(MOCK_STATS);
  const [barber, setBarber] = useState(MOCK_BARBER);
  const [showEmpty, setShowEmpty] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showAddBookingModal, setShowAddBookingModal] = useState(false);
  const [showBookingDetailsModal, setShowBookingDetailsModal] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [loadingBookingDetails, setLoadingBookingDetails] = useState(false);
  const [barberId, setBarberId] = useState(null);
  const [salonId, setSalonId] = useState(null);
  const [error, setError] = useState(null);

  // Récupérer la fonction logout du store
  const logout = useAuthStore((state) => state.logout);

  const scrollRef = useRef(null);

  // Charger les données du tableau de bord au montage
  useEffect(() => {
    loadDashboardData();
  }, []);

  // Fonction pour charger toutes les données du dashboard
  const loadDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      console.log('📋 [BarberHomeScreen] Début du chargement des données du dashboard');

      // 1️⃣ Récupérer le barber ID depuis AsyncStorage
      const bid = await barberHomeService.getBarberIdFromStorage();
      if (!bid) {
        console.error('❌ [BarberHomeScreen] Impossible de récupérer barber_id');
        setError('Impossible de récupérer vos données');
        setLoading(false);
        return;
      }
      setBarberId(bid);
      console.log('✅ [BarberHomeScreen] Barber ID récupéré:', bid);

      // 2️⃣ Charger les données du dashboard (barber info + stats + next booking)
      const dashboardRes = await barberHomeService.getDashboardData(bid);
      if (dashboardRes.success) {
        const dashData = dashboardRes.data;
        console.log('✅ [BarberHomeScreen] Dashboard data chargé avec succès');

        // Mettre à jour les infos du coiffeur
        if (dashData.barber) {
          setBarber({
            name: dashData.barber.name,
            salon: dashData.barber.salon_name,
            photo: null,
            status: dashData.barber.status || 'available',
          });
          if (dashData.barber.salon_id) {
            setSalonId(dashData.barber.salon_id);
          }
        }

        // Mettre à jour les statistiques
        if (dashData.stats) {
          setStats({
            today_clients: dashData.stats.today_clients || 0,
            pending: dashData.stats.pending_count || 0,
          });
        }
      } else {
        console.error('❌ [BarberHomeScreen] Erreur dashboard:', dashboardRes.error);
      }

      // 3️⃣ Charger les RDV du jour
      const bookingsRes = await barberHomeService.getBarberBookings(bid);
      console.log('📋 [BarberHomeScreen] Réponse getBarberBookings:', {
        success: bookingsRes.success,
        hasData: !!bookingsRes.data,
        dataStructure: bookingsRes.data ? Object.keys(bookingsRes.data) : null,
        bookingsCount: bookingsRes.data?.bookings?.length || 0,
        fullResponse: bookingsRes.data,
        error: bookingsRes.error,
      });

      if (bookingsRes.success && bookingsRes.data && Array.isArray(bookingsRes.data.bookings)) {
        const rawBookings = bookingsRes.data.bookings;
        const filteredRawBookings = rawBookings.filter((b) => isVisibleBookingStatus(b?.status));

        if (filteredRawBookings.length !== rawBookings.length) {
          console.log('🧹 [BarberHomeScreen] RDV masqués (terminé/annulé):', rawBookings.length - filteredRawBookings.length);
        }

        const formattedBookings = filteredRawBookings.map((b) => {
          const bookingId = resolveBookingId(b);
          const normalizedDuration = b.duration ?? b.duration_minutes ?? b.service_duration ?? null;
          const normalizedPhone = b.client_phone ?? b.phone ?? b.clientPhone ?? null;

          console.log('🔎 [BarberHomeScreen] Mapping booking champs durée/téléphone:', {
            bookingId,
            raw: {
              duration: b.duration,
              duration_minutes: b.duration_minutes,
              service_duration: b.service_duration,
              client_phone: b.client_phone,
              phone: b.phone,
              clientPhone: b.clientPhone,
            },
            normalized: {
              duration: normalizedDuration,
              phone: normalizedPhone,
            },
          });

          return {
            id: bookingId,
            time: b.time,
            client: b.client_name,
            service: b.service_name,
            status: b.status,
            price: b.price,
            duration: normalizedDuration,
            phone: normalizedPhone,
            notes: b.notes,
            date: b.date,
          };
        });
        setBookings(formattedBookings);
        console.log('✅ [BarberHomeScreen] RDV chargés:', formattedBookings.length, 'RDV');

        // Mettre à jour showEmpty selon s'il y a des RDV
        setShowEmpty(formattedBookings.length === 0);
      } else {
        console.error('❌ [BarberHomeScreen] Erreur bookings - success:', bookingsRes.success, '- error:', bookingsRes.error);
        setBookings([]);
        setShowEmpty(true);
      }

      setLoading(false);
    } catch (err) {
      console.error('❌ [BarberHomeScreen] Erreur globale chargement:', err);
      setError(err.message);
      setLoading(false);
    }
  }, []);

  // Pull-to-refresh avec rechargement des données
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    loadDashboardData().then(() => {
      setRefreshing(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    });
  }, [loadDashboardData]);

  // ── Handlers ────────────────────────────────────────────
  const handleConfirm = useCallback((bookingId) => {
    if (!barberId) {
      Alert.alert('Erreur', 'ID coiffeur manquant');
      return;
    }

    if (!bookingId) {
      console.error('❌ [BarberHomeScreen] Confirmation impossible: bookingId manquant', { bookingId });
      Alert.alert('Erreur', 'ID du rendez-vous manquant');
      return;
    }

    Alert.alert(
      'Confirmer le RDV',
      'Confirmer ce rendez-vous ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Confirmer',
          onPress: async () => {
            try {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              console.log('📤 [BarberHomeScreen] Confirmation RDV:', { barberId, bookingId });

              let res = await barberHomeService.confirmBooking(barberId, bookingId);

              if (!res.success) {
                console.warn('⚠️ [BarberHomeScreen] Endpoint confirm dédié en échec, fallback updateBooking', {
                  statusCode: res.statusCode,
                  error: res.error,
                });
                res = await barberBookingsService.updateBooking(barberId, bookingId, {
                  status: 'confirmed',
                });
              }

              if (res.success) {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                setBookings((prev) =>
                  prev.map((b) => (String(b.id) === String(bookingId) ? { ...b, status: 'confirmed' } : b))
                );
                setStats((prev) => ({
                  ...prev,
                  pending: Math.max(0, prev.pending - 1),
                }));
                console.log('✅ [BarberHomeScreen] RDV confirmé avec succès');
                Alert.alert('Succès', 'Rendez-vous confirmé!');
              } else {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
                console.error('❌ [BarberHomeScreen] Erreur confirmation:', res.error);
                Alert.alert('Erreur', res.error || 'Impossible de confirmer le RDV');
              }
            } catch (err) {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              console.error('❌ [BarberHomeScreen] Erreur exception confirmation:', err);
              Alert.alert('Erreur', err.message);
            }
          },
        },
      ]
    );
  }, [barberId]);

  const handleCancel = useCallback((bookingId) => {
    if (!barberId) {
      Alert.alert('Erreur', 'ID coiffeur manquant');
      return;
    }

    if (!bookingId) {
      console.error('❌ [BarberHomeScreen] Annulation impossible: bookingId manquant', { bookingId });
      Alert.alert('Erreur', 'ID du rendez-vous manquant');
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert(
      'Annuler le RDV',
      'Voulez-vous vraiment annuler ce rendez-vous ?',
      [
        { text: 'Non', style: 'cancel' },
        {
          text: 'Oui, annuler',
          style: 'destructive',
          onPress: async () => {
            try {
              console.log('📤 [BarberHomeScreen] Annulation RDV:', { barberId, bookingId });

              let res = await barberHomeService.cancelBooking(barberId, bookingId);

              if (!res.success) {
                console.warn('⚠️ [BarberHomeScreen] Endpoint cancel dédié en échec, fallback updateBooking', {
                  statusCode: res.statusCode,
                  error: res.error,
                });
                res = await barberBookingsService.updateBooking(barberId, bookingId, {
                  status: 'cancelled',
                });
              }

              if (res.success) {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                setBookings((prev) => {
                  const updated = prev.filter((b) => String(b.id) !== String(bookingId));
                  setShowEmpty(updated.length === 0);
                  return updated;
                });
                setStats((prev) => ({
                  ...prev,
                  today_clients: Math.max(0, prev.today_clients - 1),
                  pending: Math.max(0, prev.pending - 1),
                }));
                console.log('✅ [BarberHomeScreen] RDV annulé avec succès');
                Alert.alert('Annulation', 'Rendez-vous annulé.');
              } else {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
                console.error('❌ [BarberHomeScreen] Erreur annulation:', res.error);
                Alert.alert('Erreur', res.error || 'Impossible d\'annuler le RDV');
              }
            } catch (err) {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              console.error('❌ [BarberHomeScreen] Erreur exception annulation:', err);
              Alert.alert('Erreur', err.message);
            }
          },
        },
      ]
    );
  }, [barberId]);

  const handleComplete = useCallback((bookingId) => {
    if (!barberId) {
      Alert.alert('Erreur', 'ID coiffeur manquant');
      return;
    }

    if (!bookingId) {
      console.error('❌ [BarberHomeScreen] Finalisation impossible: bookingId manquant', { bookingId });
      Alert.alert('Erreur', 'ID du rendez-vous manquant');
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert(
      'Terminer le RDV',
      'Marquer ce rendez-vous comme terminé ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Terminer',
          onPress: async () => {
            try {
              console.log('📤 [BarberHomeScreen] Finalisation RDV:', { barberId, bookingId });

              const res = await barberBookingsService.updateBooking(barberId, bookingId, {
                status: 'completed',
              });

              if (res.success) {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                setBookings((prev) => {
                  const updated = prev.filter((b) => String(b.id) !== String(bookingId));
                  setShowEmpty(updated.length === 0);
                  return updated;
                });
                console.log('✅ [BarberHomeScreen] RDV marqué terminé avec succès');
                Alert.alert('Succès', 'Rendez-vous marqué comme terminé.');
              } else {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
                console.error('❌ [BarberHomeScreen] Erreur finalisation:', res.error);
                Alert.alert('Erreur', res.error || 'Impossible de terminer le RDV');
              }
            } catch (err) {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              console.error('❌ [BarberHomeScreen] Erreur exception finalisation:', err);
              Alert.alert('Erreur', err.message);
            }
          },
        },
      ]
    );
  }, [barberId]);

  const handleNoShow = useCallback((bookingId) => {
    if (!barberId) {
      Alert.alert('Erreur', 'ID coiffeur manquant');
      return;
    }

    if (!bookingId) {
      console.error('❌ [BarberHomeScreen] Absent impossible: bookingId manquant', { bookingId });
      Alert.alert('Erreur', 'ID du rendez-vous manquant');
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert(
      'Marquer absent',
      'Marquer ce rendez-vous comme non présenté (Absent) ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Confirmer',
          style: 'destructive',
          onPress: async () => {
            try {
              console.log('📤 [BarberHomeScreen] Marquage no_show RDV:', { barberId, bookingId });

              const res = await barberBookingsService.updateBooking(barberId, bookingId, {
                status: 'no_show',
              });

              if (res.success) {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                setBookings((prev) =>
                  prev.map((b) => (String(b.id) === String(bookingId) ? { ...b, status: 'no_show' } : b))
                );
                console.log('✅ [BarberHomeScreen] RDV marqué absent avec succès');
                Alert.alert('Succès', 'Rendez-vous marqué comme absent.');
              } else {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
                console.error('❌ [BarberHomeScreen] Erreur marquage absent:', res.error);
                Alert.alert('Erreur', res.error || 'Impossible de marquer le RDV comme absent');
              }
            } catch (err) {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              console.error('❌ [BarberHomeScreen] Erreur exception marquage absent:', err);
              Alert.alert('Erreur', err.message);
            }
          },
        },
      ]
    );
  }, [barberId]);

  const handleCompleteNext = useCallback(() => {
    if (nextBooking) {
      const bookingId = resolveBookingId(nextBooking);
      console.log('📤 [BarberHomeScreen] Action terminer prochain RDV:', { bookingId, nextBooking });

      if (nextBooking.status !== 'confirmed') {
        console.warn('⚠️ [BarberHomeScreen] Action terminer ignorée: nextBooking non confirmé', {
          status: nextBooking.status,
          bookingId,
        });
        return;
      }

      if (!bookingId) {
        console.error('❌ [BarberHomeScreen] Prochain RDV sans id exploitable pour terminer', {
          nextBooking,
        });
        Alert.alert('Erreur', 'Impossible de terminer ce rendez-vous (ID manquant).');
        return;
      }

      handleComplete(bookingId);
    }
  }, [nextBooking, handleComplete]);

  const handleNoShowNext = useCallback(() => {
    if (nextBooking) {
      const bookingId = resolveBookingId(nextBooking);
      console.log('📤 [BarberHomeScreen] Action absent prochain RDV:', { bookingId, nextBooking });

      if (nextBooking.status !== 'confirmed') {
        console.warn('⚠️ [BarberHomeScreen] Action absent ignorée: nextBooking non confirmé', {
          status: nextBooking.status,
          bookingId,
        });
        return;
      }

      if (!bookingId) {
        console.error('❌ [BarberHomeScreen] Prochain RDV sans id exploitable pour absent', {
          nextBooking,
        });
        Alert.alert('Erreur', 'Impossible de marquer ce rendez-vous absent (ID manquant).');
        return;
      }

      handleNoShow(bookingId);
    }
  }, [nextBooking, handleNoShow]);

  const handleQuickAction = useCallback(
    (actionId) => {
      switch (actionId) {
        case 'planning':
          navigation.navigate('BarberPlanning');
          break;
        case 'services':
          navigation.navigate('BarberServices');
          break;
        case 'hours':
          navigation.navigate('BarberHours');
          break;
        case 'clients':
          navigation.navigate('BarberClients');
          break;
        default:
          break;
      }
    },
    [navigation]
  );

  const handleNotificationPress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate('Notifications');
  }, [navigation]);

  const handleOpenBookingDetails = useCallback(async (booking) => {
    if (!booking) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedBooking(booking);
    setShowBookingDetailsModal(true);

    const bookingId = resolveBookingId(booking);
    if (!barberId || !bookingId) {
      console.warn('⚠️ [BarberHomeScreen] Détail RDV: impossible de charger les détails API', {
        barberId,
        bookingId,
      });
      return;
    }

    try {
      setLoadingBookingDetails(true);
      console.log('📤 [BarberHomeScreen] Détail RDV: appel API détail', { barberId, bookingId });

      const detailRes = await barberBookingsService.getBookingDetail(barberId, bookingId);
      const apiBooking = detailRes?.data?.booking || null;

      console.log('📥 [BarberHomeScreen] Détail RDV: réponse API détail', {
        success: detailRes?.success,
        bookingId,
        hasBooking: !!apiBooking,
        keys: apiBooking ? Object.keys(apiBooking) : null,
        duration: apiBooking?.duration,
        client_phone: apiBooking?.client_phone,
        phone: apiBooking?.phone,
      });

      if (detailRes?.success && apiBooking) {
        const mergedBooking = {
          ...booking,
          id: resolveBookingId(apiBooking) ?? booking.id,
          time: apiBooking.time ?? apiBooking.start_time ?? booking.time,
          client: apiBooking.client_name ?? booking.client,
          service: apiBooking.service_name ?? booking.service,
          status: apiBooking.status ?? booking.status,
          price: apiBooking.price ?? booking.price,
          duration: apiBooking.duration ?? apiBooking.duration_minutes ?? booking.duration,
          phone: apiBooking.client_phone ?? apiBooking.phone ?? booking.phone,
          notes: apiBooking.notes ?? booking.notes,
          date: apiBooking.date ?? booking.date,
        };

        setSelectedBooking(mergedBooking);
        console.log('✅ [BarberHomeScreen] Détail RDV enrichi pour le modal', {
          bookingId: mergedBooking.id,
          duration: mergedBooking.duration,
          phone: mergedBooking.phone,
        });
      }
    } catch (err) {
      console.error('❌ [BarberHomeScreen] Détail RDV: erreur chargement détail', {
        message: err.message,
      });
    } finally {
      setLoadingBookingDetails(false);
    }
  }, [barberId]);

  const handleCloseBookingDetails = useCallback(() => {
    setShowBookingDetailsModal(false);
    setSelectedBooking(null);
    setLoadingBookingDetails(false);
  }, []);

  // ── Drawer handlers ─────────────────────────────────────
  const handleOpenDrawer = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setDrawerOpen(true);
  }, []);

  const handleCloseDrawer = useCallback(() => {
    setDrawerOpen(false);
  }, []);

  const handleDrawerNavigate = useCallback(
    (item) => {
      setDrawerOpen(false);
      if (item.id === 'dashboard') return;
      if (item.screen) {
        setTimeout(() => navigation.navigate(item.screen), 250);
      } else {
        setTimeout(() => {
          Alert.alert(item.label, 'Fonctionnalité à venir dans la prochaine version.');
        }, 250);
      }
    },
    [navigation]
  );

  const handleLogout = useCallback(() => {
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
              try {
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
    }, 250);
  }, [navigation, logout]);

  // Pick nearest future booking from current time (HH:mm), preferring actionable statuses.
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const actionableBookings = bookings.filter(
    (b) => (b.status === 'pending' || b.status === 'confirmed') && resolveBookingId(b)
  );

  const futureActionableBookings = actionableBookings
    .map((b) => ({
      booking: b,
      timeInMinutes: getTimeInMinutes(b.time),
    }))
    .filter((item) => item.timeInMinutes !== null && item.timeInMinutes > currentMinutes)
    .sort((a, b) => a.timeInMinutes - b.timeInMinutes);

  const nextBooking = futureActionableBookings[0]?.booking || actionableBookings[0] || null;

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

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />

      {/* ── HEADER ──────────────────────────────────────── */}
      <Animatable.View animation="fadeInDown" duration={400} useNativeDriver>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            {/* Hamburger */}
            <TouchableOpacity
              style={styles.hamburgerBtn}
              onPress={handleOpenDrawer}
              activeOpacity={0.7}
            >
              <Feather name="menu" size={22} color={COLORS.text} />
            </TouchableOpacity>

            {/* Barber avatar */}
            <View style={styles.barberAvatar}>
              <Text style={styles.barberAvatarText}>{barber.name.charAt(0)}</Text>
            </View>

            <View style={styles.headerInfo}>
              <Text style={styles.barberName}>{barber.name}</Text>
              <View style={styles.statusRow}>
                <View
                  style={[
                    styles.statusIndicator,
                    barber.status === 'available' ? styles.statusOpen : styles.statusClosed,
                  ]}
                />
                <Text style={styles.statusLabel}>
                  {barber.status === 'available' ? 'Disponible aujourd\'hui' : 'Indisponible'}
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
            <Feather name="bell" size={22} color={COLORS.text} />
            {stats.pending > 0 && (
              <View style={styles.notifBadge}>
                <Text style={styles.notifBadgeText}>{stats.pending}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </Animatable.View>

      {/* ── BODY ────────────────────────────────────────── */}
      <ScrollView
        ref={scrollRef}
        style={styles.body}
        contentContainerStyle={styles.bodyContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
      >
        {/* ── STAT CARDS ──────────────────────────────── */}
        <View style={styles.statsRow}>
          <StatCard
            icon="users"
            label="Clients"
            value={stats.today_clients}
            color={COLORS.primary}
            bgColor={COLORS.surfaceLight}
            delay={100}
          />
          <StatCard
            icon="clock"
            label="En attente"
            value={stats.pending}
            color={COLORS.warning}
            bgColor={COLORS.warningLight}
            delay={300}
          />
        </View>

        {showEmpty ? (
          <EmptyState
            onAddSlot={() => setShowAddBookingModal(true)}
          />
        ) : (
          <>
            {/* ── PROCHAIN RDV ──────────────────────────── */}
            {nextBooking && (
              <Animatable.View animation="fadeInUp" delay={350} duration={400} useNativeDriver>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Prochain rendez-vous</Text>
                </View>

                <View style={styles.nextBookingCard}>
                  {/* Top row - Time, Price, Status */}
                  <View style={styles.nextBookingTop}>
                    <View style={styles.nextTimeBadge}>
                      <Feather name="clock" size={14} color={COLORS.primary} />
                      <Text style={styles.nextTimeText}>{nextBooking.time}</Text>
                    </View>
                    <Text style={styles.nextPrice}>{nextBooking.price} MAD</Text>
                  </View>

                  {/* Status Badge */}
                  {nextBooking.status && (
                    <View style={[styles.statusBadgeNext, { backgroundColor: getStatusConfig(nextBooking.status).bgColor }]}>
                      <Feather name={getStatusConfig(nextBooking.status).icon} size={14} color={getStatusConfig(nextBooking.status).color} />
                      <Text style={[styles.statusTextNext, { color: getStatusConfig(nextBooking.status).color }]}>
                        {getStatusConfig(nextBooking.status).label}
                      </Text>
                    </View>
                  )}

                  {/* Client info */}
                  <View style={styles.nextClientRow}>
                    <View style={styles.nextClientAvatar}>
                      <Text style={styles.nextClientAvatarText}>
                        {nextBooking.client.charAt(0)}
                      </Text>
                    </View>
                    <View style={styles.nextClientInfo}>
                      <Text style={styles.nextClientName}>{nextBooking.client}</Text>
                      <Text style={styles.nextServiceName}>{nextBooking.service}</Text>
                    </View>
                  </View>

                  {/* Action buttons */}
                  <View style={styles.nextActions}>
                    {nextBooking.status === 'pending' && (
                      <TouchableOpacity
                        style={styles.cancelBtn}
                        onPress={() => {
                          const bookingId = resolveBookingId(nextBooking);
                          console.log('📤 [BarberHomeScreen] Action annuler prochain RDV:', {
                            bookingId,
                            nextBooking,
                          });
                          handleCancel(bookingId);
                        }}
                        activeOpacity={0.7}
                      >
                        <Feather name="x" size={15} color={COLORS.error} />
                        <Text style={styles.cancelBtnText}>Annuler</Text>
                      </TouchableOpacity>
                    )}

                    <TouchableOpacity
                      style={styles.detailBtn}
                      onPress={() => handleOpenBookingDetails(nextBooking)}
                      activeOpacity={0.7}
                    >
                      <Feather name="eye" size={15} color={COLORS.primary} />
                      <Text style={styles.detailBtnText}>Voir détail</Text>
                    </TouchableOpacity>

                    {nextBooking.status === 'pending' && (
                      <TouchableOpacity
                        style={styles.confirmBtn}
                        onPress={() => {
                          const bookingId = resolveBookingId(nextBooking);
                          console.log('📤 [BarberHomeScreen] Action confirmer prochain RDV:', {
                            bookingId,
                            nextBooking,
                          });
                          handleConfirm(bookingId);
                        }}
                        activeOpacity={0.7}
                      >
                        <Feather name="check" size={15} color={COLORS.white} />
                        <Text style={styles.confirmBtnText}>Confirmer</Text>
                      </TouchableOpacity>
                    )}

                    {nextBooking.status === 'confirmed' && (
                      <>
                        <TouchableOpacity
                          style={styles.noShowBtn}
                          onPress={handleNoShowNext}
                          activeOpacity={0.7}
                        >
                          <Feather name="user-x" size={15} color={COLORS.white} />
                          <Text style={styles.noShowBtnText}>Absent</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={styles.completeBtn}
                          onPress={handleCompleteNext}
                          activeOpacity={0.7}
                        >
                          <Feather name="check-circle" size={15} color={COLORS.white} />
                          <Text style={styles.completeBtnText}>Terminer</Text>
                        </TouchableOpacity>
                      </>
                    )}
                  </View>
                </View>
              </Animatable.View>
            )}

            {/* ── RDV DU JOUR ───────────────────────────── */}
            <Animatable.View animation="fadeInUp" delay={450} duration={400} useNativeDriver>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Rendez-vous du jour</Text>
                <TouchableOpacity
                  onPress={() => navigation.navigate('BarberBookings')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.sectionLink}>Voir tout</Text>
                </TouchableOpacity>
              </View>
            </Animatable.View>

            {bookings.map((booking, index) => (
              <BookingRow
                key={booking.id ? String(booking.id) : `booking-${index}`}
                booking={booking}
                onConfirm={handleConfirm}
                onCancel={handleCancel}
                onComplete={handleComplete}
                onNoShow={handleNoShow}
                onPress={() => handleOpenBookingDetails(booking)}
                delay={500 + index * 80}
              />
            ))}
          </>
        )}

        {/* ── ACTIONS RAPIDES ──────────────────────────── */}
        <Animatable.View animation="fadeInUp" delay={700} duration={400} useNativeDriver>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Actions rapides</Text>
          </View>
        </Animatable.View>

        <View style={styles.quickActionsGrid}>
          {QUICK_ACTIONS.map((action, index) => (
            <QuickAction
              key={action.id}
              action={action}
              onPress={handleQuickAction}
              delay={750 + index * 60}
            />
          ))}
        </View>

        {/* Bottom spacer */}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* ── FAB: Ajouter un RDV ─────────────────────────── */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          setShowAddBookingModal(true);
        }}
        activeOpacity={0.8}
      >
        <Feather name="plus" size={24} color={COLORS.white} />
      </TouchableOpacity>

      {/* ── ADD BOOKING MODAL ───────────────────────────── */}
      <AddBookingModal
        visible={showAddBookingModal}
        onClose={() => setShowAddBookingModal(false)}
        barberId={barberId}
        salonId={salonId}
        onBookingCreated={() => loadDashboardData()}
      />

      {/* ── BOOKING DETAILS MODAL ─────────────────────── */}
      <Modal
        visible={showBookingDetailsModal}
        animationType="fade"
        transparent
        statusBarTranslucent
        onRequestClose={handleCloseBookingDetails}
      >
        <View style={styles.detailsOverlay}>
          <View style={styles.detailsCard}>
            <View style={styles.detailsHeader}>
              <Text style={styles.detailsTitle}>Détails du rendez-vous</Text>
              <TouchableOpacity onPress={handleCloseBookingDetails} style={styles.detailsCloseBtn} activeOpacity={0.7}>
                <Feather name="x" size={18} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            {selectedBooking && (
              <>
                {loadingBookingDetails && (
                  <View style={styles.detailsLoadingRow}>
                    <ActivityIndicator size="small" color={COLORS.primary} />
                    <Text style={styles.detailsLoadingText}>Chargement des détails...</Text>
                  </View>
                )}

                <View style={[styles.statusBadgeNext, { backgroundColor: getStatusConfig(selectedBooking.status).bgColor, marginTop: 0 }]}>
                  <Feather name={getStatusConfig(selectedBooking.status).icon} size={14} color={getStatusConfig(selectedBooking.status).color} />
                  <Text style={[styles.statusTextNext, { color: getStatusConfig(selectedBooking.status).color }]}>
                    {getStatusConfig(selectedBooking.status).label}
                  </Text>
                </View>

                <View style={styles.detailsBody}>
                  <View style={styles.detailsRow}>
                    <Text style={styles.detailsLabel}>Client</Text>
                    <Text style={styles.detailsValue}>{selectedBooking.client || 'Non renseigné'}</Text>
                  </View>
                  <View style={styles.detailsRow}>
                    <Text style={styles.detailsLabel}>Service</Text>
                    <Text style={styles.detailsValue}>{selectedBooking.service || 'Non renseigné'}</Text>
                  </View>
                  <View style={styles.detailsRow}>
                    <Text style={styles.detailsLabel}>Heure</Text>
                    <Text style={styles.detailsValue}>{selectedBooking.time || '--:--'}</Text>
                  </View>
                  <View style={styles.detailsRow}>
                    <Text style={styles.detailsLabel}>Prix</Text>
                    <Text style={styles.detailsValue}>{selectedBooking.price ? `${selectedBooking.price} MAD` : '0 MAD'}</Text>
                  </View>
                  <View style={styles.detailsRow}>
                    <Text style={styles.detailsLabel}>Durée</Text>
                    <Text style={styles.detailsValue}>{selectedBooking.duration ? `${selectedBooking.duration} min` : 'Non renseigné'}</Text>
                  </View>
                  <View style={styles.detailsRow}>
                    <Text style={styles.detailsLabel}>Téléphone</Text>
                    <Text style={styles.detailsValue}>{selectedBooking.phone || 'Non renseigné'}</Text>
                  </View>
                  <View style={styles.detailsNotesWrap}>
                    <Text style={styles.detailsLabel}>Notes</Text>
                    <Text style={styles.detailsNotesText}>{selectedBooking.notes || 'Aucune note'}</Text>
                  </View>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* ── DRAWER ──────────────────────────────────────── */}
      <DrawerMenu
        visible={drawerOpen}
        onClose={handleCloseDrawer}
        barber={barber}
        activeItem="dashboard"
        onNavigate={handleDrawerNavigate}
        onLogout={handleLogout}
        onSwitchToClient={() => {
          setDrawerOpen(false);
          setTimeout(() => navigation.navigate('Home'), 250);
        }}
      />
    </View>
  );
}

// ═══════════════════════════════════════════════════════════════
// ── STYLES ──────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const styles = StyleSheet.create({
  // ── Container ──────────────────────────────────────────
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  // ── Header ─────────────────────────────────────────────
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 60 : 48,
    paddingBottom: 16,
    paddingHorizontal: 20,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  hamburgerBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  barberAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  barberAvatarText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
  },
  headerInfo: {
    flex: 1,
  },
  barberName: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
    letterSpacing: -0.3,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
  },
  statusIndicator: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    marginRight: 6,
  },
  statusOpen: {
    backgroundColor: COLORS.success,
  },
  statusClosed: {
    backgroundColor: COLORS.textMuted,
  },
  statusLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  notifButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notifBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  notifBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.white,
  },

  // ── Body ───────────────────────────────────────────────
  body: {
    flex: 1,
  },
  bodyContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },

  // ── Stats ──────────────────────────────────────────────
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    gap: 12,
    marginBottom: 8,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 25,
    borderLeftWidth: 3,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 2,
  },
  statIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -0.5,
  },
  statSuffix: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  statLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 3,
    fontWeight: '500',
  },

  // ── Section Header ─────────────────────────────────────
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    letterSpacing: -0.2,
  },
  sectionLink: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },

  // ── Next Booking Card ──────────────────────────────────
  nextBookingCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
    elevation: 3,
    borderWidth: 1,
    borderColor: 'rgba(212,168,75,0.2)',
  },
  nextBookingTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  nextTimeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surfaceLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  nextTimeText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
  },
  nextPrice: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  nextClientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  nextClientAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  nextClientAvatarText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  nextClientInfo: {
    flex: 1,
  },
  nextClientName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  nextServiceName: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  nextActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  cancelBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1.5,
    borderColor: COLORS.error,
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.error,
  },
  detailBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
  detailBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  confirmBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: COLORS.success,
  },
  confirmBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.white,
  },
  completeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: COLORS.info,
  },
  completeBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.white,
  },
  noShowBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: COLORS.error,
  },
  noShowBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.white,
  },

  // ── Booking Row ────────────────────────────────────────
  bookingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  bookingTimeWrap: {
    width: 52,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  bookingTime: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  bookingInfo: {
    flex: 1,
  },
  bookingClient: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  bookingService: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  bookingActions: {
    flexDirection: 'row',
    gap: 6,
  },
  confirmMiniBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORS.success,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelMiniBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORS.error,
    justifyContent: 'center',
    alignItems: 'center',
  },
  completeMiniBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORS.info,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noShowMiniBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORS.error,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  statusConfirmed: {
    backgroundColor: COLORS.successLight,
  },
  statusPendingBadge: {
    backgroundColor: COLORS.warningLight,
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

  // ── Next Booking Status ────────────────────────────────
  statusBadgeNext: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    marginTop: 12,
    alignSelf: 'flex-start',
  },
  statusTextNext: {
    fontSize: 12,
    fontWeight: '700',
  },

  // ── Booking Details Modal ─────────────────────────────
  detailsOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  detailsCard: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
  },
  detailsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  detailsTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
  },
  detailsCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailsLoadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  detailsLoadingText: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  detailsBody: {
    marginTop: 12,
    gap: 10,
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: 10,
  },
  detailsLabel: {
    fontSize: 13,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  detailsValue: {
    fontSize: 13,
    color: COLORS.text,
    fontWeight: '700',
    maxWidth: '62%',
    textAlign: 'right',
  },
  detailsNotesWrap: {
    marginTop: 4,
    gap: 6,
  },
  detailsNotesText: {
    fontSize: 13,
    color: COLORS.text,
    lineHeight: 18,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 10,
    padding: 10,
  },

  // ── Quick Actions ──────────────────────────────────────
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  quickActionBtn: {
    width: (SCREEN_WIDTH - 70) / 4,
    alignItems: 'center',
  },
  quickActionIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  quickActionLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 15,
  },

  // ── Notifications ──────────────────────────────────────
  notifRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  notifIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  notifInfo: {
    flex: 1,
  },
  notifText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  notifTime: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },

  // ── Empty State ────────────────────────────────────────
  emptyContainer: {
    alignItems: 'center',
    paddingTop: 40,
    paddingHorizontal: 20,
  },
  emptyIconWrap: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(212,168,75,0.1)',
    borderWidth: 1.5,
    borderColor: 'rgba(212,168,75,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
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
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 14,
  },
  emptyButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.white,
  },

  // ── Skeleton ───────────────────────────────────────────
  skeletonContainer: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 80 : 60,
  },
  skeletonHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  skeletonStatsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },

  // ── Drawer ─────────────────────────────────────────────
  drawerOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  drawerPanel: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: SCREEN_WIDTH * 0.82,
    backgroundColor: '#161616',
    paddingTop: Platform.OS === 'ios' ? 60 : 48,
    paddingBottom: Platform.OS === 'ios' ? 36 : 20,
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 10,
  },
  drawerHeader: {
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  drawerAvatarRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  drawerAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  drawerAvatarText: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.primary,
  },
  drawerCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  drawerBarberName: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    letterSpacing: -0.3,
  },
  drawerSalonName: {
    fontSize: 13,
    color: COLORS.text,
    marginTop: 2,
  },
  drawerStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  drawerStatusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  drawerStatusText: {
    fontSize: 13,
    color: COLORS.text,
    fontWeight: '500',
  },
  drawerDivider: {
    height: 1,
    backgroundColor: COLORS.surfaceLight,
    marginHorizontal: 24,
  },
  drawerItemsScroll: {
    flex: 1,
    paddingVertical: 8,
  },
  drawerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 24,
    marginHorizontal: 12,
    borderRadius: 12,
    color: COLORS.text,
  },
  drawerItemActive: {
    backgroundColor: COLORS.surfaceLight,
  },
  drawerItemIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  drawerItemIconActive: {
    backgroundColor: 'rgba(212,168,75,0.15)',
  },
  drawerItemLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    color: COLORS.text,
  },
  drawerItemLabelActive: {
    color: COLORS.text,
    fontWeight: '600',
  },
  drawerLogout: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 36,
    marginTop: 8,
  },
  drawerLogoutText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.error,
  },

  // ── Client Space Button ────────────────────────────────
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
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(26,107,107,0.35)',
    backgroundColor: 'rgba(26,107,107,0.08)',
    gap: 12,
  },
  clientSpaceIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(26,107,107,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  clientSpaceLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  clientSpaceSubLabel: {
    fontSize: 11,
    color: COLORS.text,
    marginTop: 1,
  },
  drawerVersion: {
    fontSize: 11,
    color: COLORS.text,
    textAlign: 'center',
    marginTop: 8,
    paddingBottom: 4,
  },

  // ── FAB ────────────────────────────────────────────────
  fab: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 36 : 24,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 10,
  },
});

// ═══════════════════════════════════════════════════════════════
// ── MODAL STYLES ────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const modalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '92%',
    minHeight: '80%',
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
    letterSpacing: -0.3,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
  },

  // Stepper
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 14,
    gap: 0,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepCircleActive: {
    backgroundColor: COLORS.primary,
  },
  stepCircleDone: {
    backgroundColor: COLORS.success,
  },
  stepLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.textMuted,
    marginLeft: 6,
  },
  stepLabelActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  stepLabelDone: {
    color: COLORS.success,
    fontWeight: '600',
  },
  stepLine: {
    width: 24,
    height: 2,
    backgroundColor: COLORS.surfaceLight,
    marginHorizontal: 8,
    borderRadius: 1,
  },
  stepLineDone: {
    backgroundColor: COLORS.success,
  },

  // Step titles
  stepTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  stepSubtitle: {
    fontSize: 14,
    color: COLORS.textMuted,
    marginBottom: 16,
  },

  // Service cards
  serviceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  serviceCardSelected: {
    borderColor: COLORS.primary,
    backgroundColor: 'rgba(212,168,75,0.08)',
  },
  serviceCheck: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  serviceCheckSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  serviceInfo: {
    flex: 1,
  },
  serviceName: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
  serviceNameSelected: {
    color: COLORS.primary,
  },
  serviceMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  serviceMetaText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  servicePrice: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  servicePriceSelected: {
    color: COLORS.primary,
  },

  // Total bar
  totalBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.primary,
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  totalDuration: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  totalPrice: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.primary,
  },

  // Date chips
  dateStrip: {
    marginBottom: 4,
    maxHeight: 80,
  },
  dateChip: {
    width: 64,
    height: 68,
    borderRadius: 14,
    backgroundColor: COLORS.card,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  dateChipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  dateChipLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.textMuted,
    marginBottom: 4,
  },
  dateChipLabelActive: {
    color: COLORS.white,
    fontWeight: '600',
  },
  dateChipDay: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  dateChipDayActive: {
    color: COLORS.white,
  },

  // Slots
  slotSectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 12,
  },
  slotsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  slotChip: {
    width: (SCREEN_WIDTH - 100) / 3 - 4,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.card,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  slotChipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  slotChipDisabled: {
    opacity: 0.35,
  },
  slotText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  slotTextSelected: {
    color: COLORS.white,
  },
  slotTextDisabled: {
    color: COLORS.textDisabled,
  },

  // Empty
  emptyState: {
    alignItems: 'center',
    paddingTop: 30,
    gap: 8,
  },
  emptyText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  emptySubtext: {
    fontSize: 12,
    color: COLORS.textDisabled,
  },

  // Input fields
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    height: 52,
  },
  inputIcon: {
    marginRight: 10,
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    color: COLORS.text,
    paddingVertical: 0,
  },

  // Recap card
  recapCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 18,
    marginTop: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  recapTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 16,
  },
  recapRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  recapIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    marginTop: 1,
  },
  recapLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.textMuted,
    marginBottom: 2,
  },
  recapValue: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  recapDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 8,
  },

  // Bottom bar
  bottomBar: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 28 : 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 16,
  },
  ctaBtnConfirm: {
    backgroundColor: COLORS.success,
  },
  ctaBtnDisabled: {
    opacity: 0.4,
  },
  ctaBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.white,
  },
});
