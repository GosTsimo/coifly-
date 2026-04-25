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
// ── 2b. GET BARBERS BY SERVICES ─────────────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * POST /reservations/barbers-by-services
 * Body: { salon_id, service_ids: [1,2,3] }
 * Retourne les coiffeurs groupés par service sélectionné.
 */
export const getBarbersByServices = async (salonId, serviceIds = []) => {
  try {
    const payload = { salon_id: salonId, service_ids: serviceIds };
    console.log(`📤 ${TAG} POST /reservations/barbers-by-services`, JSON.stringify(payload));
    const response = await api.post('/reservations/barbers-by-services', payload);

    console.log(`📥 ${TAG} response.data BRUT:`, JSON.stringify(response.data).substring(0, 800));
    const data = response.data?.data || response.data;

    // Normaliser en Map { serviceId: [barber, ...] }
    let barbersByService = {};

    // Réponse réelle : { salon_id, barbers: [ { id, name, services: [{id, ...}] }, ... ] }
    // On inverse : pour chaque coiffeur → pour chaque service → on l'ajoute dans barbersByService[serviceId]
    const barbersList = data?.barbers || [];

    if (Array.isArray(barbersList)) {
      barbersList.forEach((b) => {
        const normalizedBarber = {
          id: b.id || b.barber_id,
          name: b.name || b.first_name || '',
          photo: b.photo_url || b.photo || b.avatar || b.image || null,
          rating: b.rating_average || b.rating || b.average_rating || 0,
          speciality: b.speciality || b.specialty || b.bio || '',
          reviews_count: b.reviews_count || 0,
        };
        const barberServices = b.services || [];
        (Array.isArray(barberServices) ? barberServices : []).forEach((svc) => {
          const svcId = String(svc.id);
          if (!barbersByService[svcId]) barbersByService[svcId] = [];
          // Éviter les doublons
          if (!barbersByService[svcId].find((x) => x.id === normalizedBarber.id)) {
            barbersByService[svcId].push(normalizedBarber);
          }
        });
      });
    }

    console.log(`📥 ${TAG} BarbersByServices keys:`, Object.keys(barbersByService));
    return { success: true, data: barbersByService };
  } catch (error) {
    console.error(`❌ ${TAG} Erreur getBarbersByServices:`, error.response?.data || error.message);
    return { success: false, error: error.response?.data?.message || error.message, data: {} };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── 3. GET AVAILABLE SLOTS ──────────────────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * POST /api/v1/reservations/available-slots
 * Body: { salon_id, service_ids, date, slot_interval? }
 * Retourne les créneaux disponibles avec détail par service
 */
export const getAvailableSlots = async (salonId, date, serviceIds = [], slotInterval = 15, barberAssignments = {}) => {
  try {
    const normalizedAssignments = Object.fromEntries(
      Object.entries(barberAssignments || {}).flatMap(([serviceId, assignedBarberId]) => {
        const parsedBarberId = Number(assignedBarberId);
        if (Number.isInteger(parsedBarberId) && parsedBarberId > 0) {
          return [[String(serviceId), parsedBarberId]];
        }
        return [];
      })
    );

    const payload = {
      salon_id: salonId,
      service_ids: serviceIds,
      date,
      slot_interval: slotInterval,
    };

    if (Object.keys(normalizedAssignments).length > 0) {
      payload.barber_assignments = normalizedAssignments;

      const uniqueBarberIds = [...new Set(Object.values(normalizedAssignments))];
      if (uniqueBarberIds.length === 1) {
        payload.barber_id = uniqueBarberIds[0];
      }
    }

    console.log(`📤 ${TAG} POST /reservations/available-slots`, JSON.stringify(payload));
    const response = await api.post('/reservations/available-slots', payload);

    console.log(`📥 ${TAG} response.data BRUT:`, JSON.stringify(response.data).substring(0, 800));
    const data = response.data?.data || response.data;
    const slots = data?.slots || [];
    console.log(`📥 ${TAG} Slots:`, Array.isArray(slots) ? slots.length : 'non-array');

    // Normaliser — chaque slot contient le détail des services
    const normalized = (Array.isArray(slots) ? slots : []).map((s) => ({
      time: s.start_time || '',
      end_time: s.end_time || '',
      available: true,
      total_duration: s.total_duration || 0,
      is_single_barber: s.is_single_barber || false,
      services: Array.isArray(s.services) ? s.services : [],
    }));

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
export const createBooking = async ({ salonId, serviceIds, barberAssignments, barberId, date, time }) => {
  try {
    const payload = {
      salon_id: salonId,
      service_ids: serviceIds,
      date,
      time,
    };

    // Si barberAssignments est fourni (coiffeur par service), ne garder que les IDs entiers valides.
    const normalizedAssignments = Object.fromEntries(
      Object.entries(barberAssignments || {}).flatMap(([serviceId, assignedBarberId]) => {
        const parsedBarberId = Number(assignedBarberId);
        if (Number.isInteger(parsedBarberId) && parsedBarberId > 0) {
          return [[String(serviceId), parsedBarberId]];
        }
        return [];
      })
    );

    if (Object.keys(normalizedAssignments).length > 0) {
      payload.barber_assignments = normalizedAssignments;
    } else if (barberId) {
      // Fallback ancien format
      payload.barber_id = barberId;
    }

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
  getBarbersByServices,
  getAvailableSlots,
  createBooking,
};
