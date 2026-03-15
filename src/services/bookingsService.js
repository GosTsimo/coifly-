import api from './api';

const DEFAULT_SALON_IMAGE_URL =
  'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?auto=format&fit=crop&w=800&q=80';

/**
 * Service pour gérer les rendez-vous du client
 */

/**
 * Récupérer tous les rendez-vous du client
 * @param {Object} params - Paramètres optionnels (page, per_page, status, etc.)
 * @returns {Promise} { bookings[], pagination }
 */
export const getClientBookings = async (params = {}) => {
  try {
    const response = await api.get('/bookings', { params });
    return response.data;
  } catch (error) {
    console.error('[bookingsService] Erreur getClientBookings:', error);
    throw error;
  }
};

/**
 * Récupérer les rendez-vous à venir (confirmés)
 * @returns {Promise} Array de bookings confirmés
 */
export const getUpcomingBookings = async () => {
  try {
    const response = await api.get('/bookings', { params: { status: 'confirmed' } });
    return response.data.bookings || [];
  } catch (error) {
    console.error('[bookingsService] Erreur getUpcomingBookings:', error);
    throw error;
  }
};

/**
 * Récupérer les rendez-vous en attente
 * @returns {Promise} Array de bookings en attente
 */
export const getPendingBookings = async () => {
  try {
    const response = await api.get('/bookings', { params: { status: 'pending' } });
    return response.data.bookings || [];
  } catch (error) {
    console.error('[bookingsService] Erreur getPendingBookings:', error);
    throw error;
  }
};

/**
 * Récupérer l'historique des rendez-vous (terminés et annulés)
 * @returns {Promise} Array de bookings passés
 */
export const getBookingHistory = async () => {
  try {
    const upcomingRes = await api.get('/bookings', { params: { status: 'done' } });
    const cancelledRes = await api.get('/bookings', { params: { status: 'cancelled' } });
    
    const done = upcomingRes.data.bookings || [];
    const cancelled = cancelledRes.data.bookings || [];
    
    return [...done, ...cancelled];
  } catch (error) {
    console.error('[bookingsService] Erreur getBookingHistory:', error);
    throw error;
  }
};

/**
 * Récupérer un rendez-vous spécifique
 * @param {Number} bookingId - ID du rendez-vous
 * @returns {Promise} Détails du booking
 */
export const getBookingDetail = async (bookingId) => {
  try {
    const response = await api.get(`/bookings/${bookingId}`);
    return response.data;
  } catch (error) {
    console.error('[bookingsService] Erreur getBookingDetail:', error);
    throw error;
  }
};

/**
 * Annuler un rendez-vous
 * @param {Number} bookingId - ID du rendez-vous à annuler
 * @param {String} reason - Raison optionnelle de l'annulation
 * @returns {Promise} { id, status: "cancelled", cancelled_at, message }
 */
export const cancelBooking = async (bookingId, reason = null) => {
  try {
    const payload = {};
    if (reason) {
      payload.reason = reason;
    }
    
    const response = await api.post(`/bookings/${bookingId}/cancel`, payload);
    console.log('[bookingsService] Rendez-vous annulé:', bookingId);
    return response.data;
  } catch (error) {
    console.error('[bookingsService] Erreur cancelBooking:', error);
    throw error;
  }
};

/**
 * Soumettre un avis/review pour un rendez-vous
 * @param {Number} bookingId - ID du rendez-vous
 * @param {Number} rating - Note de 1 à 5
 * @param {String} comment - Commentaire optionnel
 * @returns {Promise} { id, has_review, review, message }
 */
export const submitBookingReview = async (bookingId, rating, comment = '') => {
  try {
    if (rating < 1 || rating > 5) {
      throw new Error('La note doit être entre 1 et 5');
    }
    
    const payload = {
      rating,
      booking_id: bookingId,
    };
    
    if (comment) {
      payload.comment = comment;
    }
    
    const response = await api.post(`/bookings/${bookingId}/review`, payload);
    console.log('[bookingsService] Avis enregistré pour booking:', bookingId);
    return response.data;
  } catch (error) {
    console.error('[bookingsService] Erreur submitBookingReview:', error);
    throw error;
  }
};

/**
 * Modifier un rendez-vous
 * @param {Number} bookingId - ID du rendez-vous
 * @param {Object} updateData - { date, time, service_id }
 * @returns {Promise} Booking mis à jour
 */
export const updateBooking = async (bookingId, updateData) => {
  try {
    if (!updateData || Object.keys(updateData).length === 0) {
      throw new Error('Aucune donnée à mettre à jour');
    }
    
    const response = await api.put(`/bookings/${bookingId}`, updateData);
    console.log('[bookingsService] Rendez-vous modifié:', bookingId);
    return response.data;
  } catch (error) {
    console.error('[bookingsService] Erreur updateBooking:', error);
    throw error;
  }
};

/**
 * Charger tous les bookings avec filtrage par onglet
 * Utile pour la page MyBookings
 * @returns {Promise} { upcoming, pending, history }
 */
export const loadAllBookingsTabs = async () => {
  try {
    const [upcomingRes, pendingRes, historyRes] = await Promise.all([
      getUpcomingBookings().catch(() => []),
      getPendingBookings().catch(() => []),
      getBookingHistory().catch(() => []),
    ]);
    
    return {
      upcoming: Array.isArray(upcomingRes) ? upcomingRes : [],
      pending: Array.isArray(pendingRes) ? pendingRes : [],
      history: Array.isArray(historyRes) ? historyRes : [],
    };
  } catch (error) {
    console.error('[bookingsService] Erreur loadAllBookingsTabs:', error);
    throw error;
  }
};

/**
 * Mapper les données API aux données UI (format old mockData)
 * @param {Object} apiBooking - Booking depuis l'API
 * @returns {Object} Booking formaté pour l'UI
 */
export const mapApiBookingToUI = (apiBooking) => {
  const normalizedStatus = normalizeBookingStatus(apiBooking.status);

  return {
    id: apiBooking.id,
    salon: apiBooking.salon_name,
    service: apiBooking.service_name,
    barber: apiBooking.barber_name,
    date: formatDate(apiBooking.date),
    time: apiBooking.time,
    price: apiBooking.price,
    status: normalizedStatus,
    image: apiBooking.salon_image || DEFAULT_SALON_IMAGE_URL,
    address: apiBooking.salon_address,
    hasReview: apiBooking.has_review || false,
    // Champs supplémentaires
    salon_id: apiBooking.salon_id,
    service_id: apiBooking.service_id,
    barber_id: apiBooking.barber_id,
    created_at: apiBooking.created_at,
    raw_status: apiBooking.status,
  };
};

/**
 * Normaliser les statuts API vers les statuts UI utilisés dans l'application
 * @param {String} status - Statut API
 * @returns {String} Statut UI normalisé
 */
const normalizeBookingStatus = (status) => {
  switch (status) {
    case 'completed':
      return 'done';
    case 'canceled':
      return 'cancelled';
    default:
      return status;
  }
};

/**
 * Formater une date depuis format API (YYYY-MM-DD) au format affichage
 * @param {String} dateStr - Date en format YYYY-MM-DD
 * @returns {String} Date formatée (ex: "12 mars 2026")
 */
const formatDate = (dateStr) => {
  if (!dateStr) return '';
  
  const date = new Date(dateStr + 'T00:00:00');
  const formatter = new Intl.DateTimeFormat('fr-FR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  
  return formatter.format(date);
};
