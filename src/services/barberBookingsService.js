/**
 * BarberBookingsService
 * Service API pour la gestion des réservations coiffeur (BarberBookingsScreen)
 * Endpoints: /barber/{barberId}/bookings
 */

import api from './api';

// ═══════════════════════════════════════════════════════════════
// ── CONSTANTS ───────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const API_BASE = '/barber';

// ═══════════════════════════════════════════════════════════════
// ── 1. GET BOOKINGS BY DATE ─────────────────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * Récupère les RDV d'une date spécifique
 * GET /barber/{barberId}/bookings?date=YYYY-MM-DD
 * 
 * @param {number} barberId - ID du coiffeur
 * @param {string} date - Date au format YYYY-MM-DD (défaut: aujourd'hui)
 * @returns {Promise<Object>}
 * 
 * Response structure:
 * {
 *   bookings: [
 *     { id, time, client_name, service_name, duration, price, status, notes },
 *   ],
 *   date: "YYYY-MM-DD",
 *   total: number
 * }
 */
export const getBarberBookingsByDate = async (barberId, date = null) => {
  try {
    const queryDate = date || new Date().toISOString().split('T')[0];

    console.log(`📤 [API] GET ${API_BASE}/${barberId}/bookings - Requête envoyée`, {
      barberId,
      date: queryDate,
      timestamp: new Date().toISOString(),
    });

    const response = await api.get(`${API_BASE}/${barberId}/bookings`, {
      params: { date: queryDate },
    });

    const responseData = response.data?.data || response.data;

    console.log(`📥 [API] GET ${API_BASE}/${barberId}/bookings - Réponse reçue:`, {
      date: responseData?.date,
      total: responseData?.total || responseData?.bookings?.length || 0,
      bookingsCount: responseData?.bookings?.length || 0,
      bookings: responseData?.bookings?.map(b => ({
        id: b.id,
        time: b.time,
        client_name: b.client_name,
        service_name: b.service_name,
        status: b.status,
        price: b.price,
      })),
      fullResponse: responseData,
    });

    return {
      success: true,
      data: responseData,
    };
  } catch (error) {
    console.error(`❌ [API] GET ${API_BASE}/${barberId}/bookings - Erreur:`, {
      status: error.response?.status,
      message: error.response?.data?.message || error.message,
      data: error.response?.data,
    });

    return {
      success: false,
      error: error.response?.data?.message || error.message,
      statusCode: error.response?.status,
    };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── 2. GET BOOKING DETAIL ───────────────────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * Récupère les détails complets d'un RDV
 * GET /barber/{barberId}/bookings/{bookingId}
 * 
 * @param {number} barberId - ID du coiffeur
 * @param {number} bookingId - ID du RDV
 * @returns {Promise<Object>}
 * 
 * Response structure:
 * {
 *   booking: {
 *     id, client_name, client_phone, client_email, service_name,
 *     duration, price, status, notes, start_time, end_time,
 *     created_at, updated_at
 *   }
 * }
 */
export const getBookingDetail = async (barberId, bookingId) => {
  try {
    console.log(`📤 [API] GET ${API_BASE}/${barberId}/bookings/${bookingId} - Requête envoyée`, {
      barberId,
      bookingId,
      timestamp: new Date().toISOString(),
    });

    const response = await api.get(`${API_BASE}/${barberId}/bookings/${bookingId}`);
    const responseData = response.data?.data || response.data;

    console.log(`📥 [API] GET ${API_BASE}/${barberId}/bookings/${bookingId} - Réponse reçue:`, {
      bookingId: responseData?.booking?.id,
      clientName: responseData?.booking?.client_name,
      serviceName: responseData?.booking?.service_name,
      status: responseData?.booking?.status,
      price: responseData?.booking?.price,
      duration: responseData?.booking?.duration,
      fullResponse: responseData,
    });

    return {
      success: true,
      data: responseData,
    };
  } catch (error) {
    console.error(`❌ [API] GET ${API_BASE}/${barberId}/bookings/${bookingId} - Erreur:`, {
      status: error.response?.status,
      message: error.response?.data?.message || error.message,
    });

    return {
      success: false,
      error: error.response?.data?.message || error.message,
      statusCode: error.response?.status,
    };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── 3. GET BOOKINGS RANGE ───────────────────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * Récupère les RDV sur une période
 * GET /barber/{barberId}/bookings/range?from=YYYY-MM-DD&to=YYYY-MM-DD
 * 
 * @param {number} barberId - ID du coiffeur
 * @param {string} from - Date de début (YYYY-MM-DD)
 * @param {string} to - Date de fin (YYYY-MM-DD)
 * @returns {Promise<Object>}
 */
export const getBarberBookingsRange = async (barberId, from, to) => {
  try {
    console.log(`📤 [API] GET ${API_BASE}/${barberId}/bookings/range - Requête envoyée`, {
      barberId,
      from,
      to,
      timestamp: new Date().toISOString(),
    });

    const response = await api.get(`${API_BASE}/${barberId}/bookings`, {
      params: {
        from,
        to,
      },
    });

    const responseData = response.data?.data || response.data;

    console.log(`📥 [API] GET ${API_BASE}/${barberId}/bookings/range - Réponse reçue:`, {
      total: responseData?.total || responseData?.bookings?.length || 0,
      bookingsCount: responseData?.bookings?.length || 0,
      period: `${from} à ${to}`,
      fullResponse: responseData,
    });

    return {
      success: true,
      data: responseData,
    };
  } catch (error) {
    console.error(`❌ [API] GET ${API_BASE}/${barberId}/bookings/range - Erreur:`, {
      status: error.response?.status,
      message: error.response?.data?.message || error.message,
    });

    return {
      success: false,
      error: error.response?.data?.message || error.message,
      statusCode: error.response?.status,
    };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── 4. UPDATE BOOKING ───────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * Met à jour les détails d'un RDV (notes, statut, etc.)
 * PUT /barber/{barberId}/bookings/{bookingId}
 * 
 * @param {number} barberId - ID du coiffeur
 * @param {number} bookingId - ID du RDV
 * @param {Object} data - Données à mettre à jour
 * @returns {Promise<Object>}
 * 
 * Body:
 * {
 *   notes?: string,
 *   status?: "confirmed" | "pending" | "cancelled",
 *   ...
 * }
 */
export const updateBooking = async (barberId, bookingId, data) => {
  try {
    console.log(`📤 [API] PUT ${API_BASE}/${barberId}/bookings/${bookingId} - Requête envoyée`, {
      barberId,
      bookingId,
      data,
      timestamp: new Date().toISOString(),
    });

    const response = await api.put(
      `${API_BASE}/${barberId}/bookings/${bookingId}`,
      data
    );

    const responseData = response.data?.data || response.data;

    console.log(`📥 [API] PUT ${API_BASE}/${barberId}/bookings/${bookingId} - Réponse reçue:`, {
      success: responseData?.success,
      bookingId: responseData?.booking?.id,
      message: responseData?.message,
      fullResponse: responseData,
    });

    return {
      success: true,
      data: responseData,
    };
  } catch (error) {
    console.error(`❌ [API] PUT ${API_BASE}/${barberId}/bookings/${bookingId} - Erreur:`, {
      status: error.response?.status,
      message: error.response?.data?.message || error.message,
    });

    return {
      success: false,
      error: error.response?.data?.message || error.message,
      statusCode: error.response?.status,
    };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── 5. RESCHEDULE BOOKING ───────────────────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * Reprogramme un RDV
 * POST /barber/{barberId}/bookings/{bookingId}/reschedule
 * 
 * @param {number} barberId - ID du coiffeur
 * @param {number} bookingId - ID du RDV
 * @param {string} newTime - Nouvelle heure (HH:mm)
 * @param {string} newDate - Nouvelle date (YYYY-MM-DD)
 * @returns {Promise<Object>}
 */
export const rescheduleBooking = async (barberId, bookingId, newTime, newDate) => {
  try {
    const body = {
      new_time: newTime,
      new_date: newDate,
    };

    console.log(`📤 [API] POST ${API_BASE}/${barberId}/bookings/${bookingId}/reschedule - Requête envoyée`, {
      barberId,
      bookingId,
      newTime,
      newDate,
      timestamp: new Date().toISOString(),
    });

    const response = await api.post(
      `${API_BASE}/${barberId}/bookings/${bookingId}/reschedule`,
      body
    );

    const responseData = response.data?.data || response.data;

    console.log(`📥 [API] POST ${API_BASE}/${barberId}/bookings/${bookingId}/reschedule - Réponse reçue:`, {
      success: responseData?.success,
      bookingId: responseData?.booking?.id,
      newTime: responseData?.booking?.time,
      newDate: responseData?.booking?.date,
      message: responseData?.message,
      fullResponse: responseData,
    });

    return {
      success: true,
      data: responseData,
    };
  } catch (error) {
    console.error(`❌ [API] POST ${API_BASE}/${barberId}/bookings/${bookingId}/reschedule - Erreur:`, {
      status: error.response?.status,
      message: error.response?.data?.message || error.message,
    });

    return {
      success: false,
      error: error.response?.data?.message || error.message,
      statusCode: error.response?.status,
    };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── 6. SEND REMINDER TO CLIENT ──────────────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * Envoie un rappel au client
 * POST /barber/{barberId}/bookings/{bookingId}/send-reminder
 * 
 * @param {number} barberId - ID du coiffeur
 * @param {number} bookingId - ID du RDV
 * @param {string} method - Méthode d'envoi ("sms" | "email")
 * @returns {Promise<Object>}
 */
export const sendReminderToClient = async (barberId, bookingId, method = 'sms') => {
  try {
    const body = { method };

    console.log(`📤 [API] POST ${API_BASE}/${barberId}/bookings/${bookingId}/send-reminder - Requête envoyée`, {
      barberId,
      bookingId,
      method,
      timestamp: new Date().toISOString(),
    });

    const response = await api.post(
      `${API_BASE}/${barberId}/bookings/${bookingId}/send-reminder`,
      body
    );

    const responseData = response.data?.data || response.data;

    console.log(`📥 [API] POST ${API_BASE}/${barberId}/bookings/${bookingId}/send-reminder - Réponse reçue:`, {
      success: responseData?.success,
      message: responseData?.message,
      sentTo: responseData?.sent_to,
      method: method,
      fullResponse: responseData,
    });

    return {
      success: true,
      data: responseData,
    };
  } catch (error) {
    console.error(`❌ [API] POST ${API_BASE}/${barberId}/bookings/${bookingId}/send-reminder - Erreur:`, {
      status: error.response?.status,
      message: error.response?.data?.message || error.message,
    });

    return {
      success: false,
      error: error.response?.data?.message || error.message,
      statusCode: error.response?.status,
    };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── 7. GET AVAILABLE SLOTS (OPTIONNEL) ──────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * Récupère les créneaux disponibles pour reprogrammation
 * GET /barber/{barberId}/available-slots?date=YYYY-MM-DD&duration=30
 * 
 * @param {number} barberId - ID du coiffeur
 * @param {string} date - Date (YYYY-MM-DD)
 * @param {number} duration - Durée en minutes
 * @returns {Promise<Object>}
 */
export const getAvailableSlots = async (barberId, date, duration = 30) => {
  try {
    console.log(`📤 [API] GET ${API_BASE}/${barberId}/available-slots - Requête envoyée`, {
      barberId,
      date,
      duration,
      timestamp: new Date().toISOString(),
    });

    const response = await api.get(`${API_BASE}/${barberId}/available-slots`, {
      params: { date, duration },
    });

    const responseData = response.data?.data || response.data;

    console.log(`📥 [API] GET ${API_BASE}/${barberId}/available-slots - Réponse reçue:`, {
      date: responseData?.date,
      slotsCount: responseData?.slots?.length || 0,
      slots: responseData?.slots?.slice(0, 5), // Afficher les 5 premiers créneaux
      fullResponse: responseData,
    });

    return {
      success: true,
      data: responseData,
    };
  } catch (error) {
    console.error(`❌ [API] GET ${API_BASE}/${barberId}/available-slots - Erreur:`, {
      status: error.response?.status,
      message: error.response?.data?.message || error.message,
    });

    return {
      success: false,
      error: error.response?.data?.message || error.message,
      statusCode: error.response?.status,
    };
  }
};

export default {
  getBarberBookingsByDate,
  getBookingDetail,
  getBarberBookingsRange,
  updateBooking,
  rescheduleBooking,
  sendReminderToClient,
  getAvailableSlots,
};
