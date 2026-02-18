/**
 * BarberPlanningService
 * Service API pour la gestion du planning coiffeur (BarberPlanningScreen)
 * Endpoints: /barber/{barberId}/planning, /slot, /block, /copy
 */

import api from './api';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ═══════════════════════════════════════════════════════════════
// ── CONSTANTS ───────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const API_BASE = '/barber';

// ═══════════════════════════════════════════════════════════════
// ── HELPER: Get Barber ID from AsyncStorage ─────────────────
// ═══════════════════════════════════════════════════════════════
export const getBarberIdFromStorage = async () => {
  try {
    const barberSalonStr = await AsyncStorage.getItem('barber_salon');
    if (barberSalonStr) {
      const barberSalon = JSON.parse(barberSalonStr);
      if (barberSalon?.barber_id) {
        console.log('✅ [PlanningService] Barber ID trouvé:', barberSalon.barber_id);
        return barberSalon.barber_id;
      }
    }
    // Fallback
    const barberDataStr = await AsyncStorage.getItem('barber_data');
    if (barberDataStr) {
      const barberData = JSON.parse(barberDataStr);
      if (barberData?.id) {
        console.log('✅ [PlanningService] Barber ID (fallback):', barberData.id);
        return barberData.id;
      }
    }
    console.warn('⚠️ [PlanningService] Aucun barber ID trouvé');
    return null;
  } catch (error) {
    console.error('❌ [PlanningService] Erreur lecture barber ID:', error);
    return null;
  }
};

// ═══════════════════════════════════════════════════════════════
// ── 1. GET DAY PLANNING ─────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * Récupère le planning d'un jour
 * GET /barber/{barberId}/planning?date=YYYY-MM-DD
 */
export const getDayPlanning = async (barberId, date) => {
  try {
    console.log(`📤 [PlanningService] GET ${API_BASE}/${barberId}/planning?date=${date}`);
    const response = await api.get(`${API_BASE}/${barberId}/planning`, {
      params: { date },
    });

    // Logs bruts pour debug
    console.log(`📥 [PlanningService] response.data BRUT:`, JSON.stringify(response.data).substring(0, 500));
    console.log(`📥 [PlanningService] response.data type:`, typeof response.data);
    console.log(`📥 [PlanningService] response.data.data:`, JSON.stringify(response.data?.data).substring(0, 500));
    console.log(`📥 [PlanningService] response.data.success:`, response.data?.success);

    const data = response.data?.data || response.data;

    console.log(`📥 [PlanningService] data extrait:`, JSON.stringify(data).substring(0, 500));
    console.log(`📥 [PlanningService] Clés de data:`, Object.keys(data || {}));
    console.log(`📥 [PlanningService] data.slots:`, JSON.stringify(data?.slots).substring(0, 300));
    console.log(`📥 [PlanningService] Planning jour reçu:`, {
      date,
      slotsCount: data?.slots?.length || 0,
      dataKeys: Object.keys(data || {}),
    });
    return { success: true, data };
  } catch (error) {
    console.error(`❌ [PlanningService] Erreur planning jour:`, error.response?.data || error.message);
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── 2. GET WEEK PLANNING ────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * Récupère le planning de la semaine
 * GET /barber/{barberId}/planning/week?from=YYYY-MM-DD
 */
export const getWeekPlanning = async (barberId, fromDate) => {
  try {
    console.log(`📤 [PlanningService] GET ${API_BASE}/${barberId}/planning/week?from=${fromDate}`);
    const response = await api.get(`${API_BASE}/${barberId}/planning/week`, {
      params: { from: fromDate },
    });
    const data = response.data?.data || response.data;
    console.log(`📥 [PlanningService] Planning semaine reçu:`, {
      from: fromDate,
      daysCount: Object.keys(data?.days || {}).length,
    });
    return { success: true, data };
  } catch (error) {
    console.error(`❌ [PlanningService] Erreur planning semaine:`, error.response?.data || error.message);
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── 3. ADD AVAILABILITY SLOT ────────────────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * Ajouter un créneau de disponibilité
 * POST /barber/{barberId}/planning/slot
 */
export const addSlot = async (barberId, slotData) => {
  try {
    console.log(`📤 [PlanningService] POST ${API_BASE}/${barberId}/planning/slot`, slotData);
    const response = await api.post(`${API_BASE}/${barberId}/planning/slot`, slotData);
    const data = response.data?.data || response.data;
    console.log(`📥 [PlanningService] Créneau ajouté:`, data);
    return { success: true, data };
  } catch (error) {
    console.error(`❌ [PlanningService] Erreur ajout créneau:`, error.response?.data || error.message);
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── 4. BLOCK TIME SLOT ──────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * Bloquer un créneau
 * POST /barber/{barberId}/planning/block
 */
export const blockSlot = async (barberId, blockData) => {
  try {
    console.log(`📤 [PlanningService] POST ${API_BASE}/${barberId}/planning/block`, blockData);
    const response = await api.post(`${API_BASE}/${barberId}/planning/block`, blockData);
    const data = response.data?.data || response.data;
    console.log(`📥 [PlanningService] Créneau bloqué:`, data);
    return { success: true, data };
  } catch (error) {
    console.error(`❌ [PlanningService] Erreur blocage créneau:`, error.response?.data || error.message);
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── 5. UPDATE SLOT ──────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * Modifier un créneau
 * PUT /barber/{barberId}/planning/slot/{slotId}
 */
export const updateSlot = async (barberId, slotId, updateData) => {
  try {
    console.log(`📤 [PlanningService] PUT ${API_BASE}/${barberId}/planning/slot/${slotId}`, updateData);
    const response = await api.put(`${API_BASE}/${barberId}/planning/slot/${slotId}`, updateData);
    const data = response.data?.data || response.data;
    console.log(`📥 [PlanningService] Créneau modifié:`, data);
    return { success: true, data };
  } catch (error) {
    console.error(`❌ [PlanningService] Erreur modification créneau:`, error.response?.data || error.message);
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── 6. DELETE SLOT ──────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * Supprimer un créneau
 * DELETE /barber/{barberId}/planning/slot/{slotId}
 */
export const deleteSlot = async (barberId, slotId) => {
  try {
    console.log(`📤 [PlanningService] DELETE ${API_BASE}/${barberId}/planning/slot/${slotId}`);
    const response = await api.delete(`${API_BASE}/${barberId}/planning/slot/${slotId}`);
    const data = response.data?.data || response.data;
    console.log(`📥 [PlanningService] Créneau supprimé`);
    return { success: true, data };
  } catch (error) {
    console.error(`❌ [PlanningService] Erreur suppression créneau:`, error.response?.data || error.message);
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── 7. COPY DAY TO WEEK ────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * Copier le planning d'un jour vers d'autres jours
 * POST /barber/{barberId}/planning/copy
 */
export const copyDayPlanning = async (barberId, copyData) => {
  try {
    console.log(`📤 [PlanningService] POST ${API_BASE}/${barberId}/planning/copy`, copyData);
    const response = await api.post(`${API_BASE}/${barberId}/planning/copy`, copyData);
    const data = response.data?.data || response.data;
    console.log(`📥 [PlanningService] Planning copié:`, data);
    return { success: true, data };
  } catch (error) {
    console.error(`❌ [PlanningService] Erreur copie planning:`, error.response?.data || error.message);
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── DEFAULT EXPORT ──────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
export default {
  getBarberIdFromStorage,
  getDayPlanning,
  getWeekPlanning,
  addSlot,
  blockSlot,
  updateSlot,
  deleteSlot,
  copyDayPlanning,
};
