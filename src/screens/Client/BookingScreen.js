import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  Alert,
  Animated,
  Platform,
  Image,
  ActivityIndicator,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Animatable from 'react-native-animatable';
import clientBookingService from '../../services/clientBookingService';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ═══════════════════════════════════════════════════════════════
// ── CONSTANTS ───────────────────────────────────────────────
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

  // Aliases for backward compatibility
  noir: '#F1F5F9',
  grisMoyen: '#94A3B8',
  grisLight: '#2C2C2E',
  grisUltraLight: '#1C1C1E',
  rose: '#c39c56',
  roseFonce: '#b8893d',
  roseLight: '#3C3C3E',
  rosePastel: '#2C2C2E',
  green: '#10B981',
  greenLight: '#d1fae5',
  orange: '#f59e0b',
  orangeLight: '#fef3c7',
  red: '#EF4444',
  blue: '#3B82F6',
  blueLight: '#dbeafe',
};

const STEPS = [
  { key: 'services', label: 'Services', icon: 'scissors' },
  { key: 'staff', label: 'Coiffeur', icon: 'user' },
  { key: 'time', label: 'Horaire', icon: 'clock' },
  { key: 'confirm', label: 'Confirmer', icon: 'check' },
];

const DAYS_FR = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
const MONTHS_FR = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

// ═══════════════════════════════════════════════════════════════
// ── HELPERS ─────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const formatPrice = (p) => `${p} MAD`;
const formatDuration = (min) => {
  if (min >= 60) {
    const h = Math.floor(min / 60);
    const m = min % 60;
    return m > 0 ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`;
  }
  return `${min} min`;
};
const formatDateFR = (date) => {
  const d = new Date(date);
  return `${d.getDate()} ${MONTHS_FR[d.getMonth()]} ${d.getFullYear()}`;
};
const toYMD = (date) => {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// Génère les 14 prochains jours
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
  return <Animated.View style={[{ width, height, borderRadius, backgroundColor: COLORS.surfaceLight, opacity }, style]} />;
};

// ═══════════════════════════════════════════════════════════════
// ── STEPPER ─────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const Stepper = React.memo(({ currentStep }) => (
  <View style={styles.stepper}>
    {STEPS.map((step, index) => {
      const isActive = index === currentStep;
      const isDone = index < currentStep;
      return (
        <View key={step.key} style={styles.stepItem}>
          <View style={[styles.stepCircle, isActive && styles.stepCircleActive, isDone && styles.stepCircleDone]}>
            {isDone ? (
              <Feather name="check" size={14} color={COLORS.white} />
            ) : (
              <Feather name={step.icon} size={14} color={isActive ? COLORS.white : COLORS.textSecondary} />
            )}
          </View>
          <Text style={[styles.stepLabel, isActive && styles.stepLabelActive, isDone && styles.stepLabelDone]}>
            {step.label}
          </Text>
          {index < STEPS.length - 1 && (
            <View style={[styles.stepLine, isDone && styles.stepLineDone]} />
          )}
        </View>
      );
    })}
  </View>
));

// ═══════════════════════════════════════════════════════════════
// ── MAIN SCREEN ─────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const BookingScreen = ({ navigation, route }) => {
  const { salonId, salonName = 'Salon', preselectedServiceId } = route.params || {};

  // ── States ──────────────────────────────────────────────
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);

  // Step 1 — Services
  const [services, setServices] = useState([]);
  const [selectedServices, setSelectedServices] = useState([]);

  // Step 2 — Staff (coiffeurs par service)
  const [barbersByService, setBarbersByService] = useState({}); // { serviceId: [barber, ...] }
  const [selectedBarbers, setSelectedBarbers] = useState({}); // { serviceId: barber | 'auto' }
  const [barbersLoading, setBarbersLoading] = useState(false);

  // Step 3 — Date & Time
  const [dates] = useState(generateDates());
  const [selectedDate, setSelectedDate] = useState(generateDates()[0]);
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);

  // ── Computed ────────────────────────────────────────────
  const totalPrice = useMemo(
    () => selectedServices.reduce((sum, s) => sum + (s.price || 0), 0),
    [selectedServices]
  );
  const totalDuration = useMemo(
    () => selectedServices.reduce((sum, s) => sum + (s.duration || 0), 0),
    [selectedServices]
  );

  // ═════════════════════════════════════════════════════════
  // ── LOAD DATA ─────────────────────────────────────────
  // ═════════════════════════════════════════════════════════
  useEffect(() => {
    const init = async () => {
      setLoading(true);
      console.log('🛒 [Booking] Init salonId:', salonId);

      // Load services
      const srvResult = await clientBookingService.getSalonServices(salonId);
      if (srvResult.success && srvResult.data.length > 0) {
        setServices(srvResult.data);
        // Auto-select preselected service
        if (preselectedServiceId) {
          const pre = srvResult.data.find((s) => s.id === preselectedServiceId);
          if (pre) setSelectedServices([pre]);
        }
      }

      setLoading(false);
    };
    if (salonId) init();
  }, [salonId]);

  // ── Load barbers by services when entering step 2 ──
  const loadBarbersByServices = useCallback(async () => {
    if (!salonId || selectedServices.length === 0) return;
    setBarbersLoading(true);

    const serviceIds = selectedServices.map((s) => s.id);
    console.log(`👥 [Booking] Load barbers by services: ${serviceIds}`);
    const result = await clientBookingService.getBarbersByServices(salonId, serviceIds);

    if (result.success) {
      setBarbersByService(result.data);
      // Initialiser avec un coiffeur aléatoire pour chaque service
      const initialSelection = {};
      selectedServices.forEach((s) => {
        const available = result.data[String(s.id)] || [];
        if (available.length > 0) {
          const random = available[Math.floor(Math.random() * available.length)];
          initialSelection[s.id] = { ...random, isAuto: true };
        } else {
          initialSelection[s.id] = null;
        }
      });
      setSelectedBarbers(initialSelection);
    } else {
      setBarbersByService({});
    }
    setBarbersLoading(false);
  }, [salonId, selectedServices]);

  useEffect(() => {
    if (step === 1) {
      loadBarbersByServices();
    }
  }, [step, loadBarbersByServices]);

  const buildBarberAssignments = useCallback(() => {
    return Object.fromEntries(
      selectedServices.flatMap((service) => {
        const selectedBarberId = Number(selectedBarbers[service.id]?.id);
        if (Number.isInteger(selectedBarberId) && selectedBarberId > 0) {
          return [[String(service.id), selectedBarberId]];
        }
        return [];
      })
    );
  }, [selectedServices, selectedBarbers]);

  // ── Load slots when date changes ──────────────────────
  const loadSlots = useCallback(async (dateObj) => {
    if (!salonId) return;
    setSlotsLoading(true);
    setSelectedSlot(null);

    // On envoie les service IDs dans l'ordre de sélection
    const serviceIds = selectedServices.map((s) => s.id);
    const barberAssignments = buildBarberAssignments();

    console.log(`🕐 [Booking] Load slots: date=${dateObj.ymd}, services=${serviceIds}, interval=${totalDuration}, barbers=${JSON.stringify(barberAssignments)}`);
    const result = await clientBookingService.getAvailableSlots(salonId, dateObj.ymd, serviceIds, totalDuration, barberAssignments);

    if (result.success) {
      setSlots(result.data);
    } else {
      setSlots([]);
    }
    setSlotsLoading(false);
  }, [salonId, selectedServices, totalDuration, buildBarberAssignments]);

  // Load slots when reaching step 3
  useEffect(() => {
    if (step === 2 && selectedDate) {
      loadSlots(selectedDate);
    }
  }, [step, selectedDate, loadSlots]);

  // ═════════════════════════════════════════════════════════
  // ── HANDLERS ──────────────────────────────────────────
  // ═════════════════════════════════════════════════════════
  const handleToggleService = useCallback((service) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedServices((prev) => {
      const exists = prev.find((s) => s.id === service.id);
      if (exists) return prev.filter((s) => s.id !== service.id);
      return [...prev, service];
    });
  }, []);

  const handleSelectBarber = useCallback((serviceId, barber) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedBarbers((prev) => ({ ...prev, [serviceId]: barber }));
  }, []);

  const handleAutoBarberForService = useCallback((serviceId) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const available = barbersByService[String(serviceId)] || [];
    if (available.length === 0) return;
    const random = available[Math.floor(Math.random() * available.length)];
    setSelectedBarbers((prev) => ({ ...prev, [serviceId]: { ...random, isAuto: true } }));
  }, [barbersByService]);

  const handleSelectDate = useCallback((dateObj) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedDate(dateObj);
  }, []);

  const handleSelectSlot = useCallback((slot) => {
    if (!slot.available) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSelectedSlot(slot);
  }, []);

  const handleNext = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (step < 3) setStep(step + 1);
  }, [step]);

  const handleBack = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (step > 0) setStep(step - 1);
    else navigation.goBack();
  }, [step, navigation]);

  // ── Confirm booking ────────────────────────────────────
  const handleConfirm = useCallback(async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setSubmitting(true);

    try {
      const barberAssignments = buildBarberAssignments();

      const payload = {
        salonId,
        serviceIds: selectedServices.map((s) => s.id),
        barberAssignments, // { serviceId: barberId | null }
        date: selectedDate?.ymd,
        time: selectedSlot?.time,
      };
      console.log('🛒 [Booking] Confirm:', JSON.stringify(payload));

      const result = await clientBookingService.createBooking(payload);
      console.log('🛒 [Booking] Résultat:', JSON.stringify(result));

      if (result.success) {
        setBookingSuccess(true);
      } else {
        Alert.alert('Erreur', result.error || 'Impossible de confirmer la réservation');
      }
    } catch (err) {
      console.error('❌ [Booking] Erreur confirm:', err);
      Alert.alert('Erreur', 'Impossible de confirmer la réservation');
    }
    setSubmitting(false);
  }, [salonId, selectedServices, buildBarberAssignments, selectedDate, selectedSlot]);

  // ── Can proceed ────────────────────────────────────────
  const canProceed = useMemo(() => {
    switch (step) {
      case 0: return selectedServices.length > 0;
      case 1: {
        // Chaque service doit avoir un coiffeur assigné
        // Si aucun coiffeur n'est disponible pour un service, on laisse passer
        return selectedServices.every((s) => {
          const available = barbersByService[String(s.id)] || [];
          if (available.length === 0) return true; // pas de coiffeur = on ignore
          const sel = selectedBarbers[s.id];
          return sel && sel.id;
        });
      }
      case 2: return selectedSlot !== null;
      case 3: return true;
      default: return false;
    }
  }, [step, selectedServices, selectedBarbers, barbersByService, selectedSlot]);

  // ═════════════════════════════════════════════════════════
  // ── STEP 1: SERVICES ─────────────────────────────────
  // ═════════════════════════════════════════════════════════
  const renderServices = () => (
    <Animatable.View animation="fadeIn" duration={300} useNativeDriver style={{ flex: 1 }}>
      <Text style={styles.stepTitle}>Choisissez vos services</Text>
      <Text style={styles.stepSubtitle}>Sélectionnez un ou plusieurs services</Text>

      {services.length === 0 ? (
        <View style={styles.emptyState}>
          <Feather name="scissors" size={40} color={COLORS.surfaceLight} />
          <Text style={styles.emptyText}>Aucun service disponible</Text>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
          {services.map((service, index) => {
            const isSelected = selectedServices.some((s) => s.id === service.id);
            return (
              <Animatable.View key={service.id} animation="fadeInUp" delay={index * 60} duration={300} useNativeDriver>
                <TouchableOpacity
                  style={[styles.serviceCard, isSelected && styles.serviceCardSelected]}
                  onPress={() => handleToggleService(service)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.serviceCheck, isSelected && styles.serviceCheckSelected]}>
                    {isSelected && <Feather name="check" size={14} color={COLORS.white} />}
                  </View>
                  <View style={styles.serviceInfo}>
                    <Text style={[styles.serviceName, isSelected && styles.serviceNameSelected]}>{service.name}</Text>
                    <View style={styles.serviceMeta}>
                      <Feather name="clock" size={12} color={COLORS.textSecondary} />
                      <Text style={styles.serviceMetaText}>{formatDuration(service.duration)}</Text>
                    </View>
                  </View>
                  <Text style={[styles.servicePrice, isSelected && styles.servicePriceSelected]}>
                    {formatPrice(service.price)}
                  </Text>
                </TouchableOpacity>
              </Animatable.View>
            );
          })}
        </ScrollView>
      )}

      {/* Total bar */}
      {selectedServices.length > 0 && (
        <Animatable.View animation="fadeInUp" duration={250} useNativeDriver style={styles.totalBar}>
          <View>
            <Text style={styles.totalLabel}>{selectedServices.length} service{selectedServices.length > 1 ? 's' : ''}</Text>
            <Text style={styles.totalDuration}>{formatDuration(totalDuration)}</Text>
          </View>
          <Text style={styles.totalPrice}>{formatPrice(totalPrice)}</Text>
        </Animatable.View>
      )}
    </Animatable.View>
  );

  // ═════════════════════════════════════════════════════════
  // ── STEP 2: STAFF (groupé par service) ───────────────
  // ═════════════════════════════════════════════════════════
  const renderStaff = () => (
    <Animatable.View animation="fadeIn" duration={300} useNativeDriver style={{ flex: 1 }}>
      <Text style={styles.stepTitle}>Choisissez vos coiffeurs</Text>
      <Text style={styles.stepSubtitle}>
        {selectedServices.length > 1
          ? 'Sélectionnez un coiffeur pour chaque service'
          : 'Sélectionnez un coiffeur ou laissez-nous choisir'}
      </Text>

      {barbersLoading ? (
        <View style={{ padding: 20, gap: 12 }}>
          {[1, 2, 3].map((i) => (
            <SkeletonBox key={i} width={SCREEN_WIDTH - 40} height={70} borderRadius={14} />
          ))}
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
          {selectedServices.map((service, svcIndex) => {
            const serviceBarbersArr = barbersByService[String(service.id)] || [];
            const selectedForService = selectedBarbers[service.id];
            const isAuto = selectedForService?.isAuto === true;

            return (
              <Animatable.View key={service.id} animation="fadeInUp" delay={svcIndex * 100} duration={300} useNativeDriver>
                {/* Section header pour le service */}
                <View style={styles.serviceSectionHeader}>
                  <View style={styles.serviceSectionIcon}>
                    <Feather name="scissors" size={14} color={COLORS.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.serviceSectionTitle}>{service.name}</Text>
                    <Text style={styles.serviceSectionMeta}>
                      {formatDuration(service.duration)} · {formatPrice(service.price)}
                    </Text>
                  </View>
                </View>

                {/* Auto option — masqué si aucun coiffeur disponible */}
                {serviceBarbersArr.length > 0 && (
                  <TouchableOpacity
                    style={[styles.staffCard, isAuto && styles.staffCardSelected, { marginTop: 6 }]}
                    onPress={() => handleAutoBarberForService(service.id)}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.staffAvatar, styles.staffAvatarAuto]}>
                      <Feather name="zap" size={20} color={isAuto ? COLORS.white : COLORS.primary} />
                    </View>
                    <View style={styles.staffInfo}>
                      <Text style={[styles.staffName, isAuto && styles.staffNameSelected]}>Automatique</Text>
                      <Text style={styles.staffSpec}>
                        {isAuto && selectedForService?.name
                          ? `${selectedForService.name} sera assigné`
                          : 'Choisir aléatoirement'}
                      </Text>
                    </View>
                    <View style={[styles.staffRadio, isAuto && styles.staffRadioSelected]}>
                      {isAuto && <View style={styles.staffRadioDot} />}
                    </View>
                  </TouchableOpacity>
                )}

                {/* Barbers pour ce service */}
                {serviceBarbersArr.map((barber, index) => {
                  const isSel = selectedForService && !selectedForService.isAuto && selectedForService.id === barber.id;
                  return (
                    <TouchableOpacity
                      key={barber.id}
                      style={[styles.staffCard, isSel && styles.staffCardSelected]}
                      onPress={() => handleSelectBarber(service.id, barber)}
                      activeOpacity={0.7}
                    >
                      <View style={styles.staffAvatar}>
                        {barber.photo ? (
                          <Image source={{ uri: barber.photo }} style={styles.staffAvatarImg} />
                        ) : (
                          <Feather name="user" size={20} color={COLORS.textSecondary} />
                        )}
                      </View>
                      <View style={styles.staffInfo}>
                        <Text style={[styles.staffName, isSel && styles.staffNameSelected]}>{barber.name}</Text>
                        <View style={styles.staffRatingRow}>
                          {barber.rating > 0 && (
                            <>
                              <Feather name="star" size={12} color={COLORS.secondary} />
                              <Text style={styles.staffRating}>{barber.rating.toFixed(1)}</Text>
                            </>
                          )}
                          {barber.speciality ? (
                            <Text style={styles.staffSpec}>{barber.speciality}</Text>
                          ) : null}
                        </View>
                      </View>
                      <View style={[styles.staffRadio, isSel && styles.staffRadioSelected]}>
                        {isSel && <View style={styles.staffRadioDot} />}
                      </View>
                    </TouchableOpacity>
                  );
                })}

                {serviceBarbersArr.length === 0 && (
                  <View style={[styles.emptyState, { paddingVertical: 16 }]}>
                    <Feather name="users" size={24} color={COLORS.surfaceLight} />
                    <Text style={[styles.emptyText, { fontSize: 13 }]}>Aucun coiffeur pour ce service</Text>
                  </View>
                )}

                {/* Séparateur entre services */}
                {svcIndex < selectedServices.length - 1 && (
                  <View style={styles.serviceSectionDivider} />
                )}
              </Animatable.View>
            );
          })}
        </ScrollView>
      )}
    </Animatable.View>
  );

  // ═════════════════════════════════════════════════════════
  // ── STEP 3: DATE & TIME ──────────────────────────────
  // ═════════════════════════════════════════════════════════
  const renderTime = () => (
    <Animatable.View animation="fadeIn" duration={300} useNativeDriver style={{ flex: 1 }}>
      <Text style={styles.stepTitle}>Choisissez un horaire</Text>
      <Text style={styles.stepSubtitle}>Sélectionnez une date et un créneau</Text>

      {/* Date strip */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dateStrip} contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}>
        {dates.map((d, i) => {
          const isSelected = selectedDate?.ymd === d.ymd;
          return (
            <TouchableOpacity
              key={d.ymd}
              style={[styles.dateChip, isSelected && styles.dateChipSelected]}
              onPress={() => handleSelectDate(d)}
              activeOpacity={0.7}
            >
              <Text style={[styles.dateChipLabel, isSelected && styles.dateChipLabelActive]}>{d.label}</Text>
              <Text style={[styles.dateChipDay, isSelected && styles.dateChipDayActive]}>{d.day}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Slots */}
      <View style={{ flex: 1, paddingHorizontal: 20, marginTop: 20 }}>
        <Text style={styles.slotSectionTitle}>Créneaux disponibles</Text>

        {slotsLoading ? (
          <View style={styles.slotsGrid}>
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <SkeletonBox key={i} width={(SCREEN_WIDTH - 60) / 3 - 8} height={48} borderRadius={12} style={{ margin: 4 }} />
            ))}
          </View>
        ) : slots.filter((s) => s.available).length === 0 ? (
          <View style={[styles.emptyState, { marginTop: 20 }]}>  
            <Feather name="calendar" size={36} color={COLORS.surfaceLight} />
            <Text style={styles.emptyText}>Aucun créneau disponible</Text>
            <Text style={styles.emptySubtext}>Essayez une autre date</Text>
          </View>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
            <View style={styles.slotsGrid}>
              {slots.map((slot, index) => {
                const isSelected = selectedSlot?.time === slot.time;
                const isDisabled = !slot.available;
                return (
                  <Animatable.View key={slot.time} animation="fadeIn" delay={index * 30} duration={200} useNativeDriver>
                    <TouchableOpacity
                      style={[styles.slotChip, isSelected && styles.slotChipSelected, isDisabled && styles.slotChipDisabled]}
                      onPress={() => handleSelectSlot(slot)}
                      activeOpacity={isDisabled ? 1 : 0.7}
                      disabled={isDisabled}
                    >
                      <Text style={[styles.slotText, isSelected && styles.slotTextSelected, isDisabled && styles.slotTextDisabled]}>
                        {slot.time}
                      </Text>
                      {slot.end_time ? (
                        <Text style={[styles.slotEndTime, isSelected && styles.slotEndTimeSelected, isDisabled && styles.slotTextDisabled]}>
                          → {slot.end_time}
                        </Text>
                      ) : null}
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

  // ═════════════════════════════════════════════════════════
  // ── STEP 4: RECAP + CONFIRM ──────────────────────────
  // ═════════════════════════════════════════════════════════
  const renderConfirm = () => (
    <Animatable.View animation="fadeIn" duration={300} useNativeDriver style={{ flex: 1 }}>
      {bookingSuccess ? (
        // ── Success state ─────────────────────────────────
        <View style={styles.successContainer}>
          <Animatable.View animation="bounceIn" delay={200} duration={600}>
            <View style={styles.successCircle}>
              <Feather name="check" size={48} color={COLORS.white} />
            </View>
          </Animatable.View>
          <Animatable.Text animation="fadeInUp" delay={500} duration={400} style={styles.successTitle}>
            En attente de confirmation 🎉
          </Animatable.Text>
          <Animatable.Text animation="fadeInUp" delay={700} duration={400} style={styles.successSubtitle}>
            Vous recevrez une confirmation par notification
          </Animatable.Text>

          <Animatable.View animation="fadeInUp" delay={900} duration={400} style={{ width: '100%', paddingHorizontal: 20, gap: 12, marginTop: 40 }}>
            <TouchableOpacity
              style={styles.successBtnPrimary}
              onPress={() => { navigation.navigate('MyBookings'); }}
              activeOpacity={0.7}
            >
              <Feather name="calendar" size={18} color={COLORS.white} />
              <Text style={styles.successBtnPrimaryText}>Voir mes réservations</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.successBtnSecondary}
              onPress={() => { navigation.navigate('Home'); }}
              activeOpacity={0.7}
            >
              <Feather name="home" size={18} color={COLORS.text} />
              <Text style={styles.successBtnSecondaryText}>Retour accueil</Text>
            </TouchableOpacity>
          </Animatable.View>
        </View>
      ) : (
        // ── Recap ─────────────────────────────────────────
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
          <Text style={styles.stepTitle}>Récapitulatif</Text>
          <Text style={styles.stepSubtitle}>Vérifiez votre réservation</Text>

          <View style={styles.recapCard}>
            {/* Salon */}
            <View style={styles.recapRow}>
              <View style={styles.recapIcon}><Feather name="home" size={16} color={COLORS.primary} /></View>
              <View style={styles.recapContent}>
                <Text style={styles.recapLabel}>Salon</Text>
                <Text style={styles.recapValue}>{salonName}</Text>
              </View>
            </View>

            <View style={styles.recapDivider} />

            {/* Services */}
            <View style={styles.recapRow}>
              <View style={styles.recapIcon}><Feather name="scissors" size={16} color={COLORS.primary} /></View>
              <View style={styles.recapContent}>
                <Text style={styles.recapLabel}>Services</Text>
                <Text style={styles.recapValue}>{selectedServices.map((s) => s.name).join(' + ')}</Text>
              </View>
            </View>

            <View style={styles.recapDivider} />

            {/* Coiffeurs par service */}
            <View style={styles.recapRow}>
              <View style={styles.recapIcon}><Feather name="user" size={16} color={COLORS.primary} /></View>
              <View style={styles.recapContent}>
                <Text style={styles.recapLabel}>Coiffeur{selectedServices.length > 1 ? 's' : ''}</Text>
                {selectedServices.map((s) => {
                  const sel = selectedBarbers[s.id];
                  const barberName = sel?.name || 'Non assigné';
                  return (
                    <Text key={s.id} style={styles.recapValue}>
                      {selectedServices.length > 1 ? `${s.name}: ` : ''}{barberName}
                    </Text>
                  );
                })}
              </View>
            </View>

            <View style={styles.recapDivider} />

            {/* Date */}
            <View style={styles.recapRow}>
              <View style={styles.recapIcon}><Feather name="calendar" size={16} color={COLORS.primary} /></View>
              <View style={styles.recapContent}>
                <Text style={styles.recapLabel}>Date</Text>
                <Text style={styles.recapValue}>{selectedDate ? formatDateFR(selectedDate.date) : ''}</Text>
              </View>
            </View>

            <View style={styles.recapDivider} />

            {/* Heure */}
            <View style={styles.recapRow}>
              <View style={styles.recapIcon}><Feather name="clock" size={16} color={COLORS.primary} /></View>
              <View style={styles.recapContent}>
                <Text style={styles.recapLabel}>Heure</Text>
                <Text style={styles.recapValue}>{selectedSlot?.time || ''}</Text>
              </View>
            </View>

            <View style={styles.recapDivider} />

            {/* Durée */}
            <View style={styles.recapRow}>
              <View style={styles.recapIcon}><Feather name="watch" size={16} color={COLORS.rose} /></View>
              <View style={styles.recapContent}>
                <Text style={styles.recapLabel}>Durée totale</Text>
                <Text style={styles.recapValue}>{formatDuration(totalDuration)}</Text>
              </View>
            </View>
          </View>

          {/* Total price */}
          <View style={styles.recapTotal}>
            <Text style={styles.recapTotalLabel}>Total</Text>
            <Text style={styles.recapTotalPrice}>{formatPrice(totalPrice)}</Text>
          </View>
        </ScrollView>
      )}
    </Animatable.View>
  );

  // ═════════════════════════════════════════════════════════
  // ── RENDER ────────────────────────────────────────────
  // ═════════════════════════════════════════════════════════
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.surface} />

      {/* ── HEADER ───────────────────────────────────────── */}
      <Animatable.View animation="fadeInDown" duration={400} useNativeDriver>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={handleBack} activeOpacity={0.7}>
            <Feather name={step > 0 ? 'chevron-left' : 'x'} size={22} color={COLORS.text} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>{salonName}</Text>
          </View>
          <View style={{ width: 40 }} />
        </View>
      </Animatable.View>

      {/* ── STEPPER ──────────────────────────────────────── */}
      {!bookingSuccess && (
        <Animatable.View animation="fadeIn" delay={100} duration={300} useNativeDriver>
          <Stepper currentStep={step} />
        </Animatable.View>
      )}

      {/* ── CONTENT ──────────────────────────────────────── */}
      {loading ? (
        <View style={{ padding: 20, gap: 12 }}>
          {[1, 2, 3, 4, 5].map((i) => (
            <SkeletonBox key={i} width={SCREEN_WIDTH - 40} height={70} borderRadius={14} />
          ))}
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          {step === 0 && renderServices()}
          {step === 1 && renderStaff()}
          {step === 2 && renderTime()}
          {step === 3 && renderConfirm()}
        </View>
      )}

      {/* ── BOTTOM CTA ───────────────────────────────────── */}
      {!loading && !bookingSuccess && (
        <Animatable.View animation="fadeInUp" delay={300} duration={400} useNativeDriver>
          <View style={styles.bottomBar}>
            {step < 3 ? (
              <TouchableOpacity
                style={[styles.ctaBtn, !canProceed && styles.ctaBtnDisabled]}
                onPress={handleNext}
                activeOpacity={0.7}
                disabled={!canProceed}
              >
                <Text style={styles.ctaBtnText}>Continuer</Text>
                <Feather name="arrow-right" size={18} color={COLORS.white} />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.ctaBtn, styles.ctaBtnConfirm, submitting && styles.ctaBtnDisabled]}
                onPress={handleConfirm}
                activeOpacity={0.7}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator color={COLORS.white} size="small" />
                ) : (
                  <>
                    <Feather name="check" size={18} color={COLORS.white} />
                    <Text style={styles.ctaBtnText}>Confirmer — {formatPrice(totalPrice)}</Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </View>
        </Animatable.View>
      )}
    </View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── STYLES ──────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 56 : 44,
    paddingBottom: 12,
    paddingHorizontal: 20,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center', alignItems: 'center',
  },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },

  // Stepper
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    backgroundColor: COLORS.surface,
  },
  stepItem: { flexDirection: 'row', alignItems: 'center' },
  stepCircle: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center', alignItems: 'center',
  },
  stepCircleActive: { backgroundColor: COLORS.primary },
  stepCircleDone: { backgroundColor: COLORS.success },
  stepLabel: { fontSize: 11, color: COLORS.textSecondary, marginLeft: 4, fontWeight: '500' },
  stepLabelActive: { color: COLORS.primary, fontWeight: '700' },
  stepLabelDone: { color: COLORS.success },
  stepLine: {
    width: 20, height: 2,
    backgroundColor: COLORS.surfaceLight,
    marginHorizontal: 6,
    borderRadius: 1,
  },
  stepLineDone: { backgroundColor: COLORS.success },

  // Step Title
  stepTitle: { fontSize: 22, fontWeight: '700', color: COLORS.text, paddingHorizontal: 20, marginTop: 20 },
  stepSubtitle: { fontSize: 14, color: COLORS.textSecondary, paddingHorizontal: 20, marginTop: 4, marginBottom: 16 },

  // Empty
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40 },
  emptyText: { fontSize: 15, color: COLORS.textSecondary, marginTop: 12, fontWeight: '600' },
  emptySubtext: { fontSize: 13, color: COLORS.textMuted, marginTop: 4 },

  // ── Step 1: Services ────────────────────
  serviceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginBottom: 10,
    padding: 16,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: 'transparent',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 8,
    elevation: 2,
  },
  serviceCardSelected: { borderColor: COLORS.primary, backgroundColor: COLORS.surfaceElevated },
  serviceCheck: {
    width: 26, height: 26, borderRadius: 13,
    borderWidth: 2, borderColor: COLORS.surfaceLight,
    justifyContent: 'center', alignItems: 'center', marginRight: 14,
  },
  serviceCheckSelected: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  serviceInfo: { flex: 1 },
  serviceName: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  serviceNameSelected: { color: COLORS.primaryLight },
  serviceMeta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  serviceMetaText: { fontSize: 12, color: COLORS.textSecondary },
  servicePrice: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  servicePriceSelected: { color: COLORS.primary },

  totalBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 20,
    padding: 14,
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: 14,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
    position: 'absolute',
    bottom: 90,
    left: 0,
    right: 0,
  },
  totalLabel: { fontSize: 13, color: COLORS.primaryLight, fontWeight: '600' },
  totalDuration: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  totalPrice: { fontSize: 20, fontWeight: '800', color: COLORS.primary },

  // ── Step 2: Staff ───────────────────────
  serviceSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 16,
    marginBottom: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: 12,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary,
  },
  serviceSectionIcon: {
    width: 30, height: 30, borderRadius: 8,
    backgroundColor: COLORS.surface,
    justifyContent: 'center', alignItems: 'center',
    marginRight: 10,
  },
  serviceSectionTitle: { fontSize: 15, fontWeight: '700', color: COLORS.primaryLight },
  serviceSectionMeta: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  serviceSectionDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginHorizontal: 30,
    marginVertical: 16,
  },
  staffCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginBottom: 10,
    padding: 16,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: 'transparent',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 8,
    elevation: 2,
  },
  staffCardSelected: { borderColor: COLORS.primary, backgroundColor: COLORS.surfaceElevated },
  staffAvatar: {
    width: 50, height: 50, borderRadius: 25,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center', alignItems: 'center',
    marginRight: 14, overflow: 'hidden',
  },
  staffAvatarAuto: { backgroundColor: COLORS.surfaceElevated },
  staffAvatarImg: { width: 50, height: 50, borderRadius: 25 },
  staffInfo: { flex: 1 },
  staffName: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  staffNameSelected: { color: COLORS.primaryLight },
  staffRatingRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  staffRating: { fontSize: 12, fontWeight: '600', color: COLORS.secondary },
  staffSpec: { fontSize: 12, color: COLORS.textSecondary },
  staffRadio: {
    width: 22, height: 22, borderRadius: 11,
    borderWidth: 2, borderColor: COLORS.surfaceLight,
    justifyContent: 'center', alignItems: 'center',
  },
  staffRadioSelected: { borderColor: COLORS.primary },
  staffRadioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: COLORS.primary },

  // ── Step 3: Date & Time ─────────────────
  dateStrip: { marginTop: 4, maxHeight: 85 },
  dateChip: {
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: COLORS.card,
    borderWidth: 2,
    borderColor: 'transparent',
    minWidth: 65,
  },
  dateChipSelected: { borderColor: COLORS.primary, backgroundColor: COLORS.surfaceElevated },
  dateChipLabel: { fontSize: 11, color: COLORS.textSecondary, fontWeight: '500' },
  dateChipLabelActive: { color: COLORS.primaryLight, fontWeight: '700' },
  dateChipDay: { fontSize: 20, fontWeight: '700', color: COLORS.text, marginTop: 2 },
  dateChipDayActive: { color: COLORS.primary },

  slotSectionTitle: { fontSize: 15, fontWeight: '600', color: COLORS.text, marginBottom: 12 },
  slotsGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  slotChip: {
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: COLORS.card,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    margin: 4,
    minWidth: (SCREEN_WIDTH - 60) / 3 - 8,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.03, shadowRadius: 4,
    elevation: 1,
  },
  slotChipSelected: { borderColor: COLORS.primary, backgroundColor: COLORS.surfaceElevated },
  slotChipDisabled: { backgroundColor: COLORS.surfaceLight, opacity: 0.5 },
  slotText: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  slotTextSelected: { color: COLORS.primary },
  slotTextDisabled: { color: COLORS.textSecondary },
  slotEndTime: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
  slotEndTimeSelected: { color: COLORS.primaryLight },

  // ── Step 4: Recap ───────────────────────
  recapCard: {
    marginHorizontal: 20,
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 10,
    elevation: 3,
  },
  recapRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  recapIcon: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: COLORS.surfaceElevated,
    justifyContent: 'center', alignItems: 'center', marginRight: 14,
  },
  recapContent: { flex: 1 },
  recapLabel: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '500' },
  recapValue: { fontSize: 15, fontWeight: '600', color: COLORS.text, marginTop: 2 },
  recapDivider: { height: 1, backgroundColor: COLORS.surfaceLight, marginLeft: 50 },

  recapTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 16,
    padding: 18,
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: 14,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  recapTotalLabel: { fontSize: 16, fontWeight: '600', color: COLORS.primaryLight },
  recapTotalPrice: { fontSize: 24, fontWeight: '800', color: COLORS.primary },

  // ── Success ─────────────────────────────
  successContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 },
  successCircle: {
    width: 100, height: 100, borderRadius: 50,
    backgroundColor: COLORS.success,
    justifyContent: 'center', alignItems: 'center',
    shadowColor: COLORS.success, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 12,
    elevation: 6,
  },
  successTitle: { fontSize: 24, fontWeight: '800', color: COLORS.text, marginTop: 28, textAlign: 'center' },
  successSubtitle: { fontSize: 14, color: COLORS.textSecondary, marginTop: 8, textAlign: 'center' },
  successBtnPrimary: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    backgroundColor: COLORS.primary, paddingVertical: 16, borderRadius: 14,
  },
  successBtnPrimaryText: { fontSize: 16, fontWeight: '700', color: COLORS.white },
  successBtnSecondary: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    backgroundColor: COLORS.surfaceLight, paddingVertical: 16, borderRadius: 14,
  },
  successBtnSecondaryText: { fontSize: 16, fontWeight: '600', color: COLORS.text },

  // ── Bottom bar ──────────────────────────
  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
    paddingTop: 12,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  ctaBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 14,
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8,
    elevation: 4,
  },
  ctaBtnConfirm: { backgroundColor: COLORS.success },
  ctaBtnDisabled: { backgroundColor: COLORS.surfaceLight, shadowOpacity: 0, elevation: 0 },
  ctaBtnText: { fontSize: 16, fontWeight: '700', color: COLORS.white },
});

export default BookingScreen;
