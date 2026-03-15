/**
 * BarberHomeService
 * Service API pour le tableau de bord coiffeur (BarberHomeScreen)
 * Endpoints: /barber/{barberId}/dashboard, /bookings, /notifications
 */

import api from './api';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ═══════════════════════════════════════════════════════════════
// ── CONSTANTS ───────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const API_BASE = '/barber';

// ═══════════════════════════════════════════════════════════════
// ── 1. GET DASHBOARD DATA ───────────────────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * Récupère les données du tableau de bord coiffeur
 * GET /barber/{barberId}/dashboard
 * 
 * @param {number} barberId - ID du coiffeur
 * @returns {Promise<Object>}
 * 
 * Response structure:
 * {
 *   barber: { id, name, salon_id, salon_name, status },
 *   stats: { today_clients, today_revenue, pending_count },
 *   next_booking: { id, time, client_name, service_name, price, status }
 * }
 */
export const getDashboardData = async (barberId) => {
  try {
    console.log(`📤 [API] GET ${API_BASE}/${barberId}/dashboard - Requête envoyée`, {
      barberId,
      timestamp: new Date().toISOString(),
    });

    const response = await api.get(`${API_BASE}/${barberId}/dashboard`);

    // L'API retourne { success: true, data: {...} }
    // On extrait data.data pour obtenin les vraies données
    const dashData = response.data?.data || response.data;

    console.log(`📥 [API] GET ${API_BASE}/${barberId}/dashboard - Réponse reçue:`, {
      barber: dashData?.barber ? {
        id: dashData.barber.id,
        name: dashData.barber.name,
        salon_name: dashData.barber.salon_name,
        status: dashData.barber.status,
      } : null,
      stats: dashData?.stats,
      next_booking: dashData?.next_booking ? {
        id: dashData.next_booking.id,
        time: dashData.next_booking.time,
        client_name: dashData.next_booking.client_name,
        service_name: dashData.next_booking.service_name,
        price: dashData.next_booking.price,
        status: dashData.next_booking.status,
      } : null,
      fullResponse: dashData,
    });

    return {
      success: true,
      data: dashData,
    };
  } catch (error) {
    console.error(`❌ [API] GET ${API_BASE}/${barberId}/dashboard - Erreur:`, {
      status: error.response?.status,
      message: error.response?.data?.message || error.message,
      data: error.response?.data,
      config: {
        method: error.config?.method,
        url: error.config?.url,
        params: error.config?.params,
      },
    });

    return {
      success: false,
      error: error.response?.data?.message || error.message,
      statusCode: error.response?.status,
    };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── 2. GET BOOKINGS LIST ────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * Récupère la liste des RDV du coiffeur pour une date donnée
 * GET /barber/{barberId}/bookings?date=YYYY-MM-DD
 * 
 * @param {number} barberId - ID du coiffeur
 * @param {string} date - Date au format YYYY-MM-DD (défaut: aujourd'hui)
 * @returns {Promise<Object>}
 * 
 * Response structure:
 * {
 *   bookings: [
 *     { id, time, client_name, service_name, status, price },
 *   ],
 *   total: number
 * }
 */
export const getBarberBookings = async (barberId, date = null) => {
  try {
    // Si pas de date, utiliser aujourd'hui
    const queryDate = date || new Date().toISOString().split('T')[0];

    console.log(`📤 [API] GET ${API_BASE}/${barberId}/bookings - Requête envoyée`, {
      barberId,
      date: queryDate,
      timestamp: new Date().toISOString(),
    });

    const response = await api.get(`${API_BASE}/${barberId}/bookings`, {
      params: { date: queryDate },
    });

    // L'API retourne { success: true, data: {...} }
    // On extrait data.data pour obtenir les vraies données
    const responseData = response.data?.data || response.data;
    
    console.log(`📥 [API] GET ${API_BASE}/${barberId}/bookings - Réponse structure:`, {
      dataType: typeof responseData,
      dataKeys: responseData ? Object.keys(responseData) : null,
      hasBookings: !!responseData?.bookings,
      isBookingsArray: Array.isArray(responseData?.bookings),
      bookingsCount: Array.isArray(responseData?.bookings) ? responseData.bookings.length : 'N/A',
      total: responseData?.total || 'N/A',
    });

    if (Array.isArray(responseData?.bookings)) {
      const bookingFieldSamples = responseData.bookings.slice(0, 5).map((b) => ({
        id: b?.id,
        booking_id: b?.booking_id,
        time: b?.time,
        duration: b?.duration,
        duration_minutes: b?.duration_minutes,
        service_duration: b?.service_duration,
        client_phone: b?.client_phone,
        phone: b?.phone,
        clientPhone: b?.clientPhone,
        keys: b ? Object.keys(b) : [],
      }));

      console.log(`✅ [API] GET ${API_BASE}/${barberId}/bookings - ${responseData.bookings.length} bookings trouvés`);
      console.log(`🔎 [API] GET ${API_BASE}/${barberId}/bookings - Échantillon champs durée/téléphone:`, bookingFieldSamples);
    } else if (Array.isArray(responseData)) {
      const bookingFieldSamples = responseData.slice(0, 5).map((b) => ({
        id: b?.id,
        booking_id: b?.booking_id,
        time: b?.time,
        duration: b?.duration,
        duration_minutes: b?.duration_minutes,
        service_duration: b?.service_duration,
        client_phone: b?.client_phone,
        phone: b?.phone,
        clientPhone: b?.clientPhone,
        keys: b ? Object.keys(b) : [],
      }));

      console.log(`✅ [API] GET ${API_BASE}/${barberId}/bookings - Réponse est un array direct: ${responseData.length} bookings`);
      console.log(`🔎 [API] GET ${API_BASE}/${barberId}/bookings - Échantillon champs durée/téléphone (array direct):`, bookingFieldSamples);
      // Si la réponse est directement un array, la wrapper
      return {
        success: true,
        data: { bookings: responseData },
      };
    }

    return {
      success: true,
      data: responseData,
    };
  } catch (error) {
    console.error(`❌ [API] GET ${API_BASE}/${barberId}/bookings - Erreur:`, {
      status: error.response?.status,
      message: error.response?.data?.message || error.message,
      data: error.response?.data,
      config: {
        method: error.config?.method,
        url: error.config?.url,
        params: error.config?.params,
      },
    });

    return {
      success: false,
      error: error.response?.data?.message || error.message,
      statusCode: error.response?.status,
    };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── 3. GET NOTIFICATIONS ────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * Récupère les notifications du coiffeur
 * GET /barber/{barberId}/notifications
 * 
 * @param {number} barberId - ID du coiffeur
 * @param {Object} options - Options de filtrage
 * @param {boolean} options.unread - Filtrer seulement non-lus (défaut: false)
 * @param {number} options.limit - Nombre max de notifications (défaut: 20)
 * @returns {Promise<Object>}
 * 
 * Response structure:
 * {
 *   notifications: [
 *     { id, type, title, message, created_at, read },
 *   ],
 *   unread_count: number
 * }
 */
export const getBarberNotifications = async (barberId, options = {}) => {
  try {
    const { unread = false, limit = 20 } = options;

    console.log(`📤 [API] GET ${API_BASE}/${barberId}/notifications - Requête envoyée`, {
      barberId,
      unread,
      limit,
      timestamp: new Date().toISOString(),
    });

    const response = await api.get(`${API_BASE}/${barberId}/notifications`, {
      params: { 
        unread: unread ? 1 : 0,
        limit,
      },
    });

    // L'API retourne { success: true, data: {...} }
    // On extrait data.data pour obtenir les vraies données
    const responseData = response.data?.data || response.data;
    
    console.log(`📥 [API] GET ${API_BASE}/${barberId}/notifications - Réponse structure:`, {
      dataType: typeof responseData,
      dataKeys: responseData ? Object.keys(responseData) : null,
      hasNotifications: !!responseData?.notifications,
      isNotificationsArray: Array.isArray(responseData?.notifications),
      notificationsCount: Array.isArray(responseData?.notifications) ? responseData.notifications.length : 'N/A',
      unreadCount: responseData?.unread_count || 'N/A',
    });

    if (Array.isArray(responseData?.notifications)) {
      console.log(`✅ [API] GET ${API_BASE}/${barberId}/notifications - ${responseData.notifications.length} notifications trouvées`);
    } else if (Array.isArray(responseData)) {
      console.log(`✅ [API] GET ${API_BASE}/${barberId}/notifications - Réponse est un array direct: ${responseData.length} notifications`);
      // Si la réponse est directement un array, la wrapper
      return {
        success: true,
        data: { notifications: responseData, unread_count: 0 },
      };
    }

    return {
      success: true,
      data: responseData,
    };
  } catch (error) {
    console.error(`❌ [API] GET ${API_BASE}/${barberId}/notifications - Erreur:`, {
      status: error.response?.status,
      message: error.response?.data?.message || error.message,
      data: error.response?.data,
      config: {
        method: error.config?.method,
        url: error.config?.url,
        params: error.config?.params,
      },
    });

    return {
      success: false,
      error: error.response?.data?.message || error.message,
      statusCode: error.response?.status,
    };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── 4. CONFIRM BOOKING ──────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * Confirme un RDV en attente
 * POST /barber/{barberId}/bookings/{bookingId}/confirm
 * 
 * @param {number} barberId - ID du coiffeur
 * @param {number} bookingId - ID du RDV à confirmer
 * @returns {Promise<Object>}
 * 
 * Response structure:
 * {
 *   success: boolean,
 *   booking: { id, status, ... },
 *   message: string
 * }
 */
export const confirmBooking = async (barberId, bookingId) => {
  try {
    console.log(`📤 [API] POST ${API_BASE}/${barberId}/bookings/${bookingId}/confirm - Requête envoyée`, {
      barberId,
      bookingId,
      timestamp: new Date().toISOString(),
    });

    const response = await api.post(
      `${API_BASE}/${barberId}/bookings/${bookingId}/confirm`,
      { status: 'confirmed' }
    );

    // L'API retourne { success: true, data: {...} }
    // On extrait data.data
    const responseData = response.data?.data || response.data;

    console.log(`📥 [API] POST ${API_BASE}/${barberId}/bookings/${bookingId}/confirm - Réponse reçue:`, {
      success: responseData?.success,
      bookingId: responseData?.booking?.id,
      bookingStatus: responseData?.booking?.status,
      message: responseData?.message,
      fullResponse: responseData,
    });

    return {
      success: true,
      data: responseData,
    };
  } catch (error) {
    console.error(`❌ [API] POST ${API_BASE}/${barberId}/bookings/${bookingId}/confirm - Erreur:`, {
      status: error.response?.status,
      message: error.response?.data?.message || error.message,
      data: error.response?.data,
      config: {
        method: error.config?.method,
        url: error.config?.url,
        data: error.config?.data,
      },
    });

    return {
      success: false,
      error: error.response?.data?.message || error.message,
      statusCode: error.response?.status,
    };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── 5. CANCEL BOOKING ───────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * Annule un RDV
 * POST /barber/{barberId}/bookings/{bookingId}/cancel
 * 
 * @param {number} barberId - ID du coiffeur
 * @param {number} bookingId - ID du RDV à annuler
 * @param {string} reason - Raison optionnelle de l'annulation
 * @returns {Promise<Object>}
 * 
 * Response structure:
 * {
 *   success: boolean,
 *   message: string,
 *   booking: { id, status, ... }
 * }
 */
export const cancelBooking = async (barberId, bookingId, reason = null) => {
  try {
    const body = reason ? { reason } : {};

    console.log(`📤 [API] POST ${API_BASE}/${barberId}/bookings/${bookingId}/cancel - Requête envoyée`, {
      barberId,
      bookingId,
      reason,
      body,
      timestamp: new Date().toISOString(),
    });

    const response = await api.post(
      `${API_BASE}/${barberId}/bookings/${bookingId}/cancel`,
      body
    );

    // L'API retourne { success: true, data: {...} }
    // On extrait data.data
    const responseData = response.data?.data || response.data;

    console.log(`📥 [API] POST ${API_BASE}/${barberId}/bookings/${bookingId}/cancel - Réponse reçue:`, {
      success: responseData?.success,
      bookingId: responseData?.booking?.id,
      bookingStatus: responseData?.booking?.status,
      message: responseData?.message,
      fullResponse: responseData,
    });

    return {
      success: true,
      data: responseData,
    };
  } catch (error) {
    console.error(`❌ [API] POST ${API_BASE}/${barberId}/bookings/${bookingId}/cancel - Erreur:`, {
      status: error.response?.status,
      message: error.response?.data?.message || error.message,
      data: error.response?.data,
      config: {
        method: error.config?.method,
        url: error.config?.url,
        data: error.config?.data,
      },
    });

    return {
      success: false,
      error: error.response?.data?.message || error.message,
      statusCode: error.response?.status,
    };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── 6. MARK NOTIFICATION AS READ ────────────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * Marque une notification comme lue
 * POST /barber/{barberId}/notifications/{notificationId}/read
 * 
 * @param {number} barberId - ID du coiffeur
 * @param {number} notificationId - ID de la notification
 * @returns {Promise<Object>}
 */
export const markNotificationAsRead = async (barberId, notificationId) => {
  try {
    console.log(
      `📤 [API] POST ${API_BASE}/${barberId}/notifications/${notificationId}/read - Requête envoyée`,
      {
        barberId,
        notificationId,
        timestamp: new Date().toISOString(),
      }
    );

    const response = await api.post(
      `${API_BASE}/${barberId}/notifications/${notificationId}/read`
    );

    // L'API retourne { success: true, data: {...} }
    // On extrait data.data
    const responseData = response.data?.data || response.data;

    console.log(
      `📥 [API] POST ${API_BASE}/${barberId}/notifications/${notificationId}/read - Réponse reçue:`,
      {
        success: responseData?.success,
        message: responseData?.message,
        fullResponse: responseData,
      }
    );

    return {
      success: true,
      data: responseData,
    };
  } catch (error) {
    console.error(
      `❌ [API] POST ${API_BASE}/${barberId}/notifications/${notificationId}/read - Erreur:`,
      {
        status: error.response?.status,
        message: error.response?.data?.message || error.message,
        data: error.response?.data,
        config: {
          method: error.config?.method,
          url: error.config?.url,
        },
      }
    );

    return {
      success: false,
      error: error.response?.data?.message || error.message,
      statusCode: error.response?.status,
    };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── 7. GET BARBER ID FROM ASYNC STORAGE ────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * Récupère l'ID du coiffeur depuis AsyncStorage
 * Cherche dans barber_salon.barber_id ou barber_data.id
 * 
 * @returns {Promise<number|null>}
 */
export const getBarberIdFromStorage = async () => {
  try {
    console.log('🔍 [BarberHomeService] Récupération du barber_id depuis AsyncStorage');

    // Chercher dans barber_salon d'abord (nouvelle source)
    const barberSalonJson = await AsyncStorage.getItem('barber_salon');
    if (barberSalonJson) {
      const barberSalon = JSON.parse(barberSalonJson);
      if (barberSalon?.barber_id) {
        console.log('✅ [BarberHomeService] barber_id trouvé dans barber_salon:', {
          barberId: barberSalon.barber_id,
          salonId: barberSalon.id,
          salonName: barberSalon.name,
        });
        return barberSalon.barber_id;
      }
    }

    // Fallback: chercher dans barber_data (ancienne source)
    const barberDataJson = await AsyncStorage.getItem('barber_data');
    if (barberDataJson) {
      const barberData = JSON.parse(barberDataJson);
      if (barberData?.id) {
        console.log('✅ [BarberHomeService] barber_id trouvé dans barber_data:', {
          barberId: barberData.id,
        });
        return barberData.id;
      }
    }

    console.warn('⚠️ [BarberHomeService] Aucun barber_id trouvé dans AsyncStorage');
    return null;
  } catch (error) {
    console.error('❌ [BarberHomeService] Erreur lors de la récupération du barber_id:', error);
    return null;
  }
};

// ═══════════════════════════════════════════════════════════════
// ── 8. GET BARBER SERVICES ──────────────────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * Récupère les services du barber connecté
 * GET /barber/{barberId}/services
 * 
 * @param {number} barberId - ID du coiffeur
 * @returns {Promise<Object>}
 */
export const getBarberServices = async (barberId) => {
  try {
    console.log(`📤 [API] GET ${API_BASE}/${barberId}/services`);
    const response = await api.get(`${API_BASE}/${barberId}/services`);
    const data = response.data?.data || response.data;
    const services = data?.services || data || [];
    return { success: true, data: Array.isArray(services) ? services : [] };
  } catch (error) {
    console.error(`❌ [API] GET ${API_BASE}/${barberId}/services - Erreur:`, error.response?.data || error.message);
    return { success: false, error: error.response?.data?.message || error.message, data: [] };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── 9. GET AVAILABLE SLOTS ──────────────────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * Récupère les créneaux disponibles pour un salon/date/services
 * POST /reservations/available-slots
 * Body: { salon_id, service_ids, date, slot_interval? }
 *
 * @param {number} salonId - ID du salon
 * @param {number[]} serviceIds - IDs des services sélectionnés
 * @param {string} date - Date (YYYY-MM-DD)
 * @param {number} slotInterval - Intervalle en minutes (défaut: 15)
 * @returns {Promise<Object>}
 */
export const getAvailableSlots = async (salonId, serviceIds = [], date, slotInterval = 15) => {
  try {
    const payload = {
      salon_id: salonId,
      service_ids: serviceIds,
      date,
      slot_interval: slotInterval,
    };
    console.log('📤 [API] POST /reservations/available-slots', JSON.stringify(payload));
    const response = await api.post('/reservations/available-slots', payload);
    const data = response.data?.data || response.data;
    const slots = data?.slots || [];
    const normalized = (Array.isArray(slots) ? slots : []).map((s) => ({
      time: s.start_time || '',
      end_time: s.end_time || '',
      available: true,
      total_duration: s.total_duration || 0,
      services: Array.isArray(s.services) ? s.services : [],
    }));
    console.log(`📥 [API] Slots reçus: ${normalized.length}`);
    return { success: true, data: normalized };
  } catch (error) {
    console.error('❌ [API] POST /reservations/available-slots - Erreur:', error.response?.data || error.message);
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── 10. CREATE MANUAL BOOKING ───────────────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * Crée un RDV manuel (ajouté par le barber)
 * POST /barber/{barberId}/bookings/manual
 * 
 * @param {number} barberId - ID du coiffeur
 * @param {Object} bookingData - Données du RDV
 * @param {Array<number>} bookingData.service_ids - IDs des services
 * @param {string} bookingData.date - Date (YYYY-MM-DD)
 * @param {string} bookingData.time - Heure (HH:mm)
 * @param {string} bookingData.client_name - Nom du client
 * @param {string} bookingData.client_phone - Téléphone du client
 * @returns {Promise<Object>}
 */
export const createManualBooking = async (barberId, bookingData) => {
  try {
    console.log(`📤 [API] POST ${API_BASE}/${barberId}/bookings/manual`, bookingData);
    const response = await api.post(`${API_BASE}/${barberId}/bookings/manual`, bookingData);
    const responseData = response.data?.data || response.data;
    console.log(`✅ [API] Manual booking créé:`, responseData);
    return { success: true, data: responseData };
  } catch (error) {
    console.error(`❌ [API] POST ${API_BASE}/${barberId}/bookings/manual - Erreur:`, error.response?.data || error.message);
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

export default {
  getDashboardData,
  getBarberBookings,
  getBarberNotifications,
  confirmBooking,
  cancelBooking,
  markNotificationAsRead,
  getBarberIdFromStorage,
  getBarberServices,
  getAvailableSlots,
  createManualBooking,
};
