import api from './api';

const DEFAULT_SALON_IMAGE = 'https://images.unsplash.com/photo-1621605815971-fbc98d665033?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D';

/**
 * Service for Salon Detail Screen API calls
 */

/**
 * Get complete salon details including services, barbers, reviews, schedule
 * GET /salons/{salonId}
 */
export const getSalonDetail = async (salonId) => {
  try {
    const response = await api.get(`/salons/${salonId}`);
    console.log('[salonDetailService] API Response:', JSON.stringify(response.data, null, 2));
    
    // Handle different response structures
    const salonData = response.data?.data || response.data;
    
    if (!salonData) {
      throw new Error('Response data is empty or undefined');
    }
    
    return mapApiSalonDetailToUI(salonData);
  } catch (error) {
    console.error('[salonDetailService] Erreur getSalonDetail:', error.message);
    console.error('[salonDetailService] Full error:', error);
    throw error;
  }
};

/**
 * Get salon details by public slug (QR deep-link use case)
 * GET /salon/{slug}?source=qr_web
 */
export const getSalonDetailBySlug = async (slug) => {
  try {
    const response = await api.get(`/salon/${slug}`, {
      params: { source: 'qr_web' },
    });
    const salonData = response.data?.data || response.data;

    if (!salonData) {
      throw new Error('Response data is empty or undefined');
    }

    return mapApiSalonDetailToUI(salonData);
  } catch (error) {
    console.error('[salonDetailService] Erreur getSalonDetailBySlug:', error.message);
    throw error;
  }
};

/**
 * Toggle salon favorite status
 * POST /salons/{salonId}/toggle-favorite
 */
export const toggleSalonFavorite = async (salonId) => {
  try {
    const response = await api.post(`/salons/${salonId}/toggle-favorite`);
    return response.data?.data || response.data;
  } catch (error) {
    console.error('[salonDetailService] Erreur toggleSalonFavorite:', error.message);
    throw error;
  }
};

/**
 * Add salon to favorites
 * POST /salons/{salonId}/toggle-favorite
 */
export const addToFavorites = async (salonId) => {
  try {
    const response = await api.post(`/salons/${salonId}/toggle-favorite`, {
      action: 'add',
    });
    return response.data?.data || response.data;
  } catch (error) {
    console.error('[salonDetailService] Erreur addToFavorites:', error.message);
    throw error;
  }
};

/**
 * Remove salon from favorites
 * POST /salons/{salonId}/toggle-favorite
 */
export const removeFromFavorites = async (salonId) => {
  try {
    const response = await api.post(`/salons/${salonId}/toggle-favorite`, {
      action: 'remove',
    });
    return response.data?.data || response.data;
  } catch (error) {
    console.error('[salonDetailService] Erreur removeFromFavorites:', error.message);
    throw error;
  }
};

/**
 * Get salon services
 * GET /salons/{salonId}/services
 */
export const getSalonServices = async (salonId) => {
  try {
    const response = await api.get(`/salons/${salonId}/services`);
    return response.data.data.services || [];
  } catch (error) {
    console.error('[salonDetailService] Erreur getSalonServices:', error.message);
    throw error;
  }
};

/**
 * Get salon barbers/staff
 * GET /salons/{salonId}/barbers
 */
export const getSalonBarbers = async (salonId) => {
  try {
    const response = await api.get(`/salons/${salonId}/barbers`);
    return response.data.data.barbers || [];
  } catch (error) {
    console.error('[salonDetailService] Erreur getSalonBarbers:', error.message);
    throw error;
  }
};

/**
 * Get salon reviews
 * GET /salons/{salonId}/reviews
 */
export const getSalonReviews = async (salonId) => {
  try {
    const response = await api.get(`/salons/${salonId}/reviews`);
    return response.data.data.reviews || [];
  } catch (error) {
    console.error('[salonDetailService] Erreur getSalonReviews:', error.message);
    throw error;
  }
};

/**
 * Submit review for salon
 * POST /salons/{salonId}/reviews
 */
export const submitSalonReview = async (salonId, reviewData) => {
  try {
    // reviewData: { rating, comment }
    const response = await api.post(`/salons/${salonId}/reviews`, reviewData);
    return response.data.data;
  } catch (error) {
    console.error('[salonDetailService] Erreur submitSalonReview:', error.message);
    throw error;
  }
};

/**
 * Book a service at salon
 * POST /bookings
 */
export const bookService = async (bookingData) => {
  try {
    // bookingData: { salon_id, service_id, barber_id, booking_date, booking_time, notes }
    const response = await api.post('/bookings', bookingData);
    return response.data.data;
  } catch (error) {
    console.error('[salonDetailService] Erreur bookService:', error.message);
    throw error;
  }
};

/**
 * Get available time slots for booking
 * GET /salons/{salonId}/availability?date=YYYY-MM-DD
 */
export const getSalonAvailability = async (salonId, date) => {
  try {
    const response = await api.get(`/salons/${salonId}/availability`, {
      params: { date },
    });
    return response.data.data.availability || [];
  } catch (error) {
    console.error('[salonDetailService] Erreur getSalonAvailability:', error.message);
    throw error;
  }
};

/**
 * Map API salon detail response to UI format
 */
const mapApiSalonDetailToUI = (apiData) => {
  // Handle case where apiData might be the root response
  if (!apiData) {
    console.error('[mapApiSalonDetailToUI] apiData is null/undefined');
    throw new Error('Invalid salon data: apiData is null/undefined');
  }

  // If apiData has a 'salon' property, use it; otherwise treat apiData as the salon object
  const salonObj = apiData.salon || apiData;
  const services = apiData.services || [];
  const barbers = apiData.barbers || [];
  const reviews = apiData.reviews || [];
  const gallery = apiData.gallery || [];

  console.log('[mapApiSalonDetailToUI] Salon object:', salonObj);
  console.log('[mapApiSalonDetailToUI] Extracted data:', {
    servicesCount: services.length,
    barbersCount: barbers.length,
    reviewsCount: reviews.length,
    galleryCount: gallery.length,
  });

  const salon = {
    id: salonObj.id,
    slug: salonObj.slug || salonObj.unique_slug || '',
    salon_url: salonObj.salon_url || '',
    name: salonObj.name || '',
    description: salonObj.description || '',
    rating: salonObj.rating || 0,
    reviews_count: salonObj.reviews_count || 0,
    distance: salonObj.distance !== null && salonObj.distance !== undefined ? `${salonObj.distance} km` : '',
    address: salonObj.address || '',
    city: salonObj.city || '',
    address_url: salonObj.address_url || '',
    phone: salonObj.phone || '',
    email: salonObj.email || '',
    website: salonObj.website || '',
    is_open: salonObj.is_open || false,
    open_today: salonObj.open_today || '',
    is_favorite: salonObj.is_favorite || false,
    latitude: salonObj.latitude,
    longitude: salonObj.longitude,

    // Images
    images: (salonObj.images || [])
      .filter(img => img && img.trim())
      .map(img => img)
      .concat([DEFAULT_SALON_IMAGE]) // Fallback
      .slice(0, 5), // Limit to 5 images

    // Gallery - Nouvelle structure: array d'objets { id, url, is_cover, sort_order }
    gallery: (gallery || [])
      .filter(photo => photo && photo.url && photo.url.trim())
      .map(photo => ({
        id: photo.id,
        url: photo.url,
        is_cover: photo.is_cover || false,
        sort_order: photo.sort_order || 0,
      }))
      .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
      .slice(0, 6),

    // Amenities
    amenities: (salonObj.amenities || []).map(amenity => ({
      id: amenity.id,
      name: amenity.name || '',
      icon: amenity.icon || 'info',
    })),

    // Schedule
    schedule: formatSchedule(salonObj.schedule || []),

    // Services
    services: services.map(service => ({
      id: service.id,
      name: service.name || '',
      description: service.description || '',
      price: service.price || 0,
      duration: service.duration || 0,
      icon: service.icon || 'content-cut',
      category: service.category || '',
    })),

    // Barbers
    barbers: barbers.map(barber => ({
      id: barber.id,
      name: barber.name || '',
      specialty: barber.specialty || '',
      rating: barber.rating || 0,
      reviews_count: barber.reviews_count || 0,
      photo: (barber.photo && barber.photo.trim()) ? barber.photo : 'https://images.unsplash.com/photo-1640952131659-49a06dd90ad2?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D',
      experience: barber.experience || '',
      is_available: barber.is_available !== false,
    })),

    // Reviews
    reviews: reviews.map(review => ({
      id: review.id,
      user: review.user?.name || 'Anonyme',
      user_id: review.user?.id,
      user_photo: review.user?.photo || 'https://images.unsplash.com/photo-1640952131659-49a06dd90ad2?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D',
      rating: review.rating || 0,
      comment: review.comment || '',
      date: formatDate(review.date),
      helpful_count: review.helpful_count || 0,
    })),
  };

  return salon;
};

/**
 * Format schedule array for display
 */
const formatSchedule = (scheduleArray) => {
  console.log('[formatSchedule] Input schedule array:', JSON.stringify(scheduleArray, null, 2));
  
  const daysOrder = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];

  const formatted = scheduleArray
    .map(item => ({
      day: item.day || '',
      hours: item.is_closed
        ? 'Fermé'
        : `${formatTime(item.hours_start)} - ${formatTime(item.hours_end)}`,
      is_closed: item.is_closed || false,
    }))
    .sort((a, b) => daysOrder.indexOf(a.day) - daysOrder.indexOf(b.day));

  console.log('[formatSchedule] Formatted schedule:', JSON.stringify(formatted, null, 2));
  return formatted;
};

/**
 * Format time from HH:MM format
 */
const formatTime = (time) => {
  if (!time) return '-';
  const [hours] = time.split(':');
  return `${hours}h`;
};

/**
 * Format date for display
 */
const formatDate = (dateString) => {
  if (!dateString) return '';
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return dateString;
  }
};

export default {
  getSalonDetail,
  getSalonDetailBySlug,
  toggleSalonFavorite,
  addToFavorites,
  removeFromFavorites,
  getSalonServices,
  getSalonBarbers,
  getSalonReviews,
  submitSalonReview,
  bookService,
  getSalonAvailability,
};
