import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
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
  Platform,
  FlatList,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Animatable from 'react-native-animatable';
import barberPlanningService from '../../services/barberPlanningService';

// ═══════════════════════════════════════════════════════════════
// ── CONSTANTS ───────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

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
  overlay: 'rgba(0, 0, 0, 0.7)',
  shadow: 'rgba(0, 0, 0, 0.25)',

  // Gradient
  gradientStart: '#D4A84B',
  gradientEnd: '#F0C96A',
};

const HOUR_HEIGHT = 72;
const TIMELINE_LEFT = 58;

const HOURS = [
  '08:00', '09:00', '10:00', '11:00', '12:00',
  '13:00', '14:00', '15:00', '16:00', '17:00', '18:00',
];

const DAY_NAMES_SHORT = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
const DAY_NAMES_FULL = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const MONTH_NAMES = [
  'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
  'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
];

const QUICK_ACTIONS = [
  { id: 'add', label: 'Ajouter\ncréneau', icon: 'plus-circle', color: COLORS.success, bgColor: COLORS.successLight },
  { id: 'block', label: 'Bloquer\ntemps', icon: 'slash', color: COLORS.error, bgColor: COLORS.errorLight },
  { id: 'modify', label: 'Modifier\nhoraires', icon: 'edit-3', color: COLORS.warning, bgColor: COLORS.warningLight },
  { id: 'copy', label: 'Copier\nplanning', icon: 'copy', color: COLORS.info, bgColor: COLORS.infoLight },
];

// Données de test (mock)
const MOCK_SLOTS = {
  '2026-02-17': [
    { id: 's1', time: '09:00', endTime: '10:00', type: 'free' },
    { id: 's2', time: '10:00', endTime: '11:00', type: 'booking', client: 'Yassine', service: 'Dégradé' },
    { id: 's3', time: '11:00', endTime: '12:00', type: 'booking', client: 'Karim', service: 'Barbe' },
    { id: 's4', time: '12:00', endTime: '13:00', type: 'blocked', label: 'Pause' },
    { id: 's5', time: '13:00', endTime: '14:00', type: 'free' },
    { id: 's6', time: '14:00', endTime: '15:00', type: 'booking', client: 'Hamza', service: 'Coupe' },
    { id: 's7', time: '15:00', endTime: '16:00', type: 'free' },
  ],
};

const HOUR_OPTIONS = [
  '08:00', '08:15', '08:30', '08:45',
  '09:00', '09:15', '09:30', '09:45',
  '10:00', '10:15', '10:30', '10:45',
  '11:00', '11:15', '11:30', '11:45',
  '12:00', '12:15', '12:30', '12:45',
  '13:00', '13:15', '13:30', '13:45',
  '14:00', '14:15', '14:30', '14:45',
  '15:00', '15:15', '15:30', '15:45',
  '16:00', '16:15', '16:30', '16:45',
  '17:00', '17:15', '17:30', '17:45',
  '18:00',
];

const SERVICE_OPTIONS = ['Coupe', 'Dégradé', 'Barbe', 'Coupe + Barbe', 'Fade', 'Coloration', 'Brushing'];
const BLOCK_REASONS = ['Pause déjeuner', 'Pause', 'Personnel', 'Formation', 'Autre'];

// ═══════════════════════════════════════════════════════════════
// ── HELPERS ─────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const getToday = () => {
  const d = new Date();
  return formatDate(d);
};

const formatDate = (d) => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getWeekDays = (baseDate) => {
  const d = new Date(baseDate);
  const dayOfWeek = d.getDay(); // 0=dim, 1=lun
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(d);
  monday.setDate(d.getDate() + mondayOffset);

  const days = [];
  for (let i = 0; i < 7; i++) {
    const day = new Date(monday);
    day.setDate(monday.getDate() + i);
    days.push({
      date: formatDate(day),
      dayNum: day.getDate(),
      dayName: DAY_NAMES_SHORT[i],
      dayNameFull: DAY_NAMES_FULL[i],
      isToday: formatDate(day) === getToday(),
    });
  }
  return days;
};

const getReadableDate = (dateStr) => {
  const d = new Date(dateStr);
  const dayOfWeek = d.getDay();
  const dayNames = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
  return `${dayNames[dayOfWeek]} ${d.getDate()} ${MONTH_NAMES[d.getMonth()]}`;
};

const getHourIndex = (timeStr) => {
  const [h] = timeStr.split(':').map(Number);
  return h - 8; // 08:00 = index 0
};

const getMinuteFraction = (timeStr) => {
  const [h, m] = timeStr.split(':').map(Number);
  return (h - 8) + m / 60;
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

const PlanningSkeleton = () => (
  <View style={styles.skeletonContainer}>
    {/* Calendar skeleton */}
    <View style={styles.skeletonCalendar}>
      {[1, 2, 3, 4, 5, 6, 7].map((i) => (
        <SkeletonBox key={i} width={42} height={62} borderRadius={14} />
      ))}
    </View>
    {/* Timeline skeleton */}
    {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
      <View key={i} style={styles.skeletonTimelineRow}>
        <SkeletonBox width={40} height={16} borderRadius={4} />
        <SkeletonBox width={SCREEN_WIDTH - 100} height={HOUR_HEIGHT - 12} borderRadius={12} style={{ marginLeft: 12 }} />
      </View>
    ))}
  </View>
);

// ═══════════════════════════════════════════════════════════════
// ── SLOT CARD COMPONENT ─────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const SlotCard = React.memo(({ slot, onPress, delay }) => {
  const isFree = slot.type === 'free';
  const isBooking = slot.type === 'booking';
  const isBlocked = slot.type === 'blocked';

  const cardStyle = isFree
    ? styles.slotFree
    : isBooking
    ? styles.slotBooking
    : styles.slotBlocked;

  const iconName = isFree ? 'plus' : isBooking ? 'user' : 'slash';
  const iconColor = isFree ? COLORS.success : isBooking ? COLORS.primary : COLORS.surfaceElevated;

  return (
    <Animatable.View animation="fadeInRight" delay={delay} duration={300} useNativeDriver>
      <TouchableOpacity
        style={[styles.slotCard, cardStyle]}
        activeOpacity={0.7}
        onPress={() => onPress(slot)}
      >
        <View style={styles.slotLeft}>
          <View
            style={[
              styles.slotIconCircle,
              {
                backgroundColor: isFree
                  ? COLORS.successLight
                  : isBooking
                  ? COLORS.infoLight
                  : COLORS.surfaceElevatedLight,
              },
            ]}
          >
            <Feather name={iconName} size={14} color={iconColor} />
          </View>
        </View>
        <View style={styles.slotContent}>
          <Text style={[styles.slotTime, isBlocked && styles.slotTimeBlocked]}>
            {slot.time} - {slot.endTime}
          </Text>
          {isBooking && (
            <>
              <Text style={styles.slotClient}>{slot.client}</Text>
              <Text style={styles.slotService}>{slot.service}</Text>
            </>
          )}
          {isBlocked && <Text style={styles.slotBlockLabel}>{slot.label || 'Bloqué'}</Text>}
          {isFree && <Text style={styles.slotFreeLabel}>Disponible</Text>}
        </View>
        <View style={styles.slotRight}>
          {isFree && (
            <View style={styles.slotAddBtn}>
              <Feather name="plus" size={16} color={COLORS.success} />
            </View>
          )}
          {isBooking && (
            <View style={styles.slotStatusBadge}>
              <Feather name="check-circle" size={14} color={COLORS.primary} />
            </View>
          )}
          {isBlocked && (
            <View style={styles.slotBlockedBadge}>
              <Feather name="lock" size={14} color={COLORS.surfaceElevated} />
            </View>
          )}
        </View>
      </TouchableOpacity>
    </Animatable.View>
  );
});

// ═══════════════════════════════════════════════════════════════
// ── PICKER MODAL COMPONENT ──────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const PickerModal = ({ visible, title, options, selected, onSelect, onClose }) => {
  if (!visible) return null;
  return (
    <Modal transparent animationType="fade" visible={visible} onRequestClose={onClose}>
      <TouchableOpacity style={styles.pickerOverlay} activeOpacity={1} onPress={onClose}>
        <Animatable.View animation="fadeInUp" duration={250} style={styles.pickerContainer}>
          <Text style={styles.pickerTitle}>{title}</Text>
          <ScrollView style={styles.pickerScroll} showsVerticalScrollIndicator={false}>
            {options.map((opt) => (
              <TouchableOpacity
                key={opt}
                style={[styles.pickerOption, selected === opt && styles.pickerOptionActive]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  onSelect(opt);
                }}
                activeOpacity={0.7}
              >
                <Text style={[styles.pickerOptionText, selected === opt && styles.pickerOptionTextActive]}>
                  {opt}
                </Text>
                {selected === opt && <Feather name="check" size={18} color={COLORS.primary} />}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </Animatable.View>
      </TouchableOpacity>
    </Modal>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── MAIN SCREEN ─────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const BarberPlanningScreen = ({ navigation }) => {
  // ── States ──────────────────────────────────────────────
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedDate, setSelectedDate] = useState(getToday());
  const [weekDays, setWeekDays] = useState(getWeekDays(getToday()));
  const [viewMode, setViewMode] = useState('day'); // 'day' | 'week'
  const [slots, setSlots] = useState([]);
  const [weekSlots, setWeekSlots] = useState({}); // { 'YYYY-MM-DD': [...slots] }
  const [barberId, setBarberId] = useState(null);

  // Modals
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [blockModalVisible, setBlockModalVisible] = useState(false);
  const [pickerVisible, setPickerVisible] = useState(null); // 'startTime' | 'endTime' | 'service' | 'reason'

  // Add slot form
  const [addStartTime, setAddStartTime] = useState('09:00');
  const [addEndTime, setAddEndTime] = useState('10:00');
  const [addService, setAddService] = useState('Coupe');

  // Block form
  const [blockStartTime, setBlockStartTime] = useState('12:00');
  const [blockEndTime, setBlockEndTime] = useState('13:00');
  const [blockReason, setBlockReason] = useState('Pause déjeuner');

  // Animations
  const scrollY = useRef(new Animated.Value(0)).current;
  const timelineRef = useRef(null);

  // ── Stats from slots ────────────────────────────────────
  const stats = useMemo(() => {
    const bookings = slots.filter((s) => s.type === 'booking').length;
    const free = slots.filter((s) => s.type === 'free').length;
    const blocked = slots.filter((s) => s.type === 'blocked').length;
    return { bookings, free, blocked, total: slots.length };
  }, [slots]);

  // ── Load data ──────────────────────────────────────────
  const loadPlanning = useCallback(async (date) => {
    try {
      setError(null);
      console.log('📅 [Planning] ═══════════════════════════════════');
      console.log('📅 [Planning] Chargement planning pour:', date);

      // Get barber ID
      let id = barberId;
      if (!id) {
        id = await barberPlanningService.getBarberIdFromStorage();
        console.log('🔑 [Planning] Barber ID récupéré depuis storage:', id);
        if (id) setBarberId(id);
      }

      if (!id) {
        console.warn('⚠️ [Planning] Aucun barber ID - fallback mock');
        const mockSlots = MOCK_SLOTS[date] || MOCK_SLOTS['2026-02-17'] || [];
        setSlots(mockSlots);
        return;
      }

      // Appel API jour
      console.log(`📤 [Planning] Appel getDayPlanning(${id}, ${date})`);
      const result = await barberPlanningService.getDayPlanning(id, date);
      console.log('📥 [Planning] ═══ RÉSULTAT COMPLET ═══');
      console.log('📥 [Planning] result.success:', result.success);
      console.log('📥 [Planning] result.data BRUT:', JSON.stringify(result.data).substring(0, 500));
      console.log('📥 [Planning] result.data clés:', Object.keys(result.data || {}));
      console.log('📥 [Planning] result.data.slots:', JSON.stringify(result.data?.slots).substring(0, 300));
      console.log('📥 [Planning] result.data.slots type:', typeof result.data?.slots, Array.isArray(result.data?.slots));
      console.log('📥 [Planning] result.error:', result.error);
      console.log('📥 [Planning] Résumé:', JSON.stringify({
        success: result.success,
        hasData: !!result.data,
        hasSlots: !!result.data?.slots,
        slotsCount: result.data?.slots?.length || 0,
        error: result.error || null,
      }));

      if (result.success && result.data?.slots) {
        const apiSlots = Array.isArray(result.data.slots) ? result.data.slots : [];
        console.log('✅ [Planning] Slots chargés depuis API:', apiSlots.length);
        apiSlots.forEach((s, i) => {
          console.log(`  📌 Slot ${i}: ${s.time}-${s.endTime} | type=${s.type} | id=${s.id}${s.client ? ' | ' + s.client : ''}`);
        });
        setSlots(apiSlots);
      } else if (result.success && result.data) {
        // L'API peut retourner les données sous un autre format
        console.log('📥 [Planning] Données API brutes:', JSON.stringify(result.data).substring(0, 200));
        // Essayer d'extraire les slots du data
        const possibleSlots = result.data.slots || result.data.planning || result.data.availability || [];
        if (Array.isArray(possibleSlots) && possibleSlots.length > 0) {
          console.log('✅ [Planning] Slots trouvés (format alternatif):', possibleSlots.length);
          setSlots(possibleSlots);
        } else {
          console.log('📋 [Planning] API OK mais aucun slot, affichage vide');
          setSlots([]);
        }
      } else {
        console.warn('⚠️ [Planning] Erreur API:', result.error);
        setError(result.error || 'Erreur de chargement');
        const mockSlots = MOCK_SLOTS[date] || MOCK_SLOTS['2026-02-17'] || [];
        setSlots(mockSlots);
      }
    } catch (err) {
      console.error('❌ [Planning] Erreur chargement:', err);
      setError(err.message || 'Erreur inattendue');
      const mockSlots = MOCK_SLOTS[date] || MOCK_SLOTS['2026-02-17'] || [];
      setSlots(mockSlots);
    }
  }, [barberId]);

  // ── Load week data ─────────────────────────────────────
  const loadWeekPlanning = useCallback(async () => {
    try {
      setError(null);
      const mondayDate = weekDays[0]?.date;
      if (!mondayDate) return;

      let id = barberId;
      if (!id) {
        id = await barberPlanningService.getBarberIdFromStorage();
        if (id) setBarberId(id);
      }
      if (!id) return;

      console.log(`📤 [Planning] Appel getWeekPlanning(${id}, ${mondayDate})`);
      const result = await barberPlanningService.getWeekPlanning(id, mondayDate);
      console.log('📥 [Planning] Résultat semaine:', JSON.stringify({
        success: result.success,
        daysCount: result.data?.days ? Object.keys(result.data.days).length : 0,
      }));

      if (result.success && result.data?.days) {
        setWeekSlots(result.data.days);
      }
    } catch (err) {
      console.error('❌ [Planning] Erreur chargement semaine:', err);
    }
  }, [barberId, weekDays]);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await loadPlanning(selectedDate);
      setLoading(false);
    };
    init();
  }, []);

  useEffect(() => {
    if (!loading) {
      loadPlanning(selectedDate);
    }
  }, [selectedDate]);

  useEffect(() => {
    if (viewMode === 'week' && !loading) {
      loadWeekPlanning();
    }
  }, [viewMode, weekDays]);

  const onRefresh = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setRefreshing(true);
    if (viewMode === 'week') {
      await loadWeekPlanning();
    }
    await loadPlanning(selectedDate);
    setRefreshing(false);
  }, [selectedDate, loadPlanning, loadWeekPlanning, viewMode]);

  // ── Day selection ──────────────────────────────────────
  const handleDaySelect = useCallback((date) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedDate(date);
  }, []);

  const navigateWeek = useCallback((direction) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const current = new Date(selectedDate);
    current.setDate(current.getDate() + direction * 7);
    const newDate = formatDate(current);
    setSelectedDate(newDate);
    setWeekDays(getWeekDays(newDate));
  }, [selectedDate]);

  const goToToday = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const today = getToday();
    setSelectedDate(today);
    setWeekDays(getWeekDays(today));
  }, []);

  // ── Slot press ─────────────────────────────────────────
  const handleSlotPress = useCallback((slot) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (slot.type === 'free') {
      setAddStartTime(slot.time);
      setAddEndTime(slot.endTime || getNextHour(slot.time));
      setAddModalVisible(true);
    } else if (slot.type === 'booking') {
      Alert.alert(
        `📋 ${slot.client}`,
        `Service : ${slot.service}\nHeure : ${slot.time} - ${slot.endTime}`,
        [
          { text: 'Fermer', style: 'cancel' },
          {
            text: 'Annuler RDV',
            style: 'destructive',
            onPress: () => handleDeleteSlot(slot),
          },
        ]
      );
    } else if (slot.type === 'blocked') {
      Alert.alert(
        '⛔ Créneau bloqué',
        `${slot.label || 'Bloqué'}\n${slot.time} - ${slot.endTime}`,
        [
          { text: 'Fermer', style: 'cancel' },
          {
            text: 'Débloquer',
            onPress: () => handleDeleteSlot(slot),
          },
        ]
      );
    }
  }, []);

  const getNextHour = (timeStr) => {
    const [h, m] = timeStr.split(':').map(Number);
    const nh = h + 1;
    return `${String(nh).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };

  // ── Quick actions ──────────────────────────────────────
  const handleQuickAction = useCallback((actionId) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    switch (actionId) {
      case 'add':
        setAddStartTime('09:00');
        setAddEndTime('10:00');
        setAddService('Coupe');
        setAddModalVisible(true);
        break;
      case 'block':
        setBlockStartTime('12:00');
        setBlockEndTime('13:00');
        setBlockReason('Pause déjeuner');
        setBlockModalVisible(true);
        break;
      case 'modify':
        navigation.navigate('BarberHours');
        break;
      case 'copy':
        handleCopyDay();
        break;
    }
  }, [navigation, selectedDate]);

  // ── Add slot ───────────────────────────────────────────
  const handleAddSlot = useCallback(async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setAddModalVisible(false);
    setActionLoading(true);

    try {
      console.log('➕ [Planning] ═══ AJOUTER CRÉNEAU ═══');
      console.log('➕ [Planning] Données:', { date: selectedDate, start: addStartTime, end: addEndTime, service: addService });

      if (barberId) {
        const result = await barberPlanningService.addSlot(barberId, {
          date: selectedDate,
          start_time: addStartTime,
          end_time: addEndTime,
          service: addService,
        });
        console.log('➕ [Planning] Résultat API addSlot:', JSON.stringify(result));

        if (result.success) {
          await loadPlanning(selectedDate);
          Alert.alert('✅ Créneau ajouté', `${addStartTime} - ${addEndTime}`);
          setActionLoading(false);
          return;
        } else {
          console.warn('⚠️ [Planning] Erreur addSlot:', result.error);
          Alert.alert('Erreur', result.error || 'Impossible d\'ajouter le créneau');
        }
      } else {
        // Fallback local
        const newSlot = {
          id: `slot_${Date.now()}`,
          time: addStartTime,
          endTime: addEndTime,
          type: 'free',
          service: addService,
        };
        setSlots((prev) => [...prev, newSlot].sort((a, b) => a.time.localeCompare(b.time)));
        Alert.alert('✅ Créneau ajouté', `${addStartTime} - ${addEndTime} (local)`);
      }
    } catch (err) {
      console.error('❌ [Planning] Erreur addSlot:', err);
      Alert.alert('Erreur', 'Impossible d\'ajouter le créneau');
    }
    setActionLoading(false);
  }, [addStartTime, addEndTime, addService, barberId, selectedDate, loadPlanning]);

  // ── Block slot ─────────────────────────────────────────
  const handleBlockSlot = useCallback(async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    setBlockModalVisible(false);
    setActionLoading(true);

    try {
      console.log('⛔ [Planning] ═══ BLOQUER CRÉNEAU ═══');
      console.log('⛔ [Planning] Données:', { date: selectedDate, start: blockStartTime, end: blockEndTime, reason: blockReason });

      if (barberId) {
        const result = await barberPlanningService.blockSlot(barberId, {
          date: selectedDate,
          start_time: blockStartTime,
          end_time: blockEndTime,
          reason: blockReason,
        });
        console.log('⛔ [Planning] Résultat API blockSlot:', JSON.stringify(result));

        if (result.success) {
          await loadPlanning(selectedDate);
          Alert.alert('⛔ Créneau bloqué', `${blockStartTime} - ${blockEndTime}\n${blockReason}`);
          setActionLoading(false);
          return;
        } else {
          console.warn('⚠️ [Planning] Erreur blockSlot:', result.error);
          Alert.alert('Erreur', result.error || 'Impossible de bloquer le créneau');
        }
      } else {
        // Fallback local
        const newBlock = {
          id: `block_${Date.now()}`,
          time: blockStartTime,
          endTime: blockEndTime,
          type: 'blocked',
          label: blockReason,
        };
        setSlots((prev) => [...prev, newBlock].sort((a, b) => a.time.localeCompare(b.time)));
        Alert.alert('⛔ Créneau bloqué', `${blockStartTime} - ${blockEndTime}\n${blockReason} (local)`);
      }
    } catch (err) {
      console.error('❌ [Planning] Erreur blockSlot:', err);
      Alert.alert('Erreur', 'Impossible de bloquer le créneau');
    }
    setActionLoading(false);
  }, [blockStartTime, blockEndTime, blockReason, barberId, selectedDate, loadPlanning]);

  // ── Delete slot ────────────────────────────────────────
  const handleDeleteSlot = useCallback(async (slot) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    setActionLoading(true);

    try {
      console.log('🗑️ [Planning] ═══ SUPPRIMER CRÉNEAU ═══');
      console.log('🗑️ [Planning] Slot:', { id: slot.id, time: slot.time, type: slot.type });

      if (barberId && slot.id) {
        const result = await barberPlanningService.deleteSlot(barberId, slot.id);
        console.log('🗑️ [Planning] Résultat API deleteSlot:', JSON.stringify(result));

        if (result.success) {
          await loadPlanning(selectedDate);
          Alert.alert('✅ Créneau supprimé', `${slot.time} supprimé avec succès`);
          setActionLoading(false);
          return;
        } else {
          console.warn('⚠️ [Planning] Erreur deleteSlot:', result.error);
        }
      }

      // Fallback local
      setSlots((prev) => prev.filter((s) => s.id !== slot.id));
    } catch (err) {
      console.error('❌ [Planning] Erreur deleteSlot:', err);
      setSlots((prev) => prev.filter((s) => s.id !== slot.id));
    }
    setActionLoading(false);
  }, [barberId, selectedDate, loadPlanning]);

  // ── Copy day ───────────────────────────────────────────
  const handleCopyDay = useCallback(() => {
    const dayName = getReadableDate(selectedDate);
    const targetDays = weekDays.filter((d) => d.date !== selectedDate).map((d) => d.date);

    Alert.alert(
      '📋 Copier le planning',
      `Copier le planning du ${dayName} vers toute la semaine ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Copier',
          onPress: async () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            setActionLoading(true);

            try {
              console.log('📋 [Planning] ═══ COPIER PLANNING ═══');
              console.log('📋 [Planning] Source:', selectedDate, '→ Cibles:', targetDays);

              if (barberId) {
                const result = await barberPlanningService.copyDayPlanning(barberId, {
                  source_date: selectedDate,
                  target_days: targetDays,
                });
                console.log('📋 [Planning] Résultat API copy:', JSON.stringify(result));

                if (result.success) {
                  Alert.alert('✅ Planning copié', `Le planning a été copié vers ${targetDays.length} jours.`);
                } else {
                  Alert.alert('Erreur', result.error || 'Impossible de copier le planning');
                }
              } else {
                Alert.alert('✅ Planning copié', 'Le planning a été copié (mode local).');
              }
            } catch (err) {
              console.error('❌ [Planning] Erreur copy:', err);
              Alert.alert('Erreur', 'Impossible de copier le planning');
            }
            setActionLoading(false);
          },
        },
      ]
    );
  }, [selectedDate, weekDays, barberId]);

  // ── Toggle view mode ───────────────────────────────────
  const toggleViewMode = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setViewMode((prev) => (prev === 'day' ? 'week' : 'day'));
  }, []);

  // ═══════════════════════════════════════════════════════════════
  // ── RENDER ────────────────────────────────────────────────
  // ═══════════════════════════════════════════════════════════════
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />

      {/* ── HEADER ───────────────────────────────────────── */}
      <Animatable.View animation="fadeInDown" duration={400} useNativeDriver>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              navigation.goBack();
            }}
            activeOpacity={0.7}
          >
            <Feather name="arrow-left" size={22} color={COLORS.text} />
          </TouchableOpacity>

          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Mon planning</Text>
            <Text style={styles.headerSubtitle}>Gérez vos disponibilités</Text>
          </View>

          <View style={styles.headerRight}>
            <TouchableOpacity style={styles.headerIconBtn} onPress={goToToday} activeOpacity={0.7}>
              <Feather name="calendar" size={20} color={COLORS.primary} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.headerIconBtn} onPress={toggleViewMode} activeOpacity={0.7}>
              <Feather name={viewMode === 'day' ? 'columns' : 'list'} size={20} color={COLORS.text} />
            </TouchableOpacity>
          </View>
        </View>
      </Animatable.View>

      {/* ── VIEW MODE TOGGLE ─────────────────────────────── */}
      <Animatable.View animation="fadeIn" delay={100} duration={300} useNativeDriver>
        <View style={styles.viewToggleRow}>
          <TouchableOpacity
            style={[styles.viewToggleBtn, viewMode === 'day' && styles.viewToggleActive]}
            onPress={() => { setViewMode('day'); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
            activeOpacity={0.7}
          >
            <Feather name="sun" size={15} color={viewMode === 'day' ? COLORS.black : COLORS.textMuted} />
            <Text style={[styles.viewToggleText, viewMode === 'day' && styles.viewToggleTextActive]}>Jour</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.viewToggleBtn, viewMode === 'week' && styles.viewToggleActive]}
            onPress={() => { setViewMode('week'); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
            activeOpacity={0.7}
          >
            <Feather name="grid" size={15} color={viewMode === 'week' ? COLORS.black : COLORS.textMuted} />
            <Text style={[styles.viewToggleText, viewMode === 'week' && styles.viewToggleTextActive]}>Semaine</Text>
          </TouchableOpacity>
        </View>
      </Animatable.View>

      {/* ── CALENDAR STRIP ───────────────────────────────── */}
      <Animatable.View animation="fadeIn" delay={150} duration={300} useNativeDriver>
        <View style={styles.calendarStrip}>
          <TouchableOpacity onPress={() => navigateWeek(-1)} style={styles.calendarArrow} activeOpacity={0.7}>
            <Feather name="chevron-left" size={20} color={COLORS.textMuted} />
          </TouchableOpacity>

          <View style={styles.calendarDays}>
            {weekDays.map((day) => {
              const isSelected = day.date === selectedDate;
              return (
                <TouchableOpacity
                  key={day.date}
                  style={[
                    styles.calendarDay,
                    isSelected && styles.calendarDaySelected,
                    day.isToday && !isSelected && styles.calendarDayToday,
                  ]}
                  onPress={() => handleDaySelect(day.date)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.calendarDayName,
                      isSelected && styles.calendarDayNameSelected,
                    ]}
                  >
                    {day.dayName}
                  </Text>
                  <Text
                    style={[
                      styles.calendarDayNum,
                      isSelected && styles.calendarDayNumSelected,
                      day.isToday && !isSelected && styles.calendarDayNumToday,
                    ]}
                  >
                    {day.dayNum}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity onPress={() => navigateWeek(1)} style={styles.calendarArrow} activeOpacity={0.7}>
            <Feather name="chevron-right" size={20} color={COLORS.textMuted} />
          </TouchableOpacity>
        </View>

        {/* Date label */}
        <Text style={styles.dateLabel}>{getReadableDate(selectedDate)}</Text>
      </Animatable.View>

      {/* ── CONTENT ──────────────────────────────────────── */}
      {loading ? (
        <PlanningSkeleton />
      ) : (
        <ScrollView
          ref={timelineRef}
          style={styles.contentScroll}
          contentContainerStyle={styles.contentContainer}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={COLORS.primary}
              colors={[COLORS.primary]}
            />
          }
          onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
            useNativeDriver: false,
          })}
          scrollEventThrottle={16}
        >
          {/* ── STATS ROW ─────────────────────────────────── */}
          <Animatable.View animation="fadeInUp" delay={200} duration={350} useNativeDriver>
            <View style={styles.statsRow}>
              <View style={[styles.statBadge, { backgroundColor: COLORS.warningLight }]}>
                <Feather name="calendar" size={14} color={COLORS.warning} />
                <Text style={[styles.statBadgeText, { color: COLORS.warning }]}>{stats.bookings} RDV</Text>
              </View>
              <View style={[styles.statBadge, { backgroundColor: COLORS.successLight }]}>
                <Feather name="check-circle" size={14} color={COLORS.success} />
                <Text style={[styles.statBadgeText, { color: COLORS.success }]}>{stats.free} Libres</Text>
              </View>
              <View style={[styles.statBadge, { backgroundColor: COLORS.surfaceElevatedLight }]}>
                <Feather name="slash" size={14} color={COLORS.surfaceElevated} />
                <Text style={[styles.statBadgeText, { color: COLORS.surfaceElevated }]}>{stats.blocked} Bloqués</Text>
              </View>
            </View>
          </Animatable.View>

          {/* ── QUICK ACTIONS ─────────────────────────────── */}
          <Animatable.View animation="fadeInUp" delay={250} duration={350} useNativeDriver>
            <View style={styles.quickActionsRow}>
              {QUICK_ACTIONS.map((action, index) => (
                <Animatable.View key={action.id} animation="fadeInUp" delay={300 + index * 60} duration={300} useNativeDriver>
                  <TouchableOpacity
                    style={styles.quickActionCard}
                    onPress={() => handleQuickAction(action.id)}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.quickActionIcon, { backgroundColor: action.bgColor }]}>
                      <Feather name={action.icon} size={20} color={action.color} />
                    </View>
                    <Text style={styles.quickActionLabel}>{action.label}</Text>
                  </TouchableOpacity>
                </Animatable.View>
              ))}
            </View>
          </Animatable.View>

          {/* ── TIMELINE ──────────────────────────────────── */}
          <View style={styles.timelineSection}>
            <Text style={styles.sectionTitle}>
              <Feather name="clock" size={16} color={COLORS.text} /> Planning du jour
            </Text>

            {slots.length === 0 ? (
              <Animatable.View animation="fadeIn" delay={300} duration={400} useNativeDriver>
                <View style={styles.emptyState}>
                  <View style={styles.emptyIconCircle}>
                    <Feather name="calendar" size={32} color={COLORS.textMuted} />
                  </View>
                  <Text style={styles.emptyTitle}>Aucun rendez-vous aujourd'hui</Text>
                  <Text style={styles.emptySubtitle}>
                    Ajoutez des créneaux pour accepter des réservations
                  </Text>
                  <TouchableOpacity
                    style={styles.emptyButton}
                    onPress={() => handleQuickAction('add')}
                    activeOpacity={0.7}
                  >
                    <Feather name="plus" size={18} color={COLORS.white} />
                    <Text style={styles.emptyButtonText}>Ajouter un créneau</Text>
                  </TouchableOpacity>
                </View>
              </Animatable.View>
            ) : (
              <View style={styles.timelineContainer}>
                {/* Hour lines */}
                {HOURS.map((hour, index) => (
                  <View key={hour} style={[styles.hourLine, { top: index * HOUR_HEIGHT }]}>
                    <Text style={styles.hourText}>{hour}</Text>
                    <View style={styles.hourDivider} />
                  </View>
                ))}

                {/* Slot cards positioned on timeline */}
                {slots.map((slot, index) => {
                  const topPosition = getMinuteFraction(slot.time) * HOUR_HEIGHT;
                  const endFraction = slot.endTime ? getMinuteFraction(slot.endTime) : getMinuteFraction(slot.time) + 1;
                  const height = Math.max((endFraction - getMinuteFraction(slot.time)) * HOUR_HEIGHT - 4, 48);

                  return (
                    <Animatable.View
                      key={slot.id}
                      animation="fadeInRight"
                      delay={350 + index * 50}
                      duration={300}
                      useNativeDriver
                      style={[
                        styles.timelineSlot,
                        {
                          top: topPosition + 2,
                          height,
                          left: TIMELINE_LEFT + 4,
                          right: 4,
                        },
                      ]}
                    >
                      <TouchableOpacity
                        style={[
                          styles.timelineSlotCard,
                          slot.type === 'free' && styles.timelineSlotFree,
                          slot.type === 'booking' && styles.timelineSlotBooking,
                          slot.type === 'blocked' && styles.timelineSlotBlocked,
                          { height: '100%' },
                        ]}
                        activeOpacity={0.7}
                        onPress={() => handleSlotPress(slot)}
                      >
                        <View style={styles.timelineSlotInner}>
                          {slot.type === 'booking' && (
                            <>
                              <View style={styles.timelineSlotHeader}>
                                <Feather name="user" size={12} color={COLORS.primaryDark} />
                                <Text style={styles.timelineSlotClient} numberOfLines={1}>{slot.client}</Text>
                              </View>
                              <Text style={styles.timelineSlotService} numberOfLines={1}>{slot.service}</Text>
                              <Text style={styles.timelineSlotTime}>{slot.time} - {slot.endTime}</Text>
                            </>
                          )}
                          {slot.type === 'free' && (
                            <View style={styles.timelineSlotFreeInner}>
                              <Feather name="plus-circle" size={16} color={COLORS.success} />
                              <Text style={styles.timelineSlotFreeText}>Disponible</Text>
                            </View>
                          )}
                          {slot.type === 'blocked' && (
                            <View style={styles.timelineSlotBlockedInner}>
                              <Feather name="slash" size={14} color={COLORS.surfaceElevated} />
                              <Text style={styles.timelineSlotBlockedText}>{slot.label || 'Bloqué'}</Text>
                            </View>
                          )}
                        </View>
                      </TouchableOpacity>
                    </Animatable.View>
                  );
                })}

                {/* Timeline height spacer */}
                <View style={{ height: HOURS.length * HOUR_HEIGHT + 20 }} />
              </View>
            )}
          </View>

          {/* ── SLOT LIST (compact below timeline) ────────── */}
          {slots.length > 0 && (
            <View style={styles.slotListSection}>
              <Text style={styles.sectionTitle}>
                <Feather name="list" size={16} color={COLORS.text} /> Créneaux ({slots.length})
              </Text>
              {slots.map((slot, index) => (
                <SlotCard
                  key={slot.id}
                  slot={slot}
                  onPress={handleSlotPress}
                  delay={index * 40}
                />
              ))}
            </View>
          )}

          <View style={{ height: 40 }} />
        </ScrollView>
      )}

      {/* ═══════════════════════════════════════════════════════ */}
      {/* ── ADD SLOT MODAL ──────────────────────────────────── */}
      {/* ═══════════════════════════════════════════════════════ */}
      <Modal
        visible={addModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setAddModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setAddModalVisible(false)}
        >
          <Animatable.View
            animation="fadeInUp"
            duration={300}
            style={styles.modalContainer}
          >
            <TouchableOpacity activeOpacity={1}>
              {/* Modal header */}
              <View style={styles.modalHeader}>
                <View style={styles.modalHandle} />
                <Text style={styles.modalTitle}>
                  <Feather name="plus-circle" size={18} color={COLORS.success} /> Ajouter un créneau
                </Text>
                <Text style={styles.modalSubtitle}>{getReadableDate(selectedDate)}</Text>
              </View>

              {/* Start time */}
              <TouchableOpacity
                style={styles.modalField}
                onPress={() => setPickerVisible('addStart')}
                activeOpacity={0.7}
              >
                <Text style={styles.modalFieldLabel}>Heure début</Text>
                <View style={styles.modalFieldValue}>
                  <Text style={styles.modalFieldValueText}>{addStartTime}</Text>
                  <Feather name="chevron-down" size={16} color={COLORS.textMuted} />
                </View>
              </TouchableOpacity>

              {/* End time */}
              <TouchableOpacity
                style={styles.modalField}
                onPress={() => setPickerVisible('addEnd')}
                activeOpacity={0.7}
              >
                <Text style={styles.modalFieldLabel}>Heure fin</Text>
                <View style={styles.modalFieldValue}>
                  <Text style={styles.modalFieldValueText}>{addEndTime}</Text>
                  <Feather name="chevron-down" size={16} color={COLORS.textMuted} />
                </View>
              </TouchableOpacity>

              {/* Service */}
              <TouchableOpacity
                style={styles.modalField}
                onPress={() => setPickerVisible('service')}
                activeOpacity={0.7}
              >
                <Text style={styles.modalFieldLabel}>Service (optionnel)</Text>
                <View style={styles.modalFieldValue}>
                  <Text style={styles.modalFieldValueText}>{addService}</Text>
                  <Feather name="chevron-down" size={16} color={COLORS.textMuted} />
                </View>
              </TouchableOpacity>

              {/* Buttons */}
              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={styles.modalCancelBtn}
                  onPress={() => setAddModalVisible(false)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.modalCancelText}>Annuler</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.modalConfirmBtn}
                  onPress={handleAddSlot}
                  activeOpacity={0.7}
                >
                  <Feather name="check" size={18} color={COLORS.white} />
                  <Text style={styles.modalConfirmText}>Confirmer</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          </Animatable.View>
        </TouchableOpacity>
      </Modal>

      {/* ═══════════════════════════════════════════════════════ */}
      {/* ── BLOCK SLOT MODAL ────────────────────────────────── */}
      {/* ═══════════════════════════════════════════════════════ */}
      <Modal
        visible={blockModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setBlockModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setBlockModalVisible(false)}
        >
          <Animatable.View
            animation="fadeInUp"
            duration={300}
            style={styles.modalContainer}
          >
            <TouchableOpacity activeOpacity={1}>
              {/* Modal header */}
              <View style={styles.modalHeader}>
                <View style={styles.modalHandle} />
                <Text style={styles.modalTitle}>
                  <Feather name="slash" size={18} color={COLORS.error} /> Bloquer un créneau
                </Text>
                <Text style={styles.modalSubtitle}>{getReadableDate(selectedDate)}</Text>
              </View>

              {/* Start time */}
              <TouchableOpacity
                style={styles.modalField}
                onPress={() => setPickerVisible('blockStart')}
                activeOpacity={0.7}
              >
                <Text style={styles.modalFieldLabel}>Heure début</Text>
                <View style={styles.modalFieldValue}>
                  <Text style={styles.modalFieldValueText}>{blockStartTime}</Text>
                  <Feather name="chevron-down" size={16} color={COLORS.textMuted} />
                </View>
              </TouchableOpacity>

              {/* End time */}
              <TouchableOpacity
                style={styles.modalField}
                onPress={() => setPickerVisible('blockEnd')}
                activeOpacity={0.7}
              >
                <Text style={styles.modalFieldLabel}>Heure fin</Text>
                <View style={styles.modalFieldValue}>
                  <Text style={styles.modalFieldValueText}>{blockEndTime}</Text>
                  <Feather name="chevron-down" size={16} color={COLORS.textMuted} />
                </View>
              </TouchableOpacity>

              {/* Reason */}
              <TouchableOpacity
                style={styles.modalField}
                onPress={() => setPickerVisible('reason')}
                activeOpacity={0.7}
              >
                <Text style={styles.modalFieldLabel}>Raison</Text>
                <View style={styles.modalFieldValue}>
                  <Text style={styles.modalFieldValueText}>{blockReason}</Text>
                  <Feather name="chevron-down" size={16} color={COLORS.textMuted} />
                </View>
              </TouchableOpacity>

              {/* Buttons */}
              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={styles.modalCancelBtn}
                  onPress={() => setBlockModalVisible(false)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.modalCancelText}>Annuler</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalConfirmBtn, { backgroundColor: COLORS.error }]}
                  onPress={handleBlockSlot}
                  activeOpacity={0.7}
                >
                  <Feather name="slash" size={18} color={COLORS.white} />
                  <Text style={styles.modalConfirmText}>Bloquer</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          </Animatable.View>
        </TouchableOpacity>
      </Modal>

      {/* ═══════════════════════════════════════════════════════ */}
      {/* ── PICKER MODALS ───────────────────────────────────── */}
      {/* ═══════════════════════════════════════════════════════ */}
      <PickerModal
        visible={pickerVisible === 'addStart'}
        title="Heure de début"
        options={HOUR_OPTIONS}
        selected={addStartTime}
        onSelect={(v) => { setAddStartTime(v); setPickerVisible(null); }}
        onClose={() => setPickerVisible(null)}
      />
      <PickerModal
        visible={pickerVisible === 'addEnd'}
        title="Heure de fin"
        options={HOUR_OPTIONS}
        selected={addEndTime}
        onSelect={(v) => { setAddEndTime(v); setPickerVisible(null); }}
        onClose={() => setPickerVisible(null)}
      />
      <PickerModal
        visible={pickerVisible === 'service'}
        title="Choisir un service"
        options={SERVICE_OPTIONS}
        selected={addService}
        onSelect={(v) => { setAddService(v); setPickerVisible(null); }}
        onClose={() => setPickerVisible(null)}
      />
      <PickerModal
        visible={pickerVisible === 'blockStart'}
        title="Heure de début"
        options={HOUR_OPTIONS}
        selected={blockStartTime}
        onSelect={(v) => { setBlockStartTime(v); setPickerVisible(null); }}
        onClose={() => setPickerVisible(null)}
      />
      <PickerModal
        visible={pickerVisible === 'blockEnd'}
        title="Heure de fin"
        options={HOUR_OPTIONS}
        selected={blockEndTime}
        onSelect={(v) => { setBlockEndTime(v); setPickerVisible(null); }}
        onClose={() => setPickerVisible(null)}
      />
      <PickerModal
        visible={pickerVisible === 'reason'}
        title="Raison du blocage"
        options={BLOCK_REASONS}
        selected={blockReason}
        onSelect={(v) => { setBlockReason(v); setPickerVisible(null); }}
        onClose={() => setPickerVisible(null)}
      />
    </View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── STYLES ──────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  // ── Header ────────────────────────────────────────────
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 56 : 40,
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceLight,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerCenter: {
    flex: 1,
    marginLeft: 12,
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
    marginTop: 1,
  },
  headerRight: {
    flexDirection: 'row',
    gap: 6,
  },
  headerIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // ── View Toggle ───────────────────────────────────────
  viewToggleRow: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginTop: 12,
    padding: 3,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 12,
  },
  viewToggleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 10,
    gap: 6,
  },
  viewToggleActive: {
    backgroundColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  viewToggleText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  viewToggleTextActive: {
    color: COLORS.black,
  },

  // ── Calendar Strip ────────────────────────────────────
  calendarStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingTop: 14,
    paddingBottom: 6,
    backgroundColor: COLORS.background,
  },
  calendarArrow: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  calendarDays: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  calendarDay: {
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 14,
    minWidth: 42,
  },
  calendarDaySelected: {
    backgroundColor: COLORS.primary,
  },
  calendarDayToday: {
    backgroundColor: COLORS.infoLight,
  },
  calendarDayName: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.textMuted,
    marginBottom: 4,
  },
  calendarDayNameSelected: {
    color: COLORS.black,
  },
  calendarDayNum: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  calendarDayNumSelected: {
    color: COLORS.black,
  },
  calendarDayNumToday: {
    color: COLORS.primary,
  },
  dateLabel: {
    textAlign: 'center',
    fontSize: 13,
    color: COLORS.textMuted,
    fontWeight: '500',
    marginTop: 4,
    marginBottom: 6,
  },

  // ── Content ───────────────────────────────────────────
  contentScroll: {
    flex: 1,
  },
  contentContainer: {
    paddingTop: 8,
    paddingBottom: 20,
  },

  // ── Stats Row ─────────────────────────────────────────
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginHorizontal: 20,
    marginBottom: 12,
  },
  statBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    gap: 5,
  },
  statBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },

  // ── Quick Actions ─────────────────────────────────────
  quickActionsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 10,
    marginBottom: 20,
  },
  quickActionCard: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  quickActionIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  quickActionLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.text,
    textAlign: 'center',
    lineHeight: 14,
  },

  // ── Section Title ─────────────────────────────────────
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginHorizontal: 20,
    marginBottom: 14,
    letterSpacing: -0.2,
  },

  // ── Timeline ──────────────────────────────────────────
  timelineSection: {
    marginBottom: 16,
  },
  timelineContainer: {
    position: 'relative',
    marginHorizontal: 12,
  },
  hourLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'flex-start',
    height: HOUR_HEIGHT,
  },
  hourText: {
    width: TIMELINE_LEFT - 8,
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.textMuted,
    textAlign: 'right',
    paddingRight: 8,
    marginTop: -7,
  },
  hourDivider: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.border,
    marginTop: 0,
  },

  // ── Timeline Slot ─────────────────────────────────────
  timelineSlot: {
    position: 'absolute',
    zIndex: 2,
  },
  timelineSlotCard: {
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  timelineSlotFree: {
    backgroundColor: COLORS.card,
    borderWidth: 1.5,
    borderColor: COLORS.successBorder,
    borderStyle: 'dashed',
  },
  timelineSlotBooking: {
    backgroundColor: COLORS.infoLight,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    borderLeftWidth: 4,
  },
  timelineSlotBlocked: {
    backgroundColor: COLORS.surfaceElevatedLight,
    borderWidth: 1.5,
    borderColor: COLORS.surfaceElevatedBorder,
  },
  timelineSlotInner: {
    flex: 1,
    justifyContent: 'center',
  },
  timelineSlotHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 2,
  },
  timelineSlotClient: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primaryDark,
    flex: 1,
  },
  timelineSlotService: {
    fontSize: 11,
    color: COLORS.primary,
    fontWeight: '500',
  },
  timelineSlotTime: {
    fontSize: 10,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  timelineSlotFreeInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  timelineSlotFreeText: {
    fontSize: 12,
    color: COLORS.success,
    fontWeight: '600',
  },
  timelineSlotBlockedInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  timelineSlotBlockedText: {
    fontSize: 12,
    color: COLORS.surfaceElevated,
    fontWeight: '600',
  },

  // ── Slot List ─────────────────────────────────────────
  slotListSection: {
    marginTop: 8,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  slotCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 14,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 3,
    elevation: 1,
  },
  slotFree: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
  },
  slotBooking: {
    backgroundColor: COLORS.infoLight,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  slotBlocked: {
    backgroundColor: COLORS.surfaceElevatedLight,
    borderWidth: 1,
    borderColor: COLORS.surfaceElevatedBorder,
  },
  slotLeft: {
    marginRight: 10,
  },
  slotIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  slotContent: {
    flex: 1,
  },
  slotTime: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 2,
  },
  slotTimeBlocked: {
    color: COLORS.surfaceElevated,
  },
  slotClient: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primaryDark,
  },
  slotService: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  slotFreeLabel: {
    fontSize: 12,
    color: COLORS.success,
    fontWeight: '500',
  },
  slotBlockLabel: {
    fontSize: 12,
    color: COLORS.surfaceElevated,
    fontWeight: '500',
  },
  slotRight: {
    marginLeft: 8,
  },
  slotAddBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORS.successLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  slotStatusBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORS.infoLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  slotBlockedBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceElevatedLight,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // ── Empty State ───────────────────────────────────────
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 32,
  },
  emptyIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 6,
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
    backgroundColor: COLORS.success,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 14,
  },
  emptyButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.white,
  },

  // ── Modal ─────────────────────────────────────────────
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
    maxHeight: SCREEN_HEIGHT * 0.65,
  },
  modalHeader: {
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 16,
    paddingHorizontal: 24,
  },
  modalHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },
  modalSubtitle: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  modalField: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 24,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceLight,
  },
  modalFieldLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textMuted,
  },
  modalFieldValue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  modalFieldValueText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginHorizontal: 24,
    marginTop: 24,
  },
  modalCancelBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceLight,
  },
  modalCancelText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  modalConfirmBtn: {
    flex: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: COLORS.success,
  },
  modalConfirmText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.white,
  },

  // ── Picker Modal ──────────────────────────────────────
  pickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  pickerContainer: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 20,
    maxHeight: SCREEN_HEIGHT * 0.5,
  },
  pickerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 16,
    textAlign: 'center',
  },
  pickerScroll: {
    maxHeight: SCREEN_HEIGHT * 0.35,
  },
  pickerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginBottom: 4,
  },
  pickerOptionActive: {
    backgroundColor: COLORS.infoLight,
  },
  pickerOptionText: {
    fontSize: 15,
    fontWeight: '500',
    color: COLORS.text,
  },
  pickerOptionTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },

  // ── Skeleton ──────────────────────────────────────────
  skeletonContainer: {
    flex: 1,
    paddingTop: 16,
  },
  skeletonCalendar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  skeletonTimelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 8,
  },
});

export default BarberPlanningScreen;
