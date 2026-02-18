import axios from 'axios';
import api from './api';

// ═══════════════════════════════════════════════════════════════
// ── SALON BOOKINGS SERVICE ──────────────────────────────────
// ═══════════════════════════════════════════════════════════════

// ── Get Bookings by Filter ────────────────────────────────────
/**
 * Fetch bookings filtered by type (today, tomorrow, week, pending)
 * @param {number} salonId - Salon ID
 * @param {string} filter - Filter type: 'today', 'tomorrow', 'week', 'pending', 'all'
 * @returns {Promise<{bookings, total, pending, confirmed}>}
 */
export const getSalonBookingsByFilter = async (salonId, filter = 'today') => {
  try {
    console.log('\n✨ [SalonBookingsService] GET bookings by filter');
    console.log(`   Salon: ${salonId}, Filter: ${filter}`);

    const response = await api.get(`/salons/${salonId}/bookings?filter=${filter}&includeStats=true`);

    console.log('   Status:', response.status);

    // Extract data - support both nested and flat response
    const data = response.data?.data || response.data;
    const bookings = data.bookings || [];
    const total = data.total || bookings.length;
    const pending = data.pending || bookings.filter(b => b.status === 'pending').length;
    const confirmed = data.confirmed || bookings.filter(b => b.status === 'confirmed').length;

    console.log('✅ [SalonBookingsService] Bookings loaded');
    console.log(`   📊 Total: ${total}, Pending: ${pending}, Confirmed: ${confirmed}`);
    console.log(`   📋 Bookings count: ${bookings.length}`);

    return {
      bookings,
      total,
      pending,
      confirmed,
    };
  } catch (error) {
    console.error('❌ [SalonBookingsService] Error loading bookings');
    console.error('   Message:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Data:', error.response.data);
    }
    throw error;
  }
};

// ── Get Bookings by Date ───────────────────────────────────────
/**
 * Fetch bookings for a specific date (Calendar view)
 * @param {number} salonId - Salon ID
 * @param {string} date - Date in format 'YYYY-MM-DD'
 * @returns {Promise<{bookings, total, pending, confirmed}>}
 */
export const getSalonBookingsByDate = async (salonId, date) => {
  try {
    console.log('\n✨ [SalonBookingsService] GET bookings by date');
    console.log(`   Salon: ${salonId}, Date: ${date}`);

    const response = await api.get(`/salons/${salonId}/bookings?date=${date}&includeStats=true`);

    console.log('   Status:', response.status);

    // Extract data - support both nested and flat response
    const data = response.data?.data || response.data;
    const bookings = data.bookings || [];
    const total = data.total || bookings.length;
    const pending = data.pending || bookings.filter(b => b.status === 'pending').length;
    const confirmed = data.confirmed || bookings.filter(b => b.status === 'confirmed').length;

    console.log('✅ [SalonBookingsService] Date bookings loaded');
    console.log(`   📊 Total: ${total}, Pending: ${pending}, Confirmed: ${confirmed}`);
    console.log(`   📋 Bookings count: ${bookings.length}`);

    return {
      bookings,
      total,
      pending,
      confirmed,
    };
  } catch (error) {
    console.error('❌ [SalonBookingsService] Error loading date bookings');
    console.error('   Message:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Data:', error.response.data);
    }
    throw error;
  }
};

// ── Confirm Booking ────────────────────────────────────────────
/**
 * Confirm a booking
 * @param {number} salonId - Salon ID
 * @param {number} bookingId - Booking ID
 * @param {string} notes - Optional notes
 * @returns {Promise<{booking}>}
 */
export const confirmSalonBooking = async (salonId, bookingId, notes = '') => {
  try {
    console.log('\n✨ [SalonBookingsService] PATCH confirm booking');
    console.log(`   Salon: ${salonId}, Booking: ${bookingId}`);

    const response = await api.patch(
      `/salons/${salonId}/bookings/${bookingId}/confirm`,
      { notes }
    );

    console.log('   Status:', response.status);

    // Extract booking data
    const data = response.data?.data || response.data;
    const booking = data.booking || data;

    console.log('✅ [SalonBookingsService] Booking confirmed');
    console.log(`   Client: ${booking.client?.name || 'N/A'}`);
    console.log(`   Service: ${booking.service?.name || 'N/A'}`);
    console.log(`   Status: ${booking.status}`);

    return { booking };
  } catch (error) {
    console.error('❌ [SalonBookingsService] Error confirming booking');
    console.error('   Message:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Data:', error.response.data);
    }
    throw error;
  }
};

// ── Cancel Booking ─────────────────────────────────────────────
/**
 * Cancel a booking
 * @param {number} salonId - Salon ID
 * @param {number} bookingId - Booking ID
 * @param {string} reason - Cancellation reason
 * @returns {Promise<{booking}>}
 */
export const cancelSalonBooking = async (salonId, bookingId, reason = 'Client cancelled') => {
  try {
    console.log('\n✨ [SalonBookingsService] PATCH cancel booking');
    console.log(`   Salon: ${salonId}, Booking: ${bookingId}`);

    const response = await api.patch(
      `/salons/${salonId}/bookings/${bookingId}/cancel`,
      { reason }
    );

    console.log('   Status:', response.status);

    // Extract booking data
    const data = response.data?.data || response.data;
    const booking = data.booking || data;

    console.log('✅ [SalonBookingsService] Booking cancelled');
    console.log(`   Client: ${booking.client?.name || 'N/A'}`);
    console.log(`   Status: ${booking.status}`);

    return { booking };
  } catch (error) {
    console.error('❌ [SalonBookingsService] Error cancelling booking');
    console.error('   Message:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Data:', error.response.data);
    }
    throw error;
  }
};

// ── Get Unread Notifications Count ─────────────────────────────
/**
 * Get count of unread notifications for salon
 * @param {number} salonId - Salon ID
 * @returns {Promise<{unreadCount, hasNewBookings}>}
 */
export const getUnreadNotificationsCount = async (salonId) => {
  try {
    console.log('\n✨ [SalonBookingsService] GET unread count');
    console.log(`   Salon: ${salonId}`);

    const response = await api.get(`/salons/${salonId}/notifications/unread-count`);

    console.log('   Status:', response.status);

    // Extract data
    const data = response.data?.data || response.data;
    const unreadCount = data.unreadCount || 0;
    const hasNewBookings = data.hasNewBookings || false;

    console.log('✅ [SalonBookingsService] Unread count loaded');
    console.log(`   📊 Unread: ${unreadCount}, New Bookings: ${hasNewBookings}`);

    return { unreadCount, hasNewBookings };
  } catch (error) {
    console.error('❌ [SalonBookingsService] Error loading unread count');
    console.error('   Message:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Data:', error.response.data);
    }
    throw error;
  }
};
