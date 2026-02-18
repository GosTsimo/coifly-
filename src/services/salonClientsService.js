import api from './api';

// ═══════════════════════════════════════════════════════════════
// ── SALON CLIENTS SERVICE ───────────────────────────────────
// ═══════════════════════════════════════════════════════════════

// ── Get Salon Clients ──────────────────────────────────────────
/**
 * Fetch paginated list of salon clients
 * @param {number} salonId - Salon ID
 * @param {number} limit - Number of clients per page (default: 50)
 * @param {number} offset - Pagination offset (default: 0)
 * @param {string} sort - Sort order: 'name', 'recent', 'bookings'
 * @returns {Promise<{clients, total, totalActive, totalInactive}>}
 */
export const getSalonClients = async (salonId, limit = 50, offset = 0, sort = 'name') => {
  try {
    console.log('\n✨ [SalonClientsService] GET salon clients');
    console.log(`   Salon: ${salonId}, Limit: ${limit}, Offset: ${offset}, Sort: ${sort}`);

    const response = await api.get(
      `/salons/${salonId}/clients?limit=${limit}&offset=${offset}&sort=${sort}`
    );

    console.log('   Status:', response.status);

    // Extract data - support both nested and flat response
    const data = response.data?.data || response.data;
    const clients = data.clients || [];
    const total = data.total || clients.length;
    const totalActive = data.totalActive || clients.filter(c => c.status !== 'inactive').length;
    const totalInactive = data.totalInactive || clients.filter(c => c.status === 'inactive').length;

    console.log('✅ [SalonClientsService] Clients loaded');
    console.log(`   📊 Total: ${total}, Active: ${totalActive}, Inactive: ${totalInactive}`);
    console.log(`   📋 Page size: ${clients.length}`);

    return {
      clients,
      total,
      totalActive,
      totalInactive,
    };
  } catch (error) {
    console.error('❌ [SalonClientsService] Error loading clients');
    console.error('   Message:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Data:', error.response.data);
    }
    throw error;
  }
};

// ── Search Salon Clients ───────────────────────────────────────
/**
 * Search clients by name or phone
 * @param {number} salonId - Salon ID
 * @param {string} query - Search query (name or phone)
 * @returns {Promise<{clients, total}>}
 */
export const searchSalonClients = async (salonId, query) => {
  try {
    console.log('\n✨ [SalonClientsService] GET search clients');
    console.log(`   Salon: ${salonId}, Query: "${query}"`);

    if (!query || query.trim().length === 0) {
      console.warn('⚠️ [SalonClientsService] Empty search query');
      return { clients: [], total: 0 };
    }

    const response = await api.get(
      `/salons/${salonId}/clients/search?q=${encodeURIComponent(query)}`
    );

    console.log('   Status:', response.status);

    // Extract data
    const data = response.data?.data || response.data;
    const clients = data.clients || [];
    const total = data.total || clients.length;

    console.log('✅ [SalonClientsService] Search completed');
    console.log(`   📊 Results: ${clients.length} found`);

    return {
      clients,
      total,
    };
  } catch (error) {
    console.error('❌ [SalonClientsService] Error searching clients');
    console.error('   Message:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Data:', error.response.data);
    }
    throw error;
  }
};

// ── Get Client Detail ──────────────────────────────────────────
/**
 * Get detailed client profile
 * @param {number} salonId - Salon ID
 * @param {string} clientId - Client ID
 * @returns {Promise<{client}>}
 */
export const getClientDetail = async (salonId, clientId) => {
  try {
    console.log('\n✨ [SalonClientsService] GET client detail');
    console.log(`   Salon: ${salonId}, Client: ${clientId}`);

    const response = await api.get(`/salons/${salonId}/clients/${clientId}`);

    console.log('   Status:', response.status);

    // Extract data
    const data = response.data?.data || response.data;
    const client = data.client || data;

    console.log('✅ [SalonClientsService] Client detail loaded');
    console.log(`   Name: ${client?.name || 'N/A'}`);
    console.log(`   Phone: ${client?.phone || 'N/A'}`);
    console.log(`   Bookings: ${client?.bookingsCount || 0}`);

    return { client };
  } catch (error) {
    console.error('❌ [SalonClientsService] Error loading client detail');
    console.error('   Message:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Data:', error.response.data);
    }
    throw error;
  }
};

// ── Get Client Bookings History ────────────────────────────────
/**
 * Get client's booking history
 * @param {number} salonId - Salon ID
 * @param {string} clientId - Client ID
 * @param {number} limit - Number of bookings per page (default: 20)
 * @returns {Promise<{bookings, total}>}
 */
export const getClientBookingsHistory = async (salonId, clientId, limit = 20) => {
  try {
    console.log('\n✨ [SalonClientsService] GET client bookings history');
    console.log(`   Salon: ${salonId}, Client: ${clientId}, Limit: ${limit}`);

    const response = await api.get(
      `/salons/${salonId}/clients/${clientId}/bookings?limit=${limit}`
    );

    console.log('   Status:', response.status);

    // Extract data
    const data = response.data?.data || response.data;
    const bookings = data.bookings || [];
    const total = data.total || bookings.length;

    console.log('✅ [SalonClientsService] Bookings history loaded');
    console.log(`   📊 Total bookings: ${total}`);
    console.log(`   📋 Page size: ${bookings.length}`);

    return {
      bookings,
      total,
    };
  } catch (error) {
    console.error('❌ [SalonClientsService] Error loading bookings history');
    console.error('   Message:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Data:', error.response.data);
    }
    throw error;
  }
};

// ── Get Salon Clients Statistics ───────────────────────────────
/**
 * Get statistics about salon clients
 * @param {number} salonId - Salon ID
 * @returns {Promise<{totalClients, activeClients, inactiveClients, avgBookingsPerClient, topClients, newClientsThisMonth}>}
 */
export const getSalonClientsStats = async (salonId) => {
  try {
    console.log('\n✨ [SalonClientsService] GET salon clients stats');
    console.log(`   Salon: ${salonId}`);

    const response = await api.get(`/salons/${salonId}/clients/stats`);

    console.log('   Status:', response.status);

    // Extract data
    const data = response.data?.data || response.data;
    const stats = {
      totalClients: data.totalClients || 0,
      activeClients: data.activeClients || 0,
      inactiveClients: data.inactiveClients || 0,
      avgBookingsPerClient: data.avgBookingsPerClient || 0,
      topClients: data.topClients || [],
      newClientsThisMonth: data.newClientsThisMonth || 0,
    };

    console.log('✅ [SalonClientsService] Stats loaded');
    console.log(`   📊 Total: ${stats.totalClients}, Active: ${stats.activeClients}, Inactive: ${stats.inactiveClients}`);
    console.log(`   📈 Avg bookings: ${stats.avgBookingsPerClient}`, `New this month: ${stats.newClientsThisMonth}`);

    return stats;
  } catch (error) {
    console.error('❌ [SalonClientsService] Error loading clients stats');
    console.error('   Message:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Data:', error.response.data);
    }
    throw error;
  }
};

// ── Helper: Format Phone Number ────────────────────────────────
/**
 * Format phone number to display format
 * @param {string} phone - Phone number
 * @returns {string} Formatted phone number
 */
export const formatPhoneNumber = (phone) => {
  if (!phone) return '';
  // Remove all non-digits
  const digits = phone.replace(/\D/g, '');
  // Format as XX XX XX XX XX
  return digits.replace(/(\d{2})(?=\d)/g, '$1 ').trim();
};

// ── Helper: Format WhatsApp Number ────────────────────────────
/**
 * Format phone number for WhatsApp (add country code if needed)
 * @param {string} phone - Phone number
 * @returns {string} WhatsApp formatted phone number
 */
export const formatWhatsAppNumber = (phone) => {
  if (!phone) return '';
  // Remove all non-digits and spaces
  let digits = phone.replace(/\D/g, '');
  // If starts with 0 (Morocco format), replace with 212
  if (digits.startsWith('0')) {
    digits = '212' + digits.substring(1);
  }
  return digits;
};

// ── Helper: Calculate Last Visit Display ───────────────────────
/**
 * Calculate relative last visit date for display
 * @param {string} lastVisitDate - Last visit ISO date
 * @returns {string} Relative date display
 */
export const formatLastVisitDisplay = (lastVisitDate) => {
  if (!lastVisitDate) return 'Jamais';

  const lastDate = new Date(lastVisitDate);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  // Same day
  if (lastDate.toDateString() === today.toDateString()) {
    return 'Aujourd\'hui';
  }

  // Yesterday
  if (lastDate.toDateString() === yesterday.toDateString()) {
    return 'Hier';
  }

  // Days ago
  const differenceMs = today.getTime() - lastDate.getTime();
  const differenceDays = Math.floor(differenceMs / (1000 * 60 * 60 * 24));

  if (differenceDays < 7) {
    return `${differenceDays} jour${differenceDays > 1 ? 's' : ''}`;
  }

  if (differenceDays < 30) {
    const weeks = Math.floor(differenceDays / 7);
    return `${weeks} semaine${weeks > 1 ? 's' : ''}`;
  }

  // Format date
  return lastDate.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: lastDate.getFullYear() !== today.getFullYear() ? 'numeric' : undefined,
  });
};
