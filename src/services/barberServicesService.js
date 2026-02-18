/**
 * BarberServicesService
 * Service API pour la gestion des services coiffeur (BarberServicesScreen)
 * Le barber s'inscrit/désinscrit aux services du salon — ne modifie PAS les prix
 * Endpoints: /barber/{barberId}/services, /salon/{salonId}/services
 */

import api from './api';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE = '/barber';

// ═══════════════════════════════════════════════════════════════
// ── HELPER: Get Barber ID + Salon ID from AsyncStorage ──────
// ═══════════════════════════════════════════════════════════════
export const getBarberInfoFromStorage = async () => {
  try {
    const barberSalonStr = await AsyncStorage.getItem('barber_salon');
    if (barberSalonStr) {
      const barberSalon = JSON.parse(barberSalonStr);
      console.log('✅ [BarberServicesService] Info trouvée:', {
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
    console.warn('⚠️ [BarberServicesService] Aucune info barber_salon');
    return { barberId: null, salonId: null, salonName: '' };
  } catch (error) {
    console.error('❌ [BarberServicesService] Erreur lecture storage:', error);
    return { barberId: null, salonId: null, salonName: '' };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── 1. GET SALON SERVICES (tous les services du salon) ──────
// ═══════════════════════════════════════════════════════════════
/**
 * GET /barber/{barberId}/salon-services
 * Retourne les services du salon avec le statut d'inscription du barber
 */
export const getSalonServices = async (barberId) => {
  try {
    console.log(`📤 [BarberServicesService] GET ${API_BASE}/${barberId}/salon-services`);
    const response = await api.get(`${API_BASE}/${barberId}/salon-services`);

    console.log('📥 [BarberServicesService] response.data BRUT:', JSON.stringify(response.data).substring(0, 500));
    const data = response.data?.data || response.data;
    console.log('📥 [BarberServicesService] data extrait:', JSON.stringify(data).substring(0, 500));
    console.log('📥 [BarberServicesService] Clés:', Object.keys(data || {}));

    const services = data?.services || data || [];
    console.log('📥 [BarberServicesService] Services:', Array.isArray(services) ? services.length : 'non-array');

    return { success: true, data: Array.isArray(services) ? services : [] };
  } catch (error) {
    console.error('❌ [BarberServicesService] Erreur getSalonServices:', error.response?.data || error.message);
    return { success: false, error: error.response?.data?.message || error.message, data: [] };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── 2. GET BARBER SERVICES (services sélectionnés) ──────────
// ═══════════════════════════════════════════════════════════════
/**
 * GET /barber/{barberId}/services
 * Retourne uniquement les services auxquels le barber est inscrit
 */
export const getBarberServices = async (barberId) => {
  try {
    console.log(`📤 [BarberServicesService] GET ${API_BASE}/${barberId}/services`);
    const response = await api.get(`${API_BASE}/${barberId}/services`);

    console.log('📥 [BarberServicesService] response.data BRUT:', JSON.stringify(response.data).substring(0, 500));
    const data = response.data?.data || response.data;

    const services = data?.services || data || [];
    console.log('📥 [BarberServicesService] Barber services:', Array.isArray(services) ? services.length : 'non-array');

    return { success: true, data: Array.isArray(services) ? services : [] };
  } catch (error) {
    console.error('❌ [BarberServicesService] Erreur getBarberServices:', error.response?.data || error.message);
    return { success: false, error: error.response?.data?.message || error.message, data: [] };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── 3. TOGGLE SERVICE (inscrire/désinscrire) ────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * POST /barber/{barberId}/services/{serviceId}/toggle
 * Active/désactive un service pour ce barber
 */
export const toggleService = async (barberId, serviceId, active) => {
  try {
    console.log(`📤 [BarberServicesService] POST ${API_BASE}/${barberId}/services/${serviceId}/toggle`, { active });
    const response = await api.post(`${API_BASE}/${barberId}/services/${serviceId}/toggle`, { active });

    console.log('📥 [BarberServicesService] Toggle result:', JSON.stringify(response.data).substring(0, 300));
    const data = response.data?.data || response.data;

    return { success: true, data };
  } catch (error) {
    console.error('❌ [BarberServicesService] Erreur toggleService:', error.response?.data || error.message);
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── 4. UPDATE BARBER SERVICES (bulk) ────────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * PUT /barber/{barberId}/services
 * Envoie la liste complète des services sélectionnés
 */
export const updateBarberServices = async (barberId, serviceIds) => {
  try {
    console.log(`📤 [BarberServicesService] PUT ${API_BASE}/${barberId}/services`, { service_ids: serviceIds });
    const response = await api.put(`${API_BASE}/${barberId}/services`, { service_ids: serviceIds });

    console.log('📥 [BarberServicesService] Update result:', JSON.stringify(response.data).substring(0, 300));
    const data = response.data?.data || response.data;

    return { success: true, data };
  } catch (error) {
    console.error('❌ [BarberServicesService] Erreur updateBarberServices:', error.response?.data || error.message);
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── 5. GET SERVICE DETAIL ───────────────────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * GET /barber/{barberId}/services/{serviceId}
 */
export const getServiceDetail = async (barberId, serviceId) => {
  try {
    console.log(`📤 [BarberServicesService] GET ${API_BASE}/${barberId}/services/${serviceId}`);
    const response = await api.get(`${API_BASE}/${barberId}/services/${serviceId}`);

    const data = response.data?.data || response.data;
    console.log('📥 [BarberServicesService] Service detail:', JSON.stringify(data).substring(0, 300));

    return { success: true, data };
  } catch (error) {
    console.error('❌ [BarberServicesService] Erreur getServiceDetail:', error.response?.data || error.message);
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── DEFAULT EXPORT ──────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
export default {
  getBarberInfoFromStorage,
  getSalonServices,
  getBarberServices,
  toggleService,
  updateBarberServices,
  getServiceDetail,
};
