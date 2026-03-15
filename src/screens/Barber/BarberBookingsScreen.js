import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Modal,
  RefreshControl,
  Animated as RNAnimated,
  Dimensions,
  StatusBar,
  Platform,
  Alert,
  Linking,
  ActivityIndicator,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Animatable from 'react-native-animatable';
import { Swipeable } from 'react-native-gesture-handler';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import barberBookingsService from '../../services/barberBookingsService';
import barberHomeService from '../../services/barberHomeService';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ─── COULEURS ────────────────────────────────────────────────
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
  textSecondary: '#afa59e',    // Gris 2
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

// ─── DONNÉES TEST ────────────────────────────────────────────
const MOCK_BOOKINGS_TODAY = [
  {
    id: 1,
    time: '10:00',
    client: 'Yassine',
    phone: '+212 6 12 34 56 78',
    service: 'Dégradé',
    duration: 30,
    price: 120,
    status: 'confirmed',
    notes: 'Client régulier, préfère dégradé haut.',
  },
  {
    id: 2,
    time: '11:00',
    client: 'Karim',
    phone: '+212 6 98 76 54 32',
    service: 'Barbe',
    duration: 20,
    price: 80,
    status: 'pending',
    notes: '',
  },
  {
    id: 3,
    time: '13:00',
    client: 'Hamza',
    phone: '+212 6 11 22 33 44',
    service: 'Coupe',
    duration: 40,
    price: 100,
    status: 'confirmed',
    notes: 'Première visite.',
  },
  {
    id: 4,
    time: '15:00',
    client: 'Mehdi',
    phone: '+212 6 55 66 77 88',
    service: 'Fade',
    duration: 30,
    price: 150,
    status: 'pending',
    notes: 'Veut un mid fade.',
  },
];

const MOCK_BOOKINGS_TOMORROW = [
  {
    id: 5,
    time: '09:30',
    client: 'Omar',
    phone: '+212 6 22 33 44 55',
    service: 'Coupe + Barbe',
    duration: 50,
    price: 180,
    status: 'confirmed',
    notes: '',
  },
  {
    id: 6,
    time: '11:00',
    client: 'Amine',
    phone: '+212 6 33 44 55 66',
    service: 'Dégradé',
    duration: 30,
    price: 120,
    status: 'pending',
    notes: '',
  },
  {
    id: 7,
    time: '14:00',
    client: 'Rachid',
    phone: '+212 6 44 55 66 77',
    service: 'Fade + Barbe',
    duration: 45,
    price: 200,
    status: 'confirmed',
    notes: 'Client VIP.',
  },
];

const MOCK_BOOKINGS_WEEK = [
  ...MOCK_BOOKINGS_TODAY,
  ...MOCK_BOOKINGS_TOMORROW,
  {
    id: 8,
    time: '10:00',
    client: 'Samir',
    phone: '+212 6 55 66 77 00',
    service: 'Coupe',
    duration: 30,
    price: 100,
    status: 'confirmed',
    notes: '',
  },
  {
    id: 9,
    time: '16:00',
    client: 'Ali',
    phone: '+212 6 77 88 99 00',
    service: 'Barbe',
    duration: 20,
    price: 80,
    status: 'cancelled',
    notes: 'Annulé par le client.',
  },
];

// ─── FILTRES ─────────────────────────────────────────────────
const FILTER_TABS = [
  { id: 'today', label: "Aujourd'hui" },
  { id: 'tomorrow', label: 'Demain' },
  { id: 'week', label: 'Semaine' },
  { id: 'pending', label: 'En attente' },
];

// ─── STATUS CONFIG ───────────────────────────────────────────
const STATUS_CONFIG = {
  confirmed: { label: 'Confirmé', color: COLORS.success, bg: COLORS.successLight, icon: 'check-circle' },
  pending: { label: 'En attente', color: COLORS.warning, bg: COLORS.warningLight, icon: 'clock' },
  cancelled: { label: 'Annulé', color: COLORS.error, bg: COLORS.errorLight, icon: 'x-circle' },
  completed: { label: 'Terminé', color: COLORS.info, bg: COLORS.infoLight, icon: 'check' },
};

// ─── SKELETON ────────────────────────────────────────────────
const SkeletonBox = ({ width: w, height: h, borderRadius = 8, style }) => {
  const animValue = useRef(new RNAnimated.Value(0.3)).current;

  useEffect(() => {
    const loop = RNAnimated.loop(
      RNAnimated.sequence([
        RNAnimated.timing(animValue, { toValue: 0.7, duration: 800, useNativeDriver: true }),
        RNAnimated.timing(animValue, { toValue: 0.3, duration: 800, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  return (
    <RNAnimated.View
      style={[{ width: w, height: h, borderRadius, backgroundColor: COLORS.border, opacity: animValue }, style]}
    />
  );
};

const SkeletonBooking = () => (
  <View style={styles.skeletonCard}>
    <SkeletonBox width={52} height={44} borderRadius={12} />
    <View style={{ flex: 1, marginLeft: 14 }}>
      <SkeletonBox width={120} height={14} borderRadius={4} />
      <SkeletonBox width={180} height={12} borderRadius={4} style={{ marginTop: 8 }} />
    </View>
    <SkeletonBox width={70} height={28} borderRadius={8} />
  </View>
);

// ─── TOAST ───────────────────────────────────────────────────
const Toast = ({ visible, message, type = 'success' }) => {
  if (!visible) return null;
  const bgColor = type === 'success' ? COLORS.success : type === 'error' ? COLORS.error : COLORS.warning;
  const icon = type === 'success' ? 'check-circle' : type === 'error' ? 'alert-circle' : 'info';

  return (
    <Animatable.View animation="fadeInDown" duration={300} style={[styles.toast, { backgroundColor: bgColor }]}>
      <Feather name={icon} size={18} color={COLORS.white} />
      <Text style={styles.toastText}>{message}</Text>
    </Animatable.View>
  );
};

// ═══════════════════════════════════════════════════════════════
// COMPOSANT PRINCIPAL
// ═══════════════════════════════════════════════════════════════
export default function BarberBookingsScreen({ navigation }) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState('today');
  const [bookings, setBookings] = useState([]);
  const [detailModal, setDetailModal] = useState({ visible: false, booking: null });
  const [toast, setToast] = useState({ visible: false, message: '', type: 'success' });
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'calendar'
  const [barberId, setBarberId] = useState(null);
  const [error, setError] = useState(null);
  const [allBookings, setAllBookings] = useState([]); // Stocke tous les RDV pour filtrer
  const [tomorrowBookings, setTomorrowBookings] = useState([]); // RDV de demain
  const [weekBookings, setWeekBookings] = useState([]); // RDV de la semaine
  const [loadingFilter, setLoadingFilter] = useState(false); // Loading pour filtres

  const swipeableRefs = useRef({});

  // ─── Chargement ──────────────────────────────────────────
  useEffect(() => {
    loadBookings();
  }, []);

  const loadBookings = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      console.log('📋 [BarberBookingsScreen] Début du chargement des RDV');

      // 1️⃣ Récupérer le barber ID
      const bid = await barberHomeService.getBarberIdFromStorage();
      if (!bid) {
        console.error('❌ [BarberBookingsScreen] Impossible de récupérer barber_id');
        setError('Impossible de récupérer votre ID');
        setLoading(false);
        return;
      }
      setBarberId(bid);
      console.log('✅ [BarberBookingsScreen] Barber ID récupéré:', bid);

      // 2️⃣ Charger les RDV d'aujourd'hui
      console.log('📞 [BarberBookingsScreen] → Appel API getBarberBookingsByDate:', {
        barberId: bid,
        date: 'today',
        timestamp: new Date().toISOString()
      });
      
      const todayRes = await barberBookingsService.getBarberBookingsByDate(bid);
      
      console.log('📥 [BarberBookingsScreen] ← Réponse getBarberBookingsByDate:', {
        success: todayRes.success,
        bookingsCount: todayRes.success ? todayRes.data?.bookings?.length || 0 : 0,
        error: todayRes.error || null,
        statusCode: todayRes.statusCode || null
      });
      
      if (todayRes.success && todayRes.data.bookings) {
        const formattedBookings = todayRes.data.bookings.map(b => ({
          id: b.id,
          time: b.time,
          client: b.client_name,
          phone: b.client_phone || '',
          service: b.service_name,
          duration: b.duration || 30,
          price: b.price,
          status: b.status,
          notes: b.notes || '',
        }));
        setAllBookings(formattedBookings);
        setBookings(formattedBookings);
        console.log('✅ [BarberBookingsScreen] RDV formatés et stockés:', {
          total: formattedBookings.length,
          byStatus: {
            confirmed: formattedBookings.filter(b => b.status === 'confirmed').length,
            pending: formattedBookings.filter(b => b.status === 'pending').length,
            cancelled: formattedBookings.filter(b => b.status === 'cancelled').length
          },
          bookings: formattedBookings.map(b => ({ id: b.id, time: b.time, client: b.client, status: b.status }))
        });
      } else {
        console.error('❌ [BarberBookingsScreen] Échec chargement RDV:', {
          error: todayRes.error || 'Réponse invalide',
          statusCode: todayRes.statusCode,
          fullResponse: todayRes
        });
        setBookings([]);
      }

      setLoading(false);
    } catch (err) {
      console.error('❌ [BarberBookingsScreen] Erreur globale:', err);
      setError(err.message);
      setLoading(false);
    }
  }, []);

  // ─── Utilitaires de dates ────────────────────────────────
  const getTomorrowDate = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0]; // YYYY-MM-DD
  };

  const getWeekRange = () => {
    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay()); // Dimanche
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6); // Samedi
    return {
      from: startOfWeek.toISOString().split('T')[0],
      to: endOfWeek.toISOString().split('T')[0]
    };
  };

  // ─── Chargement des données par filtre ───────────────────────
  const loadTomorrowBookings = useCallback(async () => {
    if (!barberId) return;
    
    try {
      const tomorrowDate = getTomorrowDate();
      console.log('📞 [BarberBookingsScreen] → Appel API getBarberBookingsByDate (demain):', {
        barberId,
        date: tomorrowDate,
        timestamp: new Date().toISOString()
      });
      
      const res = await barberBookingsService.getBarberBookingsByDate(barberId, tomorrowDate);
      
      console.log('📥 [BarberBookingsScreen] ← Réponse getBarberBookingsByDate (demain):', {
        success: res.success,
        bookingsCount: res.success ? res.data?.bookings?.length || 0 : 0,
        date: tomorrowDate,
        error: res.error || null
      });
      
      if (res.success && res.data.bookings) {
        const formatted = res.data.bookings.map(b => ({
          id: b.id,
          time: b.time,
          client: b.client_name,
          phone: b.client_phone || '',
          service: b.service_name,
          duration: b.duration || 30,
          price: b.price,
          status: b.status,
          notes: b.notes || '',
          date: tomorrowDate
        }));
        setTomorrowBookings(formatted);
        return formatted;
      } else {
        setTomorrowBookings([]);
        return [];
      }
    } catch (err) {
      console.error('❌ [BarberBookingsScreen] Erreur chargement demain:', err);
      setTomorrowBookings([]);
      return [];
    }
  }, [barberId]);

  const loadWeekBookings = useCallback(async () => {
    if (!barberId) return;
    
    try {
      const { from, to } = getWeekRange();
      console.log('📞 [BarberBookingsScreen] → Appel API getBarberBookingsRange (semaine):', {
        barberId,
        from,
        to,
        timestamp: new Date().toISOString()
      });
      
      const res = await barberBookingsService.getBarberBookingsRange(barberId, from, to);
      
      console.log('📥 [BarberBookingsScreen] ← Réponse getBarberBookingsRange (semaine):', {
        success: res.success,
        bookingsCount: res.success ? res.data?.bookings?.length || 0 : 0,
        range: `${from} to ${to}`,
        error: res.error || null
      });
      
      if (res.success && res.data.bookings) {
        const formatted = res.data.bookings.map(b => ({
          id: b.id,
          time: b.time,
          client: b.client_name,
          phone: b.client_phone || '',
          service: b.service_name,
          duration: b.duration || 30,
          price: b.price,
          status: b.status,
          notes: b.notes || '',
          date: b.date || from
        }));
        setWeekBookings(formatted);
        return formatted;
      } else {
        setWeekBookings([]);
        return [];
      }
    } catch (err) {
      console.error('❌ [BarberBookingsScreen] Erreur chargement semaine:', err);
      setWeekBookings([]);
      return [];
    }
  }, [barberId]);

  // ─── Refresh ─────────────────────────────────────────────
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    loadBookings().then(() => {
      setRefreshing(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast('Rendez-vous actualisés');
    });
  }, [loadBookings]);

  // ─── Toast ───────────────────────────────────────────────
  const showToast = useCallback((message, type = 'success') => {
    setToast({ visible: true, message, type });
    setTimeout(() => setToast({ visible: false, message: '', type: 'success' }), 2200);
  }, []);

  // ─── Filtrage ────────────────────────────────────────────
  const handleFilterChange = useCallback(async (filterId) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setActiveFilter(filterId);
    setLoadingFilter(true);

    let data = [];
    switch (filterId) {
      case 'today':
        data = allBookings; // Affiche tous les RDV chargés (aujourd'hui)
        console.log('✅ [BarberBookingsScreen] Filtre "Aujourd\'hui" - affichage des données en cache');
        break;
      case 'tomorrow':
        console.log('🔄 [BarberBookingsScreen] Filtre "Demain" - chargement des données');
        data = await loadTomorrowBookings();
        break;
      case 'week':
        console.log('🔄 [BarberBookingsScreen] Filtre "Semaine" - chargement des données');
        data = await loadWeekBookings();
        break;
      case 'pending':
        data = allBookings.filter((b) => b.status === 'pending');
        console.log('✅ [BarberBookingsScreen] Filtre "En attente" - filtrage des données en cache');
        break;
      default:
        data = allBookings;
    }
    
    setBookings(data);
    setLoadingFilter(false);
    
    console.log('✅ [BarberBookingsScreen] Filtre appliqué:', {
      filterId,
      resultCount: data.length,
      bookings: data.slice(0, 3).map(b => ({ id: b.id, time: b.time, client: b.client, status: b.status }))
    });
  }, [allBookings, loadTomorrowBookings, loadWeekBookings]);

  // ─── Compteur stats ──────────────────────────────────────
  const totalCount = allBookings.length;
  const pendingCount = allBookings.filter((b) => b.status === 'pending').length;
  const confirmedCount = allBookings.filter((b) => b.status === 'confirmed').length;

  // ─── Confirmer ───────────────────────────────────────────
  const handleConfirm = useCallback(
    (bookingId) => {
      if (!barberId) {
        Alert.alert('Erreur', 'ID coiffeur manquant');
        return;
      }

      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      Alert.alert(
        'Confirmer le RDV',
        'Confirmer ce rendez-vous ?',
        [
          { text: 'Annuler', style: 'cancel' },
          {
            text: 'Confirmer',
            onPress: async () => {
              try {
                console.log('� [BarberBookingsScreen] → Appel API updateBooking (confirm):', {
                  barberId,
                  bookingId,
                  newStatus: 'confirmed',
                  timestamp: new Date().toISOString()
                });

                const res = await barberBookingsService.updateBooking(barberId, bookingId, {
                  status: 'confirmed',
                });

                console.log('📥 [BarberBookingsScreen] ← Réponse updateBooking (confirm):', {
                  success: res.success,
                  bookingId: res.data?.booking?.id || bookingId,
                  newStatus: res.data?.booking?.status,
                  error: res.error || null,
                  statusCode: res.statusCode || null
                });

                if (res.success) {
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                  setBookings((prev) =>
                    prev.map((b) => (b.id === bookingId ? { ...b, status: 'confirmed' } : b))
                  );
                  setAllBookings((prev) =>
                    prev.map((b) => (b.id === bookingId ? { ...b, status: 'confirmed' } : b))
                  );
                  if (swipeableRefs.current[bookingId]) {
                    swipeableRefs.current[bookingId].close();
                  }
                  showToast('Rendez-vous confirmé');
                  console.log('✅ [BarberBookingsScreen] RDV confirmé avec succès:', { bookingId });
                } else {
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
                  console.error('❌ [BarberBookingsScreen] Échec confirmation RDV:', {
                    bookingId,
                    error: res.error,
                    statusCode: res.statusCode,
                    fullResponse: res
                  });
                  console.error('❌ [BarberBookingsScreen] Erreur confirmation:', res.error);
                  Alert.alert('Erreur', res.error || 'Impossible de confirmer');
                }
              } catch (err) {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
                console.error('❌ [BarberBookingsScreen] Erreur exception:', err);
                Alert.alert('Erreur', err.message);
              }
            },
          },
        ]
      );
    },
    [barberId, showToast]
  );

  // ─── Annuler ─────────────────────────────────────────────
  const handleCancel = useCallback(
    (bookingId) => {
      if (!barberId) {
        Alert.alert('Erreur', 'ID coiffeur manquant');
        return;
      }

      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      Alert.alert(
        'Annuler le RDV',
        'Voulez-vous vraiment annuler ce rendez-vous ?',
        [
          { text: 'Non', style: 'cancel' },
          {
            text: 'Oui, annuler',
            style: 'destructive',
            onPress: async () => {
              try {
                console.log('� [BarberBookingsScreen] → Appel API updateBooking (cancel):', {
                  barberId,
                  bookingId,
                  newStatus: 'cancelled',
                  timestamp: new Date().toISOString()
                });

                const res = await barberBookingsService.updateBooking(barberId, bookingId, {
                  status: 'cancelled',
                });

                console.log('📥 [BarberBookingsScreen] ← Réponse updateBooking (cancel):', {
                  success: res.success,
                  bookingId: res.data?.booking?.id || bookingId,
                  newStatus: res.data?.booking?.status,
                  error: res.error || null,
                  statusCode: res.statusCode || null
                });

                if (res.success) {
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                  setBookings((prev) =>
                    prev.map((b) => (b.id === bookingId ? { ...b, status: 'cancelled' } : b))
                  );
                  setAllBookings((prev) =>
                    prev.map((b) => (b.id === bookingId ? { ...b, status: 'cancelled' } : b))
                  );
                  if (swipeableRefs.current[bookingId]) {
                    swipeableRefs.current[bookingId].close();
                  }
                  showToast('Rendez-vous annulé', 'error');
                  console.log('✅ [BarberBookingsScreen] RDV annulé avec succès:', { bookingId });
                } else {
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
                  console.error('❌ [BarberBookingsScreen] Échec annulation RDV:', {
                    bookingId,
                    error: res.error,
                    statusCode: res.statusCode,
                    fullResponse: res
                  });
                  Alert.alert('Erreur', res.error || 'Impossible d\'annuler');
                }
              } catch (err) {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
                console.error('❌ [BarberBookingsScreen] Erreur exception:', err);
                Alert.alert('Erreur', err.message);
              }
            },
          },
        ]
      );
    },
    [barberId, showToast]
  );

  const handleComplete = useCallback(
    (bookingId) => {
      if (!barberId) {
        Alert.alert('Erreur', 'ID coiffeur manquant');
        return;
      }

      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      Alert.alert(
        'Terminer le RDV',
        'Marquer ce rendez-vous comme terminé ?',
        [
          { text: 'Annuler', style: 'cancel' },
          {
            text: 'Terminer',
            onPress: async () => {
              try {
                console.log('📤 [BarberBookingsScreen] → Appel API updateBooking (complete):', {
                  barberId,
                  bookingId,
                  newStatus: 'completed',
                  timestamp: new Date().toISOString(),
                });

                const res = await barberBookingsService.updateBooking(barberId, bookingId, {
                  status: 'completed',
                });

                console.log('📥 [BarberBookingsScreen] ← Réponse updateBooking (complete):', {
                  success: res.success,
                  bookingId: res.data?.booking?.id || bookingId,
                  newStatus: res.data?.booking?.status,
                  error: res.error || null,
                  statusCode: res.statusCode || null,
                });

                if (res.success) {
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                  setBookings((prev) =>
                    prev.map((b) => (b.id === bookingId ? { ...b, status: 'completed' } : b))
                  );
                  setAllBookings((prev) =>
                    prev.map((b) => (b.id === bookingId ? { ...b, status: 'completed' } : b))
                  );
                  if (swipeableRefs.current[bookingId]) {
                    swipeableRefs.current[bookingId].close();
                  }
                  showToast('Rendez-vous terminé');
                  console.log('✅ [BarberBookingsScreen] RDV terminé avec succès:', { bookingId });
                } else {
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
                  console.error('❌ [BarberBookingsScreen] Échec finalisation RDV:', {
                    bookingId,
                    error: res.error,
                    statusCode: res.statusCode,
                    fullResponse: res,
                  });
                  Alert.alert('Erreur', res.error || 'Impossible de terminer');
                }
              } catch (err) {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
                console.error('❌ [BarberBookingsScreen] Erreur exception finalisation:', err);
                Alert.alert('Erreur', err.message);
              }
            },
          },
        ]
      );
    },
    [barberId, showToast]
  );

  // ─── Ouvrir détail ──────────────────────────────────────
  const openDetail = useCallback((booking) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setDetailModal({ visible: true, booking });
  }, []);

  // ─── Actions contact ────────────────────────────────────
  const handleCall = useCallback((phone) => {
    Linking.openURL(`tel:${phone.replace(/\s/g, '')}`);
  }, []);

  const handleWhatsApp = useCallback((phone) => {
    const cleaned = phone.replace(/\s/g, '').replace('+', '');
    Linking.openURL(`https://wa.me/${cleaned}`);
  }, []);

  // ─── Swipe actions ──────────────────────────────────────
  const renderLeftActions = useCallback(
    (progress, dragX, booking) => {
      if (booking.status !== 'pending') return null;

      const translateX = dragX.interpolate({
        inputRange: [0, 80],
        outputRange: [-80, 0],
        extrapolate: 'clamp',
      });

      return (
        <RNAnimated.View style={[styles.swipeActionLeft, { transform: [{ translateX }] }]}>
          <TouchableOpacity
            style={styles.swipeConfirmBtn}
            onPress={() => handleConfirm(booking.id)}
            activeOpacity={0.7}
          >
            <Feather name="check" size={20} color={COLORS.white} />
            <Text style={styles.swipeActionText}>Confirmer</Text>
          </TouchableOpacity>
        </RNAnimated.View>
      );
    },
    [handleConfirm]
  );

  const renderRightActions = useCallback(
    (progress, dragX, booking) => {
      if (booking.status === 'cancelled') return null;

      const translateX = dragX.interpolate({
        inputRange: [-80, 0],
        outputRange: [0, 80],
        extrapolate: 'clamp',
      });

      return (
        <RNAnimated.View style={[styles.swipeActionRight, { transform: [{ translateX }] }]}>
          <TouchableOpacity
            style={styles.swipeCancelBtn}
            onPress={() => handleCancel(booking.id)}
            activeOpacity={0.7}
          >
            <Feather name="x" size={20} color={COLORS.white} />
            <Text style={styles.swipeActionText}>Annuler</Text>
          </TouchableOpacity>
        </RNAnimated.View>
      );
    },
    [handleCancel]
  );

  // ═════════════════════════════════════════════════════════
  // RENDER BOOKING CARD
  // ═════════════════════════════════════════════════════════
  const renderBookingCard = useCallback(
    ({ item, index }) => {
      const statusCfg = STATUS_CONFIG[item.status] || STATUS_CONFIG.pending;

      const card = (
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => openDetail(item)}
          style={styles.bookingCard}
        >
          {/* Time column */}
          <View style={styles.timeColumn}>
            <Text style={styles.timeText}>{item.time}</Text>
            <Text style={styles.durationText}>{item.duration} min</Text>
          </View>

          {/* Separator line */}
          <View style={[styles.timeLine, { backgroundColor: statusCfg.color }]} />

          {/* Content */}
          <View style={styles.bookingContent}>
            <View style={styles.bookingTopRow}>
              <Text style={styles.clientName}>{item.client}</Text>
              <View style={[styles.statusBadge, { backgroundColor: statusCfg.bg }]}>
                <View style={[styles.statusDot, { backgroundColor: statusCfg.color }]} />
                <Text style={[styles.statusLabel, { color: statusCfg.color }]}>{statusCfg.label}</Text>
              </View>
            </View>

            <Text style={styles.serviceName}>{item.service}</Text>

            <View style={styles.bookingBottomRow}>
              <View style={styles.priceTag}>
                <Text style={styles.priceText}>{item.price} MAD</Text>
              </View>

              {/* Action buttons for pending */}
              {item.status === 'pending' && (
                <View style={styles.inlineActions}>
                  <TouchableOpacity
                    style={styles.confirmMiniBtn}
                    onPress={() => handleConfirm(item.id)}
                    activeOpacity={0.7}
                  >
                    <Feather name="check" size={14} color={COLORS.white} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.cancelMiniBtn}
                    onPress={() => handleCancel(item.id)}
                    activeOpacity={0.7}
                  >
                    <Feather name="x" size={14} color={COLORS.white} />
                  </TouchableOpacity>
                </View>
              )}

              {item.status === 'confirmed' && (
                <View style={styles.inlineActions}>
                  <TouchableOpacity
                    style={styles.cancelMiniBtn}
                    onPress={() => handleCancel(item.id)}
                    activeOpacity={0.7}
                  >
                    <Feather name="x" size={14} color={COLORS.white} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.completeMiniBtn}
                    onPress={() => handleComplete(item.id)}
                    activeOpacity={0.7}
                  >
                    <Feather name="check-circle" size={14} color={COLORS.white} />
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>

          {/* Chevron */}
          <Feather name="chevron-right" size={16} color={COLORS.border} style={{ alignSelf: 'center' }} />
        </TouchableOpacity>
      );

      return (
        <Animatable.View animation="fadeInUp" duration={400} delay={index * 70} useNativeDriver>
          <Swipeable
            ref={(ref) => {
              swipeableRefs.current[item.id] = ref;
            }}
            renderLeftActions={(progress, dragX) => renderLeftActions(progress, dragX, item)}
            renderRightActions={(progress, dragX) => renderRightActions(progress, dragX, item)}
            overshootLeft={false}
            overshootRight={false}
            friction={2}
          >
            {card}
          </Swipeable>
        </Animatable.View>
      );
    },
    [openDetail, handleConfirm, handleCancel, handleComplete, renderLeftActions, renderRightActions]
  );

  // ═════════════════════════════════════════════════════════
  // CALENDAR VIEW (simple)
  // ═════════════════════════════════════════════════════════
  const renderCalendarView = () => {
    const hours = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'];

    return (
      <FlatList
        data={hours}
        keyExtractor={(item) => item}
        contentContainerStyle={styles.calendarContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} tintColor={COLORS.primary} />
        }
        renderItem={({ item: hour, index }) => {
          const booking = bookings.find((b) => b.time === hour);
          const statusCfg = booking ? STATUS_CONFIG[booking.status] || STATUS_CONFIG.pending : null;

          return (
            <Animatable.View animation="fadeIn" delay={index * 50} duration={300} useNativeDriver>
              <View style={styles.calendarRow}>
                <Text style={styles.calendarHour}>{hour}</Text>
                <View style={styles.calendarLine} />
                {booking ? (
                  <TouchableOpacity
                    style={[styles.calendarSlot, { borderLeftColor: statusCfg.color, backgroundColor: statusCfg.bg }]}
                    onPress={() => openDetail(booking)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.calendarSlotClient, { color: statusCfg.color }]}>{booking.client}</Text>
                    <Text style={styles.calendarSlotService}>{booking.service} · {booking.duration} min</Text>
                  </TouchableOpacity>
                ) : (
                  <View style={styles.calendarEmpty}>
                    <Text style={styles.calendarEmptyText}>Disponible</Text>
                  </View>
                )}
              </View>
            </Animatable.View>
          );
        }}
      />
    );
  };

  // ═════════════════════════════════════════════════════════
  // EMPTY STATE
  // ═════════════════════════════════════════════════════════
  const renderEmptyState = () => (
    <Animatable.View animation="fadeIn" duration={500} style={styles.emptyContainer}>
      <View style={styles.emptyIconWrap}>
        <Feather name="calendar" size={48} color={COLORS.border} />
      </View>
      <Text style={styles.emptyTitle}>Aucun rendez-vous</Text>
      <Text style={styles.emptySubtitle}>Pas de réservation pour cette période</Text>
      <TouchableOpacity
        style={styles.emptyButton}
        onPress={() => Alert.alert('Disponibilités', 'Fonctionnalité à venir.')}
        activeOpacity={0.7}
      >
        <Feather name="plus" size={16} color={COLORS.white} />
        <Text style={styles.emptyBtnText}>Voir disponibilités</Text>
      </TouchableOpacity>
    </Animatable.View>
  );

  // ═════════════════════════════════════════════════════════
  // RENDER PRINCIPAL
  // ═════════════════════════════════════════════════════════
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />

      {/* Toast */}
      <Toast visible={toast.visible} message={toast.message} type={toast.type} />

      {/* ── HEADER ──────────────────────────────────────── */}
      <Animatable.View animation="fadeInDown" duration={500} style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Feather name="arrow-left" size={22} color={COLORS.text} />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Mes rendez-vous</Text>
          <Text style={styles.headerSubtitle}>Gérez votre planning</Text>
        </View>

        <View style={styles.headerRight}>
          {/* View toggle */}
          <TouchableOpacity
            style={[styles.headerIconBtn, viewMode === 'calendar' && styles.headerIconBtnActive]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setViewMode(viewMode === 'list' ? 'calendar' : 'list');
            }}
            activeOpacity={0.7}
          >
            <Feather
              name={viewMode === 'list' ? 'calendar' : 'list'}
              size={18}
              color={viewMode === 'calendar' ? COLORS.primary : COLORS.textMuted}
            />
          </TouchableOpacity>
        </View>
      </Animatable.View>

      {/* ── STATS BAR ───────────────────────────────────── */}
      {!loading && (
        <Animatable.View animation="fadeIn" duration={400} delay={200} style={styles.statsBar}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{totalCount}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={[styles.statNumber, { color: COLORS.success }]}>{confirmedCount}</Text>
            <Text style={styles.statLabel}>Confirmés</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={[styles.statNumber, { color: COLORS.warning }]}>{pendingCount}</Text>
            <Text style={styles.statLabel}>En attente</Text>
          </View>
        </Animatable.View>
      )}

      {/* ── FILTER TABS ─────────────────────────────────── */}
      <Animatable.View animation="fadeIn" duration={400} delay={300} style={styles.filterContainer}>
        <FlatList
          horizontal
          data={FILTER_TABS}
          keyExtractor={(item) => item.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterList}
          renderItem={({ item }) => {
            const isActive = activeFilter === item.id;
            return (
              <TouchableOpacity
                style={[styles.filterTab, isActive && styles.filterTabActive]}
                onPress={() => handleFilterChange(item.id)}
                activeOpacity={0.7}
                disabled={loadingFilter}
              >
                <View style={styles.filterTabContent}>
                  <Text style={[styles.filterTabText, isActive && styles.filterTabTextActive]}>
                    {item.label}
                  </Text>
                  {isActive && loadingFilter && (
                    <ActivityIndicator 
                      size="small" 
                      color={COLORS.white} 
                      style={{ marginLeft: 6 }} 
                    />
                  )}
                </View>
                {item.id === 'pending' && pendingCount > 0 && !loadingFilter && (
                  <View style={[styles.filterBadge, isActive && styles.filterBadgeActive]}>
                    <Text style={[styles.filterBadgeText, isActive && styles.filterBadgeTextActive]}>
                      {pendingCount}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          }}
        />
      </Animatable.View>

      {/* ── LISTE / CALENDAR ────────────────────────────── */}
      {loading ? (
        <View style={styles.skeletonContainer}>
          {[1, 2, 3, 4, 5].map((i) => (
            <Animatable.View key={i} animation="fadeIn" delay={i * 100}>
              <SkeletonBooking />
            </Animatable.View>
          ))}
        </View>
      ) : viewMode === 'calendar' ? (
        renderCalendarView()
      ) : loadingFilter ? (
        // Indicateur de loading pour les filtres
        <View style={styles.loadingFilterContainer}>
          <Animatable.View animation="fadeIn" duration={300}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingFilterText}>Chargement des rendez-vous...</Text>
          </Animatable.View>
        </View>
      ) : (
        <FlatList
          data={bookings}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderBookingCard}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={renderEmptyState}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[COLORS.primary]}
              tintColor={COLORS.primary}
            />
          }
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      )}

      {/* ── MODAL DÉTAIL ────────────────────────────────── */}
      <Modal
        visible={detailModal.visible}
        transparent
        animationType="fade"
        onRequestClose={() => setDetailModal({ visible: false, booking: null })}
      >
        <View style={styles.modalOverlay}>
          <Animatable.View
            animation="slideInUp"
            duration={350}
            useNativeDriver={false}
            style={styles.detailModal}
          >
            {/* Handle */}
            <View style={styles.modalHandle} />

            {detailModal.booking && (
              <>
                {/* Header */}
                <View style={styles.modalHeader}>
                  <View style={styles.modalClientRow}>
                    <View style={styles.modalAvatar}>
                      <Text style={styles.modalAvatarText}>
                        {detailModal.booking.client.charAt(0)}
                      </Text>
                    </View>
                    <View style={styles.modalClientInfo}>
                      <Text style={styles.modalClientName}>{detailModal.booking.client}</Text>
                      <Text style={styles.modalClientPhone}>{detailModal.booking.phone}</Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => setDetailModal({ visible: false, booking: null })}
                      style={styles.modalCloseBtn}
                      activeOpacity={0.7}
                    >
                      <Feather name="x" size={20} color={COLORS.textMuted} />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Info rows */}
                <View style={styles.modalInfoList}>
                  <View style={styles.modalInfoRow}>
                    <View style={[styles.modalInfoIcon, { backgroundColor: COLORS.surfaceLight }]}>
                      <Feather name="clock" size={16} color={COLORS.primary} />
                    </View>
                    <View style={styles.modalInfoContent}>
                      <Text style={styles.modalInfoLabel}>Heure</Text>
                      <Text style={styles.modalInfoValue}>{detailModal.booking.time}</Text>
                    </View>
                  </View>

                  <View style={styles.modalInfoRow}>
                    <View style={[styles.modalInfoIcon, { backgroundColor: COLORS.infoLight }]}>
                      <Feather name="scissors" size={16} color={COLORS.info} />
                    </View>
                    <View style={styles.modalInfoContent}>
                      <Text style={styles.modalInfoLabel}>Service</Text>
                      <Text style={styles.modalInfoValue}>{detailModal.booking.service}</Text>
                    </View>
                  </View>

                  <View style={styles.modalInfoRow}>
                    <View style={[styles.modalInfoIcon, { backgroundColor: COLORS.warningLight }]}>
                      <Feather name="watch" size={16} color={COLORS.warning} />
                    </View>
                    <View style={styles.modalInfoContent}>
                      <Text style={styles.modalInfoLabel}>Durée</Text>
                      <Text style={styles.modalInfoValue}>{detailModal.booking.duration} min</Text>
                    </View>
                  </View>

                  <View style={styles.modalInfoRow}>
                    <View style={[styles.modalInfoIcon, { backgroundColor: COLORS.successLight }]}>
                      <Feather name="dollar-sign" size={16} color={COLORS.success} />
                    </View>
                    <View style={styles.modalInfoContent}>
                      <Text style={styles.modalInfoLabel}>Prix</Text>
                      <Text style={styles.modalInfoValue}>{detailModal.booking.price} MAD</Text>
                    </View>
                  </View>

                  {detailModal.booking.notes ? (
                    <View style={styles.modalInfoRow}>
                      <View style={[styles.modalInfoIcon, { backgroundColor: COLORS.surfaceLight }]}>
                        <Feather name="file-text" size={16} color={COLORS.textMuted} />
                      </View>
                      <View style={styles.modalInfoContent}>
                        <Text style={styles.modalInfoLabel}>Notes</Text>
                        <Text style={styles.modalInfoValue}>{detailModal.booking.notes}</Text>
                      </View>
                    </View>
                  ) : null}

                  {/* Status */}
                  <View style={styles.modalInfoRow}>
                    <View style={[styles.modalInfoIcon, { backgroundColor: STATUS_CONFIG[detailModal.booking.status]?.bg }]}>
                      <Feather
                        name={STATUS_CONFIG[detailModal.booking.status]?.icon || 'info'}
                        size={16}
                        color={STATUS_CONFIG[detailModal.booking.status]?.color}
                      />
                    </View>
                    <View style={styles.modalInfoContent}>
                      <Text style={styles.modalInfoLabel}>Statut</Text>
                      <Text style={[styles.modalInfoValue, { color: STATUS_CONFIG[detailModal.booking.status]?.color }]}>
                        {STATUS_CONFIG[detailModal.booking.status]?.label}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Contact buttons */}
                <View style={styles.modalContactRow}>
                  <TouchableOpacity
                    style={styles.callBtn}
                    onPress={() => handleCall(detailModal.booking.phone)}
                    activeOpacity={0.7}
                  >
                    <Feather name="phone" size={18} color={COLORS.info} />
                    <Text style={styles.callBtnText}>Appeler</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.whatsappBtn}
                    onPress={() => handleWhatsApp(detailModal.booking.phone)}
                    activeOpacity={0.7}
                  >
                    <Feather name="message-circle" size={18} color={COLORS.success} />
                    <Text style={styles.whatsappBtnText}>WhatsApp</Text>
                  </TouchableOpacity>
                </View>

                {/* Action buttons */}
                {detailModal.booking.status === 'pending' && (
                  <View style={styles.modalActionRow}>
                    <TouchableOpacity
                      style={styles.modalCancelBtn}
                      onPress={() => {
                        const id = detailModal.booking.id;
                        setDetailModal({ visible: false, booking: null });
                        setTimeout(() => handleCancel(id), 300);
                      }}
                      activeOpacity={0.7}
                    >
                      <Feather name="x" size={16} color={COLORS.error} />
                      <Text style={styles.modalCancelText}>Annuler</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.modalConfirmBtn}
                      onPress={() => {
                        const id = detailModal.booking.id;
                        setDetailModal({ visible: false, booking: null });
                        setTimeout(() => handleConfirm(id), 300);
                      }}
                      activeOpacity={0.7}
                    >
                      <Feather name="check" size={16} color={COLORS.white} />
                      <Text style={styles.modalConfirmText}>Confirmer</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {detailModal.booking.status === 'confirmed' && (
                  <View style={styles.modalActionRow}>
                    <TouchableOpacity
                      style={styles.modalCancelBtn}
                      onPress={() => {
                        const id = detailModal.booking.id;
                        setDetailModal({ visible: false, booking: null });
                        setTimeout(() => handleCancel(id), 300);
                      }}
                      activeOpacity={0.7}
                    >
                      <Feather name="x" size={16} color={COLORS.error} />
                      <Text style={styles.modalCancelText}>Annuler</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.modalCompleteBtn}
                      onPress={() => {
                        const id = detailModal.booking.id;
                        setDetailModal({ visible: false, booking: null });
                        setTimeout(() => handleComplete(id), 300);
                      }}
                      activeOpacity={0.7}
                    >
                      <Feather name="check-circle" size={16} color={COLORS.white} />
                      <Text style={styles.modalCompleteText}>Terminer</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </>
            )}
          </Animatable.View>
        </View>
      </Modal>
    </View>
  );
}

// ═══════════════════════════════════════════════════════════════
// STYLES
// ═══════════════════════════════════════════════════════════════
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },

  // ── Header ────────────────────────────────────────────
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 60 : 48,
    paddingBottom: 16,
    paddingHorizontal: 20,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceLight,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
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
  headerRight: {
    flexDirection: 'row',
    gap: 8,
  },
  headerIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerIconBtnActive: {
    backgroundColor: COLORS.surfaceLight,
  },

  // ── Stats Bar ─────────────────────────────────────────
  statsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.card,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceLight,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
  },
  statLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
    fontWeight: '500',
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: COLORS.surfaceLight,
  },

  // ── Filter Tabs ───────────────────────────────────────
  filterContainer: {
    backgroundColor: COLORS.card,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceLight,
  },
  filterList: {
    paddingHorizontal: 20,
    gap: 8,
  },
  filterTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: COLORS.surfaceLight,
    gap: 6,
  },
  filterTabActive: {
    backgroundColor: COLORS.text,

  },
  filterTabContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  filterTabText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  filterTabTextActive: {
    color: COLORS.black,
  },
  filterBadge: {
    backgroundColor: COLORS.warningLight,
    borderRadius: 8,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterBadgeActive: {
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  filterBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.warning,
  },
  filterBadgeTextActive: {
    color: COLORS.white,
  },

  // ── List ──────────────────────────────────────────────
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 100,
  },
  separator: {
    height: 8,
  },

  // ── Booking Card ──────────────────────────────────────
  bookingCard: {
    flexDirection: 'row',
    alignItems: 'stretch',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  timeColumn: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 52,
  },
  timeText: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -0.3,
  },
  durationText: {
    fontSize: 10,
    color: COLORS.textMuted,
    marginTop: 3,
    fontWeight: '500',
  },
  timeLine: {
    width: 3,
    borderRadius: 2,
    marginHorizontal: 12,
    alignSelf: 'stretch',
  },
  bookingContent: {
    flex: 1,
  },
  bookingTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  clientName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusLabel: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  serviceName: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginBottom: 8,
  },
  bookingBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceTag: {
    backgroundColor: COLORS.surfaceLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  priceText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
  },
  inlineActions: {
    flexDirection: 'row',
    gap: 6,
  },
  confirmMiniBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: COLORS.success,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelMiniBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: COLORS.error,
    justifyContent: 'center',
    alignItems: 'center',
  },
  completeMiniBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: COLORS.info,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // ── Swipe Actions ─────────────────────────────────────
  swipeActionLeft: {
    width: 90,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.success,
    borderRadius: 16,
    marginRight: 8,
  },
  swipeActionRight: {
    width: 90,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.error,
    borderRadius: 16,
    marginLeft: 8,
  },
  swipeConfirmBtn: {
    justifyContent: 'center',
    alignItems: 'center',
    flex: 1,
    width: '100%',
  },
  swipeCancelBtn: {
    justifyContent: 'center',
    alignItems: 'center',
    flex: 1,
    width: '100%',
  },
  swipeActionText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.white,
    marginTop: 4,
  },

  // ── Calendar View ─────────────────────────────────────
  calendarContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 100,
  },
  calendarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    minHeight: 56,
  },
  calendarHour: {
    width: 48,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
    textAlign: 'right',
    marginRight: 12,
  },
  calendarLine: {
    width: 1,
    height: '100%',
    backgroundColor: COLORS.border,
    marginRight: 12,
  },
  calendarSlot: {
    flex: 1,
    borderLeftWidth: 3,
    borderRadius: 10,
    padding: 12,
  },
  calendarSlotClient: {
    fontSize: 14,
    fontWeight: '700',
  },
  calendarSlotService: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  calendarEmpty: {
    flex: 1,
    padding: 12,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceLight,
    borderStyle: 'dashed',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  calendarEmptyText: {
    fontSize: 12,
    color: COLORS.border,
    fontWeight: '500',
  },

  // ── Empty State ───────────────────────────────────────
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
    paddingHorizontal: 40,
  },
  emptyIconWrap: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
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
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  emptyBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.white,
  },

  // ── Skeleton ──────────────────────────────────────────
  skeletonContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  skeletonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 8,
  },

  // ── Toast ─────────────────────────────────────────────
  toast: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 40,
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    zIndex: 9999,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  toastText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.white,
    flex: 1,
  },

  // ── Detail Modal ──────────────────────────────────────
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  detailModal: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    maxHeight: '85%',
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 20,
  },

  // Modal header
  modalHeader: {
    marginBottom: 20,
  },
  modalClientRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  modalAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  modalAvatarText: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.primary,
  },
  modalClientInfo: {
    flex: 1,
  },
  modalClientName: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  modalClientPhone: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Modal info rows
  modalInfoList: {
    gap: 12,
    marginBottom: 20,
  },
  modalInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  modalInfoIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  modalInfoContent: {
    flex: 1,
  },
  modalInfoLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  modalInfoValue: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
    marginTop: 2,
  },

  // Modal contact
  modalContactRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  callBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: COLORS.infoLight,
  },
  callBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.info,
  },
  whatsappBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: COLORS.successLight,
  },
  whatsappBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.success,
  },

  // Modal actions
  modalActionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  modalCancelBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: COLORS.errorLight,
  },
  modalCancelText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.error,
  },
  modalConfirmBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: COLORS.success,
  },
  modalConfirmText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.white,
  },
  modalCompleteBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: COLORS.info,
  },
  modalCompleteText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.white,
  },

  // ──  Loading Filter ──────────────────────────────────
  loadingFilterContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  loadingFilterText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 12,
    fontWeight: '500',
  },
});
