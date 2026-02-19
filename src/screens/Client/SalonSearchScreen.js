import React, { useState, useCallback, useRef, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Image,
  FlatList,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  StatusBar,
  RefreshControl,
  Animated,
  Keyboard,
  Alert,
  ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialIcons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Animatable from 'react-native-animatable';
import MapView, { Marker, PROVIDER_OPENSTREETMAP } from 'react-native-maps';
import * as Location from 'expo-location';
import {
  searchSalons,
  searchSalonsNearby,
  toggleSalonFavorite,
  getSalonCategories,
  mapApiSalonToUI,
  loadInitialData,
} from '../../services/salonsService';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Image placeholder par défaut
const DEFAULT_SALON_IMAGE = 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=800';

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
  { id: 'open', label: 'Ouvert maintenant', icon: 'schedule' },
  { id: 'rating', label: 'Meilleure note', icon: 'star' },
  { id: 'price', label: 'Prix bas', icon: 'attach-money' },
  { id: 'distance', label: 'Distance', icon: 'near-me' },
  { id: 'femme', label: 'Femme', icon: 'face' },
  { id: 'barber', label: 'Barber', icon: 'content-cut' },
];

// ── FILTER CHIP ─────────────────────────────────────────────
const FilterChip = ({ filter, isActive, onPress }) => (
  <TouchableOpacity
    style={[styles.filterChip, isActive && styles.filterChipActive]}
    onPress={() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onPress(filter.id);
    }}
    activeOpacity={0.7}
  >
    <MaterialIcons
      name={filter.icon}
      size={16}
      color={isActive ? COLORS.white : COLORS.textMuted}
    />
    <Text style={[styles.filterChipText, isActive && styles.filterChipTextActive]}>
      {filter.label}
    </Text>
  </TouchableOpacity>
);

// ── SALON CARD (List Mode) ──────────────────────────────────
const SalonListCard = ({ salon, onPress, onFavoritePress }) => {
  const heartRef = useRef(null);

  const handleFavorite = () => {
    heartRef.current?.bounceIn(400);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onFavoritePress(salon.id);
  };

  return (
    <TouchableOpacity
      style={styles.salonCard}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress(salon.id);
      }}
      activeOpacity={0.8}
    >
      {/* Image */}
      <View style={styles.salonImageWrapper}>
        {salon.image && salon.image.trim() ? (
          <Image 
            source={{ uri: salon.image }} 
            style={styles.salonImage}
          />
        ) : (
          <Image 
            source={{ uri: DEFAULT_SALON_IMAGE }} 
            style={styles.salonImage}
          />
        )}
        {/* Badge ouvert/fermé */}
        <View style={[styles.salonBadge, salon.is_open ? styles.badgeOpen : styles.badgeClosed]}>
          <View style={salon.is_open ? styles.pulseGreen : styles.pulseRed} />
          <Text style={[styles.salonBadgeText, !salon.is_open && { color: COLORS.error }]}>
            {salon.is_open ? 'Ouvert' : 'Fermé'}
          </Text>
        </View>
      </View>

      {/* Info */}
      <View style={styles.salonInfo}>
        {/* Row 1: Nom + Favori */}
        <View style={styles.salonNameRow}>
          <Text style={styles.salonName} numberOfLines={1}>{salon.name}</Text>
          <Animatable.View ref={heartRef}>
            <TouchableOpacity
              onPress={handleFavorite}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <MaterialIcons
                name={salon.is_favorite ? 'favorite' : 'favorite-border'}
                size={22}
                color={salon.is_favorite ? '#FF4757' : COLORS.border}
              />
            </TouchableOpacity>
          </Animatable.View>
        </View>

        {/* Row 2: Rating + Avis */}
        <View style={styles.salonRatingRow}>
          <MaterialIcons name="star" size={15} color={COLORS.primaryLight} />
          <Text style={styles.salonRating}>{salon.rating}</Text>
          <Text style={styles.salonReviews}>({salon.reviews_count})</Text>
          <View style={styles.chipDot} />
          <MaterialIcons name="place" size={14} color={COLORS.textMuted} />
          <Text style={styles.salonDistance}>{salon.distance}</Text>
        </View>

        {/* Row 3: Adresse */}
        <Text style={styles.salonAddress} numberOfLines={1}>{salon.address}</Text>

        {/* Row 4: Prix */}
        <View style={styles.salonPriceRow}>
          <Text style={styles.salonPriceLabel}>À partir de </Text>
          <Text style={styles.salonPrice}>{salon.price_from} MAD</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

// ── SKELETON CARD ───────────────────────────────────────────
const SkeletonCard = () => (
  <View style={styles.skeletonCard}>
    <View style={styles.skeletonImage} />
    <View style={styles.skeletonInfo}>
      <View style={[styles.skeletonLine, { width: '70%' }]} />
      <View style={[styles.skeletonLine, { width: '50%', marginTop: 8 }]} />
      <View style={[styles.skeletonLine, { width: '80%', marginTop: 8 }]} />
      <View style={[styles.skeletonLine, { width: '40%', marginTop: 8 }]} />
    </View>
  </View>
);

// ═══════════════════════════════════════════════════════════════
// ── MAIN SCREEN ─────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const SalonSearchScreen = ({ navigation }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilters, setActiveFilters] = useState([]);
  const [salons, setSalons] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'map'
  const [refreshing, setRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [categories, setCategories] = useState([]);
  const [userLocation, setUserLocation] = useState(null);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [locationPermission, setLocationPermission] = useState(null);
  const searchInputRef = useRef(null);
  const mapRef = useRef(null);
  const initRunRef = useRef(false); // Ref pour tracker si l'init a déjà été faite

  // ── Demander la permission de localisation ──────
  const requestLocationPermission = useCallback(async () => {
    try {
      setLoadingLocation(true);
      console.log('[SalonSearchScreen] 📍 Demande de permission de localisation...');
      
      const { status } = await Location.requestForegroundPermissionsAsync();
      setLocationPermission(status);
      
      if (status !== 'granted') {
        Alert.alert(
          'Permission refusée',
          'Autorisez la localisation pour trouver les salons près de vous.',
          [
            { text: 'Paramètres', onPress: () => Location.requestForegroundPermissionsAsync() },
            { text: 'Plus tard', style: 'cancel' }
          ]
        );
        console.log('[SalonSearchScreen] ❌ Permission de localisation refusée');
        return null;
      }
      
      console.log('[SalonSearchScreen] ✅ Permission accordée, récupération de la position...');
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      
      const userCoords = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };
      
      setUserLocation(userCoords);
      console.log('[SalonSearchScreen] 📍 Position obtenue:', userCoords);
      
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      return userCoords;
    } catch (err) {
      console.error('[SalonSearchScreen] ⚠️ Erreur localisation:', err?.message);
      console.log('[SalonSearchScreen] ℹ️ Continuant sans localisation...');
      // Ne pas afficher d'alerte - on continue sans localisation
      setUserLocation(null);
      return null;
    } finally {
      setLoadingLocation(false);
    }
  }, []);

  // ── Charger les données au montage ──────
  const loadSalons = useCallback(async (coords = null) => {
    try {
      console.log('[SalonSearchScreen] 📂 loadSalons START - coords:', coords);
      setError(null);
      setIsLoading(true); // Assurer que le loading state est à true
      
      let data;
      if (coords) {
        // Rechercher les salons proches avec localisation
        console.log('[SalonSearchScreen] 🔍 Recherche des salons proches de:', coords);
        data = await searchSalonsNearby(coords.latitude, coords.longitude, { per_page: 50 });
      } else {
        // Charger tous les salons
        console.log('[SalonSearchScreen] 🔍 Chargement de tous les salons');
        data = await loadInitialData();
      }
      
      // LOG RÉPONSE BRUTE DE L'API
      console.log('[SalonSearchScreen] 📡 Réponse brute de l\'API:', JSON.stringify(data, null, 2));
      console.log('[SalonSearchScreen] 📦 Structure salons (avant mapping):', data.salons);
      
      // Log chaque salon brut
      if (data.salons && data.salons.length > 0) {
        console.log('[SalonSearchScreen] 🔍 Salons bruts de l\'API:');
        data.salons.forEach((s, idx) => {
          console.log(`[SalonSearchScreen]   [${idx + 1}] Salon brut:`, s);
        });
      }
      
      const mappedSalons = (data.salons || []);
      console.log('[SalonSearchScreen] 📝 Avant setSalons:', mappedSalons.length, 'salons');
      setSalons(mappedSalons);
      setCategories(data.categories || []);
      console.log('[SalonSearchScreen] ✨ Après setSalons');
      
      // LOGS DÉTAILLÉS des salons avec coordonnées
      console.log('[SalonSearchScreen] 📊 Détails des salons chargés:');
      mappedSalons.forEach((s, idx) => {
        const hasValidCoords = !!(s.latitude && s.longitude);
        console.log(
          `[SalonSearchScreen]   [${idx + 1}] ${s.name} (ID: ${s.id})`,
          {
            latitude: s.latitude,
            longitude: s.longitude,
            hasValidCoords,
            coordStatus: hasValidCoords ? '✅ Valides' : '❌ Manquantes ou (0,0)',
            address: s.address,
            rating: s.rating,
            allProperties: Object.keys(s),
          }
        );
        // Afficher l'objet complet du salon
        console.log(`[SalonSearchScreen]   [${idx + 1}] Objet salon complet:`, s);
      });
      
      // Récupérer les IDs des favoris
      const favoriteIds = mappedSalons
        .filter(s => s.is_favorite)
        .map(s => s.id);
      // ⚠️ NE PAS écraser les favoris d'AsyncStorage
      // setFavorites(favoriteIds);
      
      const salonsAvecCoords = mappedSalons.filter(s => s.latitude && s.longitude);
      console.log('[SalonSearchScreen] ✅ Salons chargés:', mappedSalons.length, 'avec coordonnées:', salonsAvecCoords.length);
      console.log('[SalonSearchScreen] 📂 loadSalons END - isLoading sera false après finally');
    } catch (err) {
      console.error('[SalonSearchScreen] ❌ Erreur chargement salons:', err);
      setError('Erreur lors du chargement des salons');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // ── Initialisation ──────
  useEffect(() => {
    if (initRunRef.current) return;
    initRunRef.current = true;
    
    console.log('[SalonSearchScreen] 🚀 Initialisation de l\'écran');
    
    const init = async () => {
      // 1️⃣ Charger les favoris depuis AsyncStorage en PREMIER
      try {
        const storedFavorites = await AsyncStorage.getItem('salon_favorite_ids');
        if (storedFavorites) {
          const parsedFavorites = JSON.parse(storedFavorites);
          setFavorites(parsedFavorites);
          console.log('✅ [SalonSearchScreen] Favoris pré-chargés depuis AsyncStorage:', parsedFavorites);
        }
      } catch (error) {
        console.error('❌ [SalonSearchScreen] Erreur pré-chargement favoris:', error);
      }
      
      // 2️⃣ Puis charger les salons (ne vont pas écrase les favoris)
      loadSalons(null);
      
      // 3️⃣ Demander la localisation en arrière-plan
      requestLocationPermission().then((coords) => {
        if (coords && mapRef.current) {
          console.log('[SalonSearchScreen] 📍 Position obtenue, recentrage de la carte');
          mapRef.current.animateToRegion({
            latitude: coords.latitude,
            longitude: coords.longitude,
            latitudeDelta: 0.1,
            longitudeDelta: 0.1,
          }, 1000);
        }
      });
    };
    
    init();
    
  }, []);

  // ── Recentrer sur ma position ──────
  const recenterOnUserLocation = useCallback(async () => {
    if (!mapRef.current) return;
    
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    if (userLocation) {
      mapRef.current.animateToRegion({
        latitude: userLocation.latitude,
        longitude: userLocation.longitude,
        latitudeDelta: 0.1,
        longitudeDelta: 0.1,
      }, 1000);
    } else {
      // Redemander la localisation
      const coords = await requestLocationPermission();
      if (coords && mapRef.current) {
        mapRef.current.animateToRegion({
          latitude: coords.latitude,
          longitude: coords.longitude,
          latitudeDelta: 0.1,
          longitudeDelta: 0.1,
        }, 1000);
        // Recharger les salons proches
        await loadSalons(coords);
      }
    }
  }, [userLocation, requestLocationPermission, loadSalons]);

  // ── Recherche avec API ─────────────────
  const performSearch = useCallback(async (query, filters) => {
    try {
      setIsLoading(true);
      setError(null);
      
      const params = {};
      if (query.trim()) {
        params.q = query;
      }
      
      // Ajouter la localisation si disponible
      if (userLocation) {
        params.latitude = userLocation.latitude;
        params.longitude = userLocation.longitude;
      }
      
      // Appliquer les filtres catégorie
      if (filters.includes('femme')) {
        params.category = params.category ? [...params.category, 'femme'] : ['femme'];
      }
      if (filters.includes('barber')) {
        params.category = params.category ? [...params.category, 'barber'] : ['barber'];
      }
      
      // Filtres booléens
      if (filters.includes('open')) {
        params.is_open = true;
      }
      
      // Tri
      if (filters.includes('rating')) {
        params.sort = 'rating';
      } else if (filters.includes('price')) {
        params.sort = 'price';
      } else if (filters.includes('distance')) {
        params.sort = 'distance';
      }
      
      const response = await searchSalons(params);
      const mappedSalons = (response.salons || []).map(s => mapApiSalonToUI(s));
      setSalons(mappedSalons);
      
      console.log('[SalonSearchScreen] Recherche effectuée:', mappedSalons.length);
    } catch (err) {
      console.error('[SalonSearchScreen] Erreur recherche:', err);
      setError('Erreur lors de la recherche');
    } finally {
      setIsLoading(false);
    }
  }, [userLocation]);

  // ── Filtrage côté client (les résultats API sont déjà filtrés) ─
  const filteredSalons = useMemo(() => {
    // Mise à jour des favoris côté client
    const updated = salons.map(s => ({
      ...s,
      is_favorite: favorites.includes(s.id),
    }));
    console.log('[SalonSearchScreen] 🎯 useMemo filteredSalons recalculé:', updated.length, 'salons');
    return updated;
  }, [salons, favorites]);

  // ── Handlers ────────────────────────────
  const handleFilterToggle = (filterId) => {
    setActiveFilters(prev => {
      const newFilters = prev.includes(filterId)
        ? prev.filter(f => f !== filterId)
        : [...prev, filterId];
      
      // Effectuer la recherche avec les nouveaux filtres
      performSearch(searchQuery, newFilters);
      return newFilters;
    });
  };

  const handleSearchChange = (text) => {
    setSearchQuery(text);
    // Effectuer la recherche en temps réel (debounce conseillé en production)
    if (text.trim() || activeFilters.length > 0) {
      performSearch(text, activeFilters);
    } else {
      // Recharger tous les salons avec localisation si disponible
      loadSalons(userLocation);
    }
  };

  const handleSalonPress = (salonId) => {
    navigation.navigate('SalonDetail', { salonId });
  };

  const handleFavoritePress = async (salonId) => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      
      // Mettre à jour localement
      const updatedFavorites = favorites.includes(salonId)
        ? favorites.filter(id => id !== salonId)
        : [...favorites, salonId];
      
      setFavorites(updatedFavorites);
      
      // Persister dans AsyncStorage
      await AsyncStorage.setItem('salon_favorite_ids', JSON.stringify(updatedFavorites));
      console.log('[SalonSearchScreen] ✅ Favoris mis à jour et sauvegardés:', updatedFavorites);
      
      // Appel API pour toggle favoris (optionnel si l'API n'est pas implémentée)
      try {
        await toggleSalonFavorite(salonId);
      } catch (apiErr) {
        console.warn('[SalonSearchScreen] ⚠️ Erreur API favoris (local update apliqué):', apiErr);
      }
    } catch (err) {
      console.error('[SalonSearchScreen] ❌ Erreur favoris:', err);
      Alert.alert('Erreur', 'Impossible de mettre à jour les favoris');
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadSalons(userLocation).then(() => setRefreshing(false));
  }, [loadSalons, userLocation]);

  const handleClearSearch = () => {
    setSearchQuery('');
    setActiveFilters([]);
    loadSalons(userLocation);
    searchInputRef.current?.focus();
  };

  // ── Rendu carte (placeholder) ──────────
  // Calculer la région initiale de la carte
  const getInitialRegion = useCallback(() => {
    // Priorité 1: Position de l'utilisateur
    if (userLocation) {
      return {
        latitude: userLocation.latitude,
        longitude: userLocation.longitude,
        latitudeDelta: 0.1,
        longitudeDelta: 0.1,
      };
    }
    
    // Priorité 2: Centrer sur les salons trouvés
    if (filteredSalons.length > 0) {
      const lats = filteredSalons.map(s => s.latitude || 33.5731).filter(Boolean);
      const lngs = filteredSalons.map(s => s.longitude || -7.5898).filter(Boolean);
      
      if (lats.length > 0 && lngs.length > 0) {
        const minLat = Math.min(...lats);
        const maxLat = Math.max(...lats);
        const minLng = Math.min(...lngs);
        const maxLng = Math.max(...lngs);
        
        const latDelta = Math.max((maxLat - minLat) * 1.3, 0.1);
        const lngDelta = Math.max((maxLng - minLng) * 1.3, 0.1);
        
        return {
          latitude: (minLat + maxLat) / 2,
          longitude: (minLng + maxLng) / 2,
          latitudeDelta: latDelta,
          longitudeDelta: lngDelta,
        };
      }
    }
    
    // Priorité 3: Région par défaut (Casablanca)
    return {
      latitude: 33.5731,
      longitude: -7.5898,
      latitudeDelta: 0.5,
      longitudeDelta: 0.5,
    };
  }, [userLocation, filteredSalons]);

  const handleMapMarkerPress = useCallback((salon) => {
    console.log('[SalonSearchScreen] 📍 Marqueur cliqué:', {
      id: salon.id,
      name: salon.name,
      latitude: salon.latitude,
      longitude: salon.longitude,
    });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    handleSalonPress(salon.id);
  }, []);

  const renderMapView = () => {
    const salonsAvecCoords = filteredSalons.filter(s => s.latitude && s.longitude);
    console.log('[SalonSearchScreen] 🗺️ Rendu carte');
    console.log('[SalonSearchScreen] 🗺️   Nombre total de salons:', filteredSalons.length);
    console.log('[SalonSearchScreen] 🗺️   Salons avec coordonnées valides:', salonsAvecCoords.length);
    console.log('[SalonSearchScreen] 🗺️   Détails de chaque salon:');
    filteredSalons.forEach((s, idx) => {
      const hasCoords = !!(s.latitude && s.longitude);
      console.log(`[SalonSearchScreen] 🗺️     [${idx + 1}] ${s.name}:`, {
        id: s.id,
        lat: s.latitude,
        lng: s.longitude,
        hasCoords,
        status: hasCoords ? '✅ Affichera' : '❌ Pas affiché'
      });
    });
    
    return (
    <View style={styles.mapContentContainer}>
      <View style={styles.mapContainer}>
        {isLoading || loadingLocation ? (
          <View style={[styles.mapReal, { alignItems: 'center', justifyContent: 'center' }]}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={{ marginTop: 8, color: COLORS.textMuted, fontSize: 14, fontWeight: '500' }}>
              {loadingLocation ? '📍 Localisation en cours...' : 'Chargement de la carte...'}
            </Text>
          </View>
        ) : (
          <MapView
            ref={mapRef}
            provider={PROVIDER_OPENSTREETMAP}
            style={styles.mapReal}
            initialRegion={getInitialRegion()}
            scrollEnabled={true}
            zoomEnabled={true}
            showsUserLocation={false}
          >
            {/* Marqueur de la position de l'utilisateur */}
            {userLocation && (
              <Marker
                coordinate={{
                  latitude: userLocation.latitude,
                  longitude: userLocation.longitude,
                }}
                title="Vous êtes ici"
                description="Votre position actuelle"
              >
                <View style={styles.userMarker}>
                  <Animatable.View
                    animation="pulse"
                    iterationCount="infinite"
                    duration={2000}
                    style={styles.userMarkerPulse}
                  />
                  <View style={styles.userMarkerDot}>
                    <MaterialIcons name="person-pin-circle" size={32} color={COLORS.primary} />
                  </View>
                </View>
              </Marker>
            )}
            
            {/* Marqueurs des salons */}
            {filteredSalons.length > 0 && (
              filteredSalons.map((salon) => {
                const hasCoords = salon.latitude && salon.longitude;
                if (!hasCoords) {
                  console.log('[SalonSearchScreen] ⚠️  Salon sans coordonnées valides (pas affiché):', {
                    id: salon.id,
                    name: salon.name,
                    latitude: salon.latitude,
                    longitude: salon.longitude,
                    city: salon.address,
                  });
                } else {
                  console.log('[SalonSearchScreen] ✅ Marqueur affiché pour:', {
                    id: salon.id,
                    name: salon.name,
                    latitude: salon.latitude,
                    longitude: salon.longitude,
                  });
                }
                return hasCoords ? (
                  <Marker
                    key={salon.id}
                    coordinate={{
                      latitude: salon.latitude,
                      longitude: salon.longitude,
                    }}
                    title={salon.name}
                    description={`⭐ ${salon.rating} • ${salon.address}`}
                    onPress={() => handleMapMarkerPress(salon)}
                  >
                    <View style={styles.mapMarker}>
                      <View style={styles.mapMarkerInner}>
                        <MaterialIcons name="location-on" size={20} color={COLORS.white} />
                      </View>
                    </View>
                  </Marker>
                ) : null;
              })
            )}
          </MapView>
        )}
      </View>

      {/* Bouton recentrer sur ma position */}
      {!isLoading && !loadingLocation && (
        <TouchableOpacity
          style={styles.recenterBtn}
          onPress={recenterOnUserLocation}
          activeOpacity={0.8}
        >
          <Animatable.View animation="pulse" iterationCount="infinite" duration={2000}>
            <MaterialIcons name="my-location" size={24} color={COLORS.primaryDark} />
          </Animatable.View>
        </TouchableOpacity>
      )}

      {/* Bottom sheet contrôles */}
      <View style={styles.mapBottomSheet}>
        <View style={styles.mapBottomSheetContent}>
          <View style={styles.mapBottomSheetHeader}>
            <View>
              <Text style={styles.mapBottomSheetTitle}>
                {filteredSalons.length} salon{filteredSalons.length > 1 ? 's' : ''}
              </Text>
              <Text style={styles.mapBottomSheetSubtitle}>
                {userLocation ? '📍 À proximité de vous' : 'Cliquez sur un marqueur'}
              </Text>
            </View>
            
            {/* Bouton pour mode liste */}
            <TouchableOpacity
              style={styles.mapSwitchBtnSmall}
              onPress={() => setViewMode('list')}
              activeOpacity={0.8}
            >
              <MaterialIcons name="list" size={20} color={COLORS.primaryDark} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
    );
  };

  // ── Rendu liste ────────────────────────
  const renderListItem = useCallback(({ item, index }) => (
    <Animatable.View animation="fadeInUp" delay={index * 80} duration={400} useNativeDriver>
      <SalonListCard
        salon={item}
        onPress={handleSalonPress}
        onFavoritePress={handleFavoritePress}
      />
    </Animatable.View>
  ), [favorites]);

  const renderEmpty = () => {
    // Afficher l'erreur si présente
    if (error && !isLoading) {
      return (
        <View style={styles.emptyContainer}>
          <View style={[styles.emptyIconWrapper, { backgroundColor: '#FDEDEC' }]}>
            <MaterialIcons name="error-outline" size={56} color={COLORS.error} />
          </View>
          <Text style={[styles.emptyTitle, { color: COLORS.error }]}>Erreur de chargement</Text>
          <Text style={styles.emptyText}>{error}</Text>
          <TouchableOpacity
            style={[styles.emptyClearBtn, { backgroundColor: COLORS.error }]}
            onPress={onRefresh}
          >
            <Text style={styles.emptyClearBtnText}>Réessayer</Text>
          </TouchableOpacity>
        </View>
      );
    }

    // Empty state normal
    return (
      <View style={styles.emptyContainer}>
        <MaterialIcons name="search-off" size={56} color={COLORS.border} />
        <Text style={styles.emptyTitle}>Aucun salon trouvé</Text>
        <Text style={styles.emptyText}>
          Essayez de modifier vos critères de recherche
        </Text>
        {activeFilters.length > 0 && (
          <TouchableOpacity
            style={styles.emptyClearBtn}
            onPress={() => {
              setActiveFilters([]);
              setSearchQuery('');
              loadSalons();
            }}
          >
            <Text style={styles.emptyClearBtnText}>Effacer les filtres</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  const renderFooter = () => {
    if (isLoading) {
      return (
        <View style={styles.footerLoader}>
          {[0, 1].map(i => <SkeletonCard key={i} />)}
        </View>
      );
    }
    return <View style={{ height: 24 }} />;
  };

  const renderHeader = () => (
    <View style={styles.listHeader}>
      <Text style={styles.resultsCount}>
        {filteredSalons.length} salon{filteredSalons.length > 1 ? 's' : ''} trouvé{filteredSalons.length > 1 ? 's' : ''}
      </Text>
    </View>
  );

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />

      {/* ── HEADER FIXE ──────────────────────── */}
      <View style={styles.header}>
        {/* Row 1: Back + Search bar + Filter */}
        <View style={styles.searchRow}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <MaterialIcons name="arrow-back" size={24} color={COLORS.text} />
          </TouchableOpacity>

          <View style={styles.searchBar}>
            <MaterialIcons name="search" size={20} color={COLORS.textMuted} />
            <TextInput
              ref={searchInputRef}
              style={styles.searchInput}
              placeholder="Rechercher un salon ou service"
              placeholderTextColor={COLORS.textMuted}
              value={searchQuery}
              onChangeText={handleSearchChange}
              returnKeyType="search"
              onSubmitEditing={() => Keyboard.dismiss()}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={handleClearSearch}>
                <MaterialIcons name="close" size={18} color={COLORS.textMuted} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Row 2: Filters */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtersContainer}
          scrollEventThrottle={16}
        >
          {FILTERS.map(filter => (
            <FilterChip
              key={filter.id}
              filter={filter}
              isActive={activeFilters.includes(filter.id)}
              onPress={handleFilterToggle}
            />
          ))}
        </ScrollView>

        {/* Row 3: Toggle List/Map */}
        <View style={styles.toggleRow}>
          <View style={styles.toggleContainer}>
            <TouchableOpacity
              style={[styles.toggleBtn, viewMode === 'list' && styles.toggleBtnActive]}
              onPress={() => setViewMode('list')}
            >
              <MaterialIcons
                name="view-list"
                size={18}
                color={viewMode === 'list' ? COLORS.white : COLORS.textMuted}
              />
              <Text style={[styles.toggleText, viewMode === 'list' && styles.toggleTextActive]}>
                Liste
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.toggleBtn, viewMode === 'map' && styles.toggleBtnActive]}
              onPress={() => setViewMode('map')}
            >
              <MaterialIcons
                name="map"
                size={18}
                color={viewMode === 'map' ? COLORS.white : COLORS.textMuted}
              />
              <Text style={[styles.toggleText, viewMode === 'map' && styles.toggleTextActive]}>
                Carte
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* ── CONTENU ──────────────────────────── */}
      {viewMode === 'list' ? (
        <FlatList
          data={filteredSalons}
          keyExtractor={item => item.id.toString()}
          renderItem={renderListItem}
          ListHeaderComponent={renderHeader}
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={renderFooter}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[COLORS.primary]}
              tintColor={COLORS.primary}
            />
          }
          keyboardShouldPersistTaps="handled"
          onScrollBeginDrag={() => Keyboard.dismiss()}
        />
      ) : (
        renderMapView()
      )}
    </View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── STYLES ──────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  // ── Header ────────────────────────────
  header: {
    backgroundColor: COLORS.background,
    paddingTop: 48,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    marginBottom: 12,
    gap: 8,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    backgroundColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: COLORS.text,
    fontWeight: '500',
    paddingVertical: 0,
  },

  // ── Filters ───────────────────────────
  filtersContainer: {
    paddingHorizontal: 12,
    paddingBottom: 10,
    gap: 8,
    minWidth: '100%',
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: COLORS.card,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  filterChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  filterChipTextActive: {
    color: COLORS.white,
  },

  // ── Toggle List/Map ───────────────────
  toggleRow: {
    alignItems: 'center',
    paddingBottom: 8,
  },
  toggleContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.border,
    borderRadius: 12,
    padding: 3,
  },
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 10,
  },
  toggleBtnActive: {
    backgroundColor: COLORS.primary,
    elevation: 2,
    shadowColor: COLORS.primaryDark,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
  toggleText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  toggleTextActive: {
    color: COLORS.white,
  },

  // ── List ──────────────────────────────
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 24,
    flexGrow: 1,
  },
  listHeader: {
    paddingVertical: 12,
  },
  resultsCount: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textMuted,
  },

  // ── Salon Card ────────────────────────
  salonCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    marginBottom: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
  },
  salonImageWrapper: {
    position: 'relative',
    marginRight: 14,
  },
  salonImage: {
    width: 100,
    height: 110,
    borderRadius: 12,
    backgroundColor: COLORS.border,
  },
  salonBadge: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.95)',
  },
  badgeOpen: {},
  badgeClosed: {},
  salonBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.success,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  pulseGreen: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.success,
  },
  pulseRed: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.error,
  },
  salonInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  salonNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  salonName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginRight: 8,
  },
  salonRatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 3,
  },
  salonRating: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  salonReviews: {
    fontSize: 13,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  chipDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: COLORS.textMuted,
    marginHorizontal: 4,
  },
  salonDistance: {
    fontSize: 13,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  salonAddress: {
    fontSize: 13,
    color: COLORS.textMuted,
    fontWeight: '400',
    marginBottom: 6,
  },
  salonPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  salonPriceLabel: {
    fontSize: 13,
    color: COLORS.textMuted,
    fontWeight: '400',
  },
  salonPrice: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.primary,
  },

  // ── Skeleton ──────────────────────────
  skeletonCard: {
    flexDirection: 'row',
    padding: 12,
    marginBottom: 12,
    borderRadius: 16,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  skeletonImage: {
    width: 100,
    height: 110,
    borderRadius: 12,
    backgroundColor: COLORS.border,
    marginRight: 14,
  },
  skeletonInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  skeletonLine: {
    height: 14,
    borderRadius: 7,
    backgroundColor: COLORS.border,
  },

  // ── Empty State ───────────────────────
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
    paddingHorizontal: 32,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 8,
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 20,
  },
  emptyClearBtn: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
  },
  emptyClearBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.white,
  },

  // ── Carte interactive ──────────────────
  mapContentContainer: {
    flex: 1,
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
    backgroundColor: '#F0F0F0',
    borderRadius: 16,
    overflow: 'hidden',
    marginHorizontal: 12,
    marginTop: 8,
    marginBottom: 80,
  },
  mapReal: {
    flex: 1,
    width: '100%',
  },
  
  // Marqueur utilisateur
  userMarker: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 60,
    height: 60,
  },
  userMarkerPulse: {
    position: 'absolute',
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.primary,
    opacity: 0.3,
  },
  userMarkerDot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  // Bouton recentrer
  recenterBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.card,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  
  // Marqueurs salons
  mapMarker: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapMarkerInner: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: COLORS.white,
    elevation: 5,
    shadowColor: COLORS.primaryDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  
  // Bottom sheet
  mapBottomSheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 16,
    paddingHorizontal: 20,
    paddingBottom: 20,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  mapBottomSheetContent: {
    gap: 0,
  },
  mapBottomSheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  mapBottomSheetTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 2,
  },
  mapBottomSheetSubtitle: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  mapSwitchBtnSmall: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.roseLight,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },

  // ── Footer ────────────────────────────
  footerLoader: {
    paddingVertical: 16,
  },
});

export default SalonSearchScreen;
