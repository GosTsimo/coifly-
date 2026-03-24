import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  ScrollView,
  FlatList,
  Text,
  StyleSheet,
  RefreshControl,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  BackHandler,
  Alert,
  Animated,
} from 'react-native';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';
import { DeviceMotion } from 'expo-sensors';
import { useAuthStore } from '../../store/authStore';
import api from '../../services/api';
import HomeHeader from '../../components/home/HomeHeader';
import SalonCard from '../../components/home/SalonCard';
import UpcomingBookingCard from '../../components/home/UpcomingBookingCard';
import DrawerMenu from '../../components/home/DrawerMenu';
import {
  mockUser,
  mockSalons,
  mockUpcomingBooking,
  mockFavorites,
} from '../../data/mockData';

const COLORS = {
  // — Brand Core —
  primary: '#D4A84B',        // Or Marocain
  primaryLight: '#F0C96A',   // Or Clair
  primaryDark: '#B8903A',    // Or Marocain profond

  // — Fonds & Surfaces —
  background: '#000000',     // Surface 1
  surface: '#1E1E1E',        // Surface 2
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

/**
 * HomeScreen - Écran d'accueil client principal
 */
const HomeScreen = ({ navigation }) => {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [location, setLocation] = useState('Beni Mellal, Maroc');
  
  // États pour les données API
  const [userData, setUserData] = useState(mockUser);
  const [upcomingBooking, setUpcomingBooking] = useState(mockUpcomingBooking);
  const [favoriteSalons, setFavoriteSalons] = useState([]);
  const [favoriteIds, setFavoriteIds] = useState([]);
  const [notificationCount, setNotificationCount] = useState(0);
  const [showShakeSurprise, setShowShakeSurprise] = useState(false);

  const shakeCardScale = useState(new Animated.Value(0.85))[0];
  const shakeOverlayOpacity = useState(new Animated.Value(0))[0];
  const shakeSubscriptionRef = React.useRef(null);
  const shakeCooldownRef = React.useRef(0);
  const isShakeVisibleRef = React.useRef(false);
  const SHAKE_THRESHOLD = 26;
  
  // Récupérer la fonction logout du store
  const logout = useAuthStore((state) => state.logout);

  // Charger les données depuis l'API
  const loadHomeData = useCallback(async () => {
    try {
      setLoading(true);
      
      // Appels parallèles pour toutes les données
      const [userRes, upcomingRes, favoritesRes, notifRes, locationRes] = await Promise.all([
        api.get('/user/profile').catch(() => ({ data: mockUser })),
        api.get('/bookings/upcoming').catch(() => ({ data: mockUpcomingBooking })),
        api.get('/salons/favorites').catch(() => ({ data: { favorites: mockFavorites } })),
        api.get('/notifications/count').catch(() => ({ data: { unread_count: 0 } })),
        api.get('/user/location').catch(() => ({ data: { city: 'Beni Mellal', country: 'Maroc' } })),
      ]);
      
      // 📥 LOGS pour /user/profile
      console.log('📤 [API] GET /user/profile - Requête envoyée');
      console.log('📥 [API] GET /user/profile - Réponse reçue:', {
        userId: userRes.data?.id,
        userName: userRes.data?.name,
        userEmail: userRes.data?.email,
        userPhone: userRes.data?.phone,
        roles: userRes.data?.roles?.map(r => ({
          id: r.id,
          name: r.name,
          display_name: r.display_name,
        })),
        bookingsCount: userRes.data?.bookings_count || 0,
        notificationsCount: userRes.data?.notifications_count || 0,
        salons: userRes.data?.salons?.map(s => ({
          id: s.id,
          name: s.name,
          status: s.status,
        })) || [],
        barberSalon: userRes.data?.barber_salon ? {
          id: userRes.data.barber_salon.id,
          name: userRes.data.barber_salon.name,
          barberId: userRes.data.barber_salon.barber_id,
          status: userRes.data.barber_salon.status,
        } : null,
        avatar: userRes.data?.avatar || null,
        email_verified_at: userRes.data?.email_verified_at || 'Not verified',
        created_at: userRes.data?.created_at || 'N/A',
        fullResponse: userRes.data,
      });
      
      // Mettre à jour les états
      setUserData(userRes.data);
      
      // Stocker les rôles, salons et barber_salon dans AsyncStorage pour persistance
      try {
        if (userRes.data?.roles && Array.isArray(userRes.data.roles)) {
          await AsyncStorage.setItem('user_roles', JSON.stringify(userRes.data.roles));
          console.log('✅ [HomeScreen] Rôles stockés avec succès:', userRes.data.roles);
        }
        
        if (userRes.data?.salons && Array.isArray(userRes.data.salons)) {
          console.log('📝 [HomeScreen] Avant stockage - Salons bruts depuis API:', userRes.data.salons);
          
          await AsyncStorage.setItem('user_salons', JSON.stringify(userRes.data.salons));
          
          // Vérifier immédiatement après stockage
          const storedSalons = await AsyncStorage.getItem('user_salons');
          const parsedSalons = storedSalons ? JSON.parse(storedSalons) : [];
          
          console.log('✅ [HomeScreen] Salons stockés avec succès:', {
            count: parsedSalons.length,
            salons: parsedSalons.map(s => ({
              id: s.id,
              name: s.name,
              status: s.status,
            })),
            fullData: parsedSalons,
          });
        }

        // Stocker barber_salon si disponible (pour la navigation du DrawerMenu)
        if (userRes.data?.barber_salon && typeof userRes.data.barber_salon === 'object') {
          console.log('📝 [HomeScreen] Avant stockage - Barber salon brut depuis API:', userRes.data.barber_salon);
          
          await AsyncStorage.setItem('barber_salon', JSON.stringify(userRes.data.barber_salon));
          
          // Vérifier immédiatement après stockage
          const storedBarberSalon = await AsyncStorage.getItem('barber_salon');
          const parsedBarberSalon = storedBarberSalon ? JSON.parse(storedBarberSalon) : null;
          
          console.log('✅ [HomeScreen] Barber salon stocké avec succès:', {
            salonId: parsedBarberSalon?.id,
            salonName: parsedBarberSalon?.name,
            barberId: parsedBarberSalon?.barber_id,
            status: parsedBarberSalon?.status,
            fullData: parsedBarberSalon,
          });
        } else if (!userRes.data?.barber_salon) {
          console.log('⚠️ [HomeScreen] Pas de barber_salon retourné par l\'API');
          // Nettoyer le stockage s'il n'y a pas de barber_salon
          await AsyncStorage.removeItem('barber_salon');
        }
      } catch (error) {
        console.error('❌ [HomeScreen] Erreur sauvegarde rôles/salons/barber_salon:', error);
      }
      
      // Traiter la réponse upcoming (peut être un objet vide si aucun rendez-vous)
      const upcomingData = upcomingRes.data;
      console.log('📥 [API] GET /bookings/upcoming - Réponse brute:', upcomingData);

      const normalizedUpcomingBooking =
        upcomingData && typeof upcomingData === 'object' && Object.keys(upcomingData).length > 0 && upcomingData.id
          ? {
              ...upcomingData,
              service_name: upcomingData.service_name || upcomingData.service || 'Service non renseigné',
              barber_name:
                upcomingData.barber_name ||
                upcomingData.barber_full_name ||
                upcomingData.barber ||
                'Coiffeur non attribué',
            }
          : null;

      if (normalizedUpcomingBooking) {
        const requiredFields = ['id', 'date', 'time', 'salon_name', 'service_name', 'barber_name'];
        const missingFields = requiredFields.filter(
          (field) =>
            normalizedUpcomingBooking[field] === undefined ||
            normalizedUpcomingBooking[field] === null ||
            normalizedUpcomingBooking[field] === ''
        );

        console.log('🧪 [HomeScreen] Analyse booking upcoming normalisé:', {
          hasObject: true,
          keys: Object.keys(normalizedUpcomingBooking),
          id: normalizedUpcomingBooking.id,
          date: normalizedUpcomingBooking.date,
          time: normalizedUpcomingBooking.time,
          salon_name: normalizedUpcomingBooking.salon_name,
          service_name: normalizedUpcomingBooking.service_name,
          barber_name: normalizedUpcomingBooking.barber_name,
          missingFields,
        });

        if (missingFields.length > 0) {
          console.warn('⚠️ [HomeScreen] Champs encore manquants après normalisation:', missingFields);
        }
      } else {
        console.log('ℹ️ [HomeScreen] /bookings/upcoming vide ou non objet:', upcomingData);
      }

      setUpcomingBooking(normalizedUpcomingBooking);

      console.log('🧭 [HomeScreen] upcomingBooking final envoyé à la carte:', normalizedUpcomingBooking);

      const apiFavorites = favoritesRes.data.favorites || [];
      let localFavoriteIds = [];
      let hasStoredFavorites = false;

      try {
        const storedFavorites = await AsyncStorage.getItem('salon_favorite_ids');
        hasStoredFavorites = storedFavorites !== null;
        if (storedFavorites !== null) {
          const parsedFavorites = JSON.parse(storedFavorites);
          localFavoriteIds = Array.isArray(parsedFavorites) ? parsedFavorites : [];
        }
      } catch (storageError) {
        console.warn('⚠️ [HomeScreen] Erreur lecture favoris locaux:', storageError);
      }

      const resolvedFavoriteIds = hasStoredFavorites
        ? localFavoriteIds
        : apiFavorites.map(s => s.id);

      setFavoriteIds(resolvedFavoriteIds);
      setFavoriteSalons(apiFavorites.filter(salon => resolvedFavoriteIds.includes(salon.id)));

      // Initialiser le stockage local avec la valeur API si absent
      if (!hasStoredFavorites) {
        await AsyncStorage.setItem('salon_favorite_ids', JSON.stringify(resolvedFavoriteIds));
      }

      setNotificationCount(notifRes.data.unread_count || 0);
      
      if (locationRes.data.city) {
        setLocation(`${locationRes.data.city}, ${locationRes.data.country}`);
      }
      
      setLoading(false);
    } catch (error) {
      console.error('❌ [HomeScreen] Erreur chargement données:', error);
      setLoading(false);
      // Garder les données par défaut en cas d'erreur
    }
  }, []);
  
  // Pull-to-refresh
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadHomeData().then(() => setRefreshing(false));
  }, [loadHomeData]);

  // Handlers
  const handleMenuPress = () => setIsDrawerOpen(true);
  const handleMenuClose = () => setIsDrawerOpen(false);

  const handleSalonPress = (salonId) => {
    navigation.navigate('SalonDetail', { salonId });
  };

  const closeShakeSurprise = useCallback(() => {
    Animated.timing(shakeOverlayOpacity, {
      toValue: 0,
      duration: 220,
      useNativeDriver: true,
    }).start(() => {
      setShowShakeSurprise(false);
    });
  }, [shakeOverlayOpacity]);

  const handleFavoritePress = async (salonId, isFavorite) => {
    try {
      let updatedFavorites;
      if (isFavorite) {
        updatedFavorites = [...favoriteIds, salonId];
      } else {
        updatedFavorites = favoriteIds.filter(id => id !== salonId);
      }

      setFavoriteIds(updatedFavorites);

      // Mettre a jour la section favoris affichee immediatement
      if (!isFavorite) {
        setFavoriteSalons(prev => prev.filter(salon => salon.id !== salonId));
      }
      
      // Persister dans AsyncStorage
      await AsyncStorage.setItem('salon_favorite_ids', JSON.stringify(updatedFavorites));
      console.log('✅ [HomeScreen] Favoris sauvegardés:', updatedFavorites);
    } catch (error) {
      console.error('❌ [HomeScreen] Erreur sauvegarde favoris:', error);
    }
  };
  
  // Charger les données au montage
  useEffect(() => {
    loadHomeData();
  }, [loadHomeData]);

  // Détection de secousse pour afficher un cadeau/dédicace animé
  useEffect(() => {
    const triggerShakeSurprise = () => {
      setShowShakeSurprise(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});

      shakeCardScale.setValue(0.85);
      shakeOverlayOpacity.setValue(0);

      Animated.parallel([
        Animated.timing(shakeOverlayOpacity, {
          toValue: 1,
          duration: 260,
          useNativeDriver: true,
        }),
        Animated.spring(shakeCardScale, {
          toValue: 1,
          friction: 6,
          tension: 90,
          useNativeDriver: true,
        }),
      ]).start();
    };

    DeviceMotion.setUpdateInterval(140);
    shakeSubscriptionRef.current = DeviceMotion.addListener((motion) => {
      const accel = motion?.acceleration || motion?.accelerationIncludingGravity;
      if (!accel) return;

      const { x = 0, y = 0, z = 0 } = accel;
      const magnitude = Math.sqrt(x * x + y * y + z * z);
      // Si on lit accelerationIncludingGravity, on retire la gravité (~9.81)
      const shakeStrength = motion?.acceleration
        ? magnitude
        : Math.abs(magnitude - 9.81);
      const now = Date.now();
      const canTrigger =
        shakeStrength > SHAKE_THRESHOLD &&
        now - shakeCooldownRef.current > 1800 &&
        !isShakeVisibleRef.current;

      if (canTrigger) {
        shakeCooldownRef.current = now;
        triggerShakeSurprise();
      }
    });

    return () => {
      if (shakeSubscriptionRef.current) {
        shakeSubscriptionRef.current.remove();
      }
    };
  }, [shakeCardScale, shakeOverlayOpacity]);

  useEffect(() => {
    isShakeVisibleRef.current = showShakeSurprise;
  }, [showShakeSurprise]);

  // Charger les favoris depuis AsyncStorage au montage
  useEffect(() => {
    const loadFavoritesFromStorage = async () => {
      try {
        const storedFavorites = await AsyncStorage.getItem('salon_favorite_ids');
        if (storedFavorites) {
          const parsedFavorites = JSON.parse(storedFavorites);
          const safeFavorites = Array.isArray(parsedFavorites) ? parsedFavorites : [];
          setFavoriteIds(safeFavorites);
          setFavoriteSalons(prev => prev.filter(salon => safeFavorites.includes(salon.id)));
          console.log('✅ [HomeScreen] Favoris chargés depuis AsyncStorage:', parsedFavorites);
        }
      } catch (error) {
        console.error('❌ [HomeScreen] Erreur chargement favoris:', error);
      }
    };
    
    loadFavoritesFromStorage();
  }, []);

  // Resynchroniser les favoris locaux a chaque retour sur l'ecran Home
  useFocusEffect(
    useCallback(() => {
      const syncFavoritesOnFocus = async () => {
        try {
          const storedFavorites = await AsyncStorage.getItem('salon_favorite_ids');
          const parsedFavorites = storedFavorites ? JSON.parse(storedFavorites) : [];
          const safeFavorites = Array.isArray(parsedFavorites) ? parsedFavorites : [];

          setFavoriteIds(safeFavorites);
          setFavoriteSalons(prev => prev.filter(salon => safeFavorites.includes(salon.id)));
        } catch (error) {
          console.error('❌ [HomeScreen] Erreur sync favoris au focus:', error);
        }
      };

      syncFavoritesOnFocus();
    }, [])
  );

  const handleUpcomingBookingPress = () => {
    navigation.navigate('MyBookings');
  };

  const handleNavigate = (screenId) => {
    switch (screenId) {
      case 'home':
        navigation.navigate('Home');
        break;
      case 'bookings':
        navigation.navigate('MyBookings');
        break;
      case 'favorites':
        navigation.navigate('Search', { filterFavorites: true });
        break;
      case 'profile':
        navigation.navigate('Profile');
        break;
      case 'notifications':
        navigation.navigate('Notifications');
        break;
      case 'settings':
        navigation.navigate('Settings');
        break;
      case 'help':
        navigation.navigate('Help');
        break;
      case 'logout':
        handleLogout();
        break;
      default:
        break;
    }
  };

  const handleLogout = async () => {
    // Confirmation de déconnexion
    Alert.alert(
      'Déconnexion',
      'Êtes-vous sûr(e) de vouloir vous déconnecter ?',
      [
        {
          text: 'Annuler',
          onPress: () => console.log('Déconnexion annulée'),
          style: 'cancel',
        },
        {
          text: 'Déconnecter',
          onPress: async () => {
            try {
              // Fermer le drawer
              handleMenuClose();
              
              // Appeler la fonction logout du store
              // Cela va: 1) Appeler l'API logout, 2) Nettoyer AsyncStorage, 3) Réinitialiser l'état
              await logout();
              
              // Navigation vers Welcome (géré par App.js automatiquement via isAuthenticated)
              // Mais on peut aussi naviguer explicitement
              setTimeout(() => {
                navigation.reset({
                  index: 0,
                  routes: [{ name: 'Welcome' }],
                });
              }, 500);
            } catch (error) {
              console.error('[HomeScreen] Erreur lors de la déconnexion:', error);
              Alert.alert(
                'Erreur',
                'Une erreur est survenue lors de la déconnexion. Veuillez réessayer.'
              );
            }
          },
          style: 'destructive',
        },
      ],
      { cancelable: false }
    );
  };

  // Gérer le bouton back du téléphone - Fermer le drawer si ouvert
  useFocusEffect(
    useCallback(() => {
      const backHandler = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          // Si le modal surprise est ouvert, le fermer en priorité
          if (showShakeSurprise) {
            closeShakeSurprise();
            return true;
          }

          // Si le drawer est ouvert, le fermer au lieu de quitter
          if (isDrawerOpen) {
            handleMenuClose();
            return true; // Indiquer que l'événement a été géré
          }
          // Sinon, laisser la navigation par défaut (quitter l'app)
          return false;
        }
      );

      // Nettoyer l'événement quand le component n'est plus focalisé
      return () => backHandler.remove();
    }, [isDrawerOpen, showShakeSurprise, closeShakeSurprise])
  );

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />

      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.headerWrapper}>
          <HomeHeader
            onMenuPress={handleMenuPress}
            onNotificationsPress={() => navigation.navigate('Notifications')}
            notificationCount={notificationCount}
            userName={userData?.name}
          />
        </View>

        {/* Contenu principal */}
        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[COLORS.primary]}
              tintColor={COLORS.primary}
            />
          }
        >
          {/* Section Prochain RDV */}
          <View style={styles.rdvSection}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionHeaderLeft}>
                <View style={styles.sectionIconCircle}>
                  <MaterialCommunityIcons name="calendar-clock" size={18} color={COLORS.primary} />
                </View>
                <Text style={styles.sectionTitle}>Prochain RDV</Text>
              </View>
              {upcomingBooking && (
                <TouchableOpacity
                  style={styles.seeAllBtn}
                  onPress={() => navigation.navigate('MyBookings')}
                >
                  <Text style={styles.seeAllText}>Tout voir</Text>
                  <Ionicons name="chevron-forward" size={14} color={COLORS.primary} />
                </TouchableOpacity>
              )}
            </View>

            {upcomingBooking ? (
              <UpcomingBookingCard
                booking={upcomingBooking}
                onPress={handleUpcomingBookingPress}
              />
            ) : (
              <View style={styles.emptyBookingState}>
                <View style={styles.emptyIconWrapper}>
                  <MaterialCommunityIcons name="calendar-star" size={36} color={COLORS.primary} />
                </View>
                <Text style={styles.emptyStateTitle}>Prêt(e) à vous transformer ?</Text>
                <Text style={styles.emptyStateText}>
                  Découvrez nos meilleurs salons et réservez votre prochain rendez-vous
                </Text>
                <TouchableOpacity 
                  style={styles.ctaButton}
                  onPress={() => navigation.navigate('SalonSearch')}
                  activeOpacity={0.85}
                >
                  <MaterialCommunityIcons name="magnify" size={18} color={COLORS.white} />
                  <Text style={styles.ctaButtonText}>Réserver maintenant</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Mes favoris */}
          {favoriteSalons.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Mes salons favoris</Text>
              <FlatList
                horizontal
                data={favoriteSalons}
                keyExtractor={item => item.id.toString()}
                renderItem={({ item }) => (
                  <SalonCard
                    salon={{ ...item, is_favorite: true }}
                    onPress={() => handleSalonPress(item.id)}
                    onFavoritePress={handleFavoritePress}
                  />
                )}
                scrollEnabled={true}
                contentContainerStyle={styles.listContainer}
                showsHorizontalScrollIndicator={false}
              />
            </View>
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateIcon}>⭐</Text>
              <Text style={styles.emptyStateTitle}>Aucun salon favori</Text>
              <Text style={styles.emptyStateText}>
                Ajoutez vos salons préférés pour y accéder rapidement
              </Text>
            </View>
          )}

          {/* Spacing bottom */}
          <View style={{ height: 12 }} />
        </ScrollView>
      </SafeAreaView>

      {/* Drawer Menu */}
      <DrawerMenu
        isVisible={isDrawerOpen}
        onClose={handleMenuClose}
        user={userData}
        onNavigate={handleNavigate}
        bookingCount={userData.bookings_count || 0}
        notificationCount={notificationCount}
        navigation={navigation}
      />

      {/* Surprise visuelle au secouement de l'appareil */}
      {showShakeSurprise && (
        <Animated.View style={[styles.shakeOverlay, { opacity: shakeOverlayOpacity }]}> 
          <Animated.View
            style={[
              styles.shakeCard,
              {
                transform: [{ scale: shakeCardScale }],
              },
            ]}
          >
            <View style={styles.shakeBadge}>
              <MaterialCommunityIcons name="gift" size={16} color={COLORS.primaryDark} />
              <Text style={styles.shakeBadgeText}>CADEAU</Text>
            </View>

            <MaterialCommunityIcons name="party-popper" size={42} color={COLORS.primary} />
            <Text style={styles.shakeTitle}>Made with ❤️</Text>
            <Text style={styles.shakeSubtitle}>
                Merci d'être un membre précieux de notre communauté !
                hope you enjoy this little surprise as much as we enjoyed creating it for you.
            </Text>

            <View style={styles.shakeStarsRow}>
              <MaterialCommunityIcons name="star" size={18} color={COLORS.primary} />
              <MaterialCommunityIcons name="star" size={18} color={COLORS.primaryLight} />
              <MaterialCommunityIcons name="star" size={18} color={COLORS.primary} />
            </View>

            <TouchableOpacity
              style={styles.shakeBackButton}
              activeOpacity={0.85}
              onPress={closeShakeSurprise}
            >
              <Ionicons name="arrow-back" size={16} color={COLORS.white} />
              <Text style={styles.shakeBackButtonText}>Retour</Text>
            </TouchableOpacity>
          </Animated.View>
        </Animated.View>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  headerWrapper: {
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingHorizontal: 0,
  },
  section: {
    marginVertical: 8,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
    letterSpacing: 0.3,
  },
  rdvSection: {
    marginTop: 16,
    marginBottom: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 4,
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionIconCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(212, 168, 75, 0.13)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingRight: 4,
  },
  emptyState: {
    marginVertical: 24,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 200,
  },
  emptyBookingState: {
    marginVertical: 10,
    marginHorizontal: 16,
    paddingVertical: 28,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(212, 168, 75, 0.18)',
    borderStyle: 'dashed',
    minHeight: 200,
  },
  emptyIconWrapper: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(212, 168, 75, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyStateTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
    letterSpacing: 0.2,
  },
  emptyStateText: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 20,
    paddingHorizontal: 10,
  },
  ctaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 28,
    paddingVertical: 13,
    borderRadius: 12,
    elevation: 4,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  ctaButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.white,
    letterSpacing: 0.4,
  },
  shakeOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 120,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  shakeCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(212, 168, 75, 0.35)',
    backgroundColor: '#161616',
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 20,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 18,
    elevation: 12,
  },
  shakeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: 'rgba(240, 201, 106, 0.2)',
    marginBottom: 12,
  },
  shakeBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primaryLight,
    letterSpacing: 1,
  },
  shakeTitle: {
    marginTop: 10,
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.white,
    letterSpacing: 0.4,
  },
  shakeSubtitle: {
    marginTop: 10,
    fontSize: 14,
    lineHeight: 21,
    color: COLORS.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 4,
  },
  shakeStarsRow: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  shakeBackButton: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  shakeBackButtonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});

export default HomeScreen;
