import api from './api';

// ═══════════════════════════════════════════════════════════════
// ── SALON STAFF SERVICE ─────────────────────────────────────
// ═══════════════════════════════════════════════════════════════

const TAG = '[SalonStaffService]';

// ── 1. GET ALL STAFF ────────────────────────────────────────────
/**
 * Fetch all staff members for a salon (active, pending, disabled)
 * GET /salons/{salonId}/mybarbers
 * @param {number} salonId
 * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
 */
export const getSalonStaff = async (salonId) => {
  try {
    console.log(`\n👥 ${TAG} GET /salons/${salonId}/mybarbers`);

    const response = await api.get(`/salons/${salonId}/mybarbers`);

    console.log(`   ✅ Status: ${response.status}`);
    console.log(`   📦 Raw response:`, JSON.stringify(response.data, null, 2));

    const data = response.data?.data || response.data;
    
    // Use data.staff as primary source, fallback to barbers if needed
    const staffList = data?.staff || data?.barbers || [];

    // Normalize each staff member
    const staff = Array.isArray(staffList)
      ? staffList.map(normalizeStaffMember)
      : [];

    // Use categorized data from API if available, otherwise categorize manually
    const active = (data?.active || [])
      .map(normalizeStaffMember)
      .filter(s => s) || staff.filter(s => s.status === 'active');
    
    const pending = (data?.pending || [])
      .map(normalizeStaffMember)
      .filter(s => s) || staff.filter(s => s.status === 'pending');
    
    const disabled = (data?.disabled || [])
      .map(normalizeStaffMember)
      .filter(s => s) || staff.filter(s => s.status === 'inactive' || s.status === 'disabled');

    console.log(`   📊 Total: ${staff.length}, Active: ${active.length}, Pending: ${pending.length}, Disabled: ${disabled.length}`);

    return {
      success: true,
      data: {
        staff,
        active,
        pending,
        disabled,
        total: staff.length,
      },
    };
  } catch (error) {
    console.error(`❌ ${TAG} Error getSalonStaff:`, error.message);
    if (error.response) {
      console.error(`   Status: ${error.response.status}`);
      console.error(`   Data:`, error.response.data);
    }
    return { success: false, error: error.message };
  }
};

// ── 2. GET STAFF MEMBER DETAIL ──────────────────────────────────
/**
 * Fetch detail of a single staff member
 * GET /salons/{salonId}/mybarbers/{barberId}
 * @param {number} salonId
 * @param {number} barberId
 * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
 */
export const getStaffDetail = async (salonId, barberId) => {
  try {
    console.log(`\n🔍 ${TAG} GET /salons/${salonId}/mybarbers/${barberId}`);

    const response = await api.get(`/salons/${salonId}/mybarbers/${barberId}`);

    console.log(`   ✅ Status: ${response.status}`);
    console.log(`   📦 Raw response:`, JSON.stringify(response.data, null, 2));

    const data = response.data?.data || response.data;
    const barber = data?.barber || data;

    return {
      success: true,
      data: normalizeStaffMember(barber),
    };
  } catch (error) {
    console.error(`❌ ${TAG} Error getStaffDetail:`, error.message);
    if (error.response) {
      console.error(`   Status: ${error.response.status}`);
      console.error(`   Data:`, error.response.data);
    }
    return { success: false, error: error.message };
  }
};

// ── 3. ACCEPT PENDING STAFF ────────────────────────────────────
/**
 * Accept a pending barber request
 * PUT /salons/{salonId}/mybarbers/{barberId}/accept
 * @param {number} salonId
 * @param {number} barberId
 * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
 */
export const acceptStaffMember = async (salonId, barberId) => {
  try {
    console.log(`\n✅ ${TAG} PUT /salons/${salonId}/mybarbers/${barberId}/accept`);

    const response = await api.put(`/salons/${salonId}/mybarbers/${barberId}/accept`);

    console.log(`   ✅ Status: ${response.status}`);
    console.log(`   📦 Response:`, JSON.stringify(response.data, null, 2));

    const data = response.data?.data || response.data;

    return { success: true, data };
  } catch (error) {
    console.error(`❌ ${TAG} Error acceptStaffMember:`, error.message);
    if (error.response) {
      console.error(`   Status: ${error.response.status}`);
      console.error(`   Data:`, error.response.data);
    }
    return { success: false, error: error.message };
  }
};

// ── 4. REFUSE PENDING STAFF ────────────────────────────────────
/**
 * Refuse/reject a pending barber request
 * PUT /salons/{salonId}/mybarbers/{barberId}/refuse
 * @param {number} salonId
 * @param {number} barberId
 * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
 */
export const refuseStaffMember = async (salonId, barberId) => {
  try {
    console.log(`\n🚫 ${TAG} PUT /salons/${salonId}/mybarbers/${barberId}/refuse`);

    const response = await api.put(`/salons/${salonId}/mybarbers/${barberId}/refuse`);

    console.log(`   ✅ Status: ${response.status}`);
    console.log(`   📦 Response:`, JSON.stringify(response.data, null, 2));

    const data = response.data?.data || response.data;

    return { success: true, data };
  } catch (error) {
    console.error(`❌ ${TAG} Error refuseStaffMember:`, error.message);
    if (error.response) {
      console.error(`   Status: ${error.response.status}`);
      console.error(`   Data:`, error.response.data);
    }
    return { success: false, error: error.message };
  }
};

// ── 5. TOGGLE STAFF STATUS (ACTIVATE / DEACTIVATE) ─────────────
/**
 * Activate or deactivate a staff member
 * PUT /salons/{salonId}/mybarbers/{barberId}/status
 * @param {number} salonId
 * @param {number} barberId
 * @param {string} status - 'active' or 'inactive'
 * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
 */
export const toggleStaffStatus = async (salonId, barberId, status) => {
  try {
    console.log(`\n🔄 ${TAG} PUT /salons/${salonId}/mybarbers/${barberId}/status`);
    console.log(`   New status: ${status}`);

    const response = await api.put(`/salons/${salonId}/mybarbers/${barberId}/status`, {
      status,
    });

    console.log(`   ✅ Status: ${response.status}`);
    console.log(`   📦 Response:`, JSON.stringify(response.data, null, 2));

    const data = response.data?.data || response.data;

    return { success: true, data };
  } catch (error) {
    console.error(`❌ ${TAG} Error toggleStaffStatus:`, error.message);
    if (error.response) {
      console.error(`   Status: ${error.response.status}`);
      console.error(`   Data:`, error.response.data);
    }
    return { success: false, error: error.message };
  }
};

// ── 6. REMOVE STAFF MEMBER ──────────────────────────────────────
/**
 * Remove a staff member from the salon
 * DELETE /salons/{salonId}/mybarbers/{barberId}
 * @param {number} salonId
 * @param {number} barberId
 * @returns {Promise<{success: boolean, error?: string}>}
 */
export const removeStaffMember = async (salonId, barberId) => {
  try {
    console.log(`\n🗑️ ${TAG} DELETE /salons/${salonId}/mybarbers/${barberId}`);

    const response = await api.delete(`/salons/${salonId}/mybarbers/${barberId}`);

    console.log(`   ✅ Status: ${response.status}`);
    console.log(`   📦 Response:`, JSON.stringify(response.data, null, 2));

    return { success: true };
  } catch (error) {
    console.error(`❌ ${TAG} Error removeStaffMember:`, error.message);
    if (error.response) {
      console.error(`   Status: ${error.response.status}`);
      console.error(`   Data:`, error.response.data);
    }
    return { success: false, error: error.message };
  }
};

// ── NORMALIZE HELPER ────────────────────────────────────────────
/**
 * Normalize a staff member object from the API
 * Handles various field name variations
 */
const normalizeStaffMember = (member) => {
  if (!member) return null;

  return {
    id: member.id || member.barber_id,
    userId: member.user_id || member.userId,
    name: member.name || member.barber_name || `${member.first_name || ''} ${member.last_name || ''}`.trim() || 'Staff',
    firstName: member.first_name || member.firstName || '',
    lastName: member.last_name || member.lastName || '',
    email: member.email || '',
    phone: member.phone || member.phone_number || '',
    avatar: member.avatar || member.profile_image || member.photo || null,
    role: member.role || member.speciality || 'Coiffeur',
    speciality: member.speciality || member.specialty || member.role || '',
    status: normalizeStatus(member.status || member.barber_status),
    todayBookings: member.today_bookings || member.todayBookings || 0,
    totalBookings: member.total_bookings || member.totalBookings || 0,
    rating: member.rating || member.average_rating || 0,
    joinedAt: member.joined_at || member.created_at || member.joinedAt || null,
    services: member.services || [],
  };
};

/**
 * Normalize status string to a consistent value
 */
const normalizeStatus = (status) => {
  if (!status) return 'active';
  const s = String(status).toLowerCase().trim();
  if (s === 'active' || s === 'approved') return 'active';
  if (s === 'pending' || s === 'waiting') return 'pending';
  if (s === 'inactive' || s === 'disabled' || s === 'rejected' || s === 'refused') return 'inactive';
  return s;
};
