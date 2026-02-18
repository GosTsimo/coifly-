/**
 * ClientBookingService
 * Service API pour le flow de réservation client (BookingScreen)
 * Endpoints: /salons/{salonId}/..., /bookings
 */

import api from './api';

const TAG = '[ClientBookingService]';

// ═══════════════════════════════════════════════════════════════
// ── 1. GET SALON SERVICES ───────────────────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * GET /salons/{salonId}/services
 * Retourne les services proposés par le salon
 */
export const getSalonServices = async (salonId) => {
  try {
    console.log(`📤 ${TAG} GET /salons/${salonId}/services`);
    const response = await api.get(`/salons/${salonId}/services`);

    console.log(`📥 ${TAG} response.data BRUT:`, JSON.stringify(response.data).substring(0, 500));
    const data = response.data?.data || response.data;
    const services = data?.services || data || [];
    console.log(`📥 ${TAG} Services:`, Array.isArray(services) ? services.length : 'non-array');

    const normalized = (Array.isArray(services) ? services : []).map((s) => ({
      id: s.id,
      name: s.name || s.service_name || '',
      price: s.price || 0,
      duration: s.duration || 30,
      description: s.description || '',
      category: s.category || '',
    }));

    return { success: true, data: normalized };
  } catch (error) {
    console.error(`❌ ${TAG} Erreur getSalonServices:`, error.response?.data || error.message);
    return { success: false, error: error.response?.data?.message || error.message, data: [] };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── 2. GET SALON BARBERS / STAFF ────────────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * GET /salons/{salonId}/barbers
 * Retourne les coiffeurs du salon
 */
export const getSalonBarbers = async (salonId) => {
  try {
    console.log(`📤 ${TAG} GET /salons/${salonId}/barbers`);
    const response = await api.get(`/salons/${salonId}/barbers`);

    console.log(`📥 ${TAG} response.data BRUT:`, JSON.stringify(response.data).substring(0, 500));
    const data = response.data?.data || response.data;
    const barbers = data?.barbers || data?.staff || data || [];
    console.log(`📥 ${TAG} Barbers:`, Array.isArray(barbers) ? barbers.length : 'non-array');

    const normalized = (Array.isArray(barbers) ? barbers : []).map((b) => ({
      id: b.id || b.barber_id,
      name: b.name || b.first_name || '',
      photo: b.photo || b.avatar || b.image || null,
      rating: b.rating || b.average_rating || 0,
      speciality: b.speciality || b.specialty || '',
      reviews_count: b.reviews_count || 0,
    }));

    return { success: true, data: normalized };
  } catch (error) {
    console.error(`❌ ${TAG} Erreur getSalonBarbers:`, error.response?.data || error.message);
    return { success: false, error: error.response?.data?.message || error.message, data: [] };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── 3. GET AVAILABLE SLOTS ──────────────────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * GET /salons/{salonId}/available-slots?date=YYYY-MM-DD&barber_id=X&service_ids=1,2
 * Retourne les créneaux disponibles
 */
export const getAvailableSlots = async (salonId, date, barberId = null, serviceIds = []) => {
  try {
    const params = { date };
    if (barberId) params.barber_id = barberId;
    if (serviceIds.length > 0) params.service_ids = serviceIds.join(',');

    console.log(`📤 ${TAG} GET /salons/${salonId}/available-slots`, params);
    const response = await api.get(`/salons/${salonId}/available-slots`, { params });

    console.log(`📥 ${TAG} response.data BRUT:`, JSON.stringify(response.data).substring(0, 500));
    const data = response.data?.data || response.data;
    const slots = data?.slots || data?.available_slots || data || [];
    console.log(`📥 ${TAG} Slots:`, Array.isArray(slots) ? slots.length : 'non-array');

    // Normaliser — peut être [{time: "10:00", available: true}] ou ["10:00", "10:30"]
    let normalized = [];
    if (Array.isArray(slots)) {
      normalized = slots.map((s) => {
        if (typeof s === 'string') return { time: s, available: true };
        return { time: s.time || s.start || '', available: s.available !== false };
      });
    }

    return { success: true, data: normalized };
  } catch (error) {
    console.error(`❌ ${TAG} Erreur getAvailableSlots:`, error.response?.data || error.message);
    return { success: false, error: error.response?.data?.message || error.message, data: [] };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── 4. CREATE BOOKING ───────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * POST /bookings
 * Crée une nouvelle réservation
 */
export const createBooking = async ({ salonId, serviceIds, barberId, date, time }) => {
  try {
    const payload = {
      salon_id: salonId,
      service_ids: serviceIds,
      barber_id: barberId,
      date,
      time,
    };
    console.log(`📤 ${TAG} POST /bookings`, JSON.stringify(payload));
    const response = await api.post('/bookings', payload);

    console.log(`📥 ${TAG} response.data BRUT:`, JSON.stringify(response.data).substring(0, 500));
    const data = response.data?.data || response.data;
    console.log(`✅ ${TAG} Booking créé:`, data?.id || data?.booking_id || 'ID inconnu');

    return { success: true, data };
  } catch (error) {
    console.error(`❌ ${TAG} Erreur createBooking:`, error.response?.data || error.message);
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── DEFAULT EXPORT ──────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
export default {
  getSalonServices,
  getSalonBarbers,
  getAvailableSlots,
  createBooking,
};
