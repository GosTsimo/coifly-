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
  FlatList,
} from 'react-native';
import { MaterialIcons, Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Animatable from 'react-native-animatable';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import * as Location from 'expo-location';
import { pickImage, takePhoto, imageToFormData } from '../../services/imageUploadService';
import * as salonDetailsService from '../../services/salonDetailsService';
import { useAuthStore } from '../../store/authStore';
import {
  createSalon,
  addSalonServices,
  setSalonSchedule,
  publishSalon,
  assignSalonOwnerRole,
} from '../../services/salonOnboardingService';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// ═══════════════════════════════════════════════════════════════
// ── MAP ERROR BOUNDARY ──────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
class MapErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('🗺️ [MapErrorBoundary] CRASH CARTE:', error);
    console.error('🗺️ [MapErrorBoundary] Stack:', info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={{ height: 220, backgroundColor: '#1C1C1E', borderRadius: 16, alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <Feather name="alert-triangle" size={32} color="#EF4444" />
          <Text style={{ color: '#EF4444', fontWeight: 'bold', marginTop: 8 }}>Erreur carte Google Maps</Text>
          <Text style={{ color: '#94A3B8', fontSize: 12, textAlign: 'center', marginTop: 4 }}>
            {__DEV__ ? String(this.state.error) : 'Vérifiez votre connexion et la clé API Google Maps.'}
          </Text>
        </View>
      );
    }
    return this.props.children;
  }
}

// ═══════════════════════════════════════════════════════════════
// ── MOROCCO CITIES (fallback) ───────────────────────────────
// ═══════════════════════════════════════════════════════════════
const MOROCCO_CITIES_FALLBACK = [
  'Agadir', 'Al Hoceima', 'Azrou', 'Beni Mellal', 'Berkane',
  'Berrechid', 'Casablanca', 'Chefchaouen', 'Dakhla', 'El Jadida',
  'Errachidia', 'Essaouira', 'Fès', 'Fnideq', 'Guelmim',
  'Ifrane', 'Kénitra', 'Khemisset', 'Khouribga', 'Ksar El Kebir',
  'Laâyoune', 'Larache', 'Marrakech', 'Meknès', 'Midelt',
  'Mohammedia', 'Nador', 'Ouarzazate', 'Oujda', 'Rabat',
  'Safi', 'Salé', 'Settat', 'Sidi Bennour', 'Sidi Kacem',
  'Sidi Slimane', 'Tanger', 'Tan-Tan', 'Taounate', 'Taourirt',
  'Taroudant', 'Taza', 'Tétouan', 'Tiznit', 'Zagora',
].sort();

// ═══════════════════════════════════════════════════════════════
// ── PALETTE ─────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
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
  white: '#F5ECD7',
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
  { id: 1, name: 'Coupe homme', icon: 'scissors', price: 80, duration: 30, selected: false },
  { id: 2, name: 'Barbe', icon: 'user', price: 50, duration: 15, selected: false },
  { id: 3, name: 'Coupe + barbe', icon: 'star', price: 120, duration: 45, selected: false },
  { id: 4, name: 'Dégradé', icon: 'trending-up', price: 90, duration: 45, selected: false },
  { id: 5, name: 'Rasage complet', icon: 'droplet', price: 70, duration: 30, selected: false },
  { id: 6, name: 'Soin visage homme', icon: 'smile', price: 140, duration: 45, selected: false },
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

const DURATION_OPTIONS = [
  15, 30, 45, 60, 75, 90, 105, 120, 135, 150, 165, 180, 195, 210, 225, 240,
];

const COVER_IMAGE_ASPECT = [2, 1];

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
          const isCompleted = index < currentStep;
          return (
            <React.Fragment key={step.key}>
              <View style={styles.stepItem}>
                <Animatable.View
                  animation={isCurrent ? 'pulse' : undefined}
                  iterationCount="infinite"
                  duration={2000}
                >
                  {/* Glow ring for current */}
                  {isCurrent && <View style={styles.stepGlowRing} />}
                  <View
                    style={[
                      styles.stepCircle,
                      isActive && styles.stepCircleActive,
                      isCurrent && styles.stepCircleCurrent,
                      isCompleted && styles.stepCircleCompleted,
                    ]}
                  >
                    {isCompleted ? (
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
                    isCurrent && styles.stepLabelCurrent,
                  ]}
                >
                  {step.label}
                </Text>
              </View>
              {/* Connector line */}
              {index < STEPS.length - 1 && (
                <View style={[styles.stepConnector, isActive && index < currentStep && styles.stepConnectorActive]} />
              )}
            </React.Fragment>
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
      <Text style={styles.inputLabel}>
        <Feather name={icon} size={12} color={COLORS.primary} />{' '}{label}
      </Text>
      <View style={[styles.inputWrapper, multiline && { height: 80, alignItems: 'flex-start' }]}>
        <View style={[styles.inputIconWrap, multiline && { marginTop: 10 }]}>
          <Feather name={icon} size={16} color={COLORS.primary} />
        </View>
        <TextInput
          style={[styles.textInput, multiline && { height: 70, textAlignVertical: 'top' }]}
          placeholder={placeholder}
          placeholderTextColor={COLORS.textDisabled}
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
          setShowPicker(true);
        }}
      >
        <Text style={styles.timeButtonText}>{value}</Text>
        <Feather name="chevron-down" size={14} color={COLORS.textMuted} />
      </TouchableOpacity>

      {/* Modal pour lister les heures */}
      <Modal
        visible={showPicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowPicker(false)}
      >
        <TouchableOpacity
          style={styles.timeModalOverlay}
          activeOpacity={1}
          onPress={() => setShowPicker(false)}
        >
          <Animatable.View
            animation="slideInUp"
            duration={300}
            style={styles.timeModalContainer}
          >
            <TouchableOpacity activeOpacity={1}>
              {/* Header du modal */}
              <View style={styles.timeModalHeader}>
                <Text style={styles.timeModalTitle}>Sélectionner l'heure</Text>
                <TouchableOpacity onPress={() => setShowPicker(false)}>
                  <Feather name="x" size={24} color={COLORS.text} />
                </TouchableOpacity>
              </View>

              {/* Liste des heures */}
              <FlatList
                data={TIME_OPTIONS}
                keyExtractor={(item) => item}
                numColumns={4}
                columnWrapperStyle={styles.timeModalGrid}
                renderItem={({ item: time }) => (
                  <TouchableOpacity
                    style={[
                      styles.timeModalOption,
                      time === value && styles.timeModalOptionActive,
                    ]}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      onSelect(time);
                      setShowPicker(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.timeModalOptionText,
                        time === value && styles.timeModalOptionTextActive,
                      ]}
                    >
                      {time}
                    </Text>
                  </TouchableOpacity>
                )}
                scrollEnabled
                nestedScrollEnabled
              />
            </TouchableOpacity>
          </Animatable.View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── DURATION PICKER ─────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const DurationPicker = ({ value, onSelect, enabled = true, onOpenChange }) => {
  const [showPicker, setShowPicker] = useState(false);

  const togglePicker = () => {
    const newState = !showPicker;
    setShowPicker(newState);
    if (onOpenChange) {
      onOpenChange(newState);
    }
  };

  const handleSelect = (duration) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onSelect(String(duration));
    setShowPicker(false);
    if (onOpenChange) {
      onOpenChange(false);
    }
  };

  return (
    <View>
      <TouchableOpacity
        style={[styles.durationButton, !enabled && styles.durationButtonDisabled]}
        onPress={() => {
          if (!enabled) return;
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          togglePicker();
        }}
        disabled={!enabled}
      >
        <Text style={[styles.durationButtonText, !enabled && styles.durationButtonTextDisabled]}>
          {value}
        </Text>
        <Feather name="chevron-down" size={12} color={enabled ? COLORS.textMuted : COLORS.textDisabled} />
      </TouchableOpacity>
      {showPicker && enabled && (
        <Animatable.View animation="fadeIn" duration={200} style={styles.durationDropdown}>
          <ScrollView style={{ maxHeight: 150 }} nestedScrollEnabled showsVerticalScrollIndicator={false}>
            {DURATION_OPTIONS.map((duration) => (
              <TouchableOpacity
                key={duration}
                style={[styles.durationOption, duration === parseInt(value) && styles.durationOptionActive]}
                onPress={() => handleSelect(duration)}
              >
                <Text
                  style={[styles.durationOptionText, duration === parseInt(value) && styles.durationOptionTextActive]}
                >
                  {duration} min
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
  const [mapError, setMapError] = useState(null);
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
    console.log('🗺️ [InteractiveMap] Montage du composant');
    console.log('🗺️ [InteractiveMap] PROVIDER_GOOGLE:', PROVIDER_GOOGLE);
    console.log('🗺️ [InteractiveMap] MapView:', !!MapView);
    requestUserLocation();
  }, []);

  const requestUserLocation = async () => {
    try {
      setLoading(true);
      console.log('📍 [InteractiveMap] Demande de permission localisation...');
      const { status } = await Location.requestForegroundPermissionsAsync();
      console.log('📍 [InteractiveMap] Statut permission:', status);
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
      console.error('❌ [InteractiveMap] Erreur localisation:', error?.message || error);
      console.error('❌ [InteractiveMap] Error stack:', error?.stack);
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
      ) : mapError ? (
        <View style={[styles.mapReal, { alignItems: 'center', justifyContent: 'center', padding: 16 }]}>
          <Feather name="alert-triangle" size={32} color={COLORS.error} />
          <Text style={{ color: COLORS.error, fontWeight: 'bold', marginTop: 8 }}>Erreur Google Maps</Text>
          {__DEV__ && (
            <Text style={{ color: COLORS.textMuted, fontSize: 11, textAlign: 'center', marginTop: 4 }}>{mapError}</Text>
          )}
        </View>
      ) : (
        <MapView
          ref={mapRef}
          provider={PROVIDER_GOOGLE}
          style={styles.mapReal}
          region={region}
          onPress={handleMapPress}
          onMapReady={() => console.log('🗺️ [InteractiveMap] Carte prête !')}
          onError={(e) => {
            console.error('❌ [InteractiveMap] Erreur MapView:', e?.nativeEvent);
            setMapError(e?.nativeEvent?.message || 'Erreur carte inconnue');
          }}
        >
          <Marker
            coordinate={{ latitude: pinLatitude, longitude: pinLongitude }}
            draggable
            onDragEnd={handleMarkerDragEnd}
          >
            <View style={styles.customMarker}>
              {/* Cercle principal */}
              <View style={styles.markerPin}>
                <Feather name="map-pin" size={20} color={COLORS.primary} />
              </View>
              {/* Pointe */}
              <View style={styles.markerTail} />
              {/* Ombre au sol */}
              <View style={styles.markerShadow} />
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
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.98, duration: 80, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, friction: 4, useNativeDriver: true }),
    ]).start();
    onToggle(service.id);
  };

  return (
    <Animatable.View animation="fadeInUp" delay={delay} duration={400} useNativeDriver style={{ overflow: 'visible', zIndex: isDropdownOpen ? 1000 : 1 }}>
      <Animated.View style={{ transform: [{ scale: scaleAnim }], overflow: 'visible' }}>
        <View style={[styles.serviceListItem, service.selected && styles.serviceListItemSelected]}>
          {/* Gold accent bar when selected */}
          {service.selected && <View style={styles.serviceAccentBar} />}

          {/* Checkbox */}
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

          {/* Service Icon + Name */}
          <View style={styles.serviceListInfo}>
            <View style={styles.serviceListHeader}>
              <View style={[styles.serviceIconBubble, service.selected && styles.serviceIconBubbleActive]}>
                <Feather name={service.icon} size={16} color={service.selected ? COLORS.primary : COLORS.textMuted} />
              </View>
              <Text style={[styles.serviceListName, service.selected && { color: COLORS.primary }]}>{service.name}</Text>
            </View>
          </View>

          {/* Duration Picker */}
          <View style={styles.serviceListField}>
            <Text style={styles.serviceFieldLabel}>Durée</Text>
            <DurationPicker
              value={String(service.duration)}
              onSelect={(duration) => onDurationChange(service.id, duration)}
              enabled={service.selected}
              onOpenChange={setIsDropdownOpen}
            />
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
        <View style={styles.reviewIconInner}>
          <Feather name={icon} size={14} color={COLORS.primary} />
        </View>
      </View>
      <View style={styles.reviewContent}>
        <Text style={styles.reviewLabel}>{label}</Text>
        <Text style={styles.reviewValue}>{value || '—'}</Text>
      </View>
      <Feather name="chevron-right" size={14} color={COLORS.textDisabled} />
    </View>
  </Animatable.View>
);

// ═══════════════════════════════════════════════════════════════
// ── SUCCESS OVERLAY ─────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const SuccessOverlay = ({ onDone }) => (
  <Animatable.View animation="fadeIn" duration={400} style={styles.successOverlay}>
    <Animatable.View animation="bounceIn" delay={200} duration={800}>
      <View style={styles.successRingOuter}>
        <View style={styles.successRingInner}>
          <View style={styles.successCircle}>
            <Feather name="check" size={44} color={COLORS.white} />
          </View>
        </View>
      </View>
    </Animatable.View>
    <Animatable.Text animation="fadeInUp" delay={600} style={styles.successTitle}>
      Votre salon est créé !
    </Animatable.Text>
    <Animatable.Text animation="fadeInUp" delay={700} style={styles.successSubLabel}>
      Félicitations
    </Animatable.Text>
    <Animatable.Text animation="fadeInUp" delay={800} style={styles.successSubtitle}>
      Il sera visible par les clientes après validation par notre équipe.
    </Animatable.Text>
    <Animatable.View animation="fadeInUp" delay={1000}>
      <TouchableOpacity style={styles.successButton} onPress={onDone}>
        <Feather name="home" size={18} color={COLORS.white} />
        <Text style={styles.successButtonText}>Voir mon salon</Text>
        <View style={styles.successBtnArrow}>
          <Feather name="arrow-right" size={14} color={COLORS.primary} />
        </View>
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
  const [salonPhoto, setSalonPhoto] = useState(null);

  // ── Step 2: Location ────────────────────────────────────
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [showCityDropdown, setShowCityDropdown] = useState(false);
  const [citiesList, setCitiesList] = useState(MOROCCO_CITIES_FALLBACK);
  const [citySearch, setCitySearch] = useState('');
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

  // ── Fetch Morocco cities from API ──────────────────────
  useEffect(() => {
    const fetchCities = async () => {
      try {
        const response = await fetch(
          'https://countriesnow.space/api/v0.1/countries/cities',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ country: 'morocco' }),
          }
        );
        const json = await response.json();
        if (!json.error && json.data?.length > 0) {
          setCitiesList(json.data.sort());
        }
      } catch (e) {
        // fallback list is already loaded
        console.log('[Cities] Using fallback list');
      }
    };
    fetchCities();
  }, []);

  const filteredCities = citiesList.filter((c) =>
    c.toLowerCase().includes(citySearch.toLowerCase())
  );

  const handleSelectCity = (selectedCity) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCity(selectedCity);
    setShowCityDropdown(false);
    setCitySearch('');
  };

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

  // ── Photo picker ────────────────────────────────────────
  const handlePickPhoto = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert('Photo du salon', 'Choisissez la source', [
      {
        text: 'Galerie',
        onPress: async () => {
          const image = await pickImage({ aspect: COVER_IMAGE_ASPECT, quality: 0.8 });
          if (image) setSalonPhoto(image);
        },
      },
      {
        text: 'Caméra',
        onPress: async () => {
          const image = await takePhoto({ aspect: COVER_IMAGE_ASPECT, quality: 0.8 });
          if (image) setSalonPhoto(image);
        },
      },
      { text: 'Annuler', style: 'cancel' },
    ]);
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

      console.log('🚀 [Onboarding] ═══ DÉBUT DU PROCESSUS DE CRÉATION ═══');
      console.log('👤 [Onboarding] Utilisateur:', {
        id: user.id,
        name: user.name,
        email: user.email,
      });

      // 1️⃣ Créer le salon
      console.log('📝 [Onboarding] Étape 1: Création du salon...');
      const salonData = {
        name: salonName,
        description: salonDesc,
        phone: salonPhone,
        city,
        address,
        latitude,
        longitude,
      };
      console.log('📤 [Onboarding] Données salon à envoyer:', {
        ...salonData,
        photo: salonPhoto ? 'Photo présente' : 'Pas de photo',
      });

      const salonRes = await createSalon(salonData);
      
      console.log('📥 [Onboarding] Réponse createSalon complète:', {
        success: salonRes.success,
        data: salonRes.data,
        message: salonRes.message,
        errors: salonRes.errors,
      });

      if (!salonRes.success) {
        throw new Error(salonRes.message);
      }

      const salonId = salonRes.data.id;
      console.log('✅ [Onboarding] Salon créé avec ID:', salonId);

      // 2️⃣ Assigner le rôle Salon Owner (AVANT photo pour que l'API autorise l'upload)
      console.log('👑 [Onboarding] Étape 2: Assignation du rôle Salon Owner...');
      console.log('📤 [Onboarding] Assignation pour userId:', user.id);
      
      const roleRes = await assignSalonOwnerRole(user.id);
      
      console.log('📥 [Onboarding] Réponse assignSalonOwnerRole complète:', {
        success: roleRes.success,
        data: roleRes.data,
        message: roleRes.message,
        errors: roleRes.errors,
      });

      if (!roleRes.success) {
        console.warn('[Onboarding] Attention: Rôle non assigné, mais on continue:', roleRes.message);
        // On ne lance pas une erreur, on continue avec un warning
      } else {
        console.log('✅ [Onboarding] Rôle Salon Owner assigné');
      }

      // 3️⃣ Uploader la photo du salon via le même service que SalonDetailsScreen
      if (salonPhoto) {
        console.log('📸 [Onboarding] Étape 3: Upload de la photo du salon...');

        const photoFile = imageToFormData(salonPhoto);
        console.log('🖼️ [Onboarding] photoFile construit :',
          photoFile ? `{ uri: ...${photoFile.uri?.slice(-40)}, name: ${photoFile.name}, type: ${photoFile.type} }` : '❌ NULL'
        );

        if (!photoFile) {
          throw new Error('imageToFormData a retourné null — URI manquant dans la photo du salon');
        }

        await salonDetailsService.uploadSalonPhoto(salonId, photoFile, 'Photo 1', 1);
        console.log('✅ [Onboarding] Photo du salon uploadée');
      }

      // 4️⃣ Ajouter les services
      console.log('✂️ [Onboarding] Étape 4: Ajout des services...');
      console.log('📤 [Onboarding] Services sélectionnés:', selectedServices.map(s => ({
        id: s.id,
        name: s.name,
        price: s.price,
        duration: s.duration,
        selected: s.selected,
      })));
      
      const servicesRes = await addSalonServices(salonId, selectedServices);
      
      console.log('📥 [Onboarding] Réponse addSalonServices complète:', {
        success: servicesRes.success,
        data: servicesRes.data,
        dataLength: servicesRes.data?.length,
        message: servicesRes.message,
        errors: servicesRes.errors,
      });

      if (!servicesRes.success) {
        throw new Error(servicesRes.message);
      }
      console.log('✅ [Onboarding] Services ajoutés, nombre:', servicesRes.data?.length);

      // 5️⃣ Définir les horaires
      console.log('🕐 [Onboarding] Étape 5: Définition des horaires...');
      console.log('📤 [Onboarding] Horaires à envoyer:', Object.entries(schedule).map(([day, times]) => ({
        day,
        open: times.open,
        from: times.from,
        to: times.to,
      })));
      
      const scheduleRes = await setSalonSchedule(salonId, schedule);
      
      console.log('📥 [Onboarding] Réponse setSalonSchedule complète:', {
        success: scheduleRes.success,
        data: scheduleRes.data,
        message: scheduleRes.message,
        errors: scheduleRes.errors,
      });

      if (!scheduleRes.success) {
        throw new Error(scheduleRes.message);
      }
      console.log('✅ [Onboarding] Horaires définis');

      // 5️⃣ Publier le salon
      console.log('🚀 [Onboarding] Étape 6: Publication du salon...');
      console.log('📤 [Onboarding] Publication pour salonId:', salonId);
      
      const publishRes = await publishSalon(salonId);
      
      console.log('📥 [Onboarding] Réponse publishSalon complète:', {
        success: publishRes.success,
        data: publishRes.data,
        message: publishRes.message,
        errors: publishRes.errors,
      });

      if (!publishRes.success) {
        throw new Error(publishRes.message);
      }
      console.log('🎉 [Onboarding] Salon publié avec succès!');
      console.log('🏁 [Onboarding] ═══ FIN DU PROCESSUS DE CRÉATION ═══');

      setPublishing(false);
      setPublished(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      console.error('💥 [Onboarding] ═══ ERREUR LORS DE LA CRÉATION ═══');
      console.error('❌ [Onboarding] Type d\'erreur:', error.constructor.name);
      console.error('❌ [Onboarding] Message d\'erreur:', error.message);
      console.error('❌ [Onboarding] Stack trace:', error.stack);
      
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
          {/* Gold accent line */}
          <View style={styles.headerAccent} />

          <TouchableOpacity style={styles.backButton} onPress={goBack}>
            <Feather
              name={currentStep === 0 ? 'x' : 'arrow-left'}
              size={20}
              color={COLORS.primary}
            />
          </TouchableOpacity>

          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Créer votre salon</Text>
            <Text style={styles.headerSubtitle}>
              Étape {currentStep + 1} sur {STEPS.length}
            </Text>
          </View>

          {/* Step counter badge */}
          <View style={styles.headerStepBadge}>
            <Text style={styles.headerStepBadgeText}>{currentStep + 1}/{STEPS.length}</Text>
          </View>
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
                <View style={styles.stepIconGlow}>
                  <View style={styles.stepIconCircle}>
                    <Feather name="edit-3" size={22} color={COLORS.primary} />
                  </View>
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

              {/* Photo salon */}
              <Animatable.View animation="fadeInUp" delay={400} duration={400} useNativeDriver>
                <TouchableOpacity
                  style={[styles.photoUpload, salonPhoto && styles.photoUploadFilled]}
                  onPress={handlePickPhoto}
                  activeOpacity={0.8}
                >
                  {salonPhoto ? (
                    <View style={styles.photoPreviewContainer}>
                      <Image
                        source={{ uri: salonPhoto.uri }}
                        style={styles.photoPreviewImage}
                        resizeMode="cover"
                      />
                      {/* Overlay gradient */}
                      <View style={styles.photoOverlay} />
                      {/* Edit badge */}
                      <View style={styles.photoEditBadge}>
                        <Feather name="edit-2" size={14} color={COLORS.white} />
                      </View>
                      {/* Label */}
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
                      <Text style={styles.photoUploadTitle}>Ajouter une photo</Text>
                      <Text style={styles.photoUploadText}>Galerie ou caméra · format horizontal 2:1 · JPG, PNG · 5 MB max</Text>
                    </>
                  )}
                </TouchableOpacity>
              </Animatable.View>
            </Animatable.View>
          )}

          {/* ════════ STEP 2: LOCATION ════════ */}
          {currentStep === 1 && (
            <Animatable.View animation="fadeIn" duration={400}>
              <View style={styles.stepHeader}>
                <View style={styles.stepIconGlow}>
                  <View style={styles.stepIconCircle}>
                    <Feather name="map-pin" size={22} color={COLORS.primary} />
                  </View>
                </View>
                <Text style={styles.stepTitle}>Où se situe votre salon ?</Text>
                <Text style={styles.stepSubtitle}>
                  Aidez vos clientes à vous trouver facilement.
                </Text>
              </View>

              <MapErrorBoundary>
                <InteractiveMap
                  latitude={latitude}
                  longitude={longitude}
                  onLocationChange={handleLocationChange}
                  onUseMyPosition={handleUseMyPosition}
                />
              </MapErrorBoundary>

              <Animatable.View animation="fadeInUp" delay={100} duration={400} useNativeDriver>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>
                    <Feather name="map" size={12} color={COLORS.primary} />{' '}Ville *
                  </Text>
                  <TouchableOpacity
                    style={styles.dropdownTrigger}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setShowCityDropdown(true);
                    }}
                    activeOpacity={0.7}
                  >
                    <View style={styles.inputIconWrap}>
                      <Feather name="map" size={16} color={COLORS.primary} />
                    </View>
                    <Text style={[styles.dropdownTriggerText, !city && { color: COLORS.textDisabled }]}>
                      {city || 'Sélectionner une ville'}
                    </Text>
                    <View style={styles.dropdownChevron}>
                      <Feather name="chevron-down" size={18} color={COLORS.primary} />
                    </View>
                  </TouchableOpacity>
                </View>
              </Animatable.View>

              {/* ── City Dropdown Modal ── */}
              <Modal
                visible={showCityDropdown}
                transparent
                animationType="slide"
                onRequestClose={() => setShowCityDropdown(false)}
              >
                <View style={styles.dropdownOverlay}>
                  <TouchableOpacity
                    style={styles.dropdownOverlayBg}
                    activeOpacity={1}
                    onPress={() => setShowCityDropdown(false)}
                  />
                  <View style={styles.dropdownContainer}>
                    {/* Handle */}
                    <View style={styles.dropdownHandle} />

                    {/* Header */}
                    <View style={styles.dropdownHeader}>
                      <View style={styles.dropdownHeaderIcon}>
                        <Feather name="map-pin" size={18} color={COLORS.primary} />
                      </View>
                      <Text style={styles.dropdownTitle}>Choisir une ville</Text>
                      <TouchableOpacity
                        onPress={() => setShowCityDropdown(false)}
                        style={styles.dropdownCloseBtn}
                      >
                        <Feather name="x" size={20} color={COLORS.textSecondary} />
                      </TouchableOpacity>
                    </View>

                    {/* Search */}
                    <View style={styles.dropdownSearchRow}>
                      <Feather name="search" size={16} color={COLORS.textMuted} />
                      <TextInput
                        style={styles.dropdownSearchInput}
                        placeholder="Rechercher une ville..."
                        placeholderTextColor={COLORS.textDisabled}
                        value={citySearch}
                        onChangeText={setCitySearch}
                        autoFocus
                      />
                      {citySearch.length > 0 && (
                        <TouchableOpacity onPress={() => setCitySearch('')}>
                          <Feather name="x-circle" size={16} color={COLORS.textMuted} />
                        </TouchableOpacity>
                      )}
                    </View>

                    {/* Cities list */}
                    <FlatList
                      data={filteredCities}
                      keyExtractor={(item) => item}
                      style={styles.dropdownList}
                      keyboardShouldPersistTaps="handled"
                      ListEmptyComponent={
                        <View style={styles.dropdownEmpty}>
                          <Feather name="map" size={32} color={COLORS.textDisabled} />
                          <Text style={styles.dropdownEmptyText}>Aucune ville trouvée</Text>
                        </View>
                      }
                      renderItem={({ item }) => {
                        const isSelected = item === city;
                        return (
                          <TouchableOpacity
                            style={[styles.dropdownItem, isSelected && styles.dropdownItemSelected]}
                            onPress={() => handleSelectCity(item)}
                            activeOpacity={0.6}
                          >
                            <View style={[styles.dropdownItemIcon, isSelected && styles.dropdownItemIconSelected]}>
                              <Feather
                                name={isSelected ? 'check' : 'map-pin'}
                                size={14}
                                color={isSelected ? COLORS.primary : COLORS.textMuted}
                              />
                            </View>
                            <Text style={[styles.dropdownItemText, isSelected && styles.dropdownItemTextSelected]}>
                              {item}
                            </Text>
                            {isSelected && (
                              <View style={styles.dropdownItemCheck}>
                                <Feather name="check-circle" size={16} color={COLORS.primary} />
                              </View>
                            )}
                          </TouchableOpacity>
                        );
                      }}
                    />
                  </View>
                </View>
              </Modal>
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
                <View style={styles.stepIconGlow}>
                  <View style={styles.stepIconCircle}>
                    <Feather name="scissors" size={22} color={COLORS.primary} />
                  </View>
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
                    <View style={styles.selectedBadgeIcon}>
                      <Feather name="check" size={12} color={COLORS.success} />
                    </View>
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
                <View style={styles.stepIconGlow}>
                  <View style={styles.stepIconCircle}>
                    <Feather name="clock" size={22} color={COLORS.primary} />
                  </View>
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
                <View style={styles.stepIconGlow}>
                  <View style={[styles.stepIconCircle, { backgroundColor: 'rgba(16,185,129,0.12)' }]}>
                    <Feather name="check-circle" size={22} color={COLORS.success} />
                  </View>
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
                    <View style={styles.reviewCardIconWrap}>
                      <Feather name="home" size={14} color={COLORS.primary} />
                    </View>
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
                    <View style={styles.reviewCardIconWrap}>
                      <Feather name="map-pin" size={14} color={COLORS.primary} />
                    </View>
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
                    <View style={styles.reviewCardIconWrap}>
                      <Feather name="scissors" size={14} color={COLORS.primary} />
                    </View>
                    <Text style={styles.reviewCardTitle}>
                      Services ({selectedServices.length})
                    </Text>
                  </View>
                  <View style={styles.reviewServiceTags}>
                    {selectedServices.map((s) => (
                      <View key={s.id} style={styles.reviewServiceTag}>
                        <Feather name="check" size={12} color={COLORS.primary} />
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
                    <View style={styles.reviewCardIconWrap}>
                      <Feather name="clock" size={14} color={COLORS.primary} />
                    </View>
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
          <View style={styles.bottomBarAccent} />
          {currentStep > 0 && (
            <TouchableOpacity style={styles.backBtn} onPress={goBack}>
              <View style={styles.backBtnIconWrap}>
                <Feather name="arrow-left" size={16} color={COLORS.text} />
              </View>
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
            activeOpacity={0.85}
          >
            {publishing ? (
              <ActivityIndicator color={COLORS.white} size="small" />
            ) : (
              <>
                <Text style={styles.continueBtnText}>
                  {currentStep === 4 ? 'Publier mon salon' : 'Continuer'}
                </Text>
                <View style={styles.continueBtnArrow}>
                  <Feather
                    name={currentStep === 4 ? 'check' : 'arrow-right'}
                    size={16}
                    color={currentStep === 4 ? COLORS.white : COLORS.primary}
                  />
                </View>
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
    paddingTop: 52,
    paddingBottom: 14,
    backgroundColor: '#111118',
  },
  headerAccent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 2.5,
    backgroundColor: COLORS.primary,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: 'rgba(195,156,86,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(195,156,86,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: 0.3,
  },
  headerSubtitle: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  headerStepBadge: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: 'rgba(195,156,86,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(195,156,86,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerStepBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
  },

  // ── Stepper ────────────────────────────────────────
  stepperContainer: {
    backgroundColor: '#111118',
    paddingHorizontal: 12,
    paddingBottom: 18,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.04)',
  },
  stepperRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  stepItem: {
    alignItems: 'center',
    width: 52,
  },
  stepCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#1a1a24',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.06)',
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
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 6,
  },
  stepCircleCompleted: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primaryDark,
  },
  stepGlowRing: {
    position: 'absolute',
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1.5,
    borderColor: 'rgba(195,156,86,0.25)',
    top: -6,
    left: -6,
  },
  stepConnector: {
    height: 2,
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 1,
    marginHorizontal: 2,
    marginTop: -12,
  },
  stepConnectorActive: {
    backgroundColor: COLORS.primary,
  },
  stepLabel: {
    fontSize: 9,
    color: COLORS.textDisabled,
    marginTop: 5,
    fontWeight: '600',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  stepLabelActive: {
    color: COLORS.primary,
    fontWeight: '800',
  },
  stepLabelCurrent: {
    color: COLORS.primaryLight,
  },
  progressBarBg: {
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: 3,
    backgroundColor: COLORS.primary,
    borderRadius: 2,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 4,
  },

  // ── Body ───────────────────────────────────────────
  body: {
    flex: 1,
  },
  bodyContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },

  // ── Step header ────────────────────────────────────
  stepHeader: {
    alignItems: 'center',
    marginBottom: 28,
  },
  stepIconGlow: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 1.5,
    borderColor: 'rgba(195,156,86,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  stepIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(195,156,86,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
    letterSpacing: 0.2,
  },
  stepSubtitle: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
    paddingHorizontal: 10,
  },

  // ── Form input ─────────────────────────────────────
  inputGroup: {
    marginBottom: 18,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: 8,
    marginLeft: 2,
    letterSpacing: 0.2,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#151520',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.05)',
    height: 54,
    paddingHorizontal: 14,
  },
  inputIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(195,156,86,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    color: COLORS.text,
    height: 52,
  },

  // ── City dropdown ──────────────────────────────────
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#151520',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.05)',
    height: 54,
    paddingHorizontal: 14,
  },
  dropdownTriggerText: {
    flex: 1,
    fontSize: 15,
    color: COLORS.text,
  },
  dropdownChevron: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(195,156,86,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdownOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  dropdownOverlayBg: {
    flex: 1,
  },
  dropdownContainer: {
    backgroundColor: '#111118',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: SCREEN_HEIGHT * 0.7,
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
    borderTopWidth: 2,
    borderColor: 'rgba(195,156,86,0.15)',
  },
  dropdownHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 8,
  },
  dropdownHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  dropdownHeaderIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(195,156,86,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  dropdownTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: 0.2,
  },
  dropdownCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdownSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#151520',
    marginHorizontal: 16,
    marginVertical: 12,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(195,156,86,0.12)',
  },
  dropdownSearchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text,
    height: 46,
  },
  dropdownList: {
    paddingHorizontal: 12,
  },
  dropdownEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    gap: 10,
  },
  dropdownEmptyText: {
    fontSize: 14,
    color: COLORS.textDisabled,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginVertical: 2,
  },
  dropdownItemSelected: {
    backgroundColor: 'rgba(195,156,86,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(195,156,86,0.15)',
  },
  dropdownItemIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.04)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  dropdownItemIconSelected: {
    backgroundColor: 'rgba(195,156,86,0.12)',
  },
  dropdownItemText: {
    flex: 1,
    fontSize: 15,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  dropdownItemTextSelected: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  dropdownItemCheck: {
    marginLeft: 8,
  },

  // ── Photo upload ───────────────────────────────────
  photoUpload: {
    height: 150,
    borderRadius: 16,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: 'rgba(195,156,86,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(195,156,86,0.04)',
    marginTop: 8,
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
    backgroundColor: 'rgba(195,156,86,0.1)',
    borderWidth: 1.5,
    borderColor: 'rgba(195,156,86,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  photoUploadTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  photoUploadText: {
    fontSize: 11,
    color: COLORS.textMuted,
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
    backgroundColor: 'rgba(11,11,15,0.2)',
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
    borderColor: 'rgba(195,156,86,0.3)',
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
    borderColor: 'rgba(16,185,129,0.2)',
  },
  photoLabelText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.white,
  },

  // ── Map ────────────────────────────────────────────
  mapContainer: {
    marginBottom: 20,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(195,156,86,0.15)',
  },
  mapReal: {
    height: 250,
  },
  customMarker: {
    alignItems: 'center',
  },
  markerPin: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'transparent',
    borderWidth: 2.5,
    borderColor: COLORS.transparent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 4,
    elevation: 6,
  },
  markerTail: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 10,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: COLORS.primary,
    marginTop: -1,
  },
  markerShadow: {
    width: 10,
    height: 4,
    borderRadius: 9999,
    backgroundColor: 'rgba(0, 0, 0, 0.18)',
    marginTop: 3,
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
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 5,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  mapGrid: {
    height: 200,
    borderRadius: 16,
    backgroundColor: '#1a2018',
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  mapGridLine: {
    position: 'absolute',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  mapGridLineV: {
    position: 'absolute',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  mapDistrictLabel: {
    position: 'absolute',
    fontSize: 11,
    color: 'rgba(195,156,86,0.4)',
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
    backgroundColor: 'rgba(195,156,86,0.25)',
    marginTop: -4,
  },
  mapAddressBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#151520',
    borderRadius: 12,
    padding: 12,
    marginTop: 10,
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  mapAddressText: {
    fontSize: 14,
    color: COLORS.text,
    fontWeight: '600',
    flex: 1,
  },
  myPositionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 14,
    marginTop: 10,
    gap: 8,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  myPositionText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.white,
  },
  locationConfirm: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    marginTop: 4,
    backgroundColor: 'rgba(16,185,129,0.08)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.15)',
  },
  locationConfirmText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.success,
  },

  // ── Services ───────────────────────────────────────
  selectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 16,
    paddingVertical: 10,
    backgroundColor: 'rgba(16,185,129,0.08)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.15)',
  },
  selectedBadgeIcon: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(16,185,129,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedBadgeText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.success,
  },

  // ── Services List ────────────────────────────────
  servicesList: {
    flexDirection: 'column',
    gap: 10,
    marginBottom: 16,
    overflow: 'visible',
  },
  serviceListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#151520',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.04)',
    gap: 12,
    position: 'relative',
    overflow: 'visible',
  },
  serviceListItemSelected: {
    borderColor: 'rgba(195,156,86,0.3)',
    backgroundColor: 'rgba(195,156,86,0.05)',
  },
  serviceAccentBar: {
    position: 'absolute',
    left: 0,
    top: 6,
    bottom: 6,
    width: 3,
    borderRadius: 2,
    backgroundColor: COLORS.primary,
  },
  serviceIconBubble: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.04)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceIconBubbleActive: {
    backgroundColor: 'rgba(195,156,86,0.12)',
  },
  serviceListCheckbox: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  checkboxUnchecked: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(255,255,255,0.02)',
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
    gap: 3,
    position: 'relative',
    zIndex: 1,
  },
  serviceFieldLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  serviceFieldInput: {
    width: 58,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    backgroundColor: 'rgba(255,255,255,0.03)',
    paddingHorizontal: 8,
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
  },
  serviceFieldUnit: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.textDisabled,
  },

  // ── Add service ────────────────────────────────────
  addServiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    gap: 10,
  },
  addServiceInput: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#151520',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: 14,
    height: 48,
    gap: 8,
  },
  addServiceTextInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text,
  },
  addServiceButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  addServiceButtonText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.white,
    letterSpacing: 0.3,
  },

  // ── Schedule ───────────────────────────────────────
  scheduleCard: {
    backgroundColor: '#151520',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.04)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 3,
  },
  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 14,
  },
  dayRowClosed: {
    opacity: 0.45,
  },
  dayLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dayLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
    width: 82,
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
    color: COLORS.primary,
    fontWeight: '600',
  },
  dayClosedText: {
    fontSize: 13,
    color: COLORS.textDisabled,
    fontStyle: 'italic',
    fontWeight: '500',
  },
  scheduleDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.03)',
    marginHorizontal: 14,
  },

  // ── Time picker ────────────────────────────────────
  timeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(195,156,86,0.06)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 4,
    borderWidth: 1,
    borderColor: 'rgba(195,156,86,0.12)',
  },
  timeButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  timeDropdown: {
    position: 'absolute',
    top: 38,
    right: 0,
    width: 94,
    backgroundColor: '#1a1a28',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 14,
    elevation: 8,
    zIndex: 100,
    borderWidth: 1,
    borderColor: 'rgba(195,156,86,0.15)',
  },
  timeOption: {
    paddingVertical: 9,
    paddingHorizontal: 14,
  },
  timeOptionActive: {
    backgroundColor: 'rgba(195,156,86,0.1)',
  },
  timeOptionText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  timeOptionTextActive: {
    color: COLORS.primary,
    fontWeight: '800',
  },

  // ── Time Modal ──────────────────────────────────────
  timeModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  timeModalContainer: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 32,
    maxHeight: '80%',
  },
  timeModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(195,156,86,0.1)',
  },
  timeModalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  timeModalGrid: {
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 12,
  },
  timeModalOption: {
    flex: 1,
    height: 50,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(195,156,86,0.06)',
    borderWidth: 1.5,
    borderColor: 'rgba(195,156,86,0.12)',
  },
  timeModalOptionActive: {
    backgroundColor: 'rgba(195,156,86,0.2)',
    borderColor: COLORS.primary,
  },
  timeModalOptionText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  timeModalOptionTextActive: {
    color: COLORS.primary,
  },

  // ── Duration Picker ────────────────────────────────
  durationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(195,156,86,0.06)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    minWidth: 70,
    borderWidth: 1,
    borderColor: 'rgba(195,156,86,0.12)',
  },
  durationButtonDisabled: {
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderColor: 'rgba(255,255,255,0.04)',
  },
  durationButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  durationButtonTextDisabled: {
    color: COLORS.textDisabled,
  },
  durationDropdown: {
    position: 'absolute',
    top: 32,
    right: 0,
    width: 100,
    backgroundColor: '#1a1a28',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 14,
    elevation: 10,
    zIndex: 9999,
    borderWidth: 1,
    borderColor: 'rgba(195,156,86,0.15)',
  },
  durationOption: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  durationOptionActive: {
    backgroundColor: 'rgba(195,156,86,0.1)',
  },
  durationOptionText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  durationOptionTextActive: {
    color: COLORS.primary,
    fontWeight: '800',
  },

  // ── Review ─────────────────────────────────────────
  reviewCard: {
    backgroundColor: '#151520',
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.04)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 3,
  },
  reviewCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.04)',
  },
  reviewCardIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: 'rgba(195,156,86,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewCardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: 0.2,
  },
  reviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  reviewIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: 'rgba(195,156,86,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(195,156,86,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  reviewIconInner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewContent: {
    flex: 1,
  },
  reviewLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  reviewValue: {
    fontSize: 14,
    color: COLORS.text,
    fontWeight: '700',
    marginTop: 1,
  },
  reviewServiceTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  reviewServiceTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(195,156,86,0.08)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: 'rgba(195,156,86,0.12)',
  },
  reviewServiceTagText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  reviewScheduleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.02)',
  },
  reviewDayName: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  reviewDayTime: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primary,
  },

  // ── Bottom bar ─────────────────────────────────────
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    paddingBottom: 32,
    backgroundColor: '#111118',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.04)',
    gap: 10,
    position: 'relative',
  },
  bottomBarAccent: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    height: 1.5,
    backgroundColor: 'rgba(195,156,86,0.15)',
    borderRadius: 1,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    gap: 8,
  },
  backBtnIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnText: {
    fontSize: 14,
    fontWeight: '700',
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
    gap: 10,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 5,
  },
  continueBtnDisabled: {
    opacity: 0.4,
  },
  continueBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.white,
    letterSpacing: 0.3,
  },
  continueBtnArrow: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Success overlay ────────────────────────────────
  successOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    backgroundColor: COLORS.background,
  },
  successRingOuter: {
    width: 130,
    height: 130,
    borderRadius: 65,
    borderWidth: 1.5,
    borderColor: 'rgba(16,185,129,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 28,
  },
  successRingInner: {
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 1.5,
    borderColor: 'rgba(16,185,129,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  successCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: COLORS.success,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.success,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 8,
  },
  successTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  successSubLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
    marginTop: 4,
    marginBottom: 8,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  successSubtitle: {
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 36,
  },
  successButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 28,
    paddingVertical: 16,
    borderRadius: 16,
    gap: 10,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 5,
  },
  successButtonText: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.white,
    flex: 1,
  },
  successBtnArrow: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default SalonOnboardingScreen;
