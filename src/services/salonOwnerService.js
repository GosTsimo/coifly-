import api from './api';

/**
 * Service pour gérer le tableau de bord du propriétaire de salon
 */

/**
 * Récupérer les informations du salon
 * @param {Number} salonId - ID du salon
 * @returns {Promise<Object>} { success, data: { salon } }
 */
export const getSalonInfo = async (salonId) => {
  try {
    console.log('\n📍 [API] GET /salons/{salonId}');
    console.log('   Paramètres:', { salonId });
    
    const response = await api.get(`/salons/${salonId}`);
    
    console.log('   ✅ Réponse brute:', JSON.stringify(response.data, null, 2));
    const salon = response.data?.data?.salon || response.data?.salon;
    console.log('[salonOwnerService] Infos salon récupérées:', {
      salonId,
      salonName: salon?.name,
    });
    return { salon };
  } catch (error) {
    console.error('   ❌ Erreur:', error.response?.data || error.message);
    console.error('[salonOwnerService] Erreur getSalonInfo:', error);
    throw error;
  }
};

/**
 * Récupérer les réservations d'aujourd'hui
 * @param {Number} salonId - ID du salon
 * @param {String} date - Date au format YYYY-MM-DD (optionnel, par défaut aujourd'hui)
 * @returns {Promise<Object>} { success, data: { bookings[], total, date } }
 */
export const getTodayBookings = async (salonId, date = null) => {
  try {
    console.log('\n📅 [API] GET /salons/{salonId}/bookings/today');
    console.log('   Paramètres:', { salonId, date });
    
    const params = date ? { date } : {};
    const response = await api.get(`/salons/${salonId}/bookings/today`, { params });
    
    console.log('   ✅ Réponse brute:', JSON.stringify(response.data, null, 2));
    const bookings = response.data?.data?.bookings || response.data?.bookings || [];
    const total = response.data?.data?.total || response.data?.total || bookings.length;
    console.log('[salonOwnerService] Réservations du jour récupérées:', {
      salonId,
      total,
      count: bookings?.length,
    });
    return { bookings, total };
  } catch (error) {
    console.error('   ❌ Erreur:', error.response?.data || error.message);
    console.error('[salonOwnerService] Erreur getTodayBookings:', error);
    throw error;
  }
};

/**
 * Récupérer les réservations en attente
 * @param {Number} salonId - ID du salon
 * @returns {Promise<Object>} { success, data: { bookings[], total } }
 */
export const getPendingBookings = async (salonId) => {
  try {
    console.log('\n⏳ [API] GET /salons/{salonId}/bookings/pending');
    console.log('   Paramètres:', { salonId });
    
    const response = await api.get(`/salons/${salonId}/bookings/pending`);
    
    console.log('   ✅ Réponse brute:', JSON.stringify(response.data, null, 2));
    const bookings = response.data?.data?.bookings || response.data?.bookings || [];
    const total = response.data?.data?.total || response.data?.total || bookings.length;
    console.log('[salonOwnerService] Réservations en attente récupérées:', {
      salonId,
      pendingCount: total,
    });
    return { bookings, total };
  } catch (error) {
    console.error('   ❌ Erreur:', error.response?.data || error.message);
    console.error('[salonOwnerService] Erreur getPendingBookings:', error);
    throw error;
  }
};

/**
 * Récupérer les statistiques du salon
 * @param {Number} salonId - ID du salon
 * @param {String} date - Date au format YYYY-MM-DD (optionnel)
 * @returns {Promise<Object>} { success, data: { stats } }
 */
export const getSalonStats = async (salonId, date = null) => {
  try {
    console.log('\n📊 [API] GET /salons/{salonId}/stats');
    console.log('   Paramètres:', { salonId, date });
    
    const params = date ? { date } : {};
    const response = await api.get(`/salons/${salonId}/stats`, { params });
    
    console.log('   ✅ Réponse brute:', JSON.stringify(response.data, null, 2));
    const stats = response.data?.data?.stats || response.data?.stats;
    console.log('[salonOwnerService] Statistiques récupérées:', {
      salonId,
      totalBookings: stats?.total_bookings_today,
      totalRevenue: stats?.total_revenue,
    });
    return { stats };
  } catch (error) {
    console.error('   ❌ Erreur:', error.response?.data || error.message);
    console.error('[salonOwnerService] Erreur getSalonStats:', error);
    throw error;
  }
};

/**
 * Récupérer les notifications récentes du salon
 * @param {Number} salonId - ID du salon
 * @param {Object} params - Paramètres optionnels { limit, offset, is_read }
 * @returns {Promise<Object>} { success, data: { notifications[], total_unread } }
 */
export const getSalonNotifications = async (salonId, params = {}) => {
  try {
    console.log('\n🔔 [API] GET /salons/{salonId}/notifications');
    console.log('   Paramètres:', { salonId, ...params });
    
    const response = await api.get(`/salons/${salonId}/notifications`, { params });
    
    console.log('   ✅ Réponse brute:', JSON.stringify(response.data, null, 2));
    const notifications = response.data?.data?.notifications || response.data?.notifications || [];
    const totalUnread = response.data?.data?.total_unread || response.data?.total_unread || 0;
    console.log('[salonOwnerService] Notifications récupérées:', {
      salonId,
      count: notifications.length,
      totalUnread,
    });
    return { notifications, totalUnread };
  } catch (error) {
    console.error('   ❌ Erreur:', error.response?.data || error.message);
    console.error('[salonOwnerService] Erreur getSalonNotifications:', error);
    throw error;
  }
};

/**
 * Confirmer une réservation
 * @param {Number} bookingId - ID de la réservation
 * @param {String} notes - Notes optionnelles pour le client
 * @returns {Promise<Object>} { success, data: { booking }, message }
 */
export const confirmBooking = async (bookingId, notes = null) => {
  try {
    console.log('\n✅ [API] POST /bookings/{bookingId}/confirm');
    console.log('   Paramètres:', { bookingId, notes });
    
    const payload = notes ? { notes } : {};
    const response = await api.post(`/bookings/${bookingId}/confirm`, payload);
    
    console.log('   ✅ Réponse brute:', JSON.stringify(response.data, null, 2));
    console.log('[salonOwnerService] Réservation confirmée:', {
      bookingId,
      status: response.data.data?.booking?.status,
    });
    return response.data;
  } catch (error) {
    console.error('   ❌ Erreur:', error.response?.data || error.message);
    console.error('[salonOwnerService] Erreur confirmBooking:', error);
    throw error;
  }
};

/**
 * Annuler une réservation
 * @param {Number} bookingId - ID de la réservation
 * @param {String} reason - Raison de l'annulation (optionnel)
 * @returns {Promise<Object>} { success, data: { booking }, message }
 */
export const cancelBooking = async (bookingId, reason = null) => {
  try {
    console.log('\n❌ [API] POST /bookings/{bookingId}/cancel');
    console.log('   Paramètres:', { bookingId, reason });
    
    const payload = reason ? { reason } : {};
    const response = await api.post(`/bookings/${bookingId}/cancel`, payload);
    
    console.log('   ✅ Réponse brute:', JSON.stringify(response.data, null, 2));
    console.log('[salonOwnerService] Réservation annulée:', {
      bookingId,
      status: response.data.data?.booking?.status,
    });
    return response.data;
  } catch (error) {
    console.error('   ❌ Erreur:', error.response?.data || error.message);
    console.error('[salonOwnerService] Erreur cancelBooking:', error);
    throw error;
  }
};

/**
 * Marquer une notification comme lue
 * @param {String} notificationId - ID de la notification
 * @returns {Promise<Object>} { success, data: { notification } }
 */
export const markNotificationAsRead = async (notificationId) => {
  try {
    console.log('\n👁️ [API] POST /notifications/{notificationId}/read');
    console.log('   Paramètres:', { notificationId });
    
    const response = await api.post(`/notifications/${notificationId}/read`);
    
    console.log('   ✅ Réponse brute:', JSON.stringify(response.data, null, 2));
    console.log('[salonOwnerService] Notification marquée comme lue:', notificationId);
    return response.data;
  } catch (error) {
    console.error('   ❌ Erreur:', error.response?.data || error.message);
    console.error('[salonOwnerService] Erreur markNotificationAsRead:', error);
    throw error;
  }
};

/**
 * Récupérer le prochain rendez-vous (nextKey = id du booking le plus proche)
 * @param {Number} salonId - ID du salon
 * @returns {Promise<Object>} Le booking à venir
 */
export const getNextBooking = async (salonId) => {
  try {
    console.log('\n⏭️ [API] GET /salons/{salonId}/bookings/next');
    console.log('   Paramètres:', { salonId });
    
    const response = await api.get(`/salons/${salonId}/bookings/next`);
    
    console.log('   ✅ Réponse brute:', JSON.stringify(response.data, null, 2));
    console.log('[salonOwnerService] Prochain RDV récupéré:', {
      bookingId: response.data.data?.booking?.id,
      time: response.data.data?.booking?.time,
    });
    return response.data.data?.booking || null;
  } catch (error) {
    console.error('   ❌ Erreur:', error.response?.data || error.message);
    console.error('[salonOwnerService] Erreur getNextBooking:', error);
    return null; // Retourner null si pas de prochain booking
  }
};

/**
 * Récupérer toutes les données du dashboard en parallèle
 * @param {Number} salonId - ID du salon
 * @returns {Promise<Object>} { salonInfo, bookings, stats, notifications, nextBooking }
 */
export const getDashboardData = async (salonId) => {
  try {
    console.log('\n\n╔════════════════════════════════════════════════════════════════╗');
    console.log('║  🏢 CHARGEMENT COMPLET DU DASHBOARD SALON OWNER                 ║');
    console.log('╚════════════════════════════════════════════════════════════════╝');
    console.log('Salon ID:', salonId);
    console.log('Timestamp:', new Date().toISOString());
    console.log('');
    
    console.log('[salonOwnerService] Chargement du dashboard complet:', salonId);
    
    const [salonRes, bookingsRes, statsRes, notifsRes, nextRes] = await Promise.all([
      getSalonInfo(salonId),
      getTodayBookings(salonId),
      getSalonStats(salonId),
      getSalonNotifications(salonId, { limit: 5 }),
      getNextBooking(salonId),
    ]);

    // Destructurer correctement selon les retours des services
    console.log('\n🔍 [getDashboardData] Déstructuration des réponses des services:');
    console.log('   salonRes:', Object.keys(salonRes || {}));
    console.log('   bookingsRes:', Object.keys(bookingsRes || {}));
    console.log('   statsRes:', Object.keys(statsRes || {}));
    console.log('   notifsRes:', Object.keys(notifsRes || {}));

    // Extraire les données depuis les retours de service (déjà déstructurés)
    const salonInfo = salonRes?.salon || null;
    const bookings = bookingsRes?.bookings || [];
    const stats = statsRes?.stats || null;
    const notifications = notifsRes?.notifications || [];
    const totalUnread = notifsRes?.totalUnread || 0;

    const data = {
      salonInfo,
      bookings,
      stats,
      notifications,
      totalUnread,
      nextBooking: nextRes,
    };

    console.log('\n✅ [getDashboardData] Données extraites:');
    console.log('   salonInfo:', salonInfo ? { id: salonInfo.id, name: salonInfo.name } : null);
    console.log('   bookings length:', bookings.length);
    console.log('   stats:', stats);
    console.log('   notifications length:', notifications.length);
    console.log('   nextBooking:', nextRes);

    console.log('\n╔════════════════════════════════════════════════════════════════╗');
    console.log('║  ✅ DASHBOARD CHARGÉ AVEC SUCCÈS                               ║');
    console.log('╚════════════════════════════════════════════════════════════════╝');
    console.log({
      salonName: data.salonInfo?.name,
      bookingsCount: data.bookings.length,
      hasStats: !!data.stats,
      notificationsCount: data.notifications.length,
      hasNextBooking: !!data.nextBooking,
    });
    console.log('');

    return data;
  } catch (error) {
    console.error('\n╔════════════════════════════════════════════════════════════════╗');
    console.error('║  ❌ ERREUR LORS DU CHARGEMENT DU DASHBOARD                      ║');
    console.error('╚════════════════════════════════════════════════════════════════╝');
    console.error('[salonOwnerService] Erreur getDashboardData:', error);
    throw error;
  }
};
