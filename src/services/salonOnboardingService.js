import api from './api';

/**
 * Service pour l'onboarding des salons
 */

/**
 * Assigne le rôle Salon Owner à l'utilisateur
 * @param {number} userId - ID de l'utilisateur
 * @returns {Promise<Object>}
 */
export const assignSalonOwnerRole = async (userId) => {
  try {
    console.log('📤 [API] POST /auth/assign-salon-owner-role - Données envoyées:', {
      userId,
    });

    const response = await api.post('/auth/assign-salon-owner-role', {
      user_id: userId,
    });

    console.log('📥 [API] POST /auth/assign-salon-owner-role - Réponse reçue:', {
      success: true,
      userId: response.data.data.user_id,
      role: response.data.data.role,
      message: response.data.message,
    });

    return {
      success: true,
      data: response.data.data,
      message: response.data.message,
    };
  } catch (error) {
    console.error('❌ [API] POST /auth/assign-salon-owner-role - ERREUR:', {
      status: error.response?.status,
      message: error.response?.data?.message,
      errors: error.response?.data?.errors,
      fullError: error.message,
    });
    return {
      success: false,
      message: error.response?.data?.message || 'Erreur lors de l\'assignation du rôle',
      errors: error.response?.data?.errors || {},
    };
  }
};

/**
 * Crée un nouveau salon
 * @param {Object} salonData - {name, description, phone, city, address, latitude, longitude, photo?}
 * @returns {Promise<Object>} Réponse avec salon créé
 */
export const createSalon = async (salonData) => {
  try {
    const formData = new FormData();
    formData.append('name', salonData.name);
    formData.append('description', salonData.description || '');
    formData.append('phone', salonData.phone);
    formData.append('city', salonData.city);
    formData.append('address', salonData.address);
    formData.append('latitude', salonData.latitude);
    formData.append('longitude', salonData.longitude);
    
    if (salonData.photo) {
      formData.append('photo', salonData.photo);
    }

    console.log('📤 [API] POST /salons - Données envoyées:', {
      name: salonData.name,
      description: salonData.description,
      phone: salonData.phone,
      city: salonData.city,
      address: salonData.address,
      latitude: salonData.latitude,
      longitude: salonData.longitude,
      photo: salonData.photo ? 'Fichier' : 'Pas de photo',
    });

    const response = await api.post('/salons', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });

    console.log('📥 [API] POST /salons - Réponse reçue:', {
      success: true,
      salonId: response.data.data.id,
      salonName: response.data.data.name,
      status: response.data.data.status,
      message: response.data.message,
    });

    return {
      success: true,
      data: response.data.data,
      message: response.data.message,
    };
  } catch (error) {
    console.error('❌ [API] POST /salons - ERREUR:', {
      status: error.response?.status,
      message: error.response?.data?.message,
      errors: error.response?.data?.errors,
      fullError: error.message,
    });
    return {
      success: false,
      message: error.response?.data?.message || 'Erreur lors de la création du salon',
      errors: error.response?.data?.errors || {},
    };
  }
};

/**
 * Ajoute les services au salon
 * @param {number} salonId - ID du salon
 * @param {Array} services - [{name, price, duration}, ...]
 * @returns {Promise<Object>}
 */
export const addSalonServices = async (salonId, services) => {
  try {
    console.log('🔍 [addSalonServices] Input validation:', {
      salonId,
      servicesCount: services?.length,
      rawServices: JSON.stringify(services, null, 2),
    });

    const servicesPayload = services.map((s) => ({
      name: s.name || 'Service',
      price: parseFloat(s.price) || 0,
      duration: parseInt(s.duration) || 30,
      description: s.description || '',
      category: s.category || 'Coiffure',
    }));

    console.log(`📤 [API] POST /salons/${salonId}/services - Données envoyées:`, {
      servicesPayload: servicesPayload,
      servicesCount: servicesPayload.length,
    });

    // Send services one by one — the API expects a flat object per request
    const createdServices = [];
    for (const serviceData of servicesPayload) {
      console.log(`📤 [API] POST /salons/${salonId}/services - Envoi service:`, serviceData.name);
      const response = await api.post(`/salons/${salonId}/services`, serviceData);
      const created = response.data?.data?.service || response.data?.data || response.data?.service;
      if (created) createdServices.push(created);
    }

    console.log(`📥 [API] POST /salons/${salonId}/services - Réponse:`, {
      success: true,
      servicesAddedCount: createdServices.length,
      services: createdServices.map((s) => ({
        id: s.id,
        name: s.name,
        price: s.price,
        duration: s.duration,
      })),
    });

    return {
      success: true,
      data: createdServices,
      message: `${createdServices.length} service(s) ajouté(s)`,
    };
  } catch (error) {
    console.error(`❌ [API] POST /salons/${salonId}/services - ERREUR:`, {
      status: error.response?.status,
      message: error.response?.data?.message,
      errors: error.response?.data?.errors,
      fullError: error.message,
    });
    return {
      success: false,
      message: error.response?.data?.message || 'Erreur lors de l\'ajout des services',
      errors: error.response?.data?.errors || {},
    };
  }
};

/**
 * Définit les horaires du salon
 * @param {number} salonId - ID du salon
 * @param {Object} schedule - {monday: {open, from, to}, ...}
 * @returns {Promise<Object>}
 */
export const setSalonSchedule = async (salonId, schedule) => {
  try {
    // Transformer le format interne en format API
    const apiSchedule = {};
    Object.entries(schedule).forEach(([day, times]) => {
      apiSchedule[day] = times.open
        ? { open: true, from: times.from, to: times.to }
        : { open: false, from: null, to: null };
    });

    console.log(`📤 [API] POST /salons/${salonId}/schedule - Données envoyées:`, {
      salonId,
      schedule: apiSchedule,
    });

    const response = await api.post(`/salons/${salonId}/schedule`, {
      schedule: apiSchedule,
    });

    console.log(`📥 [API] POST /salons/${salonId}/schedule - Réponse reçue:`, {
      success: true,
      salonId: response.data.data.salon_id,
      schedule: response.data.data.schedule,
      message: response.data.message,
    });

    return {
      success: true,
      data: response.data.data,
      message: response.data.message,
    };
  } catch (error) {
    console.error(`❌ [API] POST /salons/${salonId}/schedule - ERREUR:`, {
      status: error.response?.status,
      message: error.response?.data?.message,
      errors: error.response?.data?.errors,
      fullError: error.message,
    });
    return {
      success: false,
      message: error.response?.data?.message || 'Erreur lors de la mise à jour des horaires',
      errors: error.response?.data?.errors || {},
    };
  }
};

/**
 * Publie le salon
 * @param {number} salonId - ID du salon
 * @returns {Promise<Object>}
 */
export const publishSalon = async (salonId) => {
  try {
    console.log(`📤 [API] POST /salons/${salonId}/publish - Données envoyées:`, {
      salonId,
      action: 'publish',
    });

    const response = await api.post(`/salons/${salonId}/publish`);

    console.log(`📥 [API] POST /salons/${salonId}/publish - Réponse reçue:`, {
      success: true,
      salonId: response.data.data.id,
      status: response.data.data.status,
      publishedAt: response.data.data.published_at,
      message: response.data.message,
    });

    return {
      success: true,
      data: response.data.data,
      message: response.data.message,
    };
  } catch (error) {
    console.error(`❌ [API] POST /salons/${salonId}/publish - ERREUR:`, {
      status: error.response?.status,
      message: error.response?.data?.message,
      errors: error.response?.data?.errors,
      fullError: error.message,
    });
    return {
      success: false,
      message: error.response?.data?.message || 'Erreur lors de la publication du salon',
      errors: error.response?.data?.errors || {},
    };
  }
};

/**
 * Met à jour la localisation du salon
 * @param {number} salonId - ID du salon
 * @param {Object} locationData - {city, address, latitude, longitude}
 * @returns {Promise<Object>}
 */
export const updateSalonLocation = async (salonId, locationData) => {
  try {
    console.log(`📤 [API] PATCH /salons/${salonId}/location - Données envoyées:`, {
      salonId,
      city: locationData.city,
      address: locationData.address,
      latitude: locationData.latitude,
      longitude: locationData.longitude,
    });

    const response = await api.patch(`/salons/${salonId}/location`, {
      city: locationData.city,
      address: locationData.address,
      latitude: locationData.latitude,
      longitude: locationData.longitude,
    });

    console.log(`📥 [API] PATCH /salons/${salonId}/location - Réponse reçue:`, {
      success: true,
      salonId: response.data.data.id,
      city: response.data.data.city,
      address: response.data.data.address,
      latitude: response.data.data.latitude,
      longitude: response.data.data.longitude,
      updatedAt: response.data.data.updated_at,
      message: response.data.message,
    });

    return {
      success: true,
      data: response.data.data,
      message: response.data.message,
    };
  } catch (error) {
    console.error(`❌ [API] PATCH /salons/${salonId}/location - ERREUR:`, {
      status: error.response?.status,
      message: error.response?.data?.message,
      errors: error.response?.data?.errors,
      fullError: error.message,
    });
    return {
      success: false,
      message: error.response?.data?.message || 'Erreur lors de la mise à jour de la localisation',
    };
  }
};

/**
 * Upload la photo du salon
 * @param {number} salonId - ID du salon
 * @param {File} photoFile - Fichier photo
 * @returns {Promise<Object>}
 */
export const uploadSalonPhoto = async (salonId, photoFile) => {
  try {
    const formData = new FormData();
    formData.append('photo', photoFile);

    console.log(`📤 [API] POST /salons/${salonId}/photo - Données envoyées:`, {
      salonId,
      photoFile: {
        name: photoFile.name,
        size: photoFile.size,
        type: photoFile.type,
      },
    });

    const response = await api.post(`/salons/${salonId}/photo`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });

    console.log(`📥 [API] POST /salons/${salonId}/photo - Réponse reçue:`, {
      success: true,
      photoUrl: response.data.data.photo_url,
      updatedAt: response.data.data.updated_at,
      message: response.data.message,
    });

    return {
      success: true,
      data: response.data.data,
      message: response.data.message,
    };
  } catch (error) {
    console.error(`❌ [API] POST /salons/${salonId}/photo - ERREUR:`, {
      status: error.response?.status,
      message: error.response?.data?.message,
      errors: error.response?.data?.errors,
      fullError: error.message,
    });
    return {
      success: false,
      message: error.response?.data?.message || 'Erreur lors de l\'upload de la photo',
    };
  }
};
