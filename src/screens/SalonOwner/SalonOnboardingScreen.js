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
} from 'react-native';
import { MaterialIcons, Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Animatable from 'react-native-animatable';
import MapView, { Marker, PROVIDER_OPENSTREETMAP } from 'react-native-maps';
import * as Location from 'expo-location';
import { useAuthStore } from '../../store/authStore';
import {
  createSalon,
  addSalonServices,
  setSalonSchedule,
  publishSalon,
  assignSalonOwnerRole,
} from '../../services/salonOnboardingService';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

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
// ── CONSTANTES ──────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const STEPS = [
  { key: 'info', label: 'Infos', icon: 'edit-3' },
  { key: 'location', label: 'Lieu', icon: 'map-pin' },
  { key: 'services', label: 'Services', icon: 'scissors' },
  { key: 'schedule', label: 'Horaires', icon: 'clock' },
  { key: 'review', label: 'Publier', icon: 'check-circle' },
];

const DEFAULT_SERVICES = [
  { id: 1, name: 'Coupe', icon: 'scissors', price: 80, duration: 30, selected: false },
  { id: 2, name: 'Brushing', icon: 'wind', price: 100, duration: 45, selected: false },
  { id: 3, name: 'Coloration', icon: 'droplet', price: 200, duration: 90, selected: false },
  { id: 4, name: 'Manucure', icon: 'heart', price: 80, duration: 40, selected: false },
  { id: 5, name: 'Soin visage', icon: 'smile', price: 150, duration: 60, selected: false },
  { id: 6, name: 'Épilation', icon: 'zap', price: 100, duration: 30, selected: false },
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
  '07:00', '07:30', '08:00', '08:30', '09:00', '09:30', '10:00', '10:30',
  '11:00', '11:30', '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
  '15:00', '15:30', '16:00', '16:30', '17:00', '17:30', '18:00', '18:30',
  '19:00', '19:30', '20:00', '20:30', '21:00', '21:30', '22:00',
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
      {/* Step indicators */}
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
              <Text
                style={[
                  styles.stepLabel,
                  isActive && styles.stepLabelActive,
                ]}
              >
                {step.label}
              </Text>
            </View>
          );
        })}
      </View>

      {/* Progress bar */}
      <View style={styles.progressBarBg}>
        <Animated.View style={[styles.progressBarFill, { width: progressWidth }]} />
      </View>
    </View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── FORM INPUT ──────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const FormInput = ({ icon, label, placeholder, value, onChangeText, keyboardType, maxLength, multiline, delay }) => (
  <Animatable.View animation="fadeInUp" delay={delay} duration={400} useNativeDriver>
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{label}</Text>
      <View style={[styles.inputWrapper, multiline && { height: 80, alignItems: 'flex-start' }]}>
        <Feather
          name={icon}
          size={18}
          color={COLORS.primary}
          style={[styles.inputIcon, multiline && { marginTop: 14 }]}
        />
        <TextInput
          style={[styles.textInput, multiline && { height: 70, textAlignVertical: 'top' }]}
          placeholder={placeholder}
          placeholderTextColor={COLORS.border}
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType || 'default'}
          maxLength={maxLength}
          multiline={multiline}
        />
      </View>
    </View>
  </Animatable.View>
);

// ═══════════════════════════════════════════════════════════════
// ── TIME PICKER MODAL (Inline) ──────────────────────────────
// ═══════════════════════════════════════════════════════════════
const TimePicker = ({ value, onSelect, label }) => {
  const [showPicker, setShowPicker] = useState(false);

  return (
    <View>
      <TouchableOpacity
        style={styles.timeButton}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          setShowPicker(!showPicker);
        }}
      >
        <Text style={styles.timeButtonText}>{value}</Text>
        <Feather name="chevron-down" size={14} color={COLORS.textMuted} />
      </TouchableOpacity>
      {showPicker && (
        <Animatable.View animation="fadeIn" duration={200} style={styles.timeDropdown}>
          <ScrollView style={{ maxHeight: 150 }} nestedScrollEnabled showsVerticalScrollIndicator={false}>
            {TIME_OPTIONS.map((time) => (
              <TouchableOpacity
                key={time}
                style={[styles.timeOption, time === value && styles.timeOptionActive]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  onSelect(time);
                  setShowPicker(false);
                }}
              >
                <Text
                  style={[styles.timeOptionText, time === value && styles.timeOptionTextActive]}
                >
                  {time}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </Animatable.View>
      )}
    </View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── INTERACTIVE MAP ─────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const InteractiveMap = ({ latitude, longitude, onLocationChange, onUseMyPosition }) => {
  const [loading, setLoading] = useState(false);
  const [region, setRegion] = useState({
    latitude: latitude || 33.5731,
    longitude: longitude || -7.5898,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
  });
  // États séparés pour le pin (indépendants de la région d'affichage)
  const [pinLatitude, setPinLatitude] = useState(latitude || 33.5731);
  const [pinLongitude, setPinLongitude] = useState(longitude || -7.5898);
  const mapRef = useRef(null);

  // Initialiser la position utilisateur au chargement
  useEffect(() => {
    requestUserLocation();
  }, []);

  const requestUserLocation = async () => {
    try {
      setLoading(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        // Fallback à Rabat en cas de permission refusée
        const rabatRegion = {
          latitude: 34.0209,
          longitude: -6.8416,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        };
        setRegion(rabatRegion);
        setPinLatitude(rabatRegion.latitude);
        setPinLongitude(rabatRegion.longitude);
        onLocationChange(rabatRegion.latitude, rabatRegion.longitude);
        setLoading(false);
        Alert.alert('Localisation', 'Autorisation refusée. Rabat sera utilisée par défaut.');
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      const { latitude: lat, longitude: lng } = location.coords;
      
      const newRegion = {
        latitude: lat,
        longitude: lng,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      };
      
      setRegion(newRegion);
      setPinLatitude(lat);
      setPinLongitude(lng);
      onLocationChange(lat, lng);
      
      if (mapRef.current) {
        mapRef.current.animateToRegion(newRegion, 1000);
      }
      setLoading(false);
    } catch (error) {
      console.error('Erreur localisation:', error);
      // Fallback à Rabat en cas d'erreur
      const rabatRegion = {
        latitude: 34.0209,
        longitude: -6.8416,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      };
      setRegion(rabatRegion);
      setPinLatitude(rabatRegion.latitude);
      setPinLongitude(rabatRegion.longitude);
      onLocationChange(rabatRegion.latitude, rabatRegion.longitude);
      setLoading(false);
      Alert.alert('Localisation', 'Impossible de récupérer votre position. Rabat sera utilisée par défaut.');
    }
  };

  const handleMapPress = (e) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const { latitude: lat, longitude: lng } = e.nativeEvent.coordinate;
    // Seulement mettre à jour le pin, PAS la région d'affichage
    setPinLatitude(lat);
    setPinLongitude(lng);
    onLocationChange(lat, lng);
  };

  const handleMarkerDragEnd = (e) => {
    const { latitude: lat, longitude: lng } = e.nativeEvent.coordinate;
    // Mettre à jour uniquement le pin, PAS la région d'affichage
    setPinLatitude(lat);
    setPinLongitude(lng);
    onLocationChange(lat, lng);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  return (
    <View style={styles.mapContainer}>
      {/* Map */}
      {loading ? (
        <View style={[styles.mapReal, { alignItems: 'center', justifyContent: 'center' }]}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={{ marginTop: 8, color: COLORS.textMuted }}>Récupération de votre position...</Text>
        </View>
      ) : (
        <MapView
          ref={mapRef}
          provider={PROVIDER_OPENSTREETMAP}
          style={styles.mapReal}
          region={region}
          onPress={handleMapPress}
        >
          <Marker
            coordinate={{ latitude: pinLatitude, longitude: pinLongitude }}
            draggable
            onDragEnd={handleMarkerDragEnd}
          >
            <View style={styles.customMarker}>
              {/* Outer pulse ring */}
              <Animatable.View 
                style={styles.markerPulse}
                animation="pulse"
                iterationCount="infinite"
                duration={2000}
              />
              {/* Inner pulse ring */}
              <Animatable.View 
                style={styles.markerPulseInner}
                animation="pulse"
                iterationCount="infinite"
                duration={2000}
                delay={300}
              />
              {/* Main marker icon */}
              <View style={styles.markerIcon}>
                <MaterialIcons name="location-on" size={24} color={COLORS.white} />
              </View>
            </View>
          </Marker>
        </MapView>
      )}

      {/* Controls */}
      <View style={styles.mapControls}>
        <TouchableOpacity
          style={styles.mapControlButton}
          onPress={requestUserLocation}
        >
          <Feather name="crosshair" size={18} color={COLORS.white} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── MAP PLACEHOLDER (ancienne version - à supprimer) ──────────
// ═══════════════════════════════════════════════════════════════
const MapPlaceholder = ({ address, onUseMyPosition }) => {
  const pinBounce = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const bounce = Animated.loop(
      Animated.sequence([
        Animated.timing(pinBounce, { toValue: -8, duration: 600, useNativeDriver: true }),
        Animated.timing(pinBounce, { toValue: 0, duration: 600, useNativeDriver: true }),
      ])
    );
    bounce.start();
    return () => bounce.stop();
  }, []);

  return (
    <View style={styles.mapContainer}>
      {/* Grid pattern to simulate map */}
      <View style={styles.mapGrid}>
        {/* Horizontal lines */}
        {[...Array(8)].map((_, i) => (
          <View
            key={`h-${i}`}
            style={[
              styles.mapGridLine,
              { top: `${(i + 1) * 11}%`, left: 0, right: 0, height: 1 },
            ]}
          />
        ))}
        {/* Vertical lines */}
        {[...Array(6)].map((_, i) => (
          <View
            key={`v-${i}`}
            style={[
              styles.mapGridLineV,
              { left: `${(i + 1) * 14}%`, top: 0, bottom: 0, width: 1 },
            ]}
          />
        ))}
        {/* District labels */}
        <Text style={[styles.mapDistrictLabel, { top: '20%', left: '15%' }]}>Maarif</Text>
        <Text style={[styles.mapDistrictLabel, { top: '55%', left: '55%' }]}>Gauthier</Text>
        <Text style={[styles.mapDistrictLabel, { top: '35%', left: '60%' }]}>Racine</Text>

        {/* Animated Pin */}
        <Animated.View
          style={[
            styles.mapPinContainer,
            { transform: [{ translateY: pinBounce }] },
          ]}
        >
          <View style={styles.mapPin}>
            <MaterialIcons name="location-on" size={36} color={COLORS.primary} />
          </View>
          <View style={styles.mapPinShadow} />
        </Animated.View>
      </View>

      {/* Address display */}
      {address ? (
        <View style={styles.mapAddressBar}>
          <Feather name="map-pin" size={16} color={COLORS.primary} />
          <Text style={styles.mapAddressText} numberOfLines={1}>{address}</Text>
        </View>
      ) : null}

      {/* Use my position button */}
      <TouchableOpacity style={styles.myPositionButton} onPress={onUseMyPosition}>
        <Feather name="crosshair" size={18} color={COLORS.white} />
        <Text style={styles.myPositionText}>Utiliser ma position</Text>
      </TouchableOpacity>
    </View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── SERVICE LIST ITEM ──────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const ServiceListItem = ({ service, onToggle, onDurationChange, onPriceChange, delay }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.98, duration: 80, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, friction: 4, useNativeDriver: true }),
    ]).start();
    onToggle(service.id);
  };

  return (
    <Animatable.View animation="fadeInUp" delay={delay} duration={400} useNativeDriver>
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <View style={[styles.serviceListItem, service.selected && styles.serviceListItemSelected]}>
          {/* Checkbox & Icon */}
          <TouchableOpacity
            style={styles.serviceListCheckbox}
            onPress={handlePress}
          >
            {service.selected ? (
              <View style={styles.checkboxChecked}>
                <Feather name="check" size={14} color={COLORS.white} />
              </View>
            ) : (
              <View style={styles.checkboxUnchecked} />
            )}
          </TouchableOpacity>

          {/* Service Name */}
          <View style={styles.serviceListInfo}>
            <View style={styles.serviceListHeader}>
              <Feather name={service.icon} size={18} color={COLORS.primary} />
              <Text style={styles.serviceListName}>{service.name}</Text>
            </View>
          </View>

          {/* Duration Input */}
          <View style={styles.serviceListField}>
            <Text style={styles.serviceFieldLabel}>Durée</Text>
            <TextInput
              style={styles.serviceFieldInput}
              value={String(service.duration)}
              onChangeText={(text) => onDurationChange(service.id, text)}
              keyboardType="numeric"
              maxLength={3}
              placeholder="30"
              editable={service.selected}
            />
            <Text style={styles.serviceFieldUnit}>min</Text>
          </View>

          {/* Price Input */}
          <View style={styles.serviceListField}>
            <Text style={styles.serviceFieldLabel}>Prix</Text>
            <TextInput
              style={styles.serviceFieldInput}
              value={String(service.price)}
              onChangeText={(text) => onPriceChange(service.id, text)}
              keyboardType="decimal-pad"
              maxLength={6}
              placeholder="80"
              editable={service.selected}
            />
            <Text style={styles.serviceFieldUnit}>DH</Text>
          </View>
        </View>
      </Animated.View>
    </Animatable.View>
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
        <Text style={styles.dayClosedText}>Fermé</Text>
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
const SuccessOverlay = ({ onDone }) => (
  <Animatable.View animation="fadeIn" duration={400} style={styles.successOverlay}>
    <Animatable.View animation="bounceIn" delay={200} duration={800}>
      <View style={styles.successCircle}>
        <Feather name="check" size={48} color={COLORS.white} />
      </View>
    </Animatable.View>
    <Animatable.Text animation="fadeInUp" delay={600} style={styles.successTitle}>
      Votre salon est créé 🎉
    </Animatable.Text>
    <Animatable.Text animation="fadeInUp" delay={800} style={styles.successSubtitle}>
      Il sera visible par les clientes après validation.
    </Animatable.Text>
    <Animatable.View animation="fadeInUp" delay={1000}>
      <TouchableOpacity style={styles.successButton} onPress={onDone}>
        <Text style={styles.successButtonText}>Voir mon salon</Text>
        <Feather name="arrow-right" size={18} color={COLORS.white} />
      </TouchableOpacity>
    </Animatable.View>
  </Animatable.View>
);

// ═══════════════════════════════════════════════════════════════
// ── ÉCRAN PRINCIPAL ─────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const SalonOnboardingScreen = ({ navigation }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState(false);
  const scrollRef = useRef(null);

  // ── Step 1: Salon info ──────────────────────────────────
  const [salonName, setSalonName] = useState('');
  const [salonDesc, setSalonDesc] = useState('');
  const [salonPhone, setSalonPhone] = useState('');

  // ── Step 2: Location ────────────────────────────────────
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [latitude, setLatitude] = useState(33.5731);
  const [longitude, setLongitude] = useState(-7.5898);
  const [locationSet, setLocationSet] = useState(false);

  // ── Step 3: Services ────────────────────────────────────
  const [services, setServices] = useState(DEFAULT_SERVICES);
  const [customService, setCustomService] = useState('');

  // ── Step 4: Schedule ────────────────────────────────────
  const [schedule, setSchedule] = useState(
    DAYS.reduce((acc, day) => {
      acc[day.key] = {
        open: day.key !== 'sunday',
        from: '09:00',
        to: '19:00',
      };
      return acc;
    }, {})
  );

  // ── Helpers ─────────────────────────────────────────────
  const selectedServices = services.filter((s) => s.selected);

  const canContinue = () => {
    switch (currentStep) {
      case 0:
        return salonName.trim().length >= 2 && salonPhone.trim().length >= 8;
      case 1:
        return city.trim().length >= 2 && address.trim().length >= 3;
      case 2:
        return selectedServices.length >= 1;
      case 3:
        return Object.values(schedule).some((d) => d.open);
      case 4:
        return true;
      default:
        return false;
    }
  };

  // ── Navigation ──────────────────────────────────────────
  const goNext = () => {
    if (!canContinue()) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      let msg = '';
      switch (currentStep) {
        case 0: msg = 'Veuillez remplir le nom et le téléphone du salon.'; break;
        case 1: msg = 'Veuillez indiquer la ville et l\'adresse du salon.'; break;
        case 2: msg = 'Veuillez sélectionner au moins un service.'; break;
        case 3: msg = 'Veuillez ouvrir au moins un jour.'; break;
      }
      Alert.alert('Champs requis', msg);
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

  // ── Service toggle ──────────────────────────────────────
  const toggleService = (id) => {
    setServices((prev) =>
      prev.map((s) => (s.id === id ? { ...s, selected: !s.selected } : s))
    );
  };

  const addCustomService = () => {
    if (customService.trim().length < 2) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const newService = {
      id: Date.now(),
      name: customService.trim(),
      icon: 'plus-circle',
      price: 0,
      duration: 30,
      selected: true,
    };
    setServices((prev) => [...prev, newService]);
    setCustomService('');
  };

  const updateServiceDuration = (id, duration) => {
    setServices((prev) =>
      prev.map((s) => (s.id === id ? { ...s, duration: parseInt(duration) || 0 } : s))
    );
  };

  const updateServicePrice = (id, price) => {
    setServices((prev) =>
      prev.map((s) => (s.id === id ? { ...s, price: parseFloat(price) || 0 } : s))
    );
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

  // ── Use my position ────────────────────────────────────
  const handleLocationChange = (lat, lng) => {
    setLatitude(lat);
    setLongitude(lng);
    setLocationSet(true);
  };

  const handleUseMyPosition = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setCity('Casablanca');
    setAddress('Maarif, Casablanca');
  };

  // ── Publish ─────────────────────────────────────────────
  const handlePublish = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    setPublishing(true);

    try {
      // Récupérer l'utilisateur du store
      const user = useAuthStore.getState().user;
      if (!user || !user.id) {
        throw new Error('Utilisateur non identifié');
      }

      // 1️⃣ Créer le salon
      console.log('[Onboarding] Étape 1: Création du salon...');
      const salonRes = await createSalon({
        name: salonName,
        description: salonDesc,
        phone: salonPhone,
        city,
        address,
        latitude,
        longitude,
      });

      if (!salonRes.success) {
        throw new Error(salonRes.message);
      }

      const salonId = salonRes.data.id;
      console.log('[Onboarding] Salon créé:', salonId);

      // 2️⃣ Assigner le rôle Salon Owner
      console.log('[Onboarding] Étape 2: Assignation du rôle Salon Owner...');
      const roleRes = await assignSalonOwnerRole(user.id);
      if (!roleRes.success) {
        console.warn('[Onboarding] Attention: Rôle non assigné, mais on continue:', roleRes.message);
        // On ne lance pas une erreur, on continue avec un warning
      } else {
        console.log('[Onboarding] Rôle Salon Owner assigné');
      }

      // 3️⃣ Ajouter les services
      console.log('[Onboarding] Étape 3: Ajout des services...');
      const servicesRes = await addSalonServices(salonId, selectedServices);
      if (!servicesRes.success) {
        throw new Error(servicesRes.message);
      }
      console.log('[Onboarding] Services ajoutés:', servicesRes.data.length);

      // 4️⃣ Définir les horaires
      console.log('[Onboarding] Étape 4: Définition des horaires...');
      const scheduleRes = await setSalonSchedule(salonId, schedule);
      if (!scheduleRes.success) {
        throw new Error(scheduleRes.message);
      }
      console.log('[Onboarding] Horaires définis');

      // 5️⃣ Publier le salon
      console.log('[Onboarding] Étape 5: Publication du salon...');
      const publishRes = await publishSalon(salonId);
      if (!publishRes.success) {
        throw new Error(publishRes.message);
      }
      console.log('[Onboarding] Salon publié avec succès');

      setPublishing(false);
      setPublished(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      console.error('[Onboarding] Erreur:', error.message);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert(
        'Erreur lors de la création',
        error.message || 'Une erreur est survenue. Veuillez réessayer.',
        [
          {
            text: 'Réessayer',
            onPress: () => setPublishing(false),
          },
          {
            text: 'Annuler',
            onPress: () => {
              setPublishing(false);
              setCurrentStep(4);
            },
          },
        ]
      );
    }
  };

  const handleDone = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    navigation.navigate('Home');
  };

  // ── Published overlay ───────────────────────────────────
  if (published) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />
        <SuccessOverlay onDone={handleDone} />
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
      <Animatable.View animation="fadeInDown" duration={400} useNativeDriver>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={goBack}>
            <Feather
              name={currentStep === 0 ? 'x' : 'arrow-left'}
              size={22}
              color={COLORS.text}
            />
          </TouchableOpacity>

          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Créer votre salon</Text>
            <Text style={styles.headerSubtitle}>
              Étape {currentStep + 1} sur {STEPS.length}
            </Text>
          </View>

          <View style={{ width: 40 }} />
        </View>
      </Animatable.View>

      {/* ── STEPPER ─────────────────────────────────────── */}
      <ProgressStepper currentStep={currentStep} totalSteps={STEPS.length} />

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
          {/* ════════ STEP 1: INFOS ════════ */}
          {currentStep === 0 && (
            <Animatable.View animation="fadeIn" duration={400}>
              <View style={styles.stepHeader}>
                <View style={styles.stepIconCircle}>
                  <Feather name="edit-3" size={24} color={COLORS.primary} />
                </View>
                <Text style={styles.stepTitle}>Informations du salon</Text>
                <Text style={styles.stepSubtitle}>
                  Parlez-nous de votre salon. Ces infos seront visibles par les clientes.
                </Text>
              </View>

              <FormInput
                icon="home"
                label="Nom du salon *"
                placeholder="Ex: Beauty Luxe"
                value={salonName}
                onChangeText={setSalonName}
                maxLength={40}
                delay={100}
              />
              <FormInput
                icon="align-left"
                label="Description courte"
                placeholder="Ex: Salon de coiffure et soins visage"
                value={salonDesc}
                onChangeText={setSalonDesc}
                maxLength={120}
                multiline
                delay={200}
              />
              <FormInput
                icon="phone"
                label="Téléphone *"
                placeholder="0612345678"
                value={salonPhone}
                onChangeText={setSalonPhone}
                keyboardType="phone-pad"
                maxLength={15}
                delay={300}
              />

              {/* Photo placeholder */}
              <Animatable.View animation="fadeInUp" delay={400} duration={400} useNativeDriver>
                <TouchableOpacity style={styles.photoUpload}>
                  <Feather name="camera" size={28} color={COLORS.textMuted} />
                  <Text style={styles.photoUploadText}>Ajouter une photo (optionnel)</Text>
                </TouchableOpacity>
              </Animatable.View>
            </Animatable.View>
          )}

          {/* ════════ STEP 2: LOCATION ════════ */}
          {currentStep === 1 && (
            <Animatable.View animation="fadeIn" duration={400}>
              <View style={styles.stepHeader}>
                <View style={styles.stepIconCircle}>
                  <Feather name="map-pin" size={24} color={COLORS.primary} />
                </View>
                <Text style={styles.stepTitle}>Où se situe votre salon ?</Text>
                <Text style={styles.stepSubtitle}>
                  Aidez vos clientes à vous trouver facilement.
                </Text>
              </View>

              <InteractiveMap
                latitude={latitude}
                longitude={longitude}
                onLocationChange={handleLocationChange}
                onUseMyPosition={handleUseMyPosition}
              />

              <FormInput
                icon="map"
                label="Ville *"
                placeholder="Ex: Casablanca"
                value={city}
                onChangeText={setCity}
                delay={100}
              />
              <FormInput
                icon="navigation"
                label="Adresse / Quartier *"
                placeholder="Ex: Maarif, Rue Ahmed El Bidaoui"
                value={address}
                onChangeText={setAddress}
                delay={200}
              />

              {locationSet && (
                <Animatable.View animation="fadeIn" delay={100} duration={400}>
                  <View style={styles.locationConfirm}>
                    <Feather name="check-circle" size={18} color={COLORS.success} />
                    <Text style={styles.locationConfirmText}>Position détectée</Text>
                  </View>
                </Animatable.View>
              )}
            </Animatable.View>
          )}

          {/* ════════ STEP 3: SERVICES ════════ */}
          {currentStep === 2 && (
            <Animatable.View animation="fadeIn" duration={400}>
              <View style={styles.stepHeader}>
                <View style={styles.stepIconCircle}>
                  <Feather name="scissors" size={24} color={COLORS.primary} />
                </View>
                <Text style={styles.stepTitle}>Quels services proposez-vous ?</Text>
                <Text style={styles.stepSubtitle}>
                  Sélectionnez les services que vous offrez. Vous pourrez les modifier plus tard.
                </Text>
              </View>

              {/* Selected count */}
              {selectedServices.length > 0 && (
                <Animatable.View animation="fadeIn" duration={300}>
                  <View style={styles.selectedBadge}>
                    <Feather name="check-circle" size={14} color={COLORS.success} />
                    <Text style={styles.selectedBadgeText}>
                      {selectedServices.length} service{selectedServices.length > 1 ? 's' : ''} sélectionné{selectedServices.length > 1 ? 's' : ''}
                    </Text>
                  </View>
                </Animatable.View>
              )}

              {/* Services list */}
              <View style={styles.servicesList}>
                {services.map((service, index) => (
                  <ServiceListItem
                    key={service.id}
                    service={service}
                    onToggle={toggleService}
                    onDurationChange={updateServiceDuration}
                    onPriceChange={updateServicePrice}
                    delay={index * 40}
                  />
                ))}
              </View>

              {/* Add custom service */}
              <Animatable.View animation="fadeInUp" delay={400} duration={400} useNativeDriver>
                <View style={styles.addServiceRow}>
                  <View style={styles.addServiceInput}>
                    <Feather name="plus" size={16} color={COLORS.textMuted} />
                    <TextInput
                      style={styles.addServiceTextInput}
                      placeholder="Ajouter un service..."
                      placeholderTextColor={COLORS.border}
                      value={customService}
                      onChangeText={setCustomService}
                    />
                  </View>
                  <TouchableOpacity
                    style={[
                      styles.addServiceButton,
                      customService.trim().length < 2 && { opacity: 0.4 },
                    ]}
                    onPress={addCustomService}
                    disabled={customService.trim().length < 2}
                  >
                    <Text style={styles.addServiceButtonText}>Ajouter</Text>
                  </TouchableOpacity>
                </View>
              </Animatable.View>
            </Animatable.View>
          )}

          {/* ════════ STEP 4: SCHEDULE ════════ */}
          {currentStep === 3 && (
            <Animatable.View animation="fadeIn" duration={400}>
              <View style={styles.stepHeader}>
                <View style={styles.stepIconCircle}>
                  <Feather name="clock" size={24} color={COLORS.primary} />
                </View>
                <Text style={styles.stepTitle}>Horaires d'ouverture</Text>
                <Text style={styles.stepSubtitle}>
                  Définissez vos jours et heures d'ouverture.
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
                      delay={index * 60}
                    />
                    {index < DAYS.length - 1 && <View style={styles.scheduleDivider} />}
                  </React.Fragment>
                ))}
              </View>
            </Animatable.View>
          )}

          {/* ════════ STEP 5: REVIEW ════════ */}
          {currentStep === 4 && (
            <Animatable.View animation="fadeIn" duration={400}>
              <View style={styles.stepHeader}>
                <View style={[styles.stepIconCircle, { backgroundColor: COLORS.successLight }]}>
                  <Feather name="check-circle" size={24} color={COLORS.success} />
                </View>
                <Text style={styles.stepTitle}>Vérifiez et publiez</Text>
                <Text style={styles.stepSubtitle}>
                  Voici un résumé de votre salon. Vérifiez avant de publier.
                </Text>
              </View>

              {/* Salon info card */}
              <Animatable.View animation="fadeInUp" delay={100} duration={400} useNativeDriver>
                <View style={styles.reviewCard}>
                  <View style={styles.reviewCardHeader}>
                    <Feather name="home" size={16} color={COLORS.primary} />
                    <Text style={styles.reviewCardTitle}>Salon</Text>
                  </View>
                  <ReviewRow icon="tag" label="Nom" value={salonName} delay={150} />
                  {salonDesc ? <ReviewRow icon="align-left" label="Description" value={salonDesc} delay={200} /> : null}
                  <ReviewRow icon="phone" label="Téléphone" value={salonPhone} delay={250} />
                </View>
              </Animatable.View>

              {/* Location card */}
              <Animatable.View animation="fadeInUp" delay={200} duration={400} useNativeDriver>
                <View style={styles.reviewCard}>
                  <View style={styles.reviewCardHeader}>
                    <Feather name="map-pin" size={16} color={COLORS.primary} />
                    <Text style={styles.reviewCardTitle}>Localisation</Text>
                  </View>
                  <ReviewRow icon="map" label="Ville" value={city} delay={250} />
                  <ReviewRow icon="navigation" label="Adresse" value={address} delay={300} />
                </View>
              </Animatable.View>

              {/* Services card */}
              <Animatable.View animation="fadeInUp" delay={300} duration={400} useNativeDriver>
                <View style={styles.reviewCard}>
                  <View style={styles.reviewCardHeader}>
                    <Feather name="scissors" size={16} color={COLORS.primary} />
                    <Text style={styles.reviewCardTitle}>
                      Services ({selectedServices.length})
                    </Text>
                  </View>
                  <View style={styles.reviewServiceTags}>
                    {selectedServices.map((s) => (
                      <View key={s.id} style={styles.reviewServiceTag}>
                        <Text style={styles.reviewServiceTagText}>{s.name}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              </Animatable.View>

              {/* Schedule card */}
              <Animatable.View animation="fadeInUp" delay={400} duration={400} useNativeDriver>
                <View style={styles.reviewCard}>
                  <View style={styles.reviewCardHeader}>
                    <Feather name="clock" size={16} color={COLORS.primary} />
                    <Text style={styles.reviewCardTitle}>Horaires</Text>
                  </View>
                  {DAYS.map((day) => {
                    const s = schedule[day.key];
                    return (
                      <View key={day.key} style={styles.reviewScheduleRow}>
                        <Text style={styles.reviewDayName}>{day.label}</Text>
                        <Text
                          style={[
                            styles.reviewDayTime,
                            !s.open && { color: COLORS.textMuted },
                          ]}
                        >
                          {s.open ? `${s.from} – ${s.to}` : 'Fermé'}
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
      <Animatable.View animation="fadeInUp" duration={400} useNativeDriver>
        <View style={styles.bottomBar}>
          {currentStep > 0 && (
            <TouchableOpacity style={styles.backBtn} onPress={goBack}>
              <Feather name="arrow-left" size={18} color={COLORS.text} />
              <Text style={styles.backBtnText}>Retour</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[
              styles.continueBtn,
              currentStep === 0 && { flex: 1 },
              !canContinue() && styles.continueBtnDisabled,
            ]}
            onPress={currentStep === 4 ? handlePublish : goNext}
            disabled={publishing}
          >
            {publishing ? (
              <ActivityIndicator color={COLORS.white} size="small" />
            ) : (
              <>
                <Text style={styles.continueBtnText}>
                  {currentStep === 4 ? 'Publier mon salon' : 'Continuer'}
                </Text>
                <Feather
                  name={currentStep === 4 ? 'check' : 'arrow-right'}
                  size={18}
                  color={COLORS.white}
                />
              </>
            )}
          </TouchableOpacity>
        </View>
      </Animatable.View>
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
    paddingBottom: 12,
    backgroundColor: COLORS.card,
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
    backgroundColor: COLORS.card,
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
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
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  stepCircleCurrent: {
    borderColor: COLORS.primaryDark,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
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

  // ── Step header ────────────────────────────────────
  stepHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  stepIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primaryLight,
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

  // ── Form input ─────────────────────────────────────
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 6,
    marginLeft: 2,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    height: 52,
    paddingHorizontal: 14,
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

  // ── Photo upload ───────────────────────────────────
  photoUpload: {
    height: 100,
    borderRadius: 14,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceLight,
    marginTop: 4,
    gap: 6,
  },
  photoUploadText: {
    fontSize: 13,
    color: COLORS.textMuted,
  },

  // ── Map ────────────────────────────────────────────
  mapContainer: {
    marginBottom: 20,
    borderRadius: 16,
    overflow: 'hidden',
  },
  mapReal: {
    height: 250,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  customMarker: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 60,
    height: 60,
  },
  markerPulse: {
    position: 'absolute',
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.primary,
    opacity: 0,
  },
  markerPulseInner: {
    position: 'absolute',
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: COLORS.primary,
    opacity: 0.5,

  },
  markerIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#ffffff00',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primaryDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
    zIndex: 2,
  },
  mapControls: {
    position: 'absolute',
    top: 12,
    right: 12,
    zIndex: 10,
  },
  mapControlButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primaryDark,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 5,
  },
  mapGrid: {
    height: 200,
    borderRadius: 16,
    backgroundColor: '#EAF2E8',
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  mapGridLine: {
    position: 'absolute',
    backgroundColor: '#D4E4CF',
  },
  mapGridLineV: {
    position: 'absolute',
    backgroundColor: '#D4E4CF',
  },
  mapDistrictLabel: {
    position: 'absolute',
    fontSize: 11,
    color: '#8BA888',
    fontWeight: '600',
  },
  mapPinContainer: {
    position: 'absolute',
    top: '35%',
    left: '45%',
    alignItems: 'center',
  },
  mapPin: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapPinShadow: {
    width: 16,
    height: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(0,0,0,0.15)',
    marginTop: -4,
  },
  mapAddressBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 12,
    marginTop: 10,
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  mapAddressText: {
    fontSize: 14,
    color: COLORS.text,
    fontWeight: '500',
    flex: 1,
  },
  myPositionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 12,
    marginTop: 10,
    gap: 8,
  },
  myPositionText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.white,
  },
  locationConfirm: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    marginTop: 4,
  },
  locationConfirmText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.success,
  },

  // ── Services ───────────────────────────────────────
  selectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 16,
    paddingVertical: 8,
    backgroundColor: COLORS.successLight,
    borderRadius: 10,
  },
  selectedBadgeText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.success,
  },
  servicesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  serviceCard: {
    width: (SCREEN_WIDTH - 50) / 2,
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.border,
    position: 'relative',
  },
  serviceCardSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  serviceIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  serviceIconWrapSelected: {
    backgroundColor: COLORS.primary,
  },
  serviceName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 2,
  },
  serviceNameSelected: {
    color: COLORS.primaryDark,
  },
  servicePrice: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },
  serviceDuration: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  serviceCheck: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.success,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Services List ────────────────────────────────
  servicesList: {
    flexDirection: 'column',
    gap: 12,
    marginBottom: 16,
  },
  serviceListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    gap: 12,
  },
  serviceListItemSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  serviceListCheckbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxUnchecked: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  serviceListInfo: {
    flex: 1,
  },
  serviceListHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  serviceListName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
    flex: 1,
  },
  serviceListField: {
    alignItems: 'center',
    gap: 4,
  },
  serviceFieldLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  serviceFieldInput: {
    width: 60,
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    paddingHorizontal: 8,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
    textAlign: 'center',
  },
  serviceFieldUnit: {
    fontSize: 10,
    fontWeight: '500',
    color: COLORS.textMuted,
  },

  // ── Add service ────────────────────────────────────
  addServiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    gap: 8,
  },
  addServiceInput: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    height: 46,
    gap: 8,
  },
  addServiceTextInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text,
  },
  addServiceButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addServiceButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.white,
  },

  // ── Schedule ───────────────────────────────────────
  scheduleCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 12,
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
  },
  dayTimeSep: {
    fontSize: 14,
    color: COLORS.textMuted,
  },
  dayClosedText: {
    fontSize: 13,
    color: COLORS.textMuted,
    fontStyle: 'italic',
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
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  timeButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  timeDropdown: {
    position: 'absolute',
    top: 36,
    right: 0,
    width: 90,
    backgroundColor: COLORS.card,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 6,
    zIndex: 100,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  timeOption: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  timeOptionActive: {
    backgroundColor: COLORS.primaryLight,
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
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  reviewCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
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
    backgroundColor: COLORS.primaryLight,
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
  reviewServiceTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  reviewServiceTag: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  reviewServiceTagText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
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
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 10,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.border,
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
    shadowColor: COLORS.primaryDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  continueBtnDisabled: {
    opacity: 0.5,
  },
  continueBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.white,
  },

  // ── Success overlay ────────────────────────────────
  successOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    backgroundColor: COLORS.card,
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
    marginBottom: 8,
  },
  successSubtitle: {
    fontSize: 15,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  successButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 16,
    gap: 8,
    shadowColor: COLORS.primaryDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  successButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.white,
  },
});

export default SalonOnboardingScreen;
