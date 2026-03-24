import api from './api';

/**
 * Service pour gérer les salons (recherche, filtres, favoris, détails)
 */

/**
 * Rechercher et filtrer les salons
 * @param {Object} params - Paramètres de recherche
 *  - q: string (recherche texte)
 *  - category: string|array (barber, spa, etc.)
 *  - is_open: boolean
 *  - sort: string (rating, price, distance)
 *  - latitude: number (pour calcul distance)
 *  - longitude: number (pour calcul distance)
 *  - page: number (pagination)
 *  - per_page: number (par page)
 * @returns {Promise} { salons[], pagination, filters_available }
 */
export const searchSalons = async (params = {}) => {
  try {
    const response = await api.get('/salons/search', { params });
    return response.data;
  } catch (error) {
    console.error('[salonsService] Erreur searchSalons:', error);
    throw error;
  }
};

/**
 * Obtenir le détail d'un salon
 * @param {Number} salonId - ID du salon
 * @returns {Promise} { salon }
 */
export const getSalonDetail = async (salonId) => {
  try {
    const response = await api.get(`/salons/${salonId}`);
    return response.data.salon;
  } catch (error) {
    console.error('[salonsService] Erreur getSalonDetail:', error);
    throw error;
  }
};

/**
 * Récupérer les avis d'un salon
 * @param {Number} salonId - ID du salon
 * @param {Object} params - Pagination { page, per_page }
 * @returns {Promise} { reviews[], pagination }
 */
export const getSalonReviews = async (salonId, params = {}) => {
  try {
    const response = await api.get(`/salons/${salonId}/reviews`, { params });
    return response.data;
  } catch (error) {
    console.error('[salonsService] Erreur getSalonReviews:', error);
    throw error;
  }
};

/**
 * Récupérer les services d'un salon
 * @param {Number} salonId - ID du salon
 * @returns {Promise} { services[] }
 */
export const getSalonServices = async (salonId) => {
  try {
    const response = await api.get(`/salons/${salonId}/services`);
    return response.data.services || [];
  } catch (error) {
    console.error('[salonsService] Erreur getSalonServices:', error);
    throw error;
  }
};

/**
 * Ajouter/Retirer un salon des favoris
 * @param {Number} salonId - ID du salon
 * @returns {Promise} { id, is_favorite, message }
 */
export const toggleSalonFavorite = async (salonId) => {
  try {
    const response = await api.post(`/salons/${salonId}/toggle-favorite`);
    console.log('[salonsService] Favoris mis à jour:', salonId);
    return response.data;
  } catch (error) {
    console.error('[salonsService] Erreur toggleSalonFavorite:', error);
    throw error;
  }
};

/**
 * Ajouter un salon aux favoris
 * @param {Number} salonId - ID du salon
 * @returns {Promise} { id, is_favorite, message }
 */
export const addToFavorites = async (salonId) => {
  try {
    const response = await api.post(`/salons/${salonId}/toggle-favorite`, {
      action: 'add'
    });
    console.log('[salonsService] Salon ajouté aux favoris:', salonId);
    return response.data;
  } catch (error) {
    console.error('[salonsService] Erreur addToFavorites:', error);
    throw error;
  }
};

/**
 * Retirer un salon des favoris
 * @param {Number} salonId - ID du salon
 * @returns {Promise} { id, is_favorite, message }
 */
export const removeFromFavorites = async (salonId) => {
  try {
    const response = await api.post(`/salons/${salonId}/toggle-favorite`, {
      action: 'remove'
    });
    console.log('[salonsService] Salon retiré des favoris:', salonId);
    return response.data;
  } catch (error) {
    console.error('[salonsService] Erreur removeFromFavorites:', error);
    throw error;
  }
};

/**
 * Récupérer les salons favoris du client
 * @param {Object} params - Pagination { page, per_page }
 * @returns {Promise} { favorites[] }
 */
export const getFavoriteSalons = async (params = {}) => {
  try {
    const response = await api.get('/salons/favorites', { params });
    return response.data.favorites || [];
  } catch (error) {
    console.error('[salonsService] Erreur getFavoriteSalons:', error);
    throw error;
  }
};

/**
 * Récupérer les catégories disponibles
 * @returns {Promise} { categories[] }
 */
export const getSalonCategories = async () => {
  try {
    const response = await api.get('/salons/categories');
    return response.data.categories || [];
  } catch (error) {
    console.error('[salonsService] Erreur getSalonCategories:', error);
    throw error;
  }
};

/**
 * Recherche avec localisation (lat/long)
 * @param {Number} latitude - Latitude
 * @param {Number} longitude - Longitude
 * @param {Object} params - Autres paramètres (q, category, sort, etc.)
 * @returns {Promise} { salons[], pagination }
 */
export const searchSalonsNearby = async (latitude, longitude, params = {}) => {
  try {
    const fullParams = {
      ...params,
      latitude,
      longitude,
      sort: params.sort || 'distance'
    };
    
    return await searchSalons(fullParams);
  } catch (error) {
    console.error('[salonsService] Erreur searchSalonsNearby:', error);
    throw error;
  }
};

/**
 * Recherche simple (texte)
 * @param {String} query - Texte de recherche
 * @returns {Promise} { salons[], pagination }
 */
export const searchSalonsByName = async (query) => {
  try {
    if (!query || query.trim().length === 0) {
      throw new Error('La requête de recherche ne peut pas être vide');
    }
    
    return await searchSalons({ q: query });
  } catch (error) {
    console.error('[salonsService] Erreur searchSalonsByName:', error);
    throw error;
  }
};

/**
 * Filtrer les salons par catégorie
 * @param {String|Array} categories - Catégorie(s) (barber, spa)
 * @returns {Promise} { salons[], pagination }
 */
export const searchSalonsByCategory = async (categories) => {
  try {
    const cat = Array.isArray(categories) ? categories : [categories];
    return await searchSalons({ category: cat });
  } catch (error) {
    console.error('[salonsService] Erreur searchSalonsByCategory:', error);
    throw error;
  }
};

/**
 * Filtrer les salons ouverts maintenant
 * @returns {Promise} { salons[], pagination }
 */
export const getOpenSalons = async () => {
  try {
    return await searchSalons({ is_open: true });
  } catch (error) {
    console.error('[salonsService] Erreur getOpenSalons:', error);
    throw error;
  }
};

/**
 * Obtenir les salons triés par note (meilleures notes)
 * @returns {Promise} { salons[], pagination }
 */
export const getTopRatedSalons = async () => {
  try {
    return await searchSalons({ sort: 'rating' });
  } catch (error) {
    console.error('[salonsService] Erreur getTopRatedSalons:', error);
    throw error;
  }
};

/**
 * Obtenir les salons triés par prix (prix bas)
 * @returns {Promise} { salons[], pagination }
 */
export const getCheapestSalons = async () => {
  try {
    return await searchSalons({ sort: 'price' });
  } catch (error) {
    console.error('[salonsService] Erreur getCheapestSalons:', error);
    throw error;
  }
};

/**
 * Mapper les données API aux données UI (format mockData)
 * @param {Object} apiSalon - Salon depuis l'API
 * @returns {Object} Salon formaté pour l'UI
 */
export const mapApiSalonToUI = (apiSalon) => {
  const DEFAULT_IMAGE = 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=800';
  const hasDistance = apiSalon.distance !== null && apiSalon.distance !== undefined;
  const distanceLabel = hasDistance ? `${apiSalon.distance} km` : (apiSalon.city || '');
  
  // Extraire les coordonnées - gérer les deux cas
  // Cas 1: Coordonnées dans objet imbriqué coordinates
  // Cas 2: Coordonnées directement au niveau racine (latitude, longitude)
  let latitude = null;
  let longitude = null;
  
  // Essayer d'abord le cas direct (latitude/longitude au niveau racine)
  if (apiSalon.latitude !== null && apiSalon.latitude !== undefined) {
    latitude = apiSalon.latitude;
  }
  if (apiSalon.longitude !== null && apiSalon.longitude !== undefined) {
    longitude = apiSalon.longitude;
  }
  
  // Si pas trouvé, essayer le cas imbriqué (coordinates.latitude/longitude)
  if (!latitude && apiSalon.coordinates) {
    latitude = apiSalon.coordinates.latitude;
  }
  if (!longitude && apiSalon.coordinates) {
    longitude = apiSalon.coordinates.longitude;
  }
  
  // Vérifier que les coordonnées ne sont pas (0, 0) - coordonnées invalides
  if (latitude === 0 && longitude === 0) {
    latitude = null;
    longitude = null;
  }
  
  console.log('[mapApiSalonToUI] Extraction coordonnées pour', apiSalon.name, ':', { latitude, longitude });
  
  return {
    id: apiSalon.id,
    name: apiSalon.name || 'Salon',
    salon_url: apiSalon.salon_url || '',
    rating: apiSalon.rating || 0,
    reviews_count: apiSalon.reviews_count || 0,
    distance: distanceLabel,
    price_from: apiSalon.price_from || 0,
    is_open: apiSalon.is_open || false,
    is_favorite: apiSalon.is_favorite || false,
    address: apiSalon.address || '',
    city: apiSalon.city || '',
    // Image avec validation - utiliser l'image par défaut si vide/null
    image: (apiSalon.image && apiSalon.image.trim()) ? apiSalon.image : DEFAULT_IMAGE,
    categories: apiSalon.categories || [],
    // Coordonnées GPS
    latitude,
    longitude,
    // Champs supplémentaires
    description: apiSalon.description,
    phone: apiSalon.phone,
    email: apiSalon.email,
    website: apiSalon.website,
    opening_hours: apiSalon.opening_hours,
    amenities: apiSalon.amenities || [],
    payment_methods: apiSalon.payment_methods || []
  };
};

/**
 * Charger tout (catégories + salons) au montage
 * @param {Object} params - Paramètres de recherche
 * @returns {Promise} { categories, salons }
 */
export const loadInitialData = async (params = {}) => {
  try {
    const [categoriesRes, salonsRes] = await Promise.all([
      getSalonCategories().catch(() => []),
      searchSalons(params).catch(() => ({ salons: [] }))
    ]);
    
    return {
      categories: Array.isArray(categoriesRes) ? categoriesRes : [],
      salons: (salonsRes.salons || []).map(s => mapApiSalonToUI(s)),
    };
  } catch (error) {
    console.error('[salonsService] Erreur loadInitialData:', error);
    throw error;
  }
};
