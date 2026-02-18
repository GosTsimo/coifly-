import { useState, useCallback, useEffect } from 'react';
import {
  getSalonInfo,
  getTodayBookings,
  getPendingBookings,
  getSalonStats,
  getSalonNotifications,
  confirmBooking,
  cancelBooking,
  getNextBooking,
  getDashboardData,
  markNotificationAsRead,
} from '../services/salonOwnerService';

// ── Helper: Transform API notification to display format ────────
const transformNotification = (apiNotif) => {
  // Map notification type to icon
  const iconMap = {
    new_booking: 'calendar',
    booking_cancelled: 'alert-circle',
    booking_confirmed: 'check-circle',
    review_received: 'star',
    payment_received: 'credit-card',
    payment_failed: 'x-circle',
    system_alert: 'bell',
    client_message: 'message-circle',
    default: 'info',
  };

  // Format time relative to now
  const formatRelativeTime = (dateString) => {
    if (!dateString) return 'À l\'instant';
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffMs = now - date;
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMs / 3600000);
      const diffDays = Math.floor(diffMs / 86400000);

      if (diffMins < 1) return 'À l\'instant';
      if (diffMins < 60) return `Il y a ${diffMins} min`;
      if (diffHours < 24) return `Il y a ${diffHours}h`;
      if (diffDays < 7) return `Il y a ${diffDays}j`;
      
      // Fallback to date format
      return date.toLocaleDateString('fr-FR', { month: 'short', day: 'numeric' });
    } catch (e) {
      return 'Récemment';
    }
  };

  return {
    id: apiNotif.id,
    text: apiNotif.title || apiNotif.message || 'Nouvelle notification',
    message: apiNotif.message || '',
    icon: iconMap[apiNotif.type] || iconMap.default,
    time: formatRelativeTime(apiNotif.created_at),
    type: apiNotif.type,
    isRead: apiNotif.is_read,
    createdAt: apiNotif.created_at,
  };
};

/**
 * Hook personnalisé pour gérer les données du tableau de bord Salon Owner
 * @param {Number} salonId - ID du salon
 * @returns {Object} { salonInfo, bookings, stats, notifications, nextBooking, loading, error, methods }
 */
export const useSalonOwnerData = (salonId) => {
  const [salonInfo, setSalonInfo] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [stats, setStats] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [nextBooking, setNextBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  /**
   * Charger les données complètes du dashboard
   */
  const loadDashboardData = useCallback(async () => {
    if (!salonId) {
      console.warn('[useSalonOwnerData] salonId non fourni');
      setLoading(false);
      return;
    }

    try {
      console.log('\n🎯 [useSalonOwnerData] Début loadDashboardData pour salonId:', salonId);
      setLoading(true);
      setError(null);

      const data = await getDashboardData(salonId);

      console.log('\n📦 [useSalonOwnerData] Données reçues et structurées:');
      console.log('   salonInfo type:', typeof data.salonInfo, 'has name:', !!data.salonInfo?.name);
      console.log('   bookings count:', data.bookings?.length || 0);
      console.log('   stats type:', typeof data.stats, 'has total_bookings_today:', typeof data.stats?.total_bookings_today);
      console.log('   notifications count:', data.notifications?.length || 0);
      console.log('   nextBooking type:', typeof data.nextBooking);

      setSalonInfo(data.salonInfo || null);
      setBookings(Array.isArray(data.bookings) ? data.bookings : []);
      setStats(data.stats || null);
      
      // Transform notifications to display format
      const transformedNotifs = Array.isArray(data.notifications) 
        ? data.notifications.map(transformNotification)
        : [];
      setNotifications(transformedNotifs);
      
      setNextBooking(data.nextBooking || null);

      console.log('✅ [useSalonOwnerData] État du hook mis à jour avec succès');
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || 'Erreur lors du chargement';
      setError(errorMessage);
      console.error('❌ [useSalonOwnerData] Erreur:', errorMessage);
      console.error('   Détails complets:', err);
    } finally {
      setLoading(false);
    }
  }, [salonId]);

  /**
   * Charger uniquement les réservations d'aujourd'hui
   */
  const refreshBookings = useCallback(async () => {
    if (!salonId) return;

    try {
      const response = await getTodayBookings(salonId);
      setBookings(Array.isArray(response?.bookings) ? response.bookings : []);
      console.log('[useSalonOwnerData] Réservations rafraîchies');
    } catch (err) {
      console.error('[useSalonOwnerData] Erreur refresh bookings:', err);
      setError(err.message);
    }
  }, [salonId]);

  /**
   * Rafraîchir les statistiques
   */
  const refreshStats = useCallback(async () => {
    if (!salonId) return;

    try {
      const response = await getSalonStats(salonId);
      setStats(response?.stats || null);
      console.log('[useSalonOwnerData] Statistiques rafraîchies');
    } catch (err) {
      console.error('[useSalonOwnerData] Erreur refresh stats:', err);
    }
  }, [salonId]);

  /**
   * Charger les notifications
   */
  const refreshNotifications = useCallback(async () => {
    if (!salonId) return;

    try {
      const response = await getSalonNotifications(salonId, { limit: 5 });
      // Transform notifications to display format
      const transformedNotifs = Array.isArray(response?.notifications)
        ? response.notifications.map(transformNotification)
        : [];
      setNotifications(transformedNotifs);
      console.log('[useSalonOwnerData] Notifications rafraîchies');
    } catch (err) {
      console.error('[useSalonOwnerData] Erreur refresh notifications:', err);
    }
  }, [salonId]);

  /**
   * Confirmer une réservation
   * @param {Number} bookingId - ID de la réservation
   * @param {String} notes - Notes optionnelles
   * @returns {Promise<Boolean>} true si succès
   */
  const handleConfirmBooking = useCallback(
    async (bookingId, notes = null) => {
      try {
        console.log('\n🔄 [useSalonOwnerData] Confirmation réservation #' + bookingId);
        
        await confirmBooking(bookingId, notes);

        // Mettre à jour localement
        setBookings((prev) => {
          const updated = prev.map((b) =>
            b.id === bookingId ? { ...b, status: 'confirmed' } : b
          );
          console.log('   ✅ État des bookings mis à jour');
          return updated;
        });

        // Mettre à jour les stats
        if (stats) {
          setStats((prev) => {
            const updated = {
              ...prev,
              confirmed_bookings: (prev.confirmed_bookings || 0) + 1,
              pending_bookings: Math.max(0, (prev.pending_bookings || 1) - 1),
            };
            console.log('   ✅ Stats mises à jour:', updated);
            return updated;
          });
        }

        console.log('✅ [useSalonOwnerData] Réservation confirmée avec succès:', bookingId);
        return true;
      } catch (err) {
        const errorMessage = err.response?.data?.message || err.message;
        setError(errorMessage);
        console.error('❌ [useSalonOwnerData] Erreur confirmBooking:', errorMessage);
        return false;
      }
    },
    [stats]
  );

  /**
   * Annuler une réservation
   * @param {Number} bookingId - ID de la réservation
   * @param {String} reason - Raison de l'annulation
   * @returns {Promise<Boolean>} true si succès
   */
  const handleCancelBooking = useCallback(
    async (bookingId, reason = null) => {
      try {
        console.log('\n🔄 [useSalonOwnerData] Annulation réservation #' + bookingId);
        
        await cancelBooking(bookingId, reason);

        // Mettre à jour localement
        setBookings((prev) => {
          const updated = prev.filter((b) => b.id !== bookingId);
          console.log('   ✅ Réservation supprimée de la liste. Restantes:', updated.length);
          return updated;
        });

        // Mettre à jour les stats
        if (stats) {
          setStats((prev) => {
            const updated = {
              ...prev,
              total_bookings_today: Math.max(0, (prev.total_bookings_today || 1) - 1),
              cancelled_bookings: (prev.cancelled_bookings || 0) + 1,
            };
            console.log('   ✅ Stats mises à jour:', updated);
            return updated;
          });
        }

        console.log('✅ [useSalonOwnerData] Réservation annulée avec succès:', bookingId);
        return true;
      } catch (err) {
        const errorMessage = err.response?.data?.message || err.message;
        setError(errorMessage);
        console.error('❌ [useSalonOwnerData] Erreur cancelBooking:', errorMessage);
        return false;
      }
    },
    [stats]
  );

  /**
   * Marquer une notification comme lue
   * @param {String} notificationId - ID de la notification
   * @returns {Promise<Boolean>} true si succès
   */
  const handleMarkNotificationRead = useCallback(async (notificationId) => {
    try {
      await markNotificationAsRead(notificationId);

      // Mettre à jour localement
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === notificationId ? { ...n, is_read: true } : n
        )
      );

      console.log('[useSalonOwnerData] Notification marquée comme lue:', notificationId);
      return true;
    } catch (err) {
      console.error('[useSalonOwnerData] Erreur markNotificationAsRead:', err);
      return false;
    }
  }, []);

  /**
   * Charger le prochain RDV
   */
  const refreshNextBooking = useCallback(async () => {
    if (!salonId) return;

    try {
      const booking = await getNextBooking(salonId);
      setNextBooking(booking);
      console.log('[useSalonOwnerData] Prochain RDV rafraîchi');
    } catch (err) {
      console.error('[useSalonOwnerData] Erreur refresh next booking:', err);
    }
  }, [salonId]);

  /**
   * Rafraîchir toutes les données
   */
  const refreshAll = useCallback(async () => {
    await loadDashboardData();
  }, [loadDashboardData]);

  /**
   * Charger les données au montage
   */
  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  /**
   * Calculer les données dérivées utiles
   */
  const pendingBookingsCount = bookings.filter((b) => b.status === 'pending').length;
  const confirmedBookingsCount = bookings.filter((b) => b.status === 'confirmed').length;
  const totalRevenue = stats?.total_revenue || 0;
  const averageRating = stats?.average_rating || 0;

  return {
    // State
    salonInfo,
    bookings,
    stats,
    notifications,
    nextBooking,
    loading,
    error,

    // Données calculées
    pendingBookingsCount,
    confirmedBookingsCount,
    totalRevenue,
    averageRating,

    // Méthodes
    loadDashboardData,
    refreshBookings,
    refreshStats,
    refreshNotifications,
    refreshNextBooking,
    refreshAll,
    handleConfirmBooking,
    handleCancelBooking,
    handleMarkNotificationRead,
  };
};
