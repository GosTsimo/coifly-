import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Switch,
  StyleSheet,
  StatusBar,
  Alert,
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image,
  Modal,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Animatable from 'react-native-animatable';
import { pickImage, takePhoto } from '../../services/imageUploadService';
import { uploadAvatar } from '../../services/profileService';
import { useAuthStore } from '../../store/authStore';
import {
  assignBarberRole,
  createBarberRecord,
  joinSalon,
  setBarberAvailability,
  setBarberProfile,
  searchSalons,
} from '../../services/barberOnboardingService';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ═══════════════════════════════════════════════════════════════
// ── PALETTE ─────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const COLORS = {
  // — Brand Core —
  primary: '#D4A84B',        // Or Marocain
  primaryLight: '#F0C96A',   // Or Clair
  primaryDark: '#B8903A',    // Or Marocain profond

  // — Fonds & Surfaces —
  background: '#000000',     // Surface 1 — Noir pur
  surface: '#1E1E1E',        // Surface 2
  surfaceLight: '#2A2A2A',   // Surface 3 (alias)
  surfaceElevated: '#2A2A2A',// Surface 3
  card: '#1E1E1E',           // Surface 2

  // — Textes —
  white: '#F5ECD7',          // Crème Sable
  text: '#ffffff',           // Crème Sable — texte principal
  textSecondary: '#9A8F88',  // Gris 2
  textMuted: '#6B6460',      // Gris Chaud
  textDisabled: '#4A4440',

  // — Statuts —
  success: '#2ECC71',        // Vert Actif
  successLight: 'rgba(46, 204, 113, 0.12)',
  error: '#C44B2B',          // Cuivre Rouille
  errorLight: 'rgba(196, 75, 43, 0.12)',
  warning: '#F0C96A',        // Or Clair
  info: '#1A6B6B',           // Vert Menthe

  // infoLight → teinte dorée (Or Marocain)
  infoLight: 'rgba(212, 168, 75, 0.12)',

  // — Accents —
  teal: '#1A6B6B',           // Vert Menthe
  copper: '#C44B2B',         // Cuivre Rouille
  black: '#0D0D0D',          // Noir Abyssal

  // — Bordures & Séparateurs —
  border: '#2A2A2A',         // Surface 3
  borderLight: '#333333',
  divider: '#2A2A2A',

  // — Utilitaires —
  transparent: 'rgba(0, 0, 0, 0)',
  overlay: 'rgba(13, 13, 13, 0.82)',
  shadow: 'rgba(0, 0, 0, 0.45)',
};

// ═══════════════════════════════════════════════════════════════
// ── CONSTANTES ──────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const STEPS = [
  { key: 'intro', label: 'Intro', icon: 'star' },
  { key: 'salon', label: 'Salon', icon: 'home' },
  { key: 'info', label: 'Infos', icon: 'user' },
  { key: 'availability', label: 'Dispo', icon: 'clock' },
  { key: 'confirm', label: 'Envoyer', icon: 'send' },
];

const SPECIALTIES = [
  { id: 1, name: 'Fade', icon: 'layers' },
  { id: 2, name: 'Dégradé', icon: 'trending-up' },
  { id: 3, name: 'Coupe classique', icon: 'scissors' },
  { id: 4, name: 'Barbe', icon: 'user' },
  { id: 5, name: 'Coloration', icon: 'droplet' },
  { id: 6, name: 'Tresse', icon: 'git-merge' },
];

const DAYS = [
  { key: 'monday', label: 'Lundi', short: 'Lun' },
  { key: 'tuesday', label: 'Mardi', short: 'Mar' },
  { key: 'wednesday', label: 'Mercredi', short: 'Mer' },
  { key: 'thursday', label: 'Jeudi', short: 'Jeu' },
  { key: 'friday', label: 'Vendredi', short: 'Ven' },
  { key: 'saturday', label: 'Samedi', short: 'Sam' },
  { key: 'sunday', label: 'Dimanche', short: 'Dim' },
];

const TIME_OPTIONS = [
  '08:00', '08:30', '09:00', '09:30', '10:00', '10:30',
  '11:00', '11:30', '12:00', '12:30', '13:00', '13:30',
  '14:00', '14:30', '15:00', '15:30', '16:00', '16:30',
  '17:00', '17:30', '18:00', '18:30', '19:00', '19:30',
  '20:00', '20:30', '21:00', '21:30', '22:00', '22:30', '23:00', '23:30',
];

// Données de test (réf seulement - les vraies données viennent de l'API)
const MOCK_SALONS = [
  { id: 1, name: 'Barber Luxe', city: 'Casablanca', address: 'Maarif, Rue Mohamed V', distance: '0.8 km', rating: 4.8, reviews_count: 120 },
  { id: 2, name: 'Fade Pro', city: 'Casablanca', address: 'Gauthier, Bd Zerktouni', distance: '1.5 km', rating: 4.6, reviews_count: 89 },
  { id: 3, name: 'Fresh Cut', city: 'Rabat', address: 'Agdal, Av. France', distance: '3.2 km', rating: 4.9, reviews_count: 203 },
];

// ═══════════════════════════════════════════════════════════════
// ── PROGRESS STEPPER ────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const ProgressStepper = ({ currentStep, totalSteps }) => {
  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(progressAnim, {
      toValue: currentStep,
      friction: 8,
      tension: 40,
      useNativeDriver: false,
    }).start();
  }, [currentStep]);

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, totalSteps - 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.stepperContainer}>
      <View style={styles.stepperRow}>
        {STEPS.map((step, index) => {
          const isActive = index <= currentStep;
          const isCurrent = index === currentStep;
          return (
            <View key={step.key} style={styles.stepItem}>
              <Animatable.View
                animation={isCurrent ? 'pulse' : undefined}
                iterationCount="infinite"
                duration={2000}
              >
                <View
                  style={[
                    styles.stepCircle,
                    isActive && styles.stepCircleActive,
                    isCurrent && styles.stepCircleCurrent,
                  ]}
                >
                  {index < currentStep ? (
                    <Feather name="check" size={14} color={COLORS.white} />
                  ) : (
                    <Feather
                      name={step.icon}
                      size={14}
                      color={isActive ? COLORS.white : COLORS.textMuted}
                    />
                  )}
                </View>
              </Animatable.View>
              <Text style={[styles.stepLabel, isActive && styles.stepLabelActive]}>
                {step.label}
              </Text>
            </View>
          );
        })}
      </View>
      <View style={styles.progressBarBg}>
        <Animated.View style={[styles.progressBarFill, { width: progressWidth }]} />
      </View>
    </View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── SALON CARD ──────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const SalonCard = ({ salon, isSelected, onSelect, delay }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePress = () => {
    console.log('[BarberOnboarding] 🏢 Salon sélectionné:', salon.name, '(ID:' + salon.id + ')');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.97, duration: 80, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, friction: 4, useNativeDriver: true }),
    ]).start();
    onSelect(salon);
  };

  return (
    <Animatable.View animation="fadeInUp" delay={delay} duration={400} useNativeDriver>
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <TouchableOpacity
          style={[styles.salonCard, isSelected && styles.salonCardSelected]}
          onPress={handlePress}
          activeOpacity={0.8}
        >
          {/* Icon */}
          <View style={[styles.salonIconWrap, isSelected && styles.salonIconWrapSelected]}>
            <Feather name="scissors" size={22} color={isSelected ? COLORS.white : COLORS.primary} />
          </View>

          {/* Info */}
          <View style={styles.salonInfo}>
            <Text style={[styles.salonName, isSelected && styles.salonNameSelected]}>{salon.name}</Text>
            {salon.city ? (
              <View style={styles.salonMeta}>
                <Feather name="map-pin" size={12} color={COLORS.textMuted} />
                <Text style={styles.salonAddress}>
                  {salon.address ? `${salon.address}, ${salon.city}` : salon.city}
                </Text>
              </View>
            ) : salon.address ? (
              <View style={styles.salonMeta}>
                <Feather name="map-pin" size={12} color={COLORS.textMuted} />
                <Text style={styles.salonAddress}>{salon.address}</Text>
              </View>
            ) : null}
            <View style={styles.salonMeta}>
              {salon.distance ? (
                <>
                  <Feather name="navigation" size={12} color={COLORS.textMuted} />
                  <Text style={styles.salonDistance}>{salon.distance}</Text>
                  <Text style={styles.salonDot}>•</Text>
                </>
              ) : null}
              <Feather name="star" size={12} color={COLORS.warning} />
              <Text style={styles.salonRating}>
                {salon.rating != null ? (salon.rating > 0 ? salon.rating : 'Nouveau') : '—'}
              </Text>
            </View>
          </View>

          {/* Check */}
          <View style={[styles.salonCheck, isSelected && styles.salonCheckSelected]}>
            {isSelected && <Feather name="check" size={16} color={COLORS.white} />}
          </View>
        </TouchableOpacity>
      </Animated.View>
    </Animatable.View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── SKELETON ────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const SkeletonSalonCard = ({ delay }) => (
  <Animatable.View animation="fadeIn" delay={delay} duration={400}>
    <View style={styles.skeletonCard}>
      <View style={styles.skeletonIcon} />
      <View style={styles.skeletonBody}>
        <View style={[styles.skeletonLine, { width: '60%' }]} />
        <View style={[styles.skeletonLine, { width: '80%', height: 10 }]} />
        <View style={[styles.skeletonLine, { width: '40%', height: 10 }]} />
      </View>
    </View>
  </Animatable.View>
);

// ═══════════════════════════════════════════════════════════════
// ── SPECIALTY CHIP ──────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const SpecialtyChip = ({ item, isSelected, onPress, delay }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.95, duration: 60, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, friction: 4, useNativeDriver: true }),
    ]).start();
    onPress(item.id);
  };

  return (
    <Animatable.View animation="fadeInUp" delay={delay} duration={300} useNativeDriver>
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <TouchableOpacity
          style={[styles.specialtyChip, isSelected && styles.specialtyChipSelected]}
          onPress={handlePress}
          activeOpacity={0.7}
        >
          <Feather name={item.icon} size={16} color={isSelected ? COLORS.white : COLORS.primary} />
          <Text style={[styles.specialtyChipText, isSelected && styles.specialtyChipTextSelected]}>
            {item.name}
          </Text>
          {isSelected && (
            <View style={styles.specialtyCheck}>
              <Feather name="check" size={12} color={COLORS.white} />
            </View>
          )}
        </TouchableOpacity>
      </Animated.View>
    </Animatable.View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── TIME PICKER ─────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const TimePicker = ({ value, onSelect }) => {
  const [showPickerModal, setShowPickerModal] = useState(false);

  return (
    <View>
      <TouchableOpacity
        style={styles.timeButton}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          setShowPickerModal(true);
        }}
      >
        <Text style={styles.timeButtonText}>{value}</Text>
        <Feather name="clock" size={14} color={COLORS.textMuted} />
      </TouchableOpacity>

      <Modal
        visible={showPickerModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowPickerModal(false)}
      >
        <View style={styles.timeModalOverlay}>
          <View style={styles.timeModalCard}>
            <View style={styles.timeModalHeader}>
              <Text style={styles.timeModalTitle}>Choisir une heure</Text>
              <TouchableOpacity
                style={styles.timeModalCloseBtn}
                onPress={() => setShowPickerModal(false)}
                activeOpacity={0.7}
              >
                <Feather name="x" size={16} color={COLORS.textMuted} />
              </TouchableOpacity>
            </View>

            <Text style={styles.timeModalSubtitle}>Créneaux de 30 minutes</Text>

            <ScrollView style={styles.timeModalList} showsVerticalScrollIndicator={false}>
              {TIME_OPTIONS.map((time) => (
                <TouchableOpacity
                  key={time}
                  style={[styles.timeOption, time === value && styles.timeOptionActive]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    onSelect(time);
                    setShowPickerModal(false);
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.timeOptionText, time === value && styles.timeOptionTextActive]}>
                    {time}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── DAY ROW ─────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const DayRow = ({ day, schedule, onToggle, onChangeOpen, onChangeClose, delay }) => (
  <Animatable.View animation="fadeInUp" delay={delay} duration={400} useNativeDriver>
    <View style={[styles.dayRow, !schedule.open && styles.dayRowClosed]}>
      <View style={styles.dayLeft}>
        <Switch
          value={schedule.open}
          onValueChange={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onToggle(day.key);
          }}
          trackColor={{ false: COLORS.border, true: `${COLORS.primary}60` }}
          thumbColor={schedule.open ? COLORS.primary : '#CCC'}
          ios_backgroundColor={COLORS.border}
          style={{ transform: [{ scale: 0.85 }] }}
        />
        <Text style={[styles.dayLabel, !schedule.open && styles.dayLabelClosed]}>
          {day.label}
        </Text>
      </View>

      {schedule.open ? (
        <View style={styles.dayTimes}>
          <TimePicker value={schedule.from} onSelect={(t) => onChangeOpen(day.key, t)} />
          <Text style={styles.dayTimeSep}>→</Text>
          <TimePicker value={schedule.to} onSelect={(t) => onChangeClose(day.key, t)} />
        </View>
      ) : (
        <Text style={styles.dayClosedText}>OFF</Text>
      )}
    </View>
  </Animatable.View>
);

// ═══════════════════════════════════════════════════════════════
// ── REVIEW ROW ──────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const ReviewRow = ({ icon, label, value, delay }) => (
  <Animatable.View animation="fadeInUp" delay={delay} duration={400} useNativeDriver>
    <View style={styles.reviewRow}>
      <View style={styles.reviewIconWrap}>
        <Feather name={icon} size={16} color={COLORS.primary} />
      </View>
      <View style={styles.reviewContent}>
        <Text style={styles.reviewLabel}>{label}</Text>
        <Text style={styles.reviewValue}>{value}</Text>
      </View>
    </View>
  </Animatable.View>
);

// ═══════════════════════════════════════════════════════════════
// ── SUCCESS OVERLAY ─────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const SuccessOverlay = ({ salonName, onDone }) => (
  <Animatable.View animation="fadeIn" duration={400} style={styles.successOverlay}>
    <Animatable.View animation="bounceIn" delay={200} duration={800}>
      <View style={styles.successCircle}>
        <Feather name="send" size={44} color={COLORS.white} />
      </View>
    </Animatable.View>
    <Animatable.Text animation="fadeInUp" delay={600} style={styles.successTitle}>
      Demande envoyée !
    </Animatable.Text>
    <Animatable.Text animation="fadeInUp" delay={800} style={styles.successSubtitle}>
      Votre candidature a été envoyée à{'\n'}
      <Text style={{ fontWeight: '700', color: COLORS.primaryDark }}>{salonName}</Text>
      {'\n\n'}Le salon vous répondra bientôt.
    </Animatable.Text>
    <Animatable.View animation="fadeInUp" delay={1000}>
      <TouchableOpacity style={styles.successButton} onPress={onDone}>
        <Feather name="home" size={18} color={COLORS.white} />
        <Text style={styles.successButtonText}>Retour accueil</Text>
      </TouchableOpacity>
    </Animatable.View>
  </Animatable.View>
);

// ═══════════════════════════════════════════════════════════════
// ── ÉCRAN PRINCIPAL ─────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const BarberOnboardingScreen = ({ navigation }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const scrollRef = useRef(null);
  const user = useAuthStore((state) => state.user);

  // ── Step 2: Salon ───────────────────────────────────────
  const [salons, setSalons] = useState([]);
  const [selectedSalon, setSelectedSalon] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingSalons, setLoadingSalons] = useState(true);
  const [initialLoadDone, setInitialLoadDone] = useState(false);

  // ── Step 3: Info barber ─────────────────────────────────
  const [selectedSpecialties, setSelectedSpecialties] = useState([]);
  const [experience, setExperience] = useState('');
  const [description, setDescription] = useState('');
  const [barberPhoto, setBarberPhoto] = useState(null);

  // ── Step 4: Disponibilités ──────────────────────────────
  const [schedule, setSchedule] = useState(
    DAYS.reduce((acc, day) => {
      acc[day.key] = {
        open: day.key !== 'sunday',
        from: '09:00',
        to: '18:00',
      };
      return acc;
    }, {})
  );

  // ── Charger les salons au démarrage ────────────────────
  useEffect(() => {
    const loadInitialSalons = async () => {
      setLoadingSalons(true);
      console.log('\n🚀 [BarberOnboarding] Chargement initial des salons...');
      try {
        // Charger tous les salons avec une requête vide
        const result = await searchSalons('');
        console.log('[BarberOnboarding] API returned:', {
          success: result.success,
          dataType: typeof result.data,
          isArray: Array.isArray(result.data),
          length: result.data?.length,
          firstItem: result.data?.[0],
        });
        
        if (result.success && result.data && result.data.length > 0) {
          console.log('✅ [BarberOnboarding] Salons chargés avec succès:', result.data.length, 'salons');
          console.log('[BarberOnboarding] Salons data:', result.data);
          setSalons(result.data);
        } else {
          console.warn('[BarberOnboarding] ⚠️ Aucun salon retourné par l\'API');
          console.warn('[BarberOnboarding] Result:', result);
          setSalons([]);
        }
      } catch (error) {
        console.error('[BarberOnboarding] ❌ Erreur chargement salons:', error);
        setSalons([]);
      } finally {
        setLoadingSalons(false);
        setInitialLoadDone(true);
      }
    };

    if (!initialLoadDone) {
      loadInitialSalons();
    }
  }, [initialLoadDone]);

  // ── Helpers ─────────────────────────────────────────────
  const filteredSalons = salons.filter((s) =>
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.city.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Log salons changes
  useEffect(() => {
    console.log('[BarberOnboarding] 📊 Salons state updated:', {
      totalSalons: salons.length,
      searchQuery,
      filteredCount: filteredSalons.length,
      salons: salons,
      filtered: filteredSalons,
    });
  }, [salons, searchQuery, filteredSalons]);

  // Log when entering salon selection step
  useEffect(() => {
    if (currentStep === 1) {
      console.log('\n🏢 [BarberOnboarding] Entrée STEP 2 - Sélection salon');
      console.log('Salons disponibles:', {
        totalCount: salons.length,
        loadingState: loadingSalons,
        data: salons,
      });
    }
  }, [currentStep, salons, loadingSalons]);

  const specialtyNames = selectedSpecialties
    .map((id) => SPECIALTIES.find((s) => s.id === id)?.name)
    .filter(Boolean);

  const canContinue = () => {
    switch (currentStep) {
      case 0: return true; // intro
      case 1: return selectedSalon !== null;
      case 2: return selectedSpecialties.length >= 1 && experience.trim().length >= 1;
      case 3: return Object.values(schedule).some((d) => d.open);
      case 4: return true;
      default: return false;
    }
  };

  // ── Navigation ──────────────────────────────────────────
  const goNext = () => {
    if (!canContinue()) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      let msg = '';
      switch (currentStep) {
        case 1: msg = 'Veuillez sélectionner un salon.'; break;
        case 2: msg = 'Veuillez choisir au moins une spécialité et votre expérience.'; break;
        case 3: msg = 'Veuillez activer au moins un jour.'; break;
      }
      if (msg) Alert.alert('Champs requis', msg);
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (currentStep < STEPS.length - 1) {
      setCurrentStep((s) => s + 1);
      scrollRef.current?.scrollTo({ y: 0, animated: true });
    }
  };

  const goBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (currentStep > 0) {
      setCurrentStep((s) => s - 1);
      scrollRef.current?.scrollTo({ y: 0, animated: true });
    } else {
      navigation.goBack();
    }
  };

  // ── Salon search ────────────────────────────────────────
  const handleSearchSalons = useCallback(async (query) => {
    setSearchQuery(query);
    if (query.length === 0) {
      // Réinitialiser à tous les salons
      console.log('[BarberOnboarding] 🔄 Réinitialisation recherche');
      setLoadingSalons(false);
      return;
    }
    if (query.length < 2) {
      console.log('[BarberOnboarding] ⏳ Attente 2 caractères minimum (actuellement:', query.length + ')');
      return;
    }
    console.log('[BarberOnboarding] 🔍 Recherche salons:', query);
    setLoadingSalons(true);
    try {
      const result = await searchSalons(query);
      console.log('[BarberOnboarding] Search result:', {
        success: result.success,
        dataLength: result.data?.length,
        data: result.data,
      });
      if (result.success && result.data && result.data.length > 0) {
        console.log('✅ [BarberOnboarding] Résultats search:', result.data.length, 'salons trouvés');
        console.log('[BarberOnboarding] Salons:', result.data);
        setSalons(result.data);
      } else {
        console.warn('[BarberOnboarding] ⚠️ Aucun salon trouvé pour "' + query + '"');
        console.warn('[BarberOnboarding] Result:', result);
        setSalons([]);
      }
    } catch (error) {
      console.error('[BarberOnboarding] ❌ Erreur recherche salons:', error);
      setSalons([]);
    } finally {
      setLoadingSalons(false);
    }
  }, []);

  // ── Specialty toggle ────────────────────────────────────
  const toggleSpecialty = (id) => {
    setSelectedSpecialties((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  const handlePickBarberPhoto = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert('Photo de profil', 'Choisissez la source', [
      {
        text: 'Galerie',
        onPress: async () => {
          const image = await pickImage({ aspect: [1, 1], quality: 0.8 });
          if (image) setBarberPhoto(image);
        },
      },
      {
        text: 'Caméra',
        onPress: async () => {
          const image = await takePhoto({ aspect: [1, 1], quality: 0.8 });
          if (image) setBarberPhoto(image);
        },
      },
      { text: 'Annuler', style: 'cancel' },
    ]);
  };

  // ── Schedule handlers ───────────────────────────────────
  const toggleDay = (key) => {
    setSchedule((prev) => ({
      ...prev,
      [key]: { ...prev[key], open: !prev[key].open },
    }));
  };
  const changeOpen = (key, time) => {
    setSchedule((prev) => ({
      ...prev,
      [key]: { ...prev[key], from: time },
    }));
  };
  const changeClose = (key, time) => {
    setSchedule((prev) => ({
      ...prev,
      [key]: { ...prev[key], to: time },
    }));
  };

  // ── Submit application ──────────────────────────────────
  const handleSend = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    setSending(true);

    try {
      const userId = user?.id;
      if (!userId) throw new Error('Utilisateur non identifié');
      let effectiveBarberId = null;

      // 1️⃣ Assigner le rôle barber
      console.log('[BarberOnboarding] Étape 1: Assignation du rôle barber...');
      const roleRes = await assignBarberRole(userId);
      if (!roleRes.success) {
        // Vérifier si l'utilisateur a déjà le rôle barber
        const alreadyHasRole = roleRes.message?.toLowerCase().includes('déjà le rôle') || 
                               roleRes.message?.toLowerCase().includes('already has');
        if (alreadyHasRole) {
          console.warn('[BarberOnboarding] ⚠️ Utilisateur a déjà le rôle barber, on continue...');
          console.log('[BarberOnboarding] ✅ Rôle barber: OK (utilisateur had it already)');
        } else {
          throw new Error(roleRes.message || 'Impossible d\'assigner le rôle barber');
        }
      } else {
        console.log('[BarberOnboarding] ✅ Rôle barber assigné avec succès');
      }

      // 1.5️⃣ Créer l'enregistrement barber dans la DB
      console.log('[BarberOnboarding] Étape 1.5: Création du profil barber...');
      const createRes = await createBarberRecord(userId, selectedSalon.id, description, 15);
      if (!createRes.success) {
        // Vérifier si le profil existe déjà
        const alreadyExists = createRes.message?.toLowerCase().includes('existe déjà') ||
                             createRes.message?.toLowerCase().includes('already exists');
        if (alreadyExists) {
          console.warn('[BarberOnboarding] ⚠️ Profil barber existe déjà, on continue...');
          console.log('[BarberOnboarding] ✅ Profil barber: OK (existe déjà)');
        } else {
          throw new Error(createRes.message || 'Impossible de créer le profil barber');
        }
      } else {
        effectiveBarberId = createRes.data?.barber_id || createRes.data?.id || createRes.data?.barberId || null;
        console.log('[BarberOnboarding] ✅ Profil barber créé avec succès');
        console.log('[BarberOnboarding] Barber ID résolu:', effectiveBarberId);
      }

      const barberApiId = effectiveBarberId || userId;

      // 2️⃣ Rejoindre le salon
      console.log('[BarberOnboarding] Étape 2: Candidature au salon...');
      const joinRes = await joinSalon(barberApiId, selectedSalon.id);
      if (!joinRes.success) {
        // Vérifier si l'utilisateur est déjà assigné à ce salon
        const alreadyAssigned = joinRes.message?.toLowerCase().includes('déjà assigné') || 
                               joinRes.message?.toLowerCase().includes('already assigned');
        if (alreadyAssigned) {
          console.warn('[BarberOnboarding] ⚠️ Utilisateur déjà assigné au salon, on continue...');
          console.log('[BarberOnboarding] ✅ Candidature salon: OK (déjà assigné)');
        } else {
          throw new Error(joinRes.message || 'Impossible de rejoindre le salon');
        }
      } else {
        console.log('[BarberOnboarding] ✅ Candidature au salon envoyée');
      }

      // 3️⃣ Mettre à jour le profil (spécialités, expérience, description)
      console.log('[BarberOnboarding] Étape 3: Mise à jour du profil...');
      const profileRes = await setBarberProfile(barberApiId, {
        specialties: specialtyNames,
        experience: experience,
        description: description,
      });
      if (!profileRes.success) {
        console.warn('[BarberOnboarding] ⚠️ Profil non mis à jour:', profileRes.message);
        // Ne pas bloquer si le profil barber n'existe pas encore
        const barberNotExists = profileRes.message?.toLowerCase().includes('n\'existe pas') ||
                               profileRes.message?.toLowerCase().includes('does not exist');
        if (barberNotExists) {
          console.warn('[BarberOnboarding] Le profil barber sera créé ultérieurement par le backend');
        }
      } else {
        console.log('[BarberOnboarding] ✅ Profil mis à jour');
      }

      // 3.5️⃣ Uploader la photo de profil si elle a été choisie
      if (barberPhoto?.uri) {
        console.log('[BarberOnboarding] Étape 3.5: Upload de la photo de profil...');
        try {
          await uploadAvatar(barberPhoto.uri);
          console.log('[BarberOnboarding] ✅ Photo de profil uploadée');
        } catch (avatarError) {
          console.warn('[BarberOnboarding] ⚠️ Upload avatar ignoré:', avatarError?.response?.data?.message || avatarError?.message);
        }
      }

      // 4️⃣ Définir les disponibilités
      console.log('[BarberOnboarding] Étape 4: Disponibilités...');
      const availRes = await setBarberAvailability(barberApiId, schedule);
      if (!availRes.success) {
        console.warn('[BarberOnboarding] ⚠️ Disponibilités non définies:', availRes.message);
        // Ne pas bloquer si le profil barber n'existe pas encore
        const barberNotExists = availRes.message?.toLowerCase().includes('n\'existe pas') ||
                               availRes.message?.toLowerCase().includes('does not exist');
        if (barberNotExists) {
          console.warn('[BarberOnboarding] Les disponibilités seront définies ultérieurement');
        } else {
          // Si c'est une autre erreur, on la lance
          throw new Error(availRes.message || 'Impossible de définir les disponibilités');
        }
      } else {
        console.log('[BarberOnboarding] ✅ Disponibilités définies');
      }

      console.log('[BarberOnboarding] Demande envoyée avec succès !');
      setSending(false);
      setSent(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      console.error('[BarberOnboarding] Erreur:', error.message);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert(
        'Erreur',
        error.message || 'Une erreur est survenue. Réessayez.',
        [
          { text: 'Réessayer', onPress: () => setSending(false) },
          { text: 'Annuler', onPress: () => setSending(false), style: 'cancel' },
        ]
      );
    }
  };

  const handleDone = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    navigation.navigate('Home');
  };

  // ── Success state ───────────────────────────────────────
  if (sent) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />
        <SuccessOverlay salonName={selectedSalon?.name || 'le salon'} onDone={handleDone} />
      </View>
    );
  }

  // ═══════════════════════════════════════════════════════════
  // ── RENDER ────────────────────────────────────────────────
  // ═══════════════════════════════════════════════════════════
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />

      {/* ── HEADER ──────────────────────────────────────── */}
      {currentStep > 0 && (
        <Animatable.View animation="fadeInDown" duration={400} useNativeDriver>
          <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={goBack}>
              <Feather name="arrow-left" size={22} color={COLORS.text} />
            </TouchableOpacity>
            <View style={styles.headerCenter}>
              <Text style={styles.headerTitle}>Devenir coiffeur</Text>
              <Text style={styles.headerSubtitle}>
                Étape {currentStep + 1} sur {STEPS.length}
              </Text>
            </View>
            <View style={{ width: 40 }} />
          </View>
        </Animatable.View>
      )}

      {/* ── STEPPER ─────────────────────────────────────── */}
      {currentStep > 0 && (
        <ProgressStepper currentStep={currentStep} totalSteps={STEPS.length} />
      )}

      {/* ── BODY ────────────────────────────────────────── */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          ref={scrollRef}
          style={styles.body}
          contentContainerStyle={styles.bodyContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >

          {/* ════════ STEP 1: INTRO ════════ */}
          {currentStep === 0 && (
            <Animatable.View animation="fadeIn" duration={500} style={styles.introContainer}>
              {/* Close button top-right */}
              <TouchableOpacity style={styles.introCloseBtn} onPress={() => navigation.goBack()}>
                <Feather name="x" size={24} color={COLORS.textMuted} />
              </TouchableOpacity>

              {/* Illustration */}
              <Animatable.View animation="bounceIn" delay={200} duration={800}>
                <View style={styles.introIllustration}>
                  <View style={styles.introCircleBig}>
                    <View style={styles.introCircleMed}>
                      <Feather name="scissors" size={48} color={COLORS.white} />
                    </View>
                  </View>
                </View>
              </Animatable.View>

              <Animatable.Text animation="fadeInUp" delay={400} style={styles.introTitle}>
                Devenir coiffeur
              </Animatable.Text>
              <Animatable.Text animation="fadeInUp" delay={600} style={styles.introSubtitle}>
                Rejoignez un salon et commencez{'\n'}à recevoir des clients dès aujourd'hui
              </Animatable.Text>

              {/* Features list */}
              <Animatable.View animation="fadeInUp" delay={800} style={styles.introFeatures}>
                {[
                  { icon: 'home', text: 'Choisissez votre salon' },
                  { icon: 'user', text: 'Renseignez votre profil' },
                  { icon: 'clock', text: 'Définissez vos disponibilités' },
                  { icon: 'send', text: 'Envoyez votre candidature' },
                ].map((feat, i) => (
                  <Animatable.View key={i} animation="fadeInLeft" delay={900 + i * 100} duration={400}>
                    <View style={styles.introFeatureRow}>
                      <View style={styles.introFeatureIcon}>
                        <Feather name={feat.icon} size={16} color={COLORS.primary} />
                      </View>
                      <Text style={styles.introFeatureText}>{feat.text}</Text>
                    </View>
                  </Animatable.View>
                ))}
              </Animatable.View>

              {/* CTA */}
              <Animatable.View animation="fadeInUp" delay={1200} style={styles.introCTA}>
                <TouchableOpacity
                  style={styles.introButton}
                  onPress={goNext}
                  activeOpacity={0.8}
                >
                  <Text style={styles.introButtonText}>Commencer</Text>
                  <Feather name="arrow-right" size={20} color={COLORS.white} />
                </TouchableOpacity>
                <Text style={styles.introNote}>Inscription en moins d'une minute</Text>
              </Animatable.View>
            </Animatable.View>
          )}

          {/* ════════ STEP 2: CHOISIR SALON ════════ */}
          {currentStep === 1 && (
            <Animatable.View animation="fadeIn" duration={400}>
              <View style={styles.stepHeader}>
                <View style={styles.stepIconCircle}>
                  <Feather name="home" size={24} color={COLORS.primary} />
                </View>
                <Text style={styles.stepTitle}>Choisir un salon</Text>
                <Text style={styles.stepSubtitle}>
                  Sélectionnez le salon où vous souhaitez travailler.
                </Text>
              </View>

              {/* Search */}
              <Animatable.View animation="fadeInUp" delay={100} duration={400} useNativeDriver>
                <View style={styles.searchBar}>
                  <Feather name="search" size={18} color={COLORS.textMuted} />
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Rechercher salon..."
                    placeholderTextColor={COLORS.border}
                    value={searchQuery}
                    onChangeText={handleSearchSalons}
                  />
                  {searchQuery.length > 0 && (
                    <TouchableOpacity onPress={() => { setSearchQuery(''); setLoadingSalons(false); }}>
                      <Feather name="x" size={18} color={COLORS.textMuted} />
                    </TouchableOpacity>
                  )}
                </View>
              </Animatable.View>

              {/* Salon list */}
              {loadingSalons ? (
                <View style={{ gap: 12 }}>
                  {console.log('[BarberOnboarding] 🔄 Affichage: SKELETON LOADERS (loadingSalons=true)')}
                  <SkeletonSalonCard delay={0} />
                  <SkeletonSalonCard delay={100} />
                  <SkeletonSalonCard delay={200} />
                </View>
              ) : filteredSalons.length > 0 ? (
                <View style={{ gap: 12 }}>
                  {console.log('[BarberOnboarding] ✅ Affichage:', filteredSalons.length, 'salons filtrés')}
                  {filteredSalons.map((salon, index) => (
                    <SalonCard
                      key={salon.id}
                      salon={salon}
                      isSelected={selectedSalon?.id === salon.id}
                      onSelect={setSelectedSalon}
                      delay={index * 80}
                    />
                  ))}
                </View>
              ) : (
                <Animatable.View animation="fadeIn" duration={400}>
                  {console.log('[BarberOnboarding] 😞 Affichage: EMPTY STATE - Aucun salon trouvé (filteredSalons.length=0)', {
                    salonsLength: salons.length,
                    searchQuery,
                    loadingSalons,
                  })}
                  <View style={styles.emptyState}>
                    <Feather name="search" size={40} color={COLORS.border} />
                    <Text style={styles.emptyStateTitle}>Aucun salon trouvé</Text>
                    <Text style={styles.emptyStateText}>
                      Essayez un autre terme de recherche.
                    </Text>
                  </View>
                </Animatable.View>
              )}
            </Animatable.View>
          )}

          {/* ════════ STEP 3: INFOS BARBER ════════ */}
          {currentStep === 2 && (
            <Animatable.View animation="fadeIn" duration={400}>
              <View style={styles.stepHeader}>
                <View style={styles.stepIconCircle}>
                  <Feather name="user" size={24} color={COLORS.primary} />
                </View>
                <Text style={styles.stepTitle}>Vos informations</Text>
                <Text style={styles.stepSubtitle}>
                  Quelques infos rapides pour compléter votre candidature.
                </Text>
              </View>

              {/* Specialties */}
              <Animatable.View animation="fadeInUp" delay={100} duration={400} useNativeDriver>
                <Text style={styles.fieldLabel}>Spécialité(s) *</Text>
                <View style={styles.specialtiesGrid}>
                  {SPECIALTIES.map((sp, i) => (
                    <SpecialtyChip
                      key={sp.id}
                      item={sp}
                      isSelected={selectedSpecialties.includes(sp.id)}
                      onPress={toggleSpecialty}
                      delay={i * 50}
                    />
                  ))}
                </View>
              </Animatable.View>

              {/* Experience */}
              <Animatable.View animation="fadeInUp" delay={200} duration={400} useNativeDriver>
                <Text style={styles.fieldLabel}>Années d'expérience *</Text>
                <View style={styles.inputWrapper}>
                  <Feather name="award" size={18} color={COLORS.primary} style={styles.inputIcon} />
                  <TextInput
                    style={styles.textInput}
                    placeholder="Ex: 3"
                    placeholderTextColor={COLORS.border}
                    value={experience}
                    onChangeText={setExperience}
                    keyboardType="numeric"
                    maxLength={2}
                  />
                  <Text style={styles.inputSuffix}>ans</Text>
                </View>
              </Animatable.View>

              {/* Description */}
              <Animatable.View animation="fadeInUp" delay={300} duration={400} useNativeDriver>
                <Text style={styles.fieldLabel}>Description courte (optionnel)</Text>
                <View style={[styles.inputWrapper, { height: 80, alignItems: 'flex-start' }]}>
                  <Feather name="edit-3" size={18} color={COLORS.primary} style={[styles.inputIcon, { marginTop: 14 }]} />
                  <TextInput
                    style={[styles.textInput, { height: 70, textAlignVertical: 'top' }]}
                    placeholder="Ex: Barber spécialisé dégradé moderne"
                    placeholderTextColor={COLORS.border}
                    value={description}
                    onChangeText={setDescription}
                    maxLength={120}
                    multiline
                  />
                </View>
                <Text style={styles.charCount}>{description.length}/120</Text>
              </Animatable.View>

              {/* Photo (optional) */}
              <Animatable.View animation="fadeInUp" delay={400} duration={400} useNativeDriver>
                <TouchableOpacity
                  style={[styles.photoUpload, barberPhoto && styles.photoUploadFilled]}
                  onPress={handlePickBarberPhoto}
                  activeOpacity={0.8}
                >
                  {barberPhoto ? (
                    <View style={styles.photoPreviewContainer}>
                      <Image
                        source={{ uri: barberPhoto.uri }}
                        style={styles.photoPreviewImage}
                        resizeMode="cover"
                      />
                      <View style={styles.photoOverlay} />
                      <View style={styles.photoEditBadge}>
                        <Feather name="edit-2" size={14} color={COLORS.white} />
                      </View>
                      <View style={styles.photoLabelRow}>
                        <Feather name="check-circle" size={14} color={COLORS.success} />
                        <Text style={styles.photoLabelText}>Photo ajoutée</Text>
                      </View>
                    </View>
                  ) : (
                    <>
                      <View style={styles.photoIconCircle}>
                        <Feather name="camera" size={24} color={COLORS.primary} />
                      </View>
                      <Text style={styles.photoUploadTitle}>Ajouter votre photo</Text>
                      <Text style={styles.photoUploadText}>Galerie ou caméra · JPG, PNG · 5 MB max</Text>
                    </>
                  )}
                </TouchableOpacity>
              </Animatable.View>
            </Animatable.View>
          )}

          {/* ════════ STEP 4: DISPONIBILITÉS ════════ */}
          {currentStep === 3 && (
            <Animatable.View animation="fadeIn" duration={400}>
              <View style={styles.stepHeader}>
                <View style={styles.stepIconCircle}>
                  <Feather name="clock" size={24} color={COLORS.primary} />
                </View>
                <Text style={styles.stepTitle}>Vos disponibilités</Text>
                <Text style={styles.stepSubtitle}>
                  Sélectionnez vos jours et heures de travail.
                </Text>
              </View>

              <View style={styles.scheduleCard}>
                {DAYS.map((day, index) => (
                  <React.Fragment key={day.key}>
                    <DayRow
                      day={day}
                      schedule={schedule[day.key]}
                      onToggle={toggleDay}
                      onChangeOpen={changeOpen}
                      onChangeClose={changeClose}
                      delay={index * 50}
                    />
                    {index < DAYS.length - 1 && <View style={styles.scheduleDivider} />}
                  </React.Fragment>
                ))}
              </View>
            </Animatable.View>
          )}

          {/* ════════ STEP 5: CONFIRMATION ════════ */}
          {currentStep === 4 && (
            <Animatable.View animation="fadeIn" duration={400}>
              <View style={styles.stepHeader}>
                <View style={[styles.stepIconCircle, { backgroundColor: COLORS.successLight }]}>
                  <Feather name="send" size={24} color={COLORS.success} />
                </View>
                <Text style={styles.stepTitle}>Confirmer votre candidature</Text>
                <Text style={styles.stepSubtitle}>
                  Vérifiez les infos avant d'envoyer.
                </Text>
              </View>

              {/* Salon */}
              <Animatable.View animation="fadeInUp" delay={100} duration={400} useNativeDriver>
                <View style={styles.reviewCard}>
                  <View style={styles.reviewCardHeader}>
                    <Feather name="home" size={16} color={COLORS.primary} />
                    <Text style={styles.reviewCardTitle}>Salon</Text>
                  </View>
                  <ReviewRow icon="home" label="Nom" value={selectedSalon?.name || '—'} delay={120} />
                  <ReviewRow icon="map-pin" label="Ville" value={selectedSalon?.city || '—'} delay={150} />
                </View>
              </Animatable.View>

              {/* Profil */}
              <Animatable.View animation="fadeInUp" delay={200} duration={400} useNativeDriver>
                <View style={styles.reviewCard}>
                  <View style={styles.reviewCardHeader}>
                    <Feather name="user" size={16} color={COLORS.primary} />
                    <Text style={styles.reviewCardTitle}>Profil</Text>
                  </View>
                  <ReviewRow icon="user" label="Nom" value={user?.name || '—'} delay={220} />
                  <ReviewRow
                    icon="scissors"
                    label="Spécialités"
                    value={specialtyNames.join(', ') || '—'}
                    delay={250}
                  />
                  <ReviewRow icon="award" label="Expérience" value={`${experience} ans`} delay={280} />
                  <ReviewRow icon="camera" label="Photo" value={barberPhoto ? 'Ajoutée' : 'Non ajoutée'} delay={295} />
                  {description ? (
                    <ReviewRow icon="edit-3" label="Description" value={description} delay={310} />
                  ) : null}
                </View>
              </Animatable.View>

              {/* Horaires */}
              <Animatable.View animation="fadeInUp" delay={300} duration={400} useNativeDriver>
                <View style={styles.reviewCard}>
                  <View style={styles.reviewCardHeader}>
                    <Feather name="clock" size={16} color={COLORS.primary} />
                    <Text style={styles.reviewCardTitle}>Disponibilités</Text>
                  </View>
                  {DAYS.map((day) => {
                    const s = schedule[day.key];
                    return (
                      <View key={day.key} style={styles.reviewScheduleRow}>
                        <Text style={styles.reviewDayName}>{day.label}</Text>
                        <Text style={[styles.reviewDayTime, !s.open && { color: COLORS.textMuted }]}>
                          {s.open ? `${s.from} – ${s.to}` : 'OFF'}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </Animatable.View>
            </Animatable.View>
          )}

          <View style={{ height: 100 }} />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* ── BOTTOM ACTION BAR ───────────────────────────── */}
      {currentStep > 0 && (
        <Animatable.View animation="fadeInUp" duration={400} useNativeDriver>
          <View style={styles.bottomBar}>
            <TouchableOpacity style={styles.backBtn} onPress={goBack}>
              <Feather name="arrow-left" size={18} color={COLORS.text} />
              <Text style={styles.backBtnText}>Retour</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.continueBtn,
                !canContinue() && styles.continueBtnDisabled,
              ]}
              onPress={currentStep === 4 ? handleSend : goNext}
              disabled={sending}
            >
              {sending ? (
                <ActivityIndicator color={COLORS.white} size="small" />
              ) : (
                <>
                  <Text style={styles.continueBtnText}>
                    {currentStep === 4 ? 'Envoyer la demande' : 'Continuer'}
                  </Text>
                  <Feather
                    name={currentStep === 4 ? 'send' : 'arrow-right'}
                    size={18}
                    color={COLORS.white}
                  />
                </>
              )}
            </TouchableOpacity>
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
    paddingBottom: 12,
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212, 168, 75, 0.15)',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  headerSubtitle: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },

  // ── Stepper ────────────────────────────────────────
  stepperContainer: {
    backgroundColor: COLORS.background,
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212, 168, 75, 0.15)',
  },
  stepperRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  stepItem: {
    alignItems: 'center',
    flex: 1,
  },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1.5,
    borderColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  stepCircleCurrent: {
    borderColor: COLORS.primaryLight,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 8,
    elevation: 6,
  },
  stepLabel: {
    fontSize: 10,
    color: COLORS.textMuted,
    marginTop: 4,
    fontWeight: '500',
  },
  stepLabelActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  progressBarBg: {
    height: 3,
    backgroundColor: COLORS.border,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: 3,
    backgroundColor: COLORS.primary,
    borderRadius: 2,
  },

  // ── Body ───────────────────────────────────────────
  body: {
    flex: 1,
  },
  bodyContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },

  // ── Intro ──────────────────────────────────────────
  introContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
    paddingBottom: 20,
  },
  introCloseBtn: {
    position: 'absolute',
    top: 10,
    right: 0,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  introIllustration: {
    marginBottom: 30,
    alignItems: 'center',
  },
  introCircleBig: {
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: 'rgba(212, 168, 75, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(212, 168, 75, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  introCircleMed: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 16,
    elevation: 10,
  },
  introTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 10,
  },
  introSubtitle: {
    fontSize: 15,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  introFeatures: {
    width: '100%',
    gap: 12,
    marginBottom: 36,
  },
  introFeatureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 14,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  introFeatureIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(212, 168, 75, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  introFeatureText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
  introCTA: {
    width: '100%',
    alignItems: 'center',
  },
  introButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    width: '100%',
    paddingVertical: 18,
    borderRadius: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 14,
    elevation: 8,
  },
  introButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.white,
  },
  introNote: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 12,
  },

  // ── Step header ────────────────────────────────────
  stepHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  stepIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(212, 168, 75, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(212, 168, 75, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  stepTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
  },
  stepSubtitle: {
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
    paddingHorizontal: 10,
  },

  // ── Search ─────────────────────────────────────────
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.borderLight,
    height: 48,
    paddingHorizontal: 14,
    marginBottom: 16,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: COLORS.text,
  },

  // ── Salon card ─────────────────────────────────────
  salonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    gap: 14,
  },
  salonCardSelected: {
    borderColor: COLORS.primary,
    borderWidth: 1.5,
    backgroundColor: 'rgba(212, 168, 75, 0.08)',
  },
  salonIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(212, 168, 75, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  salonIconWrapSelected: {
    backgroundColor: COLORS.primary,
  },
  salonInfo: {
    flex: 1,
  },
  salonName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 2,
  },
  salonNameSelected: {
    color: COLORS.primaryLight,
  },
  salonMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  salonAddress: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  salonDistance: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  salonDot: {
    fontSize: 12,
    color: COLORS.border,
    marginHorizontal: 2,
  },
  salonRating: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.warning,
  },
  salonCheck: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  salonCheckSelected: {
    backgroundColor: COLORS.success,
    borderColor: COLORS.success,
  },

  // ── Skeleton ───────────────────────────────────────
  skeletonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    gap: 14,
  },
  skeletonIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceElevated,
  },
  skeletonBody: {
    flex: 1,
    gap: 6,
  },
  skeletonLine: {
    height: 14,
    borderRadius: 4,
    backgroundColor: COLORS.surfaceElevated,
  },

  // ── Empty state ────────────────────────────────────
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
    gap: 8,
  },
  emptyStateTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },
  emptyStateText: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: 'center',
  },

  // ── Specialties ────────────────────────────────────
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 10,
    marginTop: 4,
    marginLeft: 2,
  },
  specialtiesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },
  specialtyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    gap: 8,
  },
  specialtyChipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  specialtyChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  specialtyChipTextSelected: {
    color: COLORS.white,
  },
  specialtyCheck: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Input ──────────────────────────────────────────
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    height: 52,
    paddingHorizontal: 14,
    marginBottom: 16,
  },
  inputIcon: {
    marginRight: 10,
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    color: COLORS.text,
    height: 50,
  },
  inputSuffix: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textMuted,
    marginLeft: 4,
  },
  charCount: {
    fontSize: 11,
    color: COLORS.textMuted,
    textAlign: 'right',
    marginTop: -10,
    marginBottom: 16,
    marginRight: 4,
  },

  // ── Photo ──────────────────────────────────────────
  photoUpload: {
    height: 150,
    borderRadius: 14,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: 'rgba(212, 168, 75, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(212, 168, 75, 0.05)',
    gap: 6,
    overflow: 'hidden',
  },
  photoUploadFilled: {
    borderStyle: 'solid',
    borderColor: COLORS.primary,
    borderWidth: 1.5,
    padding: 0,
  },
  photoIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(212, 168, 75, 0.1)',
    borderWidth: 1.5,
    borderColor: 'rgba(212, 168, 75, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  photoUploadTitle: {
    fontSize: 15,
    color: COLORS.text,
    fontWeight: '700',
  },
  photoUploadText: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '500',
    letterSpacing: 0.2,
  },
  photoPreviewContainer: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  photoPreviewImage: {
    width: '100%',
    height: '100%',
    borderRadius: 14,
  },
  photoOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    borderRadius: 14,
  },
  photoEditBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(212, 168, 75, 0.3)',
  },
  photoLabelRow: {
    position: 'absolute',
    bottom: 10,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(46, 204, 113, 0.2)',
  },
  photoLabelText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.white,
  },

  // ── Schedule ───────────────────────────────────────
  scheduleCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    overflow: 'visible',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 12,
    overflow: 'visible',
  },
  dayRowClosed: {
    opacity: 0.5,
  },
  dayLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dayLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
    width: 80,
  },
  dayLabelClosed: {
    color: COLORS.textMuted,
  },
  dayTimes: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    zIndex: 2,
  },
  dayTimeSep: {
    fontSize: 14,
    color: COLORS.textMuted,
  },
  dayClosedText: {
    fontSize: 13,
    color: COLORS.textMuted,
    fontStyle: 'italic',
    fontWeight: '600',
  },
  scheduleDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginHorizontal: 12,
  },

  // ── Time picker ────────────────────────────────────
  timeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  timeButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  timeModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  timeModalCard: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
  timeModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  timeModalTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  timeModalCloseBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceElevated,
  },
  timeModalSubtitle: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginBottom: 10,
  },
  timeModalList: {
    maxHeight: 260,
  },
  timeOption: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 4,
  },
  timeOptionActive: {
    backgroundColor: 'rgba(212, 168, 75, 0.15)',
  },
  timeOptionText: {
    fontSize: 13,
    color: COLORS.text,
  },
  timeOptionTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },

  // ── Review ─────────────────────────────────────────
  reviewCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 3,
  },
  reviewCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212, 168, 75, 0.2)',
  },
  reviewCardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  reviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  reviewIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: 'rgba(212, 168, 75, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  reviewContent: {
    flex: 1,
  },
  reviewLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  reviewValue: {
    fontSize: 14,
    color: COLORS.text,
    fontWeight: '600',
  },
  reviewScheduleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 5,
  },
  reviewDayName: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.text,
  },
  reviewDayTime: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },

  // ── Bottom bar ─────────────────────────────────────
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    paddingBottom: 30,
    backgroundColor: COLORS.background,
    borderTopWidth: 1,
    borderTopColor: 'rgba(212, 168, 75, 0.15)',
    gap: 10,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    gap: 6,
  },
  backBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  continueBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 14,
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 6,
  },
  continueBtnDisabled: {
    opacity: 0.5,
  },
  continueBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.white,
  },

  // ── Success ────────────────────────────────────────
  successOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    backgroundColor: COLORS.background,
  },
  successCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORS.success,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    shadowColor: COLORS.success,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 12,
  },
  successSubtitle: {
    fontSize: 15,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 36,
  },
  successButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 6,
  },
  successButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.white,
  },
});

export default BarberOnboardingScreen;
