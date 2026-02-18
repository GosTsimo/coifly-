import api from './api';

/**
 * Service pour gérer les appels API du HomeScreen client
 */

/**
 * Récupérer le profil utilisateur
 * @returns {Promise} { id, name, email, phone, avatar, roles[], bookings_count, notifications_count }
 */
export const getUserProfile = async () => {
  try {
    const response = await api.get('/user/profile');
    return response.data;
  } catch (error) {
    console.error('[homeService] Erreur getUserProfile:', error);
    throw error;
  }
};

/**
 * Récupérer les prochains rendez-vous
 * @returns {Promise} Array de bookings { id, salon_id, salon_name, service, date, time, duration, price, status, notes }
 */
export const getUpcomingBookings = async () => {
  try {
    const response = await api.get('/bookings/upcoming');
    return response.data;
  } catch (error) {
    console.error('[homeService] Erreur getUpcomingBookings:', error);
    throw error;
  }
};

/**
 * Récupérer les salons favoris
 * @returns {Promise} { favorites: [{ id, name, location, rating, reviews_count, image, is_favorite, distance }] }
 */
export const getFavoriteSalons = async () => {
  try {
    const response = await api.get('/salons/favorites');
    return response.data.favorites || [];
  } catch (error) {
    console.error('[homeService] Erreur getFavoriteSalons:', error);
    throw error;
  }
};

/**
 * Récupérer le compte des notifications
 * @returns {Promise} { unread_count, total_count }
 */
export const getNotificationsCount = async () => {
  try {
    const response = await api.get('/notifications/count');
    return response.data;
  } catch (error) {
    console.error('[homeService] Erreur getNotificationsCount:', error);
    throw error;
  }
};

/**
 * Récupérer la localisation utilisateur
 * @returns {Promise} { city, country, latitude, longitude }
 */
export const getUserLocation = async () => {
  try {
    const response = await api.get('/user/location');
    return response.data;
  } catch (error) {
    console.error('[homeService] Erreur getUserLocation:', error);
    throw error;
  }
};

/**
 * Charger toutes les données du HomeScreen en parallèle
 * @param {Object} mockDefaults - Données par défaut en cas d'erreur
 * @returns {Promise} { user, upcomingBooking, favoriteSalons, notificationCount, location }
 */
export const loadHomeScreenData = async (mockDefaults = {}) => {
  const {
    mockUser = null,
    mockUpcomingBooking = null,
    mockFavorites = [],
    mockLocation = 'Beni Mellal, Maroc',
  } = mockDefaults;

  try {
    const [userRes, upcomingRes, favoritesRes, notifRes, locationRes] = await Promise.all([
      getUserProfile().catch(() => mockUser),
      getUpcomingBookings().catch(() => mockUpcomingBooking),
      getFavoriteSalons().catch(() => mockFavorites),
      getNotificationsCount().catch(() => ({ unread_count: 0 })),
      getUserLocation().catch(() => ({
        city: mockLocation.split(',')[0],
        country: mockLocation.split(',')[1]?.trim() || 'Maroc',
      })),
    ]);

    return {
      user: userRes,
      upcomingBooking: upcomingRes,
      favoriteSalons: Array.isArray(favoritesRes) ? favoritesRes : (favoritesRes?.favorites || []),
      notificationCount: notifRes?.unread_count || 0,
      location: locationRes?.city && locationRes?.country 
        ? `${locationRes.city}, ${locationRes.country}`
        : mockLocation,
    };
  } catch (error) {
    console.error('[homeService] Erreur chargement global HomeScreen:', error);
    throw error;
  }
};

/**
 * Récupérer les rôles utilisateur stockés en cache
 * @returns {Promise} Array de rôles
 */
export const getCachedUserRoles = async () => {
  try {
    const AsyncStorage = require('@react-native-async-storage/async-storage').default;
    const rolesJson = await AsyncStorage.getItem('user_roles');
    return rolesJson ? JSON.parse(rolesJson) : [];
  } catch (error) {
    console.error('[homeService] Erreur récupération rôles en cache:', error);
    return [];
  }
};

/**
 * Sauvegarder les rôles utilisateur en cache
 * @param {Array} roles - Array de rôles à sauvegarder
 * @returns {Promise} void
 */
export const cacheUserRoles = async (roles) => {
  try {
    const AsyncStorage = require('@react-native-async-storage/async-storage').default;
    if (Array.isArray(roles) && roles.length > 0) {
      await AsyncStorage.setItem('user_roles', JSON.stringify(roles));
      console.log('[homeService] Rôles mis en cache:', roles);
    }
  } catch (error) {
    console.error('[homeService] Erreur cache rôles:', error);
  }
};

/**
 * Nettoyer les rôles stockés en cache
 * @returns {Promise} void
 */
export const clearCachedUserRoles = async () => {
  try {
    const AsyncStorage = require('@react-native-async-storage/async-storage').default;
    await AsyncStorage.removeItem('user_roles');
    console.log('[homeService] Cache rôles nettoyé');
  } catch (error) {
    console.error('[homeService] Erreur nettoyage cache rôles:', error);
  }
};
