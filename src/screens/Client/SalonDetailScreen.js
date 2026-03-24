import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  FlatList,
  StatusBar,
  Share,
  Linking,
  Animated,
  Modal,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialIcons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import * as Animatable from 'react-native-animatable';
import salonDetailService from '../../services/salonDetailService';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const IMAGE_HEIGHT = SCREEN_HEIGHT * 0.42;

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

// ─── HEADER IMAGE CAROUSEL ──────────────────────────────────
const HeaderCarousel = ({ images, onBack, isFavorite, onFavoriteToggle, onShare }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const heartRef = useRef(null);

  const handleScroll = (event) => {
    const index = Math.round(event.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    setActiveIndex(index);
  };

  const handleFavorite = () => {
    heartRef.current?.bounceIn(400);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onFavoriteToggle();
  };

  return (
    <View style={styles.headerContainer}>
      <FlatList
        data={images}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        keyExtractor={(_, i) => i.toString()}
        renderItem={({ item }) => (
          <Image source={{ uri: item }} style={styles.headerImage} />
        )}
      />

      {/* Gradient overlay bottom */}
      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.6)']}
        style={styles.headerGradient}
      />

      {/* Top buttons */}
      <View style={styles.headerTopBar}>
        <TouchableOpacity style={styles.headerBtn} onPress={onBack}>
          <MaterialIcons name="arrow-back" size={22} color={COLORS.white} />
        </TouchableOpacity>
        <View style={styles.headerRightBtns}>
          <TouchableOpacity style={styles.headerBtn} onPress={onShare}>
            <Feather name="share" size={20} color={COLORS.white} />
          </TouchableOpacity>
          <Animatable.View ref={heartRef}>
            <TouchableOpacity style={styles.headerBtn} onPress={handleFavorite}>
              <MaterialIcons
                name={isFavorite ? 'favorite' : 'favorite-border'}
                size={22}
                color={isFavorite ? '#FF4757' : COLORS.white}
              />
            </TouchableOpacity>
          </Animatable.View>
        </View>
      </View>

      {/* Dots indicator */}
      <View style={styles.dotsContainer}>
        {images.map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              activeIndex === i && styles.dotActive,
              { backgroundColor: activeIndex === i ? COLORS.white : 'rgba(255,255,255,0.5)' },
            ]}
          />
        ))}
      </View>
    </View>
  );
};

// ─── SALON INFO CARD ────────────────────────────────────────
const SalonInfoCard = ({ salon }) => {
  // Prioriser une information de localisation utile sans afficher N/A
  const topLocation = salon.distance || salon.city || 'Localisation non renseignée';

  return (
  <View style={styles.infoCard}>

    {/* Nom & Note */}
    <Text style={styles.salonName}>{salon.name}</Text>
    <View style={styles.ratingRow}>
      <MaterialIcons name="star" size={18} color={COLORS.secondary} />
      <Text style={styles.ratingText}>{salon.rating}</Text>
      <Text style={styles.reviewsCount}>({salon.reviews_count} avis)</Text>
      <View style={styles.dotSeparator} />
      <MaterialIcons name="place" size={16} color={COLORS.textSecondary} />
      <Text style={styles.distanceText}>{topLocation}</Text>
    </View>

    {/* Séparateur */}
    <View style={styles.divider} />

    {/* Détails */}
    <View style={styles.detailRow}>
      <MaterialIcons name="place" size={20} color={COLORS.primary} />
      <Text style={styles.detailText}>{salon.address || 'Adresse non renseignée'}</Text>
    </View>
    <View style={styles.detailRow}>
      <MaterialIcons name="location-city" size={20} color={COLORS.primary} />
      <Text style={styles.detailText}>{salon.city || 'Ville non renseignée'}</Text>
    </View>
    <View style={styles.detailRow}>
      <MaterialIcons name="access-time" size={20} color={COLORS.primary} />
      <View style={styles.detailTextRow}>
        <View style={[styles.statusBadge, salon.is_open ? styles.badgeOpen : styles.badgeClosed]}>
          <Text style={[styles.statusText, !salon.is_open && styles.statusTextClosed]}>
            {salon.is_open ? 'Ouvert' : 'Fermé'}
          </Text>
        </View>
        <Text style={styles.detailText}>{salon.open_today || 'Horaires non renseignés'}</Text>
      </View>
    </View>
    <TouchableOpacity
      style={styles.detailRow}
      onPress={() => Linking.openURL(`tel:${salon.phone}`)}
    >
      <MaterialIcons name="phone" size={20} color={COLORS.primary} />
      <Text style={[styles.detailText, { color: COLORS.primary }]}>{salon.phone}</Text>
    </TouchableOpacity>
    {!!salon.salon_url && (
      <TouchableOpacity
        style={styles.detailRow}
        onPress={() => Linking.openURL(salon.salon_url)}
      >
        <MaterialIcons name="link" size={20} color={COLORS.primary} />
        <Text style={[styles.detailText, styles.linkText]} numberOfLines={1}>
          {salon.salon_url}
        </Text>
      </TouchableOpacity>
    )}
  </View>
  );
};

// ─── SERVICE CARD ───────────────────────────────────────────
const ServiceCard = ({ service, onPress }) => (
  <TouchableOpacity
    style={styles.serviceCard}
    onPress={() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onPress(service);
    }}
    activeOpacity={0.7}
  >
    <View style={styles.serviceIconWrapper}>
      <MaterialCommunityIcons name={service.icon} size={24} color={COLORS.primary} />
    </View>
    <View style={styles.serviceInfo}>
      <Text style={styles.serviceName}>{service.name}</Text>
      <View style={styles.serviceMeta}>
        <MaterialIcons name="schedule" size={14} color={COLORS.textSecondary} />
        <Text style={styles.serviceDuration}>{service.duration} min</Text>
      </View>
    </View>
    <View style={styles.servicePriceSection}>
      <Text style={styles.servicePrice}>{service.price} MAD</Text>
      <View style={styles.serviceBookBtn}>
        <MaterialIcons name="add" size={18} color={COLORS.white} />
      </View>
    </View>
  </TouchableOpacity>
);

// ─── BARBER CARD ────────────────────────────────────────────
const BarberCard = ({ barber }) => (
  <View style={styles.barberCard}>
    <Image source={{ uri: barber.photo }} style={styles.barberPhoto} />
    <Text style={styles.barberName}>{barber.name}</Text>
    <Text style={styles.barberSpecialty}>{barber.specialty}</Text>
    <View style={styles.barberRating}>
      <MaterialIcons name="star" size={14} color={COLORS.secondary} />
      <Text style={styles.barberRatingText}>{barber.rating}</Text>
    </View>
  </View>
);

// ─── REVIEW CARD ────────────────────────────────────────────
const ReviewCard = ({ review }) => (
  <View style={styles.reviewCard}>
    <View style={styles.reviewHeader}>
      <View style={styles.reviewAvatar}>
        <Text style={styles.reviewAvatarText}>{review.user.charAt(0)}</Text>
      </View>
      <View style={styles.reviewUserInfo}>
        <Text style={styles.reviewUser}>{review.user}</Text>
        <Text style={styles.reviewDate}>{review.date}</Text>
      </View>
      <View style={styles.reviewStars}>
        {[...Array(5)].map((_, i) => (
          <MaterialIcons
            key={i}
            name="star"
            size={14}
            color={i < review.rating ? COLORS.secondary : COLORS.surfaceLight}
          />
        ))}
      </View>
    </View>
    <Text style={styles.reviewComment}>{review.comment}</Text>
  </View>
);

const resolvePhotoUrl = (photo) => {
  if (!photo) return '';
  if (typeof photo === 'string') return photo.trim();

  // Compat API: url (actuel), photo_url/image_url/url_medium (fallback)
  const raw = photo.url || photo.photo_url || photo.image_url || photo.url_medium || '';
  return typeof raw === 'string' ? raw.trim() : '';
};

// ─── GALLERY VIEWER (FULLSCREEN MODAL) ──────────────────────
const GalleryViewer = ({ visible, photos, selectedIndex, onClose }) => {
  const [currentIndex, setCurrentIndex] = useState(selectedIndex || 0);

  useEffect(() => {
    const safeIndex = Math.min(Math.max(selectedIndex || 0, 0), Math.max((photos?.length || 1) - 1, 0));
    setCurrentIndex(safeIndex);
  }, [selectedIndex, photos]);

  if (!visible || !photos || photos.length === 0) {
    return null;
  }

  const currentPhoto = photos[currentIndex];
  const imageUrl = resolvePhotoUrl(currentPhoto);

  const handleNext = () => {
    if (currentIndex < photos.length - 1) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setCurrentIndex(currentIndex + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setCurrentIndex(currentIndex - 1);
    }
  };

  return (
    <Modal visible={visible} transparent={true} animationType="fade" onRequestClose={onClose}>
      <View style={styles.galleryViewerContainer}>
        {/* Close Button */}
        <TouchableOpacity
          style={styles.galleryViewerClose}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onClose();
          }}
        >
          <Feather name="x" size={28} color={COLORS.white} />
        </TouchableOpacity>

        {/* Image Display */}
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={styles.galleryViewerImage} />
        ) : (
          <View style={styles.emptyGallery}>
            <MaterialIcons name="broken-image" size={48} color={COLORS.surfaceLight} />
            <Text style={styles.emptyGalleryText}>Image indisponible</Text>
          </View>
        )}

        {/* Counter */}
        <View style={styles.galleryViewerCounter}>
          <Text style={styles.galleryViewerCounterText}>
            {currentIndex + 1} / {photos.length}
          </Text>
        </View>

        {/* Navigation Buttons */}
        <View style={styles.galleryViewerControls}>
          {currentIndex > 0 && (
            <TouchableOpacity
              style={styles.galleryViewerButton}
              onPress={handlePrev}
              activeOpacity={0.7}
            >
              <Feather name="chevron-left" size={32} color={COLORS.primary} />
            </TouchableOpacity>
          )}

          {currentIndex < photos.length - 1 && (
            <TouchableOpacity
              style={[styles.galleryViewerButton, { marginLeft: 'auto' }]}
              onPress={handleNext}
              activeOpacity={0.7}
            >
              <Feather name="chevron-right" size={32} color={COLORS.primary} />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Modal>
  );
};

// ─── GALLERY GRID ───────────────────────────────────────────
const GalleryGrid = ({ images, onPhotoPress }) => {
  const normalizedImages = (images || []).filter((photo) => !!resolvePhotoUrl(photo));

  if (normalizedImages.length === 0) {
    return (
      <View style={styles.emptyGallery}>
        <MaterialIcons name="image-not-supported" size={48} color={COLORS.surfaceLight} />
        <Text style={styles.emptyGalleryText}>Aucune photo disponible</Text>
      </View>
    );
  }

  return (
    <View style={styles.galleryGrid}>
      {normalizedImages.map((photo, i) => {
        const imageUrl = resolvePhotoUrl(photo);
        
        return (
          <TouchableOpacity
            key={photo.id || i}
            style={styles.galleryItem}
            activeOpacity={0.8}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onPhotoPress && onPhotoPress(i);
            }}
          >
            <Image source={{ uri: imageUrl }} style={styles.galleryImage} />
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

// ─── SCHEDULE TABLE ─────────────────────────────────────────
const ScheduleTable = ({ schedule }) => {
  const today = new Date().toLocaleDateString('fr-FR', { weekday: 'long' });
  const capitalizedToday = today.charAt(0).toUpperCase() + today.slice(1);

  return (
    <View style={styles.scheduleTable}>
      {schedule.map((item, i) => {
        const isToday = item.day === capitalizedToday;
        const isClosed = item.hours === 'Fermé';
        return (
          <View key={i} style={[styles.scheduleRow, isToday && styles.scheduleRowToday]}>
            <Text style={[styles.scheduleDay, isToday && styles.scheduleDayToday]}>
              {item.day}
            </Text>
            <Text
              style={[
                styles.scheduleHours,
                isToday && styles.scheduleHoursToday,
                isClosed && styles.scheduleClosed,
              ]}
            >
              {item.hours}
            </Text>
          </View>
        );
      })}
    </View>
  );
};

// ─── SECTION HEADER ─────────────────────────────────────────
const SectionHeader = ({ title, icon }) => (
  <View style={styles.sectionHeader}>
    <MaterialIcons name={icon} size={22} color={COLORS.primary} />
    <Text style={styles.sectionTitle}>{title}</Text>
  </View>
);

// ═══════════════════════════════════════════════════════════════
// ─── MAIN SCREEN ────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const SalonDetailScreen = ({ navigation, route }) => {
  const { salonId, slug } = route.params || {};

  // State management
  const [salon, setSalon] = useState(null);
  const [services, setServices] = useState([]);
  const [barbers, setBarbers] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [isFavorite, setIsFavorite] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [galleryViewerVisible, setGalleryViewerVisible] = useState(false);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0);

  const scrollY = useRef(new Animated.Value(0)).current;

  // ─── Load Salon Detail Data ────────────────────────────────────────────
  useEffect(() => {
    loadSalonDetail();
  }, [salonId, slug]);

  const loadSalonDetail = async () => {
    if (!salonId && !slug) {
      setError('Salon identifier not provided');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const data = slug
        ? await salonDetailService.getSalonDetailBySlug(slug)
        : await salonDetailService.getSalonDetail(salonId);

      console.log('[SalonDetailScreen] Salon chargé:', data.name);
      setSalon(data);
      setServices(data.services);
      setBarbers(data.barbers);
      setReviews(data.reviews);
      setIsFavorite(data.is_favorite);
    } catch (err) {
      console.error('[SalonDetailScreen] Erreur loadSalonDetail:', err.message);
      setError('Impossible de charger les détails du salon');
    } finally {
      setLoading(false);
    }
  };

  // ─── Handlers ──────────────────────────
  const handleBack = () => navigation.goBack();

  const handleShare = async () => {
    if (!salon) return;
    try {
      const shareLink = salon.salon_url || (salon.slug ? `https://coifly.app/salon/${salon.slug}` : null);
      const fullAddress = [salon.address, salon.city].filter(Boolean).join(', ');
      const ratingValue = Number(salon.rating || 0);
      const ratingText = ratingValue > 0
        ? `${ratingValue}⭐ (${salon.reviews_count || 0} avis)`
        : 'Nouveau salon';
      const statusText = salon.is_open
        ? `Ouvert maintenant${salon.open_today ? ` (${salon.open_today})` : ''}`
        : `Fermé actuellement${salon.open_today ? ` (${salon.open_today})` : ''}`;

      const shareMessage = [
        `Je te recommande ${salon.name} sur Coifly.`,
        `Adresse: ${fullAddress || 'Adresse non renseignée'}`,
        `Statut: ${statusText}`,
        `Note: ${ratingText}`,
        shareLink ? `Voir le salon: ${shareLink}` : null,
      ].filter(Boolean).join('\n');

      await Share.share({
        message: shareMessage,
      });
    } catch (e) {
      console.log(e);
    }
  };

  const handleFavoriteToggle = async () => {
    if (!salon?.id) return;
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      const nextFavoriteState = !isFavorite;

      // Mettre a jour l'UI localement pour une interaction instantanee
      setIsFavorite(nextFavoriteState);
      setSalon(prev => (prev ? { ...prev, is_favorite: nextFavoriteState } : prev));

      // Synchroniser avec le meme stockage local que SalonSearchScreen
      const storedFavorites = await AsyncStorage.getItem('salon_favorite_ids');
      const parsedFavorites = storedFavorites ? JSON.parse(storedFavorites) : [];
      const safeFavorites = Array.isArray(parsedFavorites) ? parsedFavorites : [];

      const updatedFavorites = nextFavoriteState
        ? [...new Set([...safeFavorites, salon.id])]
        : safeFavorites.filter(id => id !== salon.id);

      await AsyncStorage.setItem('salon_favorite_ids', JSON.stringify(updatedFavorites));

      // Appel API add/remove favoris
      try {
        if (nextFavoriteState) {
          await salonDetailService.addToFavorites(salon.id);
        } else {
          await salonDetailService.removeFromFavorites(salon.id);
        }
      } catch (apiErr) {
        console.warn('[SalonDetailScreen] ⚠️ Erreur API favoris (local update applique):', apiErr);
      }

      console.log('[SalonDetailScreen] Favori toggle + stockage local:', salon.id, nextFavoriteState);
    } catch (err) {
      console.error('[SalonDetailScreen] Erreur handleFavoriteToggle:', err.message);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  const handleServicePress = (service) => {
    if (!salon?.id) return;
    // Navigation vers le flow de réservation
    navigation.navigate('Booking', { salonId: salon.id, salonName: salon.name, preselectedServiceId: service.id });
    console.log('[SalonDetailScreen] Réserver:', service.name);
  };

  const handleBookNow = () => {
    if (!salon?.id) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    navigation.navigate('Booking', { salonId: salon.id, salonName: salon.name });
    console.log('[SalonDetailScreen] Réserver maintenant pour:', salon.name);
  };

  const handleCall = () => {
    if (!salon?.phone) return;
    Linking.openURL(`tel:${salon.phone}`);
  };

  // Moyenne des notes
  const avgRating = reviews.length
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : 0;

  const galleryPhotos = (salon?.gallery || []).filter((photo) => !!resolvePhotoUrl(photo));

  // ─── Error State ──────────────────────────
  if (error && !loading) {
    return (
      <View style={styles.screen}>
        <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
        <View style={styles.errorContainer}>
          <MaterialIcons name="error-outline" size={60} color={COLORS.error} />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={loadSalonDetail}>
            <Text style={styles.retryBtnText}>Réessayer</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // ─── Loading State ────────────────────────
  if (loading || !salon) {
    return (
      <View style={styles.screen}>
        <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
        <View style={styles.loadingContainer}>
          <Animatable.View animation="pulse" easing="ease-in-out-sine" iterationCount="infinite">
            <View style={styles.skeletonHeader} />
          </Animatable.View>
          <View style={styles.skeletonText} />
          <View style={styles.skeletonText} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      <Animated.ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false }
        )}
        scrollEventThrottle={16}
      >
        {/* ── 1. HEADER IMAGE CAROUSEL ─────────── */}
        <HeaderCarousel
          images={salon?.images || []}
          onBack={handleBack}
          isFavorite={isFavorite}
          onFavoriteToggle={handleFavoriteToggle}
          onShare={handleShare}
        />

        {/* Contenu principal */}
        <View style={styles.contentContainer}>
          {/* ── 2. INFOS RAPIDES ─────────────────── */}
          <SalonInfoCard salon={salon} />

          {/* ── 4. SERVICES (PRIORITÉ MAX) ────────── */}
          <View style={styles.section}>
            <SectionHeader title="Services" icon="spa" />
            {services.map((service) => (
              <ServiceCard
                key={service.id}
                service={service}
                onPress={handleServicePress}
              />
            ))}
          </View>

          {/* ── 5. PRESTATAIRES ───────────────────── */}
          <View style={styles.section}>
            <SectionHeader title="Notre équipe" icon="people" />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.barbersScroll}
            >
              {barbers.map((barber) => (
                <BarberCard key={barber.id} barber={barber} />
              ))}
            </ScrollView>
          </View>

          {/* ── 6. GALERIE PHOTOS ────────────────── */}
          <View style={styles.section}>
            <SectionHeader title="Galerie" icon="photo-library" />
            <GalleryGrid
              images={galleryPhotos}
              onPhotoPress={(index) => {
                setSelectedPhotoIndex(index);
                setGalleryViewerVisible(true);
              }}
            />
          </View>

          {/* ── 7. AVIS CLIENTS ──────────────────── */}
          <View style={styles.section}>
            <SectionHeader title="Avis clients" icon="rate-review" />

            {/* Note moyenne */}
            <View style={styles.avgRatingContainer}>
              <Text style={styles.avgRatingNumber}>{avgRating}</Text>
              <View style={styles.avgRatingStars}>
                {[...Array(5)].map((_, i) => (
                  <MaterialIcons
                    key={i}
                    name="star"
                    size={18}
                    color={i < Math.round(avgRating) ? COLORS.secondary : COLORS.surfaceLight}
                  />
                ))}
                <Text style={styles.avgRatingCount}>{salon.reviews_count} avis</Text>
              </View>
            </View>

            {reviews.length > 0 ? (
              reviews.map((review) => (
                <ReviewCard key={review.id} review={review} />
              ))
            ) : (
              <View style={styles.emptyReviews}>
                <MaterialIcons name="rate-review" size={40} color={COLORS.surfaceLight} />
                <Text style={styles.emptyReviewsText}>
                  Soyez la première cliente à laisser un avis
                </Text>
              </View>
            )}
          </View>

          {/* ── 8. HORAIRES ──────────────────────── */}
          {salon?.schedule && salon.schedule.length > 0 && (
            <View style={styles.section}>
              <SectionHeader title="Horaires" icon="schedule" />
              <ScheduleTable schedule={salon.schedule} />
            </View>
          )}

          {/* ── 9. CARTE MAP ─────────────────────── */}
          <View style={styles.section}>
            <SectionHeader title="Localisation" icon="place" />
            <TouchableOpacity
              style={styles.mapPlaceholder}
              onPress={() =>
                Linking.openURL(
                  `https://www.google.com/maps/search/?api=1&query=${salon.latitude},${salon.longitude}`
                )
              }
              activeOpacity={0.8}
            >
              <MaterialIcons name="map" size={48} color={COLORS.primary} />
              <Text style={styles.mapText}>{salon.address}</Text>
              <Text style={styles.mapLink}>Ouvrir dans Google Maps</Text>
            </TouchableOpacity>
          </View>

          {/* Spacing bottom pour le sticky button */}
          <View style={{ height: 100 }} />
        </View>
      </Animated.ScrollView>

      {/* ── 3. STICKY CTA BUTTON ───────────────── */}
      <View style={styles.stickyCtaContainer}>
        <TouchableOpacity
          style={styles.stickyCtaButton}
          onPress={handleBookNow}
          activeOpacity={0.85}
        >
          <MaterialIcons name="event-available" size={22} color={COLORS.white} />
          <Text style={styles.stickyCtaText}>Réserver maintenant</Text>
        </TouchableOpacity>
      </View>

      {/* ── GALLERY VIEWER MODAL ──────────────────── */}
      <GalleryViewer
        visible={galleryViewerVisible}
        photos={galleryPhotos}
        selectedIndex={selectedPhotoIndex}
        onClose={() => setGalleryViewerVisible(false)}
      />
    </View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ─── STYLES ─────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingBottom: 0,
  },

  // ── Header Carousel ───────────────────
  headerContainer: {
    height: IMAGE_HEIGHT,
    width: SCREEN_WIDTH,
    position: 'relative',
  },
  headerImage: {
    width: SCREEN_WIDTH,
    height: IMAGE_HEIGHT,
    resizeMode: 'cover',
  },
  headerGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: IMAGE_HEIGHT * 0.5,
  },
  headerTopBar: {
    position: 'absolute',
    top: 48,
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerRightBtns: {
    flexDirection: 'row',
    gap: 10,
  },
  headerBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dotsContainer: {
    position: 'absolute',
    bottom: 16,
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.5)',
  },
  dotActive: {
    backgroundColor: COLORS.white,
    width: 24,
  },

  // ── Content ───────────────────────────
  contentContainer: {
    marginTop: -24,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: COLORS.surface,
    paddingTop: 4,
  },

  // ── Info Card ─────────────────────────
  infoCard: {
    marginHorizontal: 16,
    marginTop: 20,
    padding: 20,
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  salonName: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 8,
    letterSpacing: -0.3,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  ratingText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginLeft: 4,
  },
  reviewsCount: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginLeft: 4,
  },
  dotSeparator: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.textSecondary,
    marginHorizontal: 10,
  },
  distanceText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginLeft: 2,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  detailTextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  detailText: {
    fontSize: 14,
    color: COLORS.text,
    fontWeight: '500',
  },
  linkText: {
    color: COLORS.primary,
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
  },
  badgeOpen: {
    backgroundColor: 'rgba(46,204,113,0.15)',
  },
  badgeClosed: {
    backgroundColor: 'rgba(196,75,43,0.15)',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.success,
  },
  statusTextClosed: {
    color: COLORS.error,
  },

  // ── Sections ──────────────────────────
  section: {
    marginTop: 28,
    paddingHorizontal: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    letterSpacing: -0.2,
  },

  // ── Service Card ──────────────────────
  serviceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },
  serviceIconWrapper: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(212,168,75,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  serviceInfo: {
    flex: 1,
  },
  serviceName: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 4,
  },
  serviceMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  serviceDuration: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  servicePriceSection: {
    alignItems: 'flex-end',
    gap: 8,
  },
  servicePrice: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  serviceBookBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // ── Barber Card ───────────────────────
  barbersScroll: {
    paddingRight: 16,
  },
  barberCard: {
    width: 120,
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 8,
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 12,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },
  barberPhoto: {
    width: 64,
    height: 64,
    borderRadius: 32,
    marginBottom: 10,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  barberName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 2,
  },
  barberSpecialty: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '500',
    marginBottom: 6,
  },
  barberRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  barberRatingText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },

  // ── Gallery Grid ──────────────────────
  galleryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  galleryItem: {
    width: (SCREEN_WIDTH - 40) / 2,
    height: 130,
    borderRadius: 12,
    overflow: 'hidden',
  },
  galleryImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },

  // ── Empty Gallery ─────────────────────
  emptyGallery: {
    height: 160,
    borderRadius: 16,
    backgroundColor: 'rgba(212,168,75,0.06)',
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  emptyGalleryText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },

  // ── Gallery Viewer Modal ──────────────
  galleryViewerContainer: {
    flex: 1,
    backgroundColor: COLORS.black,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 0,
  },
  galleryViewerImage: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT * 0.8,
    resizeMode: 'contain',
  },
  galleryViewerClose: {
    position: 'absolute',
    top: Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 10 : 56,
    right: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  galleryViewerCounter: {
    position: 'absolute',
    top: Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 12 : 58,
    left: 16,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  galleryViewerCounterText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '600',
  },
  galleryViewerControls: {
    position: 'absolute',
    bottom: 40,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  galleryViewerButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  // ── Reviews ───────────────────────────
  avgRatingContainer: {
    alignItems: 'center',
    marginBottom: 20,
    paddingVertical: 16,
    backgroundColor: 'rgba(212,168,75,0.06)',
    borderRadius: 16,
  },
  avgRatingNumber: {
    fontSize: 42,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -1,
  },
  avgRatingStars: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginTop: 4,
  },
  avgRatingCount: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
    marginLeft: 8,
  },
  reviewCard: {
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  reviewAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  reviewAvatarText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.white,
  },
  reviewUserInfo: {
    flex: 1,
  },
  reviewUser: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
  reviewDate: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  reviewStars: {
    flexDirection: 'row',
    gap: 2,
  },
  reviewComment: {
    fontSize: 14,
    color: COLORS.text,
    lineHeight: 20,
    fontWeight: '400',
  },
  emptyReviews: {
    alignItems: 'center',
    paddingVertical: 32,
    gap: 12,
  },
  emptyReviewsText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },

  // ── Schedule ──────────────────────────
  scheduleTable: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 4,
    overflow: 'hidden',
  },
  scheduleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
  },
  scheduleRowToday: {
    backgroundColor: 'rgba(212,168,75,0.15)',
  },
  scheduleDay: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.text,
  },
  scheduleDayToday: {
    fontWeight: '700',
    color: COLORS.primary,
  },
  scheduleHours: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.text,
  },
  scheduleHoursToday: {
    fontWeight: '700',
    color: COLORS.primary,
  },
  scheduleClosed: {
    color: COLORS.error,
  },

  // ── Map ────────────────────────────────
  mapPlaceholder: {
    height: 160,
    borderRadius: 16,
    backgroundColor: 'rgba(212,168,75,0.1)',
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  mapText: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.text,
    textAlign: 'center',
  },
  mapLink: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },

  // ── Sticky CTA Button ─────────────────
  stickyCtaContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 28,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  stickyCtaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    height: 56,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    elevation: 4,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
  },
  stickyCtaText: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.white,
    letterSpacing: 0.4,
  },

  // ── Error & Loading States ─────────────
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    gap: 16,
    backgroundColor: COLORS.background,
  },
  errorText: {
    fontSize: 16,
    color: COLORS.text,
    textAlign: 'center',
    fontWeight: '500',
    marginHorizontal: 20,
  },
  retryBtn: {
    paddingHorizontal: 28,
    paddingVertical: 12,
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    marginTop: 8,
  },
  retryBtnText: {
    color: COLORS.white,
    fontWeight: '600',
    fontSize: 15,
  },

  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    gap: 20,
    backgroundColor: COLORS.background,
  },
  skeletonHeader: {
    width: SCREEN_WIDTH * 0.8,
    height: 180,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 12,
  },
  skeletonText: {
    width: '100%',
    height: 16,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 8,
    marginBottom: 12,
  },
});

export default SalonDetailScreen;
