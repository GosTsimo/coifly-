import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Image,
  StyleSheet,
  Dimensions,
  StatusBar,
  RefreshControl,
  Alert,
  Modal,
  TextInput,
  Keyboard,
  TouchableWithoutFeedback,
  Animated as RNAnimated,
} from 'react-native';
import { MaterialIcons, Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Animatable from 'react-native-animatable';
import {
  getClientBookings,
  cancelBooking,
  submitBookingReview,
  updateBooking,
  mapApiBookingToUI,
} from '../../services/bookingsService';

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
// ── DONNÉES TEST ────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const BOOKINGS_DATA = [
  {
    id: 1,
    salon: 'Beauty Luxe',
    service: 'Coupe femme',
    barber: 'Sara',
    date: '12 mars 2026',
    time: '14:00',
    price: 120,
    status: 'confirmed',
    image: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=400',
    address: '12 Rue Hassan II, Casablanca',
    hasReview: false,
  },
  {
    id: 2,
    salon: 'Nadia Hair',
    service: 'Brushing',
    barber: 'Nadia',
    date: '10 mars 2026',
    time: '10:00',
    price: 100,
    status: 'pending',
    image: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=400',
    address: 'Boulevard Zerktouni, Casablanca',
    hasReview: false,
  },
  {
    id: 3,
    salon: 'Lina Spa',
    service: 'Manucure',
    barber: 'Lina',
    date: '1 mars 2026',
    time: '16:00',
    price: 80,
    status: 'done',
    image: 'https://images.unsplash.com/photo-1633681926022-84c23e8cb2d6?w=400',
    address: 'Hay Riad, Rabat',
    hasReview: false,
  },
  {
    id: 4,
    salon: 'Sara Beauty Center',
    service: 'Coloration',
    barber: 'Sara',
    date: '25 février 2026',
    time: '11:00',
    price: 200,
    status: 'done',
    image: 'https://images.unsplash.com/photo-1562322140-8baeececf3df?w=400',
    address: 'Angle Rue Fès, Rabat',
    hasReview: true,
  },
  {
    id: 5,
    salon: 'Glamour Studio',
    service: 'Maquillage',
    barber: 'Amira',
    date: '20 février 2026',
    time: '09:00',
    price: 150,
    status: 'cancelled',
    image: 'https://images.unsplash.com/photo-1600948836101-f9ffda59d250?w=400',
    address: 'Centre Ville, Marrakech',
    hasReview: false,
  },
  {
    id: 6,
    salon: 'Prestige Barber',
    service: 'Soin capillaire',
    barber: 'Youssef',
    date: '15 mars 2026',
    time: '17:30',
    price: 90,
    status: 'confirmed',
    image: 'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=400',
    address: 'Quartier Maarif, Casablanca',
    hasReview: false,
  },
];

// ═══════════════════════════════════════════════════════════════
// ── CONSTANTES STATUT ───────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const STATUS_CONFIG = {
  pending: {
    label: 'En attente',
    color: COLORS.warning,
    bgColor: COLORS.warningLight,
    icon: 'schedule',
  },
  confirmed: {
    label: 'Confirmé',
    color: COLORS.success,
    bgColor: COLORS.successLight,
    icon: 'check-circle',
  },
  done: {
    label: 'Terminé',
    color: COLORS.textMuted,
    bgColor: COLORS.background,
    icon: 'done-all',
  },
  cancelled: {
    label: 'Annulé',
    color: COLORS.error,
    bgColor: COLORS.errorLight,
    icon: 'cancel',
  },
};

const TABS = [
  { id: 'upcoming', label: 'À venir', icon: 'event' },
  { id: 'pending', label: 'En attente', icon: 'schedule' },
  { id: 'history', label: 'Historique', icon: 'history' },
];

// ═══════════════════════════════════════════════════════════════
// ── STATUS BADGE ────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const StatusBadge = ({ status }) => {
  const config = STATUS_CONFIG[status];
  return (
    <Animatable.View
      animation="fadeIn"
      duration={500}
      style={[styles.statusBadge, { backgroundColor: config.bgColor }]}
    >
      <MaterialIcons name={config.icon} size={13} color={config.color} />
      <Text style={[styles.statusBadgeText, { color: config.color }]}>
        {config.label}
      </Text>
    </Animatable.View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── SKELETON CARD ───────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const SkeletonCard = () => (
  <View style={styles.skeletonCard}>
    <View style={styles.skeletonImage} />
    <View style={styles.skeletonInfo}>
      <View style={[styles.skeletonLine, { width: '65%' }]} />
      <View style={[styles.skeletonLine, { width: '45%', marginTop: 10 }]} />
      <View style={[styles.skeletonLine, { width: '80%', marginTop: 10 }]} />
      <View style={[styles.skeletonLine, { width: '35%', marginTop: 10 }]} />
    </View>
  </View>
);

// ═══════════════════════════════════════════════════════════════
// ── BOOKING CARD ────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const BookingCard = ({ booking, onPress, onModify, onCancel, onReview, onRebook }) => {
  const statusConfig = STATUS_CONFIG[booking.status];

  const renderActions = () => {
    switch (booking.status) {
      case 'pending':
        return (
          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={[styles.actionBtn, styles.actionBtnOutline]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onModify(booking);
              }}
              activeOpacity={0.7}
            >
              <Feather name="edit-2" size={14} color={COLORS.primary} />
              <Text style={styles.actionBtnOutlineText}>Modifier</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionBtn, styles.actionBtnDanger]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                onCancel(booking);
              }}
              activeOpacity={0.7}
            >
              <MaterialIcons name="close" size={15} color={COLORS.error} />
              <Text style={styles.actionBtnDangerText}>Annuler</Text>
            </TouchableOpacity>
          </View>
        );

      case 'confirmed':
        return (
          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={[styles.actionBtn, styles.actionBtnOutline]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onModify(booking);
              }}
              activeOpacity={0.7}
            >
              <Feather name="edit-2" size={14} color={COLORS.primary} />
              <Text style={styles.actionBtnOutlineText}>Modifier</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionBtn, styles.actionBtnDanger]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                onCancel(booking);
              }}
              activeOpacity={0.7}
            >
              <MaterialIcons name="close" size={15} color={COLORS.error} />
              <Text style={styles.actionBtnDangerText}>Annuler</Text>
            </TouchableOpacity>
          </View>
        );

      case 'done':
        return (
          <View style={styles.actionsRow}>
            {!booking.hasReview && (
              <TouchableOpacity
                style={[styles.actionBtn, styles.actionBtnPrimary]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  onReview(booking);
                }}
                activeOpacity={0.7}
              >
                <MaterialIcons name="star" size={15} color={COLORS.white} />
                <Text style={styles.actionBtnPrimaryText}>Laisser un avis</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[styles.actionBtn, styles.actionBtnOutline]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onRebook(booking);
              }}
              activeOpacity={0.7}
            >
              <MaterialIcons name="replay" size={15} color={COLORS.primary} />
              <Text style={styles.actionBtnOutlineText}>Reprendre RDV</Text>
            </TouchableOpacity>
          </View>
        );

      case 'cancelled':
        return (
          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={[styles.actionBtn, styles.actionBtnPrimary]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onRebook(booking);
              }}
              activeOpacity={0.7}
            >
              <MaterialIcons name="event" size={15} color={COLORS.white} />
              <Text style={styles.actionBtnPrimaryText}>Réserver à nouveau</Text>
            </TouchableOpacity>
          </View>
        );

      default:
        return null;
    }
  };

  return (
    <TouchableOpacity
      style={styles.bookingCard}
      onPress={() => onPress(booking)}
      activeOpacity={0.85}
    >
      {/* Barre statut gauche */}
      <View style={[styles.cardStatusBar, { backgroundColor: statusConfig.color }]} />

      <View style={styles.cardContent}>
        {/* Row haut : image + infos */}
        <View style={styles.cardTopRow}>
          <Image source={{ uri: booking.image }} style={styles.cardImage} />

          <View style={styles.cardInfo}>
            {/* Nom salon + badge */}
            <View style={styles.cardNameRow}>
              <Text style={styles.cardSalonName} numberOfLines={1}>
                {booking.salon}
              </Text>
              <StatusBadge status={booking.status} />
            </View>

            {/* Service + barber */}
            <View style={styles.cardServiceRow}>
              <MaterialIcons name="content-cut" size={13} color={COLORS.textMuted} />
              <Text style={styles.cardService}>{booking.service}</Text>
              <Text style={styles.cardDot}>·</Text>
              <Text style={styles.cardBarber}>{booking.barber}</Text>
            </View>

            {/* Date + heure */}
            <View style={styles.cardDateRow}>
              <MaterialIcons name="event" size={13} color={COLORS.primary} />
              <Text style={styles.cardDate}>{booking.date}</Text>
              <Text style={styles.cardDot}>·</Text>
              <MaterialIcons name="access-time" size={13} color={COLORS.primary} />
              <Text style={styles.cardTime}>{booking.time}</Text>
            </View>

            {/* Prix */}
            <View style={styles.cardPriceRow}>
              <Text style={styles.cardPrice}>{booking.price} MAD</Text>
            </View>
          </View>
        </View>

        {/* Séparateur */}
        <View style={styles.cardDivider} />

        {/* Actions */}
        {renderActions()}
      </View>
    </TouchableOpacity>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── REVIEW MODAL ────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const ReviewModal = ({ visible, booking, onClose, onSubmit }) => {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const starRefs = useRef([]);

  const handleStarPress = (starIndex) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setRating(starIndex);
    if (starRefs.current[starIndex - 1]) {
      starRefs.current[starIndex - 1].bounceIn(400);
    }
  };

  const handleSubmit = () => {
    if (rating === 0) {
      Alert.alert('Note requise', 'Veuillez sélectionner une note de 1 à 5 étoiles.');
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onSubmit({ bookingId: booking?.id, rating, comment });
    setRating(0);
    setComment('');
  };

  const handleClose = () => {
    setRating(0);
    setComment('');
    onClose();
  };

  if (!booking) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <TouchableWithoutFeedback onPress={handleClose}>
        <View style={styles.modalOverlay}>
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <Animatable.View animation="zoomIn" duration={300} style={styles.modalContent}>
              {/* Header modal */}
              <View style={styles.modalHeader}>
                <View style={styles.modalHandle} />
              </View>

              <Text style={styles.modalTitle}>Laisser un avis</Text>
              <Text style={styles.modalSubtitle}>
                Comment était votre expérience chez{' '}
                <Text style={styles.modalSalonName}>{booking.salon}</Text> ?
              </Text>

              {/* Étoiles */}
              <View style={styles.starsContainer}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Animatable.View
                    key={star}
                    ref={(ref) => (starRefs.current[star - 1] = ref)}
                  >
                    <TouchableOpacity
                      onPress={() => handleStarPress(star)}
                      activeOpacity={0.7}
                    >
                      <MaterialIcons
                        name={star <= rating ? 'star' : 'star-border'}
                        size={40}
                        color={star <= rating ? COLORS.primaryLight : COLORS.border}
                      />
                    </TouchableOpacity>
                  </Animatable.View>
                ))}
              </View>

              {rating > 0 && (
                <Animatable.Text animation="fadeIn" style={styles.ratingLabel}>
                  {rating === 1 && 'Mauvais'}
                  {rating === 2 && 'Moyen'}
                  {rating === 3 && 'Bien'}
                  {rating === 4 && 'Très bien'}
                  {rating === 5 && 'Excellent !'}
                </Animatable.Text>
              )}

              {/* Commentaire */}
              <TextInput
                style={styles.commentInput}
                placeholder="Partagez votre expérience (optionnel)"
                placeholderTextColor={COLORS.textMuted}
                value={comment}
                onChangeText={setComment}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                maxLength={300}
              />

              {comment.length > 0 && (
                <Text style={styles.charCount}>{comment.length}/300</Text>
              )}

              {/* Boutons */}
              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.modalCancelBtn}
                  onPress={handleClose}
                  activeOpacity={0.7}
                >
                  <Text style={styles.modalCancelText}>Annuler</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.modalSubmitBtn,
                    rating === 0 && styles.modalSubmitBtnDisabled,
                  ]}
                  onPress={handleSubmit}
                  activeOpacity={0.7}
                  disabled={rating === 0}
                >
                  <MaterialIcons name="send" size={16} color={COLORS.white} />
                  <Text style={styles.modalSubmitText}>Envoyer</Text>
                </TouchableOpacity>
              </View>
            </Animatable.View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── MAIN SCREEN ─────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const MyBookingsScreen = ({ navigation }) => {
  const [activeTab, setActiveTab] = useState('upcoming');
  const [bookings, setBookings] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reviewModal, setReviewModal] = useState({ visible: false, booking: null });

  // ── Filtrage des bookings par onglet ────
  const getFilteredBookings = useCallback(() => {
    switch (activeTab) {
      case 'upcoming':
        return bookings.filter(
          (b) => b.status === 'confirmed'
        );
      case 'pending':
        return bookings.filter((b) => b.status === 'pending');
      case 'history':
        return bookings.filter(
          (b) => b.status === 'done' || b.status === 'cancelled'
        );
      default:
        return bookings;
    }
  }, [activeTab, bookings]);

  const filteredBookings = getFilteredBookings();

  // ── Compteurs pour les badges tabs ──────
  const upcomingCount = bookings.filter((b) => b.status === 'confirmed').length;
  const pendingCount = bookings.filter((b) => b.status === 'pending').length;

  // ── Charger les bookings depuis l'API ──────
  const loadBookings = useCallback(async () => {
    try {
      setError(null);
      const data = await getClientBookings();
      const mappedBookings = (data.bookings || []).map(b => mapApiBookingToUI(b));
      setBookings(mappedBookings);
      console.log('[MyBookingsScreen] Bookings chargés:', mappedBookings.length);
    } catch (err) {
      console.error('[MyBookingsScreen] Erreur chargement bookings:', err);
      setError('Erreur lors du chargement des réservations');
      // Garder les données existantes en cas d'erreur
    } finally {
      setIsLoading(false);
    }
  }, []);

  // ── Charger les bookings au montage ─────
  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  // ── Handlers ────────────────────────────
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadBookings().then(() => setRefreshing(false));
  }, [loadBookings]);

  const handleBookingPress = (booking) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // navigation.navigate('BookingDetail', { bookingId: booking.id });
  };

  const handleModify = (booking) => {
    Alert.alert(
      'Modifier le RDV',
      `Modifier votre rendez-vous "${booking.service}" chez ${booking.salon} ?`,
      [
        { text: 'Non', style: 'cancel' },
        {
          text: 'Modifier',
          onPress: () => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            // TODO: Implémenter la navigation vers ModifyBooking screen
            // navigation.navigate('ModifyBooking', { bookingId: booking.id });
            console.log('[MyBookingsScreen] Modification de:', booking.id);
          },
        },
      ]
    );
  };

  const handleCancel = (booking) => {
    Alert.alert(
      'Annuler le rendez-vous ?',
      `Êtes-vous sûr(e) de vouloir annuler votre RDV "${booking.service}" chez ${booking.salon} le ${booking.date} à ${booking.time} ?`,
      [
        { text: 'Non', style: 'cancel' },
        {
          text: 'Oui, annuler',
          style: 'destructive',
          onPress: async () => {
            try {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
              await cancelBooking(booking.id);
              
              // Mettre à jour l'état localement
              setBookings((prev) =>
                prev.map((b) =>
                  b.id === booking.id ? { ...b, status: 'cancelled' } : b
                )
              );
              
              Alert.alert('Succès', 'Votre rendez-vous a été annulé');
              console.log('[MyBookingsScreen] Booking annulé:', booking.id);
            } catch (err) {
              console.error('[MyBookingsScreen] Erreur annulation:', err);
              Alert.alert('Erreur', 'Impossible d\'annuler le rendez-vous');
            }
          },
        },
      ]
    );
  };

  const handleReview = (booking) => {
    setReviewModal({ visible: true, booking });
  };

  const handleSubmitReview = async ({ bookingId, rating, comment }) => {
    try {
      await submitBookingReview(bookingId, rating, comment);
      
      // Mettre à jour l'état localement
      setBookings((prev) =>
        prev.map((b) =>
          b.id === bookingId ? { ...b, hasReview: true } : b
        )
      );
      
      setReviewModal({ visible: false, booking: null });
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      Alert.alert('Merci ! 🎉', 'Votre avis a bien été envoyé.');
      console.log('[MyBookingsScreen] Avis enregistré pour:', bookingId);
    } catch (err) {
      console.error('[MyBookingsScreen] Erreur soumission avis:', err);
      Alert.alert('Erreur', 'Impossible d\'enregistrer votre avis');
    }
  };

  const handleRebook = (booking) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate('SalonSearch');
  };

  // ── Rendu item ──────────────────────────
  const renderItem = useCallback(
    ({ item, index }) => (
      <Animatable.View animation="fadeInUp" delay={index * 80} duration={400} useNativeDriver>
        <BookingCard
          booking={item}
          onPress={handleBookingPress}
          onModify={handleModify}
          onCancel={handleCancel}
          onReview={handleReview}
          onRebook={handleRebook}
        />
      </Animatable.View>
    ),
    [bookings]
  );

  // ── Empty state ─────────────────────────
  const renderEmpty = () => {
    // Afficher le message d'erreur si présent
    if (error && !isLoading) {
      return (
        <Animatable.View animation="fadeIn" duration={600} style={styles.emptyContainer}>
          <View style={[styles.emptyIconWrapper, { backgroundColor: '#FDEDEC' }]}>
            <MaterialIcons name="error-outline" size={56} color={COLORS.error} />
          </View>
          <Text style={[styles.emptyTitle, { color: COLORS.error }]}>Erreur de chargement</Text>
          <Text style={styles.emptyText}>{error}</Text>
          <TouchableOpacity
            style={[styles.emptyBtn, { backgroundColor: COLORS.error }]}
            onPress={onRefresh}
            activeOpacity={0.8}
          >
            <MaterialIcons name="refresh" size={18} color={COLORS.white} />
            <Text style={styles.emptyBtnText}>Réessayer</Text>
          </TouchableOpacity>
        </Animatable.View>
      );
    }

    // Afficher l'empty state normal
    return (
      <Animatable.View animation="fadeIn" duration={600} style={styles.emptyContainer}>
        <View style={styles.emptyIconWrapper}>
          <MaterialIcons name="event-note" size={56} color={COLORS.primary} />
        </View>
        <Text style={styles.emptyTitle}>
          {activeTab === 'upcoming' && 'Aucun RDV à venir'}
          {activeTab === 'pending' && 'Aucun RDV en attente'}
          {activeTab === 'history' && 'Aucun historique'}
        </Text>
        <Text style={styles.emptyText}>
          {activeTab === 'history'
            ? 'Vos rendez-vous passés apparaîtront ici'
            : 'Ici apparaîtront vos réservations'}
        </Text>
        <TouchableOpacity
          style={styles.emptyBtn}
          onPress={() => navigation.navigate('SalonSearch')}
          activeOpacity={0.8}
        >
          <MaterialIcons name="search" size={18} color={COLORS.white} />
          <Text style={styles.emptyBtnText}>Réserver un service</Text>
        </TouchableOpacity>
      </Animatable.View>
    );
  };

  // ── Loading ─────────────────────────────
  const renderFooter = () => {
    // Afficher les skeletons seulement si on a pas de données ET qu'on charge
    if (isLoading && bookings.length === 0) {
      return (
        <View>
          {[0, 1, 2].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </View>
      );
    }
    return <View style={{ height: 30 }} />;
  };

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />

      {/* ── HEADER ─────────────────────────── */}
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <MaterialIcons name="arrow-back" size={24} color={COLORS.text} />
          </TouchableOpacity>
          <View style={styles.headerTitleBlock}>
            <Text style={styles.headerTitle}>Mes rendez-vous</Text>
            <Text style={styles.headerSubtitle}>Suivez et gérez vos réservations</Text>
          </View>
          <View style={styles.headerIconWrapper}>
            <MaterialIcons name="event" size={24} color={COLORS.primary} />
          </View>
        </View>

        {/* ── TABS ───────────────────────────── */}
        <View style={styles.tabsContainer}>
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            const count =
              tab.id === 'upcoming'
                ? upcomingCount
                : tab.id === 'pending'
                ? pendingCount
                : 0;

            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.tab, isActive && styles.tabActive]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setActiveTab(tab.id);
                }}
                activeOpacity={0.7}
              >
                <MaterialIcons
                  name={tab.icon}
                  size={16}
                  color={isActive ? COLORS.primary : COLORS.textMuted}
                />
                <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
                  {tab.label}
                </Text>
                {count > 0 && (
                  <View style={[styles.tabBadge, isActive && styles.tabBadgeActive]}>
                    <Text style={[styles.tabBadgeText, isActive && styles.tabBadgeTextActive]}>
                      {count}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* ── LISTE ──────────────────────────── */}
      <FlatList
        data={filteredBookings}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderItem}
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
      />

      {/* ── REVIEW MODAL ───────────────────── */}
      <ReviewModal
        visible={reviewModal.visible}
        booking={reviewModal.booking}
        onClose={() => setReviewModal({ visible: false, booking: null })}
        onSubmit={handleSubmitReview}
      />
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
    paddingBottom: 0,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitleBlock: {
    flex: 1,
    marginLeft: 8,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.text,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  headerIconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: `${COLORS.primary}15`,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // ── Tabs ──────────────────────────────
  tabsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 12,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 14,
    borderBottomWidth: 2.5,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: COLORS.primary,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  tabTextActive: {
    color: COLORS.primary,
  },
  tabBadge: {
    backgroundColor: COLORS.border,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  tabBadgeActive: {
    backgroundColor: `rgba(195, 156, 86, 0.12)`,
  },
  tabBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  tabBadgeTextActive: {
    color: COLORS.primary,
  },

  // ── List ──────────────────────────────
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 24,
    flexGrow: 1,
  },

  // ── Booking Card ──────────────────────
  bookingCard: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    marginBottom: 14,
    flexDirection: 'row',
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
  },
  cardStatusBar: {
    width: 4,
  },
  cardContent: {
    flex: 1,
    padding: 14,
  },
  cardTopRow: {
    flexDirection: 'row',
  },
  cardImage: {
    width: 72,
    height: 72,
    borderRadius: 14,
    backgroundColor: COLORS.border,
    marginRight: 12,
  },
  cardInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  cardNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
    gap: 8,
  },
  cardSalonName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    flex: 1,
  },
  cardServiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 3,
  },
  cardService: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.text,
  },
  cardDot: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginHorizontal: 2,
  },
  cardBarber: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  cardDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 3,
  },
  cardDate: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.text,
  },
  cardTime: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.text,
  },
  cardPriceRow: {
    marginTop: 2,
  },
  cardPrice: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.primary,
  },
  cardDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 12,
  },

  // ── Actions ───────────────────────────
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    borderRadius: 12,
  },
  actionBtnPrimary: {
    backgroundColor: COLORS.primary,
  },
  actionBtnPrimaryText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.white,
  },
  actionBtnOutline: {
    backgroundColor: COLORS.card,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  actionBtnOutlineText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },
  actionBtnDanger: {
    backgroundColor: COLORS.errorLight,
  },
  actionBtnDangerText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.error,
  },

  // ── Status Badge ──────────────────────
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },

  // ── Empty State ───────────────────────
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
    paddingHorizontal: 32,
  },
  emptyIconWrapper: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: `rgba(195, 156, 86, 0.1)`,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  emptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 14,
  },
  emptyBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.white,
  },

  // ── Skeleton ──────────────────────────
  skeletonCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 14,
    marginBottom: 14,
  },
  skeletonImage: {
    width: 72,
    height: 72,
    borderRadius: 14,
    backgroundColor: COLORS.border,
    marginRight: 12,
  },
  skeletonInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  skeletonLine: {
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.border,
  },

  // ── Review Modal ──────────────────────
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalContent: {
    width: '100%',
    backgroundColor: COLORS.card,
    borderRadius: 24,
    padding: 24,
    maxWidth: 400,
  },
  modalHeader: {
    alignItems: 'center',
    marginBottom: 8,
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 6,
  },
  modalSubtitle: {
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  modalSalonName: {
    fontWeight: '700',
    color: COLORS.primary,
  },
  starsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 12,
  },
  ratingLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
    textAlign: 'center',
    marginBottom: 16,
  },
  commentInput: {
    height: 100,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 14,
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: COLORS.background,
    marginBottom: 4,
  },
  charCount: {
    fontSize: 11,
    color: COLORS.textMuted,
    textAlign: 'right',
    marginBottom: 16,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  modalCancelBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  modalCancelText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  modalSubmitBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
  },
  modalSubmitBtnDisabled: {
    opacity: 0.5,
  },
  modalSubmitText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.white,
  },
});

export default MyBookingsScreen;
