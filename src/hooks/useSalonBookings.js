import { useState, useCallback, useEffect } from 'react';
import * as salonBookingsService from '../services/salonBookingsService';

// ═══════════════════════════════════════════════════════════════
// ── CUSTOM HOOK: useSalonBookings ──────────────────────────
// ═══════════════════════════════════════════════════════════════

/**
 * Custom hook for managing salon bookings data
 * @param {number} salonId - Salon ID
 * @returns {Object} Bookings state and methods
 */
export const useSalonBookings = (salonId) => {
  // ── State ────────────────────────────────────────────────
  const [bookings, setBookings] = useState([]);
  const [bookingsToday, setBookingsToday] = useState([]);
  const [bookingsTomorrow, setBookingsTomorrow] = useState([]);
  const [bookingsWeek, setBookingsWeek] = useState([]);
  const [pendingBookings, setPendingBookings] = useState([]);

  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    confirmed: 0,
    cancelled: 0,
  });

  const [unreadCount, setUnreadCount] = useState(0);
  const [hasNewBookings, setHasNewBookings] = useState(false);

  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // ── Mount: Load initial data ──────────────────────────────
  useEffect(() => {
    if (!salonId) {
      console.warn('⚠️ [useSalonBookings] salonId manquant');
      return;
    }

    console.log('\n╔════════════════════════════════════════════════════════════════╗');
    console.log('║  📱 HOOK: useSalonBookings MOUNTED                              ║');
    console.log('╚════════════════════════════════════════════════════════════════╝');
    console.log('Salon ID:', salonId);

    loadBookingsByFilter('today');
    getUnreadCount();
  }, [salonId]);

  // ── Load Bookings by Filter ──────────────────────────────
  const loadBookingsByFilter = useCallback(
    async (filter = 'today') => {
      if (!salonId) {
        console.warn('⚠️ [useSalonBookings] salonId manquant pour loadBookingsByFilter');
        setError('salonId manquant');
        return;
      }

      try {
        setLoading(true);
        setError(null);

        console.log(`\n⏳ [useSalonBookings] Chargement ${filter}...`);

        const { bookings: data, total, pending, confirmed } = 
          await salonBookingsService.getSalonBookingsByFilter(salonId, filter);

        console.log(`✅ [useSalonBookings] ${filter} chargé: ${data.length} RDV`);

        setBookings(data);

        // Store by filter type for quick access
        if (filter === 'today') {
          setBookingsToday(data);
        } else if (filter === 'tomorrow') {
          setBookingsTomorrow(data);
        } else if (filter === 'week') {
          setBookingsWeek(data);
        } else if (filter === 'pending') {
          setPendingBookings(data);
        }

        // Update stats
        setStats({
          total: total || data.length,
          pending: pending || data.filter(b => b.status === 'pending').length,
          confirmed: confirmed || data.filter(b => b.status === 'confirmed').length,
          cancelled: data.filter(b => b.status === 'cancelled').length,
        });

        setError(null);
      } catch (err) {
        console.error('❌ [useSalonBookings] Error loadBookingsByFilter:', err.message);
        setError(err.message);
        setBookings([]);
      } finally {
        setLoading(false);
      }
    },
    [salonId]
  );

  // ── Load Bookings by Date ────────────────────────────────
  const loadBookingsByDate = useCallback(
    async (date) => {
      if (!salonId) {
        console.warn('⚠️ [useSalonBookings] salonId manquant pour loadBookingsByDate');
        setError('salonId manquant');
        return;
      }

      try {
        setLoading(true);
        setError(null);

        console.log(`\n⏳ [useSalonBookings] Chargement RDV pour ${date}...`);

        const { bookings: data, total, pending, confirmed } =
          await salonBookingsService.getSalonBookingsByDate(salonId, date);

        console.log(`✅ [useSalonBookings] RDV ${date} chargé: ${data.length} RDV`);

        setBookings(data);

        // Update stats
        setStats({
          total: total || data.length,
          pending: pending || data.filter(b => b.status === 'pending').length,
          confirmed: confirmed || data.filter(b => b.status === 'confirmed').length,
          cancelled: data.filter(b => b.status === 'cancelled').length,
        });

        setError(null);
      } catch (err) {
        console.error('❌ [useSalonBookings] Error loadBookingsByDate:', err.message);
        setError(err.message);
        setBookings([]);
      } finally {
        setLoading(false);
      }
    },
    [salonId]
  );

  // ── Refresh Bookings ─────────────────────────────────────
  const refreshBookings = useCallback(async () => {
    if (!salonId) {
      console.warn('⚠️ [useSalonBookings] salonId manquant pour refreshBookings');
      return;
    }

    try {
      setRefreshing(true);
      console.log('\n🔄 [useSalonBookings] Refresh en cours...');

      const { bookings: data, total, pending, confirmed } =
        await salonBookingsService.getSalonBookingsByFilter(salonId, 'all');

      console.log(`✅ [useSalonBookings] Refresh terminé: ${data.length} RDV`);

      setBookings(data);
      setBookingsToday(data);

      // Update stats
      setStats({
        total: total || data.length,
        pending: pending || data.filter(b => b.status === 'pending').length,
        confirmed: confirmed || data.filter(b => b.status === 'confirmed').length,
        cancelled: data.filter(b => b.status === 'cancelled').length,
      });

      await getUnreadCount();
      setError(null);
    } catch (err) {
      console.error('❌ [useSalonBookings] Error refreshBookings:', err.message);
      setError(err.message);
    } finally {
      setRefreshing(false);
    }
  }, [salonId]);

  // ── Confirm Booking ──────────────────────────────────────
  const confirmBooking = useCallback(
    async (bookingId) => {
      if (!salonId) {
        console.warn('⚠️ [useSalonBookings] salonId manquant pour confirmBooking');
        return;
      }

      try {
        console.log(`\n⏳ [useSalonBookings] Confirmation RDV #${bookingId}...`);

        const { booking } = await salonBookingsService.confirmSalonBooking(
          salonId,
          bookingId
        );

        console.log(`✅ [useSalonBookings] RDV #${bookingId} confirmé`);

        // Update bookings list
        setBookings((prev) =>
          prev.map((b) =>
            b.id === bookingId
              ? { ...b, status: 'confirmed', confirmedAt: new Date().toISOString() }
              : b
          )
        );

        // Update stats
        setStats((prev) => ({
          ...prev,
          pending: Math.max(0, prev.pending - 1),
          confirmed: prev.confirmed + 1,
        }));

        setError(null);
      } catch (err) {
        console.error('❌ [useSalonBookings] Error confirmBooking:', err.message);
        setError(err.message);
      }
    },
    [salonId]
  );

  // ── Cancel Booking ───────────────────────────────────────
  const cancelBooking = useCallback(
    async (bookingId, reason = 'Client cancelled') => {
      if (!salonId) {
        console.warn('⚠️ [useSalonBookings] salonId manquant pour cancelBooking');
        return;
      }

      try {
        console.log(`\n⏳ [useSalonBookings] Annulation RDV #${bookingId}...`);

        const { booking } = await salonBookingsService.cancelSalonBooking(
          salonId,
          bookingId,
          reason
        );

        console.log(`✅ [useSalonBookings] RDV #${bookingId} annulé`);

        // Update bookings list
        setBookings((prev) =>
          prev.map((b) =>
            b.id === bookingId
              ? { ...b, status: 'cancelled', cancelledAt: new Date().toISOString() }
              : b
          )
        );

        // Update stats
        setStats((prev) => ({
          ...prev,
          total: Math.max(0, prev.total - 1),
          pending: Math.max(0, prev.pending - 1),
          cancelled: prev.cancelled + 1,
        }));

        setError(null);
      } catch (err) {
        console.error('❌ [useSalonBookings] Error cancelBooking:', err.message);
        setError(err.message);
      }
    },
    [salonId]
  );

  // ── Get Unread Count ─────────────────────────────────────
  const getUnreadCount = useCallback(async () => {
    if (!salonId) {
      console.warn('⚠️ [useSalonBookings] salonId manquant pour getUnreadCount');
      return;
    }

    try {
      console.log('\n⏳ [useSalonBookings] Chargement nombre notifications non lues...');

      const { unreadCount, hasNewBookings } =
        await salonBookingsService.getUnreadNotificationsCount(salonId);

      console.log(
        `✅ [useSalonBookings] Notifications: ${unreadCount} non lues, Nouveaux RDV: ${hasNewBookings}`
      );

      setUnreadCount(unreadCount || 0);
      setHasNewBookings(hasNewBookings || false);
    } catch (err) {
      console.error('❌ [useSalonBookings] Error getUnreadCount:', err.message);
      // Non-critical error, don't set main error
      setUnreadCount(0);
      setHasNewBookings(false);
    }
  }, [salonId]);

  // ── Get Booking by ID ────────────────────────────────────
  const getBookingById = useCallback(
    (bookingId) => {
      return bookings.find((b) => b.id === bookingId) || null;
    },
    [bookings]
  );

  // ── Get Filtered Bookings ────────────────────────────────
  const getFilteredBookings = useCallback(
    (status) => {
      return bookings.filter((b) => b.status === status);
    },
    [bookings]
  );

  // ── Return hook state and methods ─────────────────────────
  return {
    // State
    bookings,
    bookingsToday,
    bookingsTomorrow,
    bookingsWeek,
    pendingBookings,
    stats,
    unreadCount,
    hasNewBookings,
    loading,
    refreshing,
    error,

    // Methods
    loadBookingsByFilter,
    loadBookingsByDate,
    refreshBookings,
    confirmBooking,
    cancelBooking,
    getUnreadCount,
    getBookingById,
    getFilteredBookings,
  };
};
