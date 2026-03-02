import api from './api';

/**
 * Service pour l'onboarding des barbers
 */

/**
 * Crée le profil barber
 * @param {Object} barberData - { name, phone, email, city, photo? }
 * @returns {Promise<Object>}
 */
export const createBarberProfile = async (barberData) => {
  try {
    const formData = new FormData();
    formData.append('name', barberData.name);
    formData.append('phone', barberData.phone);
    formData.append('email', barberData.email);
    formData.append('city', barberData.city);
    if (barberData.password) {
      formData.append('password', barberData.password);
    }
    if (barberData.photo) {
      formData.append('photo', barberData.photo);
    }

    console.log('📤 [API] POST /barbers - Données envoyées:', {
      name: barberData.name,
      phone: barberData.phone,
      email: barberData.email,
      city: barberData.city,
      photo: barberData.photo ? 'Fichier' : 'Pas de photo',
    });

    const response = await api.post('/barbers', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });

    console.log('📥 [API] POST /barbers - Réponse:', {
      success: true,
      barberId: response.data.data?.id,
    });

    return {
      success: true,
      data: response.data.data,
      message: response.data.message || 'Profil barber créé',
    };
  } catch (error) {
    console.error('❌ [API] POST /barbers - ERREUR:', {
      status: error.response?.status,
      message: error.response?.data?.message,
    });
    return {
      success: false,
      message: error.response?.data?.message || 'Erreur lors de la création du profil barber',
      errors: error.response?.data?.errors || {},
    };
  }
};

/**
 * Assigne le rôle Barber à l'utilisateur
 * @param {number} userId - ID utilisateur
 * @returns {Promise<Object>}
 */
export const assignBarberRole = async (userId) => {
  try {
    console.log('📤 [API] POST /auth/assign-barber-role - userId:', userId);

    const response = await api.post('/auth/assign-barber-role', {
      user_id: userId,
    });

    console.log('📥 [API] POST /auth/assign-barber-role - Réponse:', {
      success: true,
      role: response.data.data?.role,
    });

    return {
      success: true,
      data: response.data.data,
      message: response.data.message,
    };
  } catch (error) {
    console.error('❌ [API] POST /auth/assign-barber-role - ERREUR:', {
      status: error.response?.status,
      message: error.response?.data?.message,
    });
    return {
      success: false,
      message: error.response?.data?.message || 'Erreur lors de l\'assignation du rôle barber',
    };
  }
};

/**
 * Crée l'enregistrement barber dans la base de données
 * @param {number} userId - ID utilisateur
 * @param {number} salonId - ID du salon
 * @param {string} bio - Bio du barber (optionnel)
 * @param {number} bufferMinutes - Minutes de buffer entre rendez-vous (optionnel)
 * @returns {Promise<Object>}
 */
export const createBarberRecord = async (userId, salonId, bio = '', bufferMinutes = 15) => {
  try {
    console.log('📤 [API] POST /barbers/profile - Données:', {
      userId,
      salonId,
      bio: bio || 'Pas de bio',
      bufferMinutes,
    });

    const response = await api.post('/barbers/profile', {
      user_id: userId,
      salon_id: salonId,
      bio: bio,
      buffer_minutes: bufferMinutes,
    });

    console.log('📥 [API] POST /barbers/profile - Réponse:', {
      success: true,
      barberId: response.data.data?.barber_id,
      status: response.data.data?.status,
    });

    return {
      success: true,
      data: response.data.data,
      message: response.data.message || 'Profil barber créé avec succès',
    };
  } catch (error) {
    console.error('❌ [API] POST /barbers/profile - ERREUR:', {
      status: error.response?.status,
      message: error.response?.data?.message,
    });
    return {
      success: false,
      message: error.response?.data?.message || 'Erreur lors de la création du profil barber',
    };
  }
};

/**
 * Rejoint un salon existant
 * @param {number} barberId - ID du barber
 * @param {number} salonId - ID du salon
 * @returns {Promise<Object>}
 */
export const joinSalon = async (barberId, salonId) => {
  try {
    console.log('📤 [API] POST /barbers/join-salon - Données:', { barberId, salonId });

    const response = await api.post('/barbers/join-salon', {
      barber_id: barberId,
      salon_id: salonId,
    });

    console.log('📥 [API] POST /barbers/join-salon - Réponse:', {
      success: true,
    });

    return {
      success: true,
      data: response.data.data,
      message: response.data.message || 'Salon rejoint',
    };
  } catch (error) {
    console.error('❌ [API] POST /barbers/join-salon - ERREUR:', {
      status: error.response?.status,
      message: error.response?.data?.message,
    });
    return {
      success: false,
      message: error.response?.data?.message || 'Erreur lors de la jonction au salon',
    };
  }
};

/**
 * Rejoint un salon via code d'invitation
 * @param {number} barberId - ID du barber
 * @param {string} inviteCode - Code d'invitation
 * @returns {Promise<Object>}
 */
export const joinSalonByCode = async (barberId, inviteCode) => {
  try {
    console.log('📤 [API] POST /barbers/join-by-code - Données:', { barberId, inviteCode });

    const response = await api.post('/barbers/join-by-code', {
      barber_id: barberId,
      invite_code: inviteCode,
    });

    return {
      success: true,
      data: response.data.data,
      message: response.data.message || 'Salon rejoint via code',
    };
  } catch (error) {
    console.error('❌ [API] POST /barbers/join-by-code - ERREUR:', error.response?.data);
    return {
      success: false,
      message: error.response?.data?.message || 'Code d\'invitation invalide',
    };
  }
};

/**
 * Définit les services du barber
 * @param {number} barberId - ID du barber
 * @param {Array} services - Liste des services [{ name, price, duration }]
 * @returns {Promise<Object>}
 */
export const setBarberServices = async (barberId, services) => {
  try {
    console.log('📤 [API] POST /barbers/services - Données:', {
      barberId,
      servicesCount: services.length,
    });

    const response = await api.post(`/barbers/${barberId}/services`, {
      services: services.map((s) => ({
        name: s.name,
        price: s.price || 0,
        duration: s.duration || 30,
      })),
    });

    console.log('📥 [API] POST /barbers/services - Réponse:', {
      success: true,
      count: response.data.data?.length,
    });

    return {
      success: true,
      data: response.data.data,
      message: response.data.message || 'Services définis',
    };
  } catch (error) {
    console.error('❌ [API] POST /barbers/services - ERREUR:', error.response?.data);
    return {
      success: false,
      message: error.response?.data?.message || 'Erreur lors de la définition des services',
    };
  }
};

/**
 * Définit les disponibilités du barber
 * @param {number} barberId - ID du barber
 * @param {Object} availability - { monday: { open, from, to }, ... }
 * @returns {Promise<Object>}
 */
export const setBarberAvailability = async (barberId, availability) => {
  try {
    console.log('📤 [API] POST /barbers/availability - Données:', {
      barberId,
      days: Object.keys(availability).filter((k) => availability[k].open),
    });

    const response = await api.post(`/barbers/${barberId}/availability`, {
      availability,
    });

    console.log('📥 [API] POST /barbers/availability - Réponse:', {
      success: true,
    });

    return {
      success: true,
      data: response.data.data,
      message: response.data.message || 'Disponibilités définies',
    };
  } catch (error) {
    console.error('❌ [API] POST /barbers/availability - ERREUR:', error.response?.data);
    return {
      success: false,
      message: error.response?.data?.message || 'Erreur lors de la définition des disponibilités',
    };
  }
};

/**
 * Met à jour le profil du barber (spécialités, expérience, description)
 * @param {number} barberId - ID du barber
 * @param {Object} profileData - { specialties: [], experience: string, description: string }
 * @returns {Promise<Object>}
 */
export const setBarberProfile = async (barberId, profileData) => {
  try {
    console.log('📤 [API] POST /barbers/{id}/profile - Données:', {
      barberId,
      specialties: profileData.specialties,
      experience: profileData.experience,
    });

    const response = await api.post(`/barbers/${barberId}/profile`, {
      specialties: profileData.specialties,
      experience: profileData.experience,
      description: profileData.description,
    });

    console.log('📥 [API] POST /barbers/{id}/profile - Réponse:', {
      success: true,
    });

    return {
      success: true,
      data: response.data.data,
      message: response.data.message || 'Profil barber mis à jour',
    };
  } catch (error) {
    console.error('❌ [API] POST /barbers/{id}/profile - ERREUR:', error.response?.data);
    return {
      success: false,
      message: error.response?.data?.message || 'Erreur lors de la mise à jour du profil',
    };
  }
};

/**
 * Recherche de salons par ville/nom
 * @param {string} query - Terme de recherche
 * @returns {Promise<Object>}
 */
export const searchSalons = async (query) => {
  try {
    console.log('\n===============================');
    console.log('📤 [API] GET /barbers/search/salons?q="' + query + '"');
    console.log('===============================');

    const response = await api.get('/barbers/search/salons', {
      params: { q: query },
    });

    console.log('\n--- RÉPONSE COMPLÈTE ---');
    console.log('Status:', response.status);
    console.log('Headers:', response.headers);
    console.log('Data structure:', {
      hasData: !!response.data,
      hasDataField: !!response.data?.data,
      topLevel: Object.keys(response.data),
    });
    console.log('Full response data:', response.data);
    
    const salonsData = response.data?.data || response.data?.salons || response.data || [];
    const isArray = Array.isArray(salonsData);
    const count = isArray ? salonsData.length : 0;

    console.log('\n--- PARSING ---');
    console.log('✅ Is array:', isArray);
    console.log('✅ Count:', count);
    console.log('✅ First item:', salonsData[0]);
    console.log('===============================\n');

    return {
      success: true,
      data: salonsData,
    };
  } catch (error) {
    console.error('\n===============================');
    console.error('❌ [API] GET /barbers/search/salons - ERREUR');
    console.error('===============================');
    console.error('Status:', error.response?.status);
    console.error('Message:', error.response?.data?.message);
    console.error('Error data:', error.response?.data);
    console.error('Error config:', {
      method: error.config?.method,
      url: error.config?.url,
      params: error.config?.params,
    });
    console.error('Full error:', error.message);
    console.error('===============================\n');
    
    return {
      success: false,
      data: [],
      message: error.response?.data?.message || error.message || 'Erreur lors de la recherche',
    };
  }
};
