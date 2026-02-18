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
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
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
  white: '#FFFFFF',
  rosePastel: '#E06E6E',
  roseFonce: '#B33A3A',
  grisLight: '#E5E5E5',
  grisMoyen: '#777777',
  grisFonce: '#222222',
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
      setUpcomingBooking(
        upcomingData && Object.keys(upcomingData).length > 0 && upcomingData.id
          ? upcomingData
          : null
      );
      
      setFavoriteSalons(favoritesRes.data.favorites || []);
      setFavoriteIds((favoritesRes.data.favorites || []).map(s => s.id));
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

  const handleFavoritePress = async (salonId, isFavorite) => {
    try {
      let updatedFavorites;
      if (isFavorite) {
        updatedFavorites = [...favoriteIds, salonId];
      } else {
        updatedFavorites = favoriteIds.filter(id => id !== salonId);
      }
      setFavoriteIds(updatedFavorites);
      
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

  // Charger les favoris depuis AsyncStorage au montage
  useEffect(() => {
    const loadFavoritesFromStorage = async () => {
      try {
        const storedFavorites = await AsyncStorage.getItem('salon_favorite_ids');
        if (storedFavorites) {
          const parsedFavorites = JSON.parse(storedFavorites);
          setFavoriteIds(parsedFavorites);
          console.log('✅ [HomeScreen] Favoris chargés depuis AsyncStorage:', parsedFavorites);
        }
      } catch (error) {
        console.error('❌ [HomeScreen] Erreur chargement favoris:', error);
      }
    };
    
    loadFavoritesFromStorage();
  }, []);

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
    }, [isDrawerOpen])
  );

  return (
    <>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />

      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.headerWrapper}>
          <HomeHeader
            onMenuPress={handleMenuPress}
            onNotificationsPress={() => navigation.navigate('Notifications')}
            notificationCount={notificationCount}
          />
        </View>

        {/* Contenu principal */}
        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[COLORS.rosePastel]}
              tintColor={COLORS.rosePastel}
            />
          }
        >
          {/* Prochain RDV */}
          {upcomingBooking ? (
            <UpcomingBookingCard
              booking={upcomingBooking}
              onPress={handleUpcomingBookingPress}
            />
          ) : (
            <View style={styles.emptyBookingState}>
              <Text style={styles.emptyStateIcon}>✨</Text>
              <Text style={styles.emptyStateTitle}>Prêt(e) à vous transformer?</Text>
              <Text style={styles.emptyStateText}>
                Découvrez nos meilleurs salons et réservez votre prochain rendez-vous de beauté
              </Text>
              <TouchableOpacity 
                style={styles.ctaButton}
                onPress={() => navigation.navigate('SalonSearch')}
              >
                <Text style={styles.ctaButtonText}>Réserver maintenant</Text>
              </TouchableOpacity>
            </View>
          )}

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
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  headerWrapper: {
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.grisLight,
    paddingHorizontal: 0,
  },
  section: {
    marginVertical: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.grisFonce,
    marginHorizontal: 16,
    marginBottom: 8,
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
    marginVertical: 16,
    marginHorizontal: 16,
    paddingVertical: 32,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FDF0F0',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: COLORS.rosePastel,
    minHeight: 180,
    elevation: 2,
    shadowColor: COLORS.roseFonce,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
  },
  emptyStateIcon: {
    fontSize: 56,
    marginBottom: 16,
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.rosePastel,
    textAlign: 'center',
    lineHeight: 80,
    opacity: 0.9,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.roseFonce,
    marginBottom: 10,
    letterSpacing: 0.3,
  },
  emptyStateText: {
    fontSize: 14,
    color: COLORS.grisMoyen,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 18,
    fontWeight: '500',
  },
  ctaButton: {
    backgroundColor: COLORS.rosePastel,
    paddingHorizontal: 36,
    paddingVertical: 14,
    borderRadius: 12,
    elevation: 4,
    shadowColor: COLORS.roseFonce,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
  },
  ctaButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.white,
    textAlign: 'center',
    letterSpacing: 0.6,
  },
});

export default HomeScreen;
