import api from './api';

/**
 * Service pour gérer les services du salon (coiffure, ongles, etc.)
 */

/**
 * Récupérer tous les services du salon
 * @param {Number} salonId - ID du salon
 * @returns {Promise<Object>} { services[], total, active_count, categories }
 */
export const getSalonServices = async (salonId) => {
  try {
    console.log('\n📋 [API] GET /salons/{salonId}/services');
    console.log('   Paramètres:', { salonId });

    const response = await api.get(`/salons/${salonId}/services`);

    console.log('   ✅ Réponse brute:', JSON.stringify(response.data, null, 2));
    const services = response.data?.data?.services || response.data?.services || [];
    const total = response.data?.data?.total || response.data?.total || services.length;
    const activeCount = response.data?.data?.active_count || response.data?.active_count;
    const categories = response.data?.data?.categories || response.data?.categories || [];

    console.log('[salonServicesService] Services récupérés:', {
      salonId,
      count: services.length,
      activeCount,
      categories: categories.length,
    });

    return {
      services,
      total,
      activeCount,
      categories,
    };
  } catch (error) {
    console.error('   ❌ Erreur:', error.response?.data || error.message);
    console.error('[salonServicesService] Erreur getSalonServices:', error);
    throw error;
  }
};

/**
 * Créer un nouveau service
 * @param {Number} salonId - ID du salon
 * @param {Object} serviceData - Données du service { name, description, price, duration, category }
 * @returns {Promise<Object>} { service }
 */
export const createService = async (salonId, serviceData) => {
  try {
    console.log('\n➕ [API] POST /salons/{salonId}/services');
    console.log('   Paramètres:', { salonId });
    console.log('   Body:', serviceData);

    const response = await api.post(`/salons/${salonId}/services`, serviceData);

    console.log('   ✅ Réponse brute:', JSON.stringify(response.data, null, 2));
    const service = response.data?.data?.service || response.data?.service;

    console.log('[salonServicesService] Service créé:', {
      salonId,
      serviceName: service?.name,
      serviceId: service?.id,
    });

    return { service };
  } catch (error) {
    console.error('   ❌ Erreur:', error.response?.data || error.message);
    console.error('[salonServicesService] Erreur createService:', error);
    throw error;
  }
};

/**
 * Mettre à jour un service
 * @param {Number} salonId - ID du salon
 * @param {Number} serviceId - ID du service
 * @param {Object} serviceData - Données à mettre à jour
 * @returns {Promise<Object>} { service }
 */
export const updateService = async (salonId, serviceId, serviceData) => {
  try {
    console.log('\n✏️  [API] PUT /salons/{salonId}/services/{serviceId}');
    console.log('   Paramètres:', { salonId, serviceId });
    console.log('   Body:', serviceData);

    const response = await api.put(`/salons/${salonId}/services/${serviceId}`, serviceData);

    console.log('   ✅ Réponse brute:', JSON.stringify(response.data, null, 2));
    const service = response.data?.data?.service || response.data?.service;

    console.log('[salonServicesService] Service mis à jour:', {
      salonId,
      serviceId,
      serviceName: service?.name,
    });

    return { service };
  } catch (error) {
    console.error('   ❌ Erreur:', error.response?.data || error.message);
    console.error('[salonServicesService] Erreur updateService:', error);
    throw error;
  }
};

/**
 * Activer ou désactiver un service
 * @param {Number} salonId - ID du salon
 * @param {Number} serviceId - ID du service
 * @param {Boolean} active - État actif/inactif
 * @returns {Promise<Object>} { service }
 */
export const toggleService = async (salonId, serviceId, active) => {
  try {
    console.log('\n🔄 [API] PATCH /salons/{salonId}/services/{serviceId}/toggle');
    console.log('   Paramètres:', { salonId, serviceId, active });

    const response = await api.patch(`/salons/${salonId}/services/${serviceId}/toggle`, {
      active,
    });

    console.log('   ✅ Réponse brute:', JSON.stringify(response.data, null, 2));
    const service = response.data?.data?.service || response.data?.service;

    console.log('[salonServicesService] Service basculé:', {
      salonId,
      serviceId,
      newStatus: active ? 'actif' : 'inactif',
    });

    return { service };
  } catch (error) {
    console.error('   ❌ Erreur:', error.response?.data || error.message);
    console.error('[salonServicesService] Erreur toggleService:', error);
    throw error;
  }
};

/**
 * Supprimer un service
 * @param {Number} salonId - ID du salon
 * @param {Number} serviceId - ID du service
 * @returns {Promise<Object>} { deleted_id }
 */
export const deleteService = async (salonId, serviceId) => {
  try {
    console.log('\n🗑️  [API] DELETE /salons/{salonId}/services/{serviceId}');
    console.log('   Paramètres:', { salonId, serviceId });

    const response = await api.delete(`/salons/${salonId}/services/${serviceId}`);

    console.log('   ✅ Réponse brute:', JSON.stringify(response.data, null, 2));
    const deletedId = response.data?.data?.deleted_id || response.data?.deleted_id || serviceId;

    console.log('[salonServicesService] Service supprimé:', {
      salonId,
      serviceId,
      deletedId,
    });

    return { deletedId };
  } catch (error) {
    console.error('   ❌ Erreur:', error.response?.data || error.message);
    console.error('[salonServicesService] Erreur deleteService:', error);
    throw error;
  }
};
