/**
 * BarberHoursService
 * Service API pour la gestion des horaires du barber (BarberHoursScreen)
 * Endpoints: /barber/{barberId}/hours
 */

import api from './api';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE = '/barber';

// Mapping jours FR ↔ EN
const DAY_MAPPING_FR_TO_EN = {
  'Dimanche': 'sunday',
  'Lundi': 'monday',
  'Mardi': 'tuesday',
  'Mercredi': 'wednesday',
  'Jeudi': 'thursday',
  'Vendredi': 'friday',
  'Samedi': 'saturday',
};

// ═══════════════════════════════════════════════════════════════
// ── HELPER: Get Barber Info from AsyncStorage ───────────────
// ═══════════════════════════════════════════════════════════════
export const getBarberInfoFromStorage = async () => {
  try {
    const barberSalonStr = await AsyncStorage.getItem('barber_salon');
    if (barberSalonStr) {
      const barberSalon = JSON.parse(barberSalonStr);
      console.log('✅ [BarberHoursService] Info trouvée:', {
        barber_id: barberSalon?.barber_id,
        salon_id: barberSalon?.id,
        salon_name: barberSalon?.name,
      });
      return {
        barberId: barberSalon?.barber_id || null,
        salonId: barberSalon?.id || null,
        salonName: barberSalon?.name || '',
      };
    }
    console.warn('⚠️ [BarberHoursService] Aucune info barber_salon');
    return { barberId: null, salonId: null, salonName: '' };
  } catch (error) {
    console.error('❌ [BarberHoursService] Erreur lecture storage:', error);
    return { barberId: null, salonId: null, salonName: '' };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── 1. GET BARBER HOURS ─────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * GET /barber/{barberId}/hours
 * Retourne les horaires de travail du barber
 */
export const getBarberHours = async (barberId) => {
  try {
    console.log(`📤 [BarberHoursService] GET ${API_BASE}/${barberId}/hours`);
    const response = await api.get(`${API_BASE}/${barberId}/hours`);

    console.log('📥 [BarberHoursService] response.data BRUT:', JSON.stringify(response.data).substring(0, 800));
    const data = response.data?.data || response.data;
    console.log('📥 [BarberHoursService] data extrait:', JSON.stringify(data).substring(0, 800));
    console.log('📥 [BarberHoursService] Clés de data:', Object.keys(data || {}));

    // Normaliser le schedule — accepte format array ou object
    const rawSchedule = data?.schedule || data?.hours || data;
    let schedule = {};

    if (Array.isArray(rawSchedule)) {
      // Format array: [{ day: "Lundi", is_closed: false, hours_start: "09:00", ... }]
      console.log('📥 [BarberHoursService] Format array détecté:', rawSchedule.length, 'jours');
      rawSchedule.forEach((dayData) => {
        const dayKey = DAY_MAPPING_FR_TO_EN[dayData.day] || dayData.day?.toLowerCase() || '';
        if (dayKey) {
          schedule[dayKey] = {
            active: dayData.active !== undefined ? dayData.active : !dayData.is_closed,
            start: dayData.hours_start || dayData.start || '09:00',
            end: dayData.hours_end || dayData.end || '19:00',
            pauseStart: dayData.pause_start || dayData.pauseStart || '',
            pauseEnd: dayData.pause_end || dayData.pauseEnd || '',
          };
        }
      });
    } else if (typeof rawSchedule === 'object' && rawSchedule !== null) {
      // Format object: { monday: { active: true, start: "09:00", end: "19:00" }, ... }
      console.log('📥 [BarberHoursService] Format objet détecté:', Object.keys(rawSchedule).length, 'jours');
      Object.keys(rawSchedule).forEach((day) => {
        const d = rawSchedule[day];
        schedule[day] = {
          active: d?.active !== undefined ? d.active : (d?.open !== undefined ? d.open : true),
          start: d?.start || d?.hours_start || '09:00',
          end: d?.end || d?.hours_end || '19:00',
          pauseStart: d?.pauseStart || d?.pause_start || '',
          pauseEnd: d?.pauseEnd || d?.pause_end || '',
        };
      });
    }

    const daysCount = Object.keys(schedule).length;
    const activeDays = Object.values(schedule).filter((d) => d.active).length;
    console.log(`✅ [BarberHoursService] Schedule: ${daysCount} jours, ${activeDays} actifs`);

    return { success: true, data: { schedule } };
  } catch (error) {
    console.error('❌ [BarberHoursService] Erreur getBarberHours:', error.response?.data || error.message);
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── 2. UPDATE BARBER HOURS ──────────────────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * PUT /barber/{barberId}/hours
 * Met à jour tous les horaires du barber
 */
export const updateBarberHours = async (barberId, schedule) => {
  try {
    console.log(`📤 [BarberHoursService] PUT ${API_BASE}/${barberId}/hours`);
    console.log('📤 [BarberHoursService] Schedule envoyé:', JSON.stringify(schedule).substring(0, 600));

    const response = await api.put(`${API_BASE}/${barberId}/hours`, { schedule });

    console.log('📥 [BarberHoursService] response.data BRUT:', JSON.stringify(response.data).substring(0, 500));
    const data = response.data?.data || response.data;
    console.log('📥 [BarberHoursService] Résultat update:', JSON.stringify(data).substring(0, 500));

    return { success: true, data };
  } catch (error) {
    console.error('❌ [BarberHoursService] Erreur updateBarberHours:', error.response?.data || error.message);
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── 3. UPDATE SINGLE DAY ────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * PATCH /barber/{barberId}/hours/{day}
 * Met à jour un seul jour
 */
export const updateBarberDayHours = async (barberId, day, dayData) => {
  try {
    console.log(`📤 [BarberHoursService] PATCH ${API_BASE}/${barberId}/hours/${day}`, dayData);
    const response = await api.patch(`${API_BASE}/${barberId}/hours/${day}`, dayData);

    console.log('📥 [BarberHoursService] Résultat day update:', JSON.stringify(response.data).substring(0, 300));
    const data = response.data?.data || response.data;

    return { success: true, data };
  } catch (error) {
    console.error('❌ [BarberHoursService] Erreur updateBarberDayHours:', error.response?.data || error.message);
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── DEFAULT EXPORT ──────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
export default {
  getBarberInfoFromStorage,
  getBarberHours,
  updateBarberHours,
  updateBarberDayHours,
};
