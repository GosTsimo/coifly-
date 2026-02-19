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
  Platform,
  Switch,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Animatable from 'react-native-animatable';
import barberHoursService from '../../services/barberHoursService';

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

// Heures disponibles pour le picker (6h → 23h, pas de 15min)
const HOURS_OPTIONS = [];
for (let h = 6; h <= 23; h++) {
  for (let m = 0; m < 60; m += 15) {
    HOURS_OPTIONS.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
  }
}

const DEFAULT_SCHEDULE = {
  monday: { active: true, start: '09:00', end: '19:00', pauseStart: '', pauseEnd: '' },
  tuesday: { active: true, start: '09:00', end: '19:00', pauseStart: '', pauseEnd: '' },
  wednesday: { active: true, start: '09:00', end: '19:00', pauseStart: '', pauseEnd: '' },
  thursday: { active: true, start: '09:00', end: '19:00', pauseStart: '', pauseEnd: '' },
  friday: { active: true, start: '09:00', end: '19:00', pauseStart: '', pauseEnd: '' },
  saturday: { active: true, start: '10:00', end: '18:00', pauseStart: '', pauseEnd: '' },
  sunday: { active: false, start: '09:00', end: '19:00', pauseStart: '', pauseEnd: '' },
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
    <Animated.View style={[{ width, height, borderRadius, backgroundColor: COLORS.border, opacity }, style]} />
  );
};

const HoursSkeleton = () => (
  <View style={{ padding: 20 }}>
    <SkeletonBox width={SCREEN_WIDTH - 40} height={18} style={{ marginBottom: 24, alignSelf: 'center' }} />
    {[1, 2, 3, 4, 5, 6, 7].map((i) => (
      <View key={i} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14, backgroundColor: COLORS.card, borderRadius: 16, padding: 18 }}>
        <SkeletonBox width={80} height={18} />
        <View style={{ flex: 1 }} />
        <SkeletonBox width={50} height={26} borderRadius={13} />
      </View>
    ))}
  </View>
);

// ═══════════════════════════════════════════════════════════════
// ── TIME PICKER MODAL (inline scroll) ───────────────────────
// ═══════════════════════════════════════════════════════════════
const TimePicker = React.memo(({ visible, value, options, onSelect, onClose, label }) => {
  const scrollRef = useRef(null);

  useEffect(() => {
    if (visible && scrollRef.current && value) {
      const idx = options.indexOf(value);
      if (idx >= 0) {
        setTimeout(() => {
          scrollRef.current?.scrollTo({ y: idx * 44 - 88, animated: false });
        }, 100);
      }
    }
  }, [visible, value]);

  if (!visible) return null;

  return (
    <Animatable.View animation="fadeIn" duration={200} style={styles.pickerOverlay}>
      <TouchableOpacity style={styles.pickerBackdrop} activeOpacity={1} onPress={onClose} />
      <Animatable.View animation="slideInUp" duration={300} style={styles.pickerContainer}>
        <View style={styles.pickerHeader}>
          <Text style={styles.pickerTitle}>{label}</Text>
          <TouchableOpacity onPress={onClose} style={styles.pickerCloseBtn}>
            <Feather name="x" size={20} color={COLORS.text} />
          </TouchableOpacity>
        </View>
        <ScrollView
          ref={scrollRef}
          style={styles.pickerScroll}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingVertical: 8 }}
        >
          {options.map((opt) => (
            <TouchableOpacity
              key={opt}
              style={[styles.pickerOption, opt === value && styles.pickerOptionActive]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onSelect(opt);
              }}
              activeOpacity={0.6}
            >
              <Text style={[styles.pickerOptionText, opt === value && styles.pickerOptionTextActive]}>
                {opt}
              </Text>
              {opt === value && <Feather name="check" size={16} color={COLORS.primary} />}
            </TouchableOpacity>
          ))}
        </ScrollView>
      </Animatable.View>
    </Animatable.View>
  );
});

// ═══════════════════════════════════════════════════════════════
// ── DAY CARD ────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const DayCard = React.memo(({ dayConfig, dayData, onToggle, onTimePress, onAddPause, onRemovePause, index }) => {
  const isActive = dayData.active;

  return (
    <Animatable.View animation="fadeInUp" delay={100 + index * 60} duration={350} useNativeDriver>
      <View style={[styles.dayCard, !isActive && styles.dayCardClosed]}>
        {/* Row 1: Day name + Toggle */}
        <View style={styles.dayRow}>
          <View style={styles.dayNameWrap}>
            <View style={[styles.dayDot, isActive ? styles.dayDotActive : styles.dayDotClosed]} />
            <Text style={[styles.dayName, !isActive && styles.dayNameClosed]}>{dayConfig.label}</Text>
          </View>
          <Switch
            value={isActive}
            onValueChange={(val) => onToggle(dayConfig.key, val)}
            trackColor={{ false: COLORS.border, true: COLORS.successLight }}
            thumbColor={isActive ? COLORS.success : COLORS.textMuted}
            ios_backgroundColor={COLORS.border}
            style={{ transform: [{ scaleX: 0.85 }, { scaleY: 0.85 }] }}
          />
        </View>

        {/* Row 2: Hours (if active) */}
        {isActive && (
          <Animatable.View animation="fadeIn" duration={250} useNativeDriver>
            {/* Work hours */}
            <View style={styles.hoursRow}>
              <Feather name="sun" size={14} color={COLORS.warning} />
              <TouchableOpacity
                style={styles.timeChip}
                onPress={() => onTimePress(dayConfig.key, 'start', dayData.start)}
                activeOpacity={0.6}
              >
                <Text style={styles.timeChipText}>{dayData.start}</Text>
                <Feather name="chevron-down" size={12} color={COLORS.textMuted} />
              </TouchableOpacity>
              <Feather name="arrow-right" size={14} color={COLORS.border} />
              <TouchableOpacity
                style={styles.timeChip}
                onPress={() => onTimePress(dayConfig.key, 'end', dayData.end)}
                activeOpacity={0.6}
              >
                <Text style={styles.timeChipText}>{dayData.end}</Text>
                <Feather name="chevron-down" size={12} color={COLORS.textMuted} />
              </TouchableOpacity>
            </View>

            {/* Pause */}
            {dayData.pauseStart && dayData.pauseEnd ? (
              <View style={styles.pauseRow}>
                <Feather name="coffee" size={13} color={COLORS.textMuted} />
                <TouchableOpacity
                  style={[styles.timeChip, styles.timeChipPause]}
                  onPress={() => onTimePress(dayConfig.key, 'pauseStart', dayData.pauseStart)}
                  activeOpacity={0.6}
                >
                  <Text style={[styles.timeChipText, styles.timeChipTextPause]}>{dayData.pauseStart}</Text>
                  <Feather name="chevron-down" size={12} color={COLORS.textMuted} />
                </TouchableOpacity>
                <Feather name="arrow-right" size={13} color={COLORS.border} />
                <TouchableOpacity
                  style={[styles.timeChip, styles.timeChipPause]}
                  onPress={() => onTimePress(dayConfig.key, 'pauseEnd', dayData.pauseEnd)}
                  activeOpacity={0.6}
                >
                  <Text style={[styles.timeChipText, styles.timeChipTextPause]}>{dayData.pauseEnd}</Text>
                  <Feather name="chevron-down" size={12} color={COLORS.textMuted} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.removePauseBtn}
                  onPress={() => onRemovePause(dayConfig.key)}
                  activeOpacity={0.6}
                >
                  <Feather name="x" size={14} color={COLORS.error} />
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.addPauseBtn}
                onPress={() => onAddPause(dayConfig.key)}
                activeOpacity={0.6}
              >
                <Feather name="plus" size={13} color={COLORS.primary} />
                <Text style={styles.addPauseText}>Ajouter pause</Text>
              </TouchableOpacity>
            )}
          </Animatable.View>
        )}

        {/* Closed label */}
        {!isActive && (
          <View style={styles.closedRow}>
            <Feather name="moon" size={13} color={COLORS.textMuted} />
            <Text style={styles.closedText}>Fermé</Text>
          </View>
        )}
      </View>
    </Animatable.View>
  );
});

// ═══════════════════════════════════════════════════════════════
// ── MAIN SCREEN ─────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const BarberHoursScreen = ({ navigation }) => {
  // ── States ──────────────────────────────────────────────
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [schedule, setSchedule] = useState({ ...DEFAULT_SCHEDULE });
  const [barberId, setBarberId] = useState(null);
  const [salonName, setSalonName] = useState('');
  const [error, setError] = useState(null);
  const [hasChanges, setHasChanges] = useState(false);
  const [savedSchedule, setSavedSchedule] = useState(null);

  // Time picker state
  const [picker, setPicker] = useState({ visible: false, day: null, field: null, value: '' });

  // ── Stats ───────────────────────────────────────────────
  const stats = useMemo(() => {
    const activeDays = Object.values(schedule).filter((d) => d.active).length;
    const closedDays = 7 - activeDays;
    const pauseDays = Object.values(schedule).filter((d) => d.active && d.pauseStart && d.pauseEnd).length;
    return { activeDays, closedDays, pauseDays };
  }, [schedule]);

  // ── Load data ──────────────────────────────────────────
  const loadHours = useCallback(async () => {
    try {
      setError(null);
      console.log('🕐 [BarberHours] ═══════════════════════════════════');
      console.log('🕐 [BarberHours] Chargement des horaires...');

      // Get barber info
      let id = barberId;
      if (!id) {
        const info = await barberHoursService.getBarberInfoFromStorage();
        console.log('🔑 [BarberHours] Info storage:', info);
        if (info.barberId) {
          setBarberId(info.barberId);
          id = info.barberId;
        }
        if (info.salonName) setSalonName(info.salonName);
      }

      if (!id) {
        console.warn('⚠️ [BarberHours] Aucun barber ID');
        setError('ID barber manquant');
        return;
      }

      // API call
      console.log(`📤 [BarberHours] GET /barber/${id}/hours`);
      const result = await barberHoursService.getBarberHours(id);
      console.log('📥 [BarberHours] Résultat API:', JSON.stringify({
        success: result.success,
        hasSched: !!result.data?.schedule,
        days: result.data?.schedule ? Object.keys(result.data.schedule).length : 0,
        error: result.error || null,
      }));

      if (result.success && result.data?.schedule && Object.keys(result.data.schedule).length > 0) {
        // Merge with defaults (fill missing days)
        const apiSchedule = result.data.schedule;
        const merged = { ...DEFAULT_SCHEDULE };
        Object.keys(apiSchedule).forEach((day) => {
          if (merged[day]) {
            merged[day] = {
              active: apiSchedule[day].active ?? true,
              start: apiSchedule[day].start || '09:00',
              end: apiSchedule[day].end || '19:00',
              pauseStart: apiSchedule[day].pauseStart || '',
              pauseEnd: apiSchedule[day].pauseEnd || '',
            };
          }
        });
        console.log('✅ [BarberHours] Horaires chargés depuis API');
        Object.keys(merged).forEach((day) => {
          const d = merged[day];
          console.log(`  📌 ${day}: ${d.active ? `${d.start}→${d.end}` : 'Fermé'}${d.pauseStart ? ` (pause ${d.pauseStart}→${d.pauseEnd})` : ''}`);
        });
        setSchedule(merged);
        setSavedSchedule(JSON.stringify(merged));
      } else {
        console.log('📋 [BarberHours] Aucun horaire API → horaires par défaut');
        setSchedule({ ...DEFAULT_SCHEDULE });
        setSavedSchedule(JSON.stringify(DEFAULT_SCHEDULE));
      }

      setHasChanges(false);
    } catch (err) {
      console.error('❌ [BarberHours] Erreur chargement:', err);
      setError(err.message || 'Erreur de chargement');
    }
  }, [barberId]);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await loadHours();
      setLoading(false);
    };
    init();
  }, []);

  const onRefresh = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setRefreshing(true);
    await loadHours();
    setRefreshing(false);
  }, [loadHours]);

  // ── Detect changes ─────────────────────────────────────
  useEffect(() => {
    if (savedSchedule) {
      const changed = JSON.stringify(schedule) !== savedSchedule;
      setHasChanges(changed);
    }
  }, [schedule, savedSchedule]);

  // ── Toggle day ─────────────────────────────────────────
  const handleToggleDay = useCallback((dayKey, value) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSchedule((prev) => ({
      ...prev,
      [dayKey]: { ...prev[dayKey], active: value },
    }));
  }, []);

  // ── Time picker ────────────────────────────────────────
  const handleOpenTimePicker = useCallback((dayKey, field, currentValue) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPicker({ visible: true, day: dayKey, field, value: currentValue });
  }, []);

  const handleSelectTime = useCallback((time) => {
    const { day, field } = picker;
    if (!day || !field) return;

    setSchedule((prev) => ({
      ...prev,
      [day]: { ...prev[day], [field]: time },
    }));
    setPicker({ visible: false, day: null, field: null, value: '' });
  }, [picker]);

  const handleClosePicker = useCallback(() => {
    setPicker({ visible: false, day: null, field: null, value: '' });
  }, []);

  // ── Pause ──────────────────────────────────────────────
  const handleAddPause = useCallback((dayKey) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSchedule((prev) => ({
      ...prev,
      [dayKey]: { ...prev[dayKey], pauseStart: '13:00', pauseEnd: '14:00' },
    }));
  }, []);

  const handleRemovePause = useCallback((dayKey) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSchedule((prev) => ({
      ...prev,
      [dayKey]: { ...prev[dayKey], pauseStart: '', pauseEnd: '' },
    }));
  }, []);

  // ── Copy Monday → All ──────────────────────────────────
  const handleCopyMonday = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const monday = schedule.monday;
    if (!monday) return;

    Alert.alert(
      'Copier Lundi',
      'Appliquer les horaires du Lundi à tous les autres jours ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Copier',
          onPress: () => {
            setSchedule((prev) => {
              const updated = { ...prev };
              Object.keys(updated).forEach((day) => {
                if (day !== 'monday') {
                  updated[day] = {
                    ...monday,
                    active: prev[day].active, // Keep each day's active state
                  };
                }
              });
              return updated;
            });
            console.log('📋 [BarberHours] Lundi copié vers tous les jours');
          },
        },
      ]
    );
  }, [schedule.monday]);

  // ── Save ───────────────────────────────────────────────
  const handleSave = useCallback(async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setSaving(true);

    try {
      console.log('💾 [BarberHours] Sauvegarde des horaires...');
      console.log('💾 [BarberHours] Schedule:', JSON.stringify(schedule).substring(0, 400));

      if (!barberId) {
        Alert.alert('Erreur', 'ID barber manquant');
        setSaving(false);
        return;
      }

      const result = await barberHoursService.updateBarberHours(barberId, schedule);
      console.log('💾 [BarberHours] Résultat save:', JSON.stringify(result));

      if (result.success) {
        setSavedSchedule(JSON.stringify(schedule));
        setHasChanges(false);
        Alert.alert('✅ Horaires enregistrés', `${stats.activeDays} jour(s) ouvert(s) configuré(s)`);
      } else {
        Alert.alert('Erreur', result.error || 'Impossible de sauvegarder');
      }
    } catch (err) {
      console.error('❌ [BarberHours] Erreur save:', err);
      Alert.alert('Erreur', 'Impossible de sauvegarder les horaires');
    }
    setSaving(false);
  }, [schedule, barberId, stats.activeDays]);

  // ── Get picker label ───────────────────────────────────
  const pickerLabel = useMemo(() => {
    if (!picker.day || !picker.field) return '';
    const dayLabel = DAYS_CONFIG.find((d) => d.key === picker.day)?.label || '';
    const fieldLabels = { start: 'Début', end: 'Fin', pauseStart: 'Début pause', pauseEnd: 'Fin pause' };
    return `${dayLabel} — ${fieldLabels[picker.field] || ''}`;
  }, [picker.day, picker.field]);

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
              if (hasChanges) {
                Alert.alert(
                  'Modifications non sauvegardées',
                  'Voulez-vous quitter sans enregistrer ?',
                  [
                    { text: 'Rester', style: 'cancel' },
                    { text: 'Quitter', style: 'destructive', onPress: () => navigation.goBack() },
                  ]
                );
              } else {
                navigation.goBack();
              }
            }}
            activeOpacity={0.7}
          >
            <Feather name="arrow-left" size={22} color={COLORS.text} />
          </TouchableOpacity>

          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Mes horaires</Text>
            <Text style={styles.headerSubtitle}>Définissez vos disponibilités</Text>
          </View>

          <TouchableOpacity
            style={styles.copyBtn}
            onPress={handleCopyMonday}
            activeOpacity={0.7}
          >
            <Feather name="copy" size={18} color={COLORS.primary} />
          </TouchableOpacity>
        </View>
      </Animatable.View>

      {/* ── CONTENT ──────────────────────────────────────── */}
      {loading ? (
        <HoursSkeleton />
      ) : (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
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
          {/* Error banner */}
          {error && (
            <Animatable.View animation="fadeIn" duration={300} useNativeDriver>
              <View style={styles.errorBanner}>
                <Feather name="alert-circle" size={15} color={COLORS.error} />
                <Text style={styles.errorBannerText}>{error}</Text>
              </View>
            </Animatable.View>
          )}

          {/* Stats row */}
          <Animatable.View animation="fadeIn" delay={50} duration={300} useNativeDriver>
            <View style={styles.statsRow}>
              <View style={[styles.statChip, { backgroundColor: COLORS.successLight }]}>  
                <Feather name="check-circle" size={13} color={COLORS.success} />
                <Text style={[styles.statChipText, { color: COLORS.success }]}>{stats.activeDays} ouvert{stats.activeDays > 1 ? 's' : ''}</Text>
              </View>
              <View style={[styles.statChip, { backgroundColor: COLORS.surfaceLight }]}>  
                <Feather name="moon" size={13} color={COLORS.textMuted} />
                <Text style={[styles.statChipText, { color: COLORS.textMuted }]}>{stats.closedDays} fermé{stats.closedDays > 1 ? 's' : ''}</Text>
              </View>
              {stats.pauseDays > 0 && (
                <View style={[styles.statChip, { backgroundColor: COLORS.warningLight }]}>  
                  <Feather name="coffee" size={13} color={COLORS.warning} />
                  <Text style={[styles.statChipText, { color: COLORS.warning }]}>{stats.pauseDays} pause{stats.pauseDays > 1 ? 's' : ''}</Text>
                </View>
              )}
            </View>
          </Animatable.View>

          {/* Salon info */}
          {salonName ? (
            <Animatable.View animation="fadeIn" delay={100} duration={300} useNativeDriver>
              <View style={styles.salonBanner}>
                <Feather name="home" size={14} color={COLORS.primary} />
                <Text style={styles.salonBannerText}>{salonName}</Text>
              </View>
            </Animatable.View>
          ) : null}

          {/* Day cards */}
          {DAYS_CONFIG.map((dayConf, index) => (
            <DayCard
              key={dayConf.key}
              dayConfig={dayConf}
              dayData={schedule[dayConf.key] || DEFAULT_SCHEDULE[dayConf.key]}
              onToggle={handleToggleDay}
              onTimePress={handleOpenTimePicker}
              onAddPause={handleAddPause}
              onRemovePause={handleRemovePause}
              index={index}
            />
          ))}

          <View style={{ height: 100 }} />
        </ScrollView>
      )}

      {/* ── SAVE BUTTON (sticky bottom) ──────────────────── */}
      {!loading && (
        <Animatable.View animation="fadeInUp" delay={600} duration={400} useNativeDriver>
          <View style={styles.bottomBar}>
            <TouchableOpacity
              style={[
                styles.saveButton,
                !hasChanges && styles.saveButtonDisabled,
                saving && styles.saveButtonSaving,
              ]}
              onPress={handleSave}
              activeOpacity={0.7}
              disabled={!hasChanges || saving}
            >
              {saving ? (
                <Animatable.View animation="rotate" iterationCount="infinite" duration={1000}>
                  <Feather name="loader" size={18} color={COLORS.white} />
                </Animatable.View>
              ) : (
                <>
                  <Feather name="save" size={18} color={COLORS.white} />
                  <Text style={styles.saveButtonText}>
                    {hasChanges ? 'Enregistrer' : 'Aucune modification'}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </Animatable.View>
      )}

      {/* ── TIME PICKER ──────────────────────────────────── */}
      <TimePicker
        visible={picker.visible}
        value={picker.value}
        options={HOURS_OPTIONS}
        onSelect={handleSelectTime}
        onClose={handleClosePicker}
        label={pickerLabel}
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
    backgroundColor: COLORS.surface,
  },

  // ── Header ──────────────────────────────
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 56 : 44,
    paddingBottom: 16,
    paddingHorizontal: 20,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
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
    marginLeft: 14,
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
  copyBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // ── Scroll ──────────────────────────────
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },

  // ── Error ───────────────────────────────
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.errorLight,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    marginBottom: 16,
  },
  errorBannerText: {
    fontSize: 13,
    color: COLORS.error,
    flex: 1,
  },

  // ── Stats ───────────────────────────────
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  statChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
  },
  statChipText: {
    fontSize: 12,
    fontWeight: '600',
  },

  // ── Salon banner ────────────────────────
  salonBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surfaceLight,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    marginBottom: 16,
  },
  salonBannerText: {
    fontSize: 13,
    color: COLORS.primaryDark,
    fontWeight: '600',
  },

  // ── Day Card ────────────────────────────
  dayCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 18,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  dayCardClosed: {
    opacity: 0.7,
  },
  dayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dayNameWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dayDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dayDotActive: {
    backgroundColor: COLORS.success,
  },
  dayDotClosed: {
    backgroundColor: COLORS.textMuted,
  },
  dayName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },
  dayNameClosed: {
    color: COLORS.textMuted,
  },

  // ── Hours row ───────────────────────────
  hoursRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
  },
  timeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surfaceLight,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  timeChipText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
  timeChipPause: {
    backgroundColor: COLORS.warningLight,
  },
  timeChipTextPause: {
    color: COLORS.warning,
  },

  // ── Pause ───────────────────────────────
  pauseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  addPauseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    paddingVertical: 6,
  },
  addPauseText: {
    fontSize: 13,
    color: COLORS.primary,
    fontWeight: '500',
  },
  removePauseBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.errorLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 4,
  },

  // ── Closed ──────────────────────────────
  closedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  closedText: {
    fontSize: 13,
    color: COLORS.textMuted,
    fontWeight: '500',
  },

  // ── Bottom bar ──────────────────────────
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
    paddingTop: 12,
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 14,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  saveButtonDisabled: {
    backgroundColor: COLORS.border,
    shadowOpacity: 0,
    elevation: 0,
  },
  saveButtonSaving: {
    backgroundColor: COLORS.textMuted,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.white,
  },

  // ── Time Picker ─────────────────────────
  pickerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 100,
  },
  pickerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  pickerContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: SCREEN_WIDTH > 400 ? 420 : 360,
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  pickerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  pickerCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pickerScroll: {
    maxHeight: 280,
  },
  pickerOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  pickerOptionActive: {
    backgroundColor: COLORS.surfaceLight,
  },
  pickerOptionText: {
    fontSize: 17,
    color: COLORS.text,
    fontWeight: '500',
  },
  pickerOptionTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },

  // ── Skeleton ────────────────────────────
  skeletonContainer: {
    padding: 20,
  },
  skeletonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 18,
    marginBottom: 12,
  },
});

export default BarberHoursScreen;
