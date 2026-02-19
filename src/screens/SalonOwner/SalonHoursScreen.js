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
  FlatList,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Animatable from 'react-native-animatable';
import { useSalonHours } from '../../hooks/useSalonHours';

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

const DAYS_CONFIG = [
  { key: 'monday', label: 'Lundi', short: 'Lun' },
  { key: 'tuesday', label: 'Mardi', short: 'Mar' },
  { key: 'wednesday', label: 'Mercredi', short: 'Mer' },
  { key: 'thursday', label: 'Jeudi', short: 'Jeu' },
  { key: 'friday', label: 'Vendredi', short: 'Ven' },
  { key: 'saturday', label: 'Samedi', short: 'Sam' },
  { key: 'sunday', label: 'Dimanche', short: 'Dim' },
];

const TIME_OPTIONS = [];
for (let h = 6; h <= 23; h++) {
  TIME_OPTIONS.push(`${String(h).padStart(2, '0')}:00`);
  TIME_OPTIONS.push(`${String(h).padStart(2, '0')}:30`);
}

// ── Données test ─────────────────────────────────────────
const INITIAL_SCHEDULE = {
  monday: { open: true, start: '09:00', end: '19:00', pauseStart: '', pauseEnd: '' },
  tuesday: { open: true, start: '09:00', end: '19:00', pauseStart: '', pauseEnd: '' },
  wednesday: { open: true, start: '09:00', end: '19:00', pauseStart: '', pauseEnd: '' },
  thursday: { open: true, start: '09:00', end: '19:00', pauseStart: '', pauseEnd: '' },
  friday: { open: true, start: '09:00', end: '19:00', pauseStart: '', pauseEnd: '' },
  saturday: { open: true, start: '10:00', end: '18:00', pauseStart: '', pauseEnd: '' },
  sunday: { open: false, start: '09:00', end: '19:00', pauseStart: '', pauseEnd: '' },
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

const HoursSkeleton = () => (
  <View style={styles.skeletonContainer}>
    <SkeletonBox width={180} height={22} style={{ marginBottom: 8 }} />
    <SkeletonBox width={140} height={14} style={{ marginBottom: 28 }} />
    {[1, 2, 3, 4, 5, 6, 7].map((i) => (
      <SkeletonBox
        key={i}
        width={SCREEN_WIDTH - 40}
        height={80}
        borderRadius={16}
        style={{ marginBottom: 10, alignSelf: 'center' }}
      />
    ))}
  </View>
);

// ═══════════════════════════════════════════════════════════════
// ── TOAST ───────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const Toast = ({ visible, message, type = 'success' }) => {
  const translateY = useRef(new Animated.Value(-80)).current;

  useEffect(() => {
    if (visible) {
      Animated.spring(translateY, { toValue: 60, friction: 8, useNativeDriver: true }).start();
      const timer = setTimeout(() => {
        Animated.timing(translateY, { toValue: -80, duration: 250, useNativeDriver: true }).start();
      }, 2500);
      return () => clearTimeout(timer);
    } else {
      translateY.setValue(-80);
    }
  }, [visible]);

  const bgColor = type === 'success' ? COLORS.success : type === 'error' ? COLORS.error : COLORS.warning;
  const icon = type === 'success' ? 'check-circle' : type === 'error' ? 'x-circle' : 'alert-circle';

  return (
    <Animated.View style={[styles.toast, { backgroundColor: bgColor, transform: [{ translateY }] }]}>
      <Feather name={icon} size={18} color={COLORS.white} />
      <Text style={styles.toastText}>{message}</Text>
    </Animated.View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── TIME PICKER MODAL ───────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const TimePickerModal = ({ visible, currentValue, onSelect, onClose, title }) => {
  const flatListRef = useRef(null);

  useEffect(() => {
    if (visible && currentValue && flatListRef.current) {
      const idx = TIME_OPTIONS.indexOf(currentValue);
      if (idx >= 0) {
        setTimeout(() => {
          flatListRef.current?.scrollToIndex({ index: Math.max(0, idx - 3), animated: false });
        }, 100);
      }
    }
  }, [visible, currentValue]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.pickerOverlay}>
        <TouchableOpacity style={styles.pickerBackdrop} activeOpacity={1} onPress={onClose} />
        <Animatable.View animation="slideInUp" duration={300} useNativeDriver={false} style={styles.pickerContent}>
          {/* Handle */}
          <View style={styles.pickerHandle} />

          {/* Header */}
          <View style={styles.pickerHeader}>
            <Text style={styles.pickerTitle}>{title || 'Choisir l\'heure'}</Text>
            <TouchableOpacity onPress={onClose} style={styles.pickerCloseBtn} activeOpacity={0.7}>
              <Feather name="x" size={20} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>

          {/* Time list */}
          <View style={styles.pickerListWrapper}>
            <FlatList
              ref={flatListRef}
              data={TIME_OPTIONS}
              keyExtractor={(item) => item}
              showsVerticalScrollIndicator={false}
              style={styles.pickerList}
              contentContainerStyle={styles.pickerListContent}
              getItemLayout={(_, index) => ({ length: 52, offset: 52 * index, index })}
              scrollEnabled={true}
              renderItem={({ item }) => {
                const isSelected = item === currentValue;
                return (
                  <TouchableOpacity
                    style={[styles.pickerItem, isSelected && styles.pickerItemActive]}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      onSelect(item);
                      onClose();
                    }}
                    activeOpacity={0.7}
                  >
                    <Feather
                      name="clock"
                      size={16}
                      color={isSelected ? COLORS.primary : COLORS.border}
                    />
                    <Text style={[styles.pickerItemText, isSelected && styles.pickerItemTextActive]}>
                      {item}
                    </Text>
                    {isSelected && <Feather name="check" size={18} color={COLORS.primary} />}
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        </Animatable.View>
      </View>
    </Modal>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── DAY CARD ────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const DayCard = ({ dayConfig, dayInfo, onToggle, onChangeStart, onChangeEnd, onTogglePause, onChangePauseStart, onChangePauseEnd, delay }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const isOpen = dayInfo.open;
  const hasPause = !!(dayInfo.pauseStart && dayInfo.pauseEnd);

  const handleToggle = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.97, duration: 80, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, friction: 4, useNativeDriver: true }),
    ]).start();
    onToggle(dayConfig.key);
  };

  return (
    <Animatable.View animation="fadeInUp" delay={delay} duration={350} useNativeDriver>
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <View style={[styles.dayCard, !isOpen && styles.dayCardClosed]}>
          {/* Status strip */}
          <View style={[styles.dayStatusStrip, { backgroundColor: isOpen ? COLORS.success : COLORS.border }]} />

          {/* Row 1: Day name + Toggle */}
          <View style={styles.dayTopRow}>
            <View style={styles.dayNameWrap}>
              <Text style={[styles.dayName, !isOpen && styles.dayNameClosed]}>{dayConfig.label}</Text>
              <View style={[styles.dayStatusBadge, { backgroundColor: isOpen ? COLORS.successLight : COLORS.surfaceLight }]}>
                <View style={[styles.dayStatusDot, { backgroundColor: isOpen ? COLORS.success : COLORS.textMuted }]} />
                <Text style={[styles.dayStatusText, { color: isOpen ? COLORS.success : COLORS.textMuted }]}>
                  {isOpen ? 'Ouvert' : 'Fermé'}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={handleToggle}
              style={[styles.toggleBtn, isOpen ? styles.toggleBtnOn : styles.toggleBtnOff]}
              activeOpacity={0.7}
            >
              <Animated.View style={[styles.toggleKnob, isOpen ? styles.toggleKnobOn : styles.toggleKnobOff]} />
            </TouchableOpacity>
          </View>

          {/* Row 2: Hours (only if open) */}
          {isOpen && (
            <Animatable.View animation="fadeIn" duration={300} useNativeDriver>
              {/* Main hours */}
              <View style={styles.hoursRow}>
                <TouchableOpacity
                  style={styles.timeBtn}
                  onPress={() => onChangeStart(dayConfig.key)}
                  activeOpacity={0.7}
                >
                  <Feather name="sunrise" size={14} color={COLORS.success} />
                  <Text style={styles.timeText}>{dayInfo.start}</Text>
                </TouchableOpacity>

                <View style={styles.timeArrow}>
                  <Feather name="arrow-right" size={14} color={COLORS.border} />
                </View>

                <TouchableOpacity
                  style={styles.timeBtn}
                  onPress={() => onChangeEnd(dayConfig.key)}
                  activeOpacity={0.7}
                >
                  <Feather name="sunset" size={14} color={COLORS.primary} />
                  <Text style={styles.timeText}>{dayInfo.end}</Text>
                </TouchableOpacity>

                {/* Total hours */}
                <View style={styles.totalHoursBadge}>
                  <Text style={styles.totalHoursText}>
                    {calculateHours(dayInfo.start, dayInfo.end)}h
                  </Text>
                </View>
              </View>

              {/* Pause section */}
              {hasPause ? (
                <View style={styles.pauseRow}>
                  <Feather name="coffee" size={13} color={COLORS.warning} />
                  <Text style={styles.pauseLabel}>Pause :</Text>
                  <TouchableOpacity
                    style={styles.pauseTimeBtn}
                    onPress={() => onChangePauseStart(dayConfig.key)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.pauseTimeText}>{dayInfo.pauseStart}</Text>
                  </TouchableOpacity>
                  <Feather name="arrow-right" size={12} color={COLORS.border} />
                  <TouchableOpacity
                    style={styles.pauseTimeBtn}
                    onPress={() => onChangePauseEnd(dayConfig.key)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.pauseTimeText}>{dayInfo.pauseEnd}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => onTogglePause(dayConfig.key, false)}
                    style={styles.pauseRemoveBtn}
                    activeOpacity={0.7}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Feather name="x" size={14} color={COLORS.error} />
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity
                  style={styles.addPauseBtn}
                  onPress={() => onTogglePause(dayConfig.key, true)}
                  activeOpacity={0.7}
                >
                  <Feather name="coffee" size={13} color={COLORS.warning} />
                  <Text style={styles.addPauseText}>Ajouter une pause</Text>
                </TouchableOpacity>
              )}
            </Animatable.View>
          )}
        </View>
      </Animated.View>
    </Animatable.View>
  );
};

// ── Helper: calculate hours ──────────────────────────────
function calculateHours(start, end) {
  if (!start || !end) return 0;
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  const diff = (eh * 60 + em - (sh * 60 + sm)) / 60;
  return diff > 0 ? diff : 0;
}

// ═══════════════════════════════════════════════════════════════
// ── MAIN COMPONENT ──────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const SalonHoursScreen = ({ navigation, route }) => {
  const { salonId } = route?.params || {};

  // Initialize hook
  const {
    schedule,
    stats,
    hasChanges,
    loading,
    saving,
    error,
    updateDay: hookUpdateDay,
    toggleDayOpen,
    setDayStart,
    setDayEnd,
    togglePause,
    setPauseStart,
    setPauseEnd,
    copyMondayToAll: hookCopyMondayToAll,
    saveSchedule: hookSaveSchedule,
    refreshSchedule,
    getDayHours,
  } = useSalonHours(salonId);

  const [refreshing, setRefreshing] = useState(false);

  // Time picker state
  const [pickerVisible, setPickerVisible] = useState(false);
  const [pickerTitle, setPickerTitle] = useState('');
  const [pickerValue, setPickerValue] = useState('');
  const [pickerCallback, setPickerCallback] = useState(null);

  // Toast
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('success');

  const scrollRef = useRef(null);

  // Logs on mount
  useEffect(() => {
    console.log('\n╔════════════════════════════════════════════════════════════════╗');
    console.log('║  📱 SALON HOURS SCREEN MOUNTED                                   ║');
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
      console.error('⚠️ [SalonHoursScreen] Error détecté:', error);
      Alert.alert(
        'Erreur',
        `Une erreur est survenue: ${error}`,
        [{ text: 'OK' }]
      );
    }
  }, [error, loading]);

  // Pull-to-refresh
  const onRefresh = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    console.log('👆 [SalonHoursScreen] Pull-to-refresh');
    setRefreshing(true);
    refreshSchedule().finally(() => setRefreshing(false));
  }, [refreshSchedule]);

  // ── Show toast ──────────────────────────────────────────
  const showToast = useCallback((message, type = 'success') => {
    setToastMessage(message);
    setToastType(type);
    setToastVisible(true);
    setTimeout(() => setToastVisible(false), 3000);
  }, []);

  // ── Open time picker ────────────────────────────────────
  const openTimePicker = useCallback((title, currentVal, callback) => {
    setPickerTitle(title);
    setPickerValue(currentVal);
    setPickerCallback(() => callback);
    setPickerVisible(true);
  }, []);

  // ── Update day handlers ───────────────────────────────────

  // ── Toggle day open/closed ──────────────────────────────
  const handleToggleDay = useCallback((dayKey) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    console.log(`👆 [SalonHoursScreen] Toggle day: ${dayKey}`);
    toggleDayOpen(dayKey);
  }, [toggleDayOpen]);

  // ── Change start time ───────────────────────────────────
  const handleChangeStart = useCallback((dayKey) => {
    const dayLabel = DAYS_CONFIG.find((d) => d.key === dayKey)?.label;
    console.log(`👆 [SalonHoursScreen] Change start time: ${dayKey}`);
    openTimePicker(`${dayLabel} – Ouverture`, schedule[dayKey].start, (val) => {
      setDayStart(dayKey, val);
    });
  }, [schedule, openTimePicker, setDayStart]);

  // ── Change end time ─────────────────────────────────────
  const handleChangeEnd = useCallback((dayKey) => {
    const dayLabel = DAYS_CONFIG.find((d) => d.key === dayKey)?.label;
    console.log(`👆 [SalonHoursScreen] Change end time: ${dayKey}`);
    openTimePicker(`${dayLabel} – Fermeture`, schedule[dayKey].end, (val) => {
      setDayEnd(dayKey, val);
    });
  }, [schedule, openTimePicker, setDayEnd]);

  // ── Toggle pause ────────────────────────────────────────
  const handleTogglePause = useCallback((dayKey, addPause) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    console.log(`👆 [SalonHoursScreen] Toggle pause: ${dayKey} → ${addPause}`);
    togglePause(dayKey, addPause);
  }, [togglePause]);

  // ── Change pause start ──────────────────────────────────
  const handleChangePauseStart = useCallback((dayKey) => {
    const dayLabel = DAYS_CONFIG.find((d) => d.key === dayKey)?.label;
    console.log(`👆 [SalonHoursScreen] Change pause start: ${dayKey}`);
    openTimePicker(`${dayLabel} – Début pause`, schedule[dayKey].pauseStart, (val) => {
      setPauseStart(dayKey, val);
    });
  }, [schedule, openTimePicker, setPauseStart]);

  // ── Change pause end ────────────────────────────────────
  const handleChangePauseEnd = useCallback((dayKey) => {
    const dayLabel = DAYS_CONFIG.find((d) => d.key === dayKey)?.label;
    console.log(`👆 [SalonHoursScreen] Change pause end: ${dayKey}`);
    openTimePicker(`${dayLabel} – Fin pause`, schedule[dayKey].pauseEnd, (val) => {
      setPauseEnd(dayKey, val);
    });
  }, [schedule, openTimePicker, setPauseEnd]);

  // ── Copy Monday to all ──────────────────────────────────
  const handleCopyMonday = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    console.log('👆 [SalonHoursScreen] Copy Monday');
    Alert.alert(
      'Copier les horaires',
      'Appliquer les horaires du lundi à tous les jours ouverts ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Appliquer',
          onPress: () => {
            hookCopyMondayToAll();
            showToast('Horaires copiés depuis lundi');
          },
        },
      ]
    );
  }, [hookCopyMondayToAll, showToast]);

  // ── Save ────────────────────────────────────────────────
  const handleSave = useCallback(async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    console.log('👆 [SalonHoursScreen] Save schedule');

    const { success, message } = await hookSaveSchedule();
    
    if (success) {
      showToast(message, 'success');
    } else {
      showToast(message, 'error');
    }
  }, [hookSaveSchedule, showToast]);

  // ── Stats from hook ────────────────────────────────────
  const openDays = Math.max(0, stats.openDays || 0);
  const closedDays = Math.max(0, stats.closedDays || 0);

  // ═══════════════════════════════════════════════════════════
  // ── RENDER ────────────────────────────────────────────────
  // ═══════════════════════════════════════════════════════════
  if (loading) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />
        <HoursSkeleton />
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
            <TouchableOpacity
              style={styles.backBtn}
              onPress={() => navigation.goBack()}
              activeOpacity={0.7}
            >
              <Feather name="arrow-left" size={22} color={COLORS.text} />
            </TouchableOpacity>
            <View>
              <Text style={styles.headerTitle}>Horaires du salon</Text>
              <Text style={styles.headerSubtitle}>Définissez vos disponibilités</Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.headerCopyBtn}
            onPress={handleCopyMonday}
            activeOpacity={0.7}
          >
            <Feather name="copy" size={16} color={COLORS.primary} />
            <Text style={styles.headerCopyText}>Copier Lun</Text>
          </TouchableOpacity>
        </View>
      </Animatable.View>

      {/* ── SUMMARY BAR ─────────────────────────────────── */}
      <Animatable.View animation="fadeIn" delay={150} duration={300} useNativeDriver>
        <View style={styles.summaryBar}>
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryCount, { color: COLORS.success }]}>{openDays}</Text>
            <Text style={styles.summaryLabel}>Jours ouverts</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryCount, { color: COLORS.textMuted }]}>{closedDays}</Text>
            <Text style={styles.summaryLabel}>Jours fermés</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <View style={[styles.summaryStatusDot, { backgroundColor: hasChanges ? COLORS.warning : COLORS.success }]} />
            <Text style={styles.summaryLabel}>{hasChanges ? 'Non sauvé' : 'À jour'}</Text>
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
        {DAYS_CONFIG.map((day, index) => (
          <DayCard
            key={day.key}
            dayConfig={day}
            dayInfo={schedule[day.key]}
            onToggle={handleToggleDay}
            onChangeStart={handleChangeStart}
            onChangeEnd={handleChangeEnd}
            onTogglePause={handleTogglePause}
            onChangePauseStart={handleChangePauseStart}
            onChangePauseEnd={handleChangePauseEnd}
            delay={100 + index * 50}
          />
        ))}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* ── SAVE BUTTON (STICKY BOTTOM) ──────────────────── */}
      {hasChanges && (
        <Animatable.View animation="slideInUp" duration={300} useNativeDriver style={styles.saveBarWrap}>
          <View style={styles.saveBar}>
            <View style={styles.saveBarInfo}>
              <Feather name="alert-circle" size={16} color={COLORS.warning} />
              <Text style={styles.saveBarText}>Modifications non sauvegardées</Text>
            </View>
            <TouchableOpacity
              style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
              onPress={handleSave}
              activeOpacity={0.8}
              disabled={saving}
            >
              {saving ? (
                <Animatable.View animation="rotate" iterationCount="infinite" duration={800} useNativeDriver>
                  <Feather name="loader" size={16} color={COLORS.white} />
                </Animatable.View>
              ) : (
                <>
                  <Feather name="save" size={16} color={COLORS.white} />
                  <Text style={styles.saveBtnText}>Sauvegarder</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </Animatable.View>
      )}

      {/* ── TIME PICKER MODAL ────────────────────────────── */}
      <TimePickerModal
        visible={pickerVisible}
        currentValue={pickerValue}
        title={pickerTitle}
        onSelect={(val) => {
          if (pickerCallback) pickerCallback(val);
        }}
        onClose={() => setPickerVisible(false)}
      />

      {/* ── TOAST ─────────────────────────────────────── */}
      <Toast visible={toastVisible} message={toastMessage} type={toastType} />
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
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 54,
    paddingBottom: 16,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.textMuted,
    marginTop: 1,
  },
  headerCopyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.primaryLight,
  },
  headerCopyText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
  },

  // ── Summary Bar ────────────────────────────────────
  summaryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 30,
    backgroundColor: COLORS.card,
    marginHorizontal: 20,
    marginTop: 14,
    borderRadius: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  summaryCount: {
    fontSize: 18,
    fontWeight: '800',
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.textMuted,
  },
  summaryDivider: {
    width: 1,
    height: 28,
    backgroundColor: COLORS.border,
  },
  summaryStatusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginBottom: 2,
  },

  // ── Body ───────────────────────────────────────────
  body: {
    flex: 1,
  },
  bodyContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },

  // ── Day Card ───────────────────────────────────────
  dayCard: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 18,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    overflow: 'hidden',
    position: 'relative',
  },
  dayCardClosed: {
    opacity: 0.7,
  },
  dayStatusStrip: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
    borderTopLeftRadius: 18,
    borderBottomLeftRadius: 18,
  },
  dayTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dayNameWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dayName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  dayNameClosed: {
    color: COLORS.textMuted,
  },
  dayStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  dayStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dayStatusText: {
    fontSize: 11,
    fontWeight: '600',
  },

  // ── Toggle ─────────────────────────────────────────
  toggleBtn: {
    width: 48,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  toggleBtnOn: {
    backgroundColor: COLORS.success,
  },
  toggleBtnOff: {
    backgroundColor: COLORS.border,
  },
  toggleKnob: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.card,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  toggleKnobOn: {
    alignSelf: 'flex-end',
  },
  toggleKnobOff: {
    alignSelf: 'flex-start',
  },

  // ── Hours Row ──────────────────────────────────────
  hoursRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    gap: 8,
  },
  timeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  timeText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  timeArrow: {
    paddingHorizontal: 2,
  },
  totalHoursBadge: {
    marginLeft: 'auto',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: COLORS.primaryLight,
  },
  totalHoursText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },

  // ── Pause ──────────────────────────────────────────
  pauseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceLight,
  },
  pauseLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.warning,
  },
  pauseTimeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: COLORS.warningLight,
  },
  pauseTimeText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.warning,
  },
  pauseRemoveBtn: {
    marginLeft: 'auto',
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.errorLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPauseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceLight,
  },
  addPauseText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.warning,
  },

  // ── Save Bar ───────────────────────────────────────
  saveBarWrap: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  saveBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    paddingBottom: 34,
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 8,
  },
  saveBarInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  saveBarText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.warning,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  saveBtnDisabled: {
    opacity: 0.7,
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.white,
  },

  // ── Time Picker Modal ──────────────────────────────
  pickerOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  pickerBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'transparent',
  },
  pickerContent: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingBottom: 20,
    maxHeight: '70%',
    minHeight: 300,
    display: 'flex',
  },
  pickerHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 16,
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  pickerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
    flex: 1,
  },
  pickerCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerListWrapper: {
    flex: 1,
    maxHeight: 400,
  },
  pickerList: {
    flex: 1,
  },
  pickerListContent: {
    paddingVertical: 8,
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginBottom: 2,
  },
  pickerItemActive: {
    backgroundColor: COLORS.primaryLight,
  },
  pickerItemText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },
  pickerItemTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },

  // ── Skeleton ───────────────────────────────────────
  skeletonContainer: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 120,
    backgroundColor: COLORS.background,
  },

  // ── Toast ──────────────────────────────────────────
  toast: {
    position: 'absolute',
    top: 0,
    left: 30,
    right: 30,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  toastText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.white,
  },
});

export default SalonHoursScreen;
