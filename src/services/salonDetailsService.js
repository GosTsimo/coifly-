import api from './api';

// ═══════════════════════════════════════════════════════════════
// ── SALON DETAILS SERVICE ───────────────────────────────────
// ═══════════════════════════════════════════════════════════════

// ── Get Salon Details ──────────────────────────────────────────
/**
 * Fetch complete salon information
 * @param {number} salonId - Salon ID
 * @returns {Promise<{salon}>}
 */
export const getSalonDetails = async (salonId) => {
  try {
    console.log('\n✨ [SalonDetailsService] GET salon details');
    console.log(`   Salon: ${salonId}`);

    const response = await api.get(`/salons/${salonId}`);

    console.log('   Status:', response.status);

    // Extract data
    const data = response.data?.data || response.data;
    const salon = data.salon || data;

    console.log('✅ [SalonDetailsService] Salon details loaded');
    console.log(`   Name: ${salon?.name || 'N/A'}`);
    console.log(`   City: ${salon?.city || 'N/A'}`);
    console.log(`   Status: ${salon?.status || 'N/A'}`);

    return { salon };
  } catch (error) {
    console.error('❌ [SalonDetailsService] Error loading salon details');
    console.error('   Message:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Data:', error.response.data);
    }
    throw error;
  }
};

// ── Get Salon Photos ───────────────────────────────────────────
/**
 * Fetch salon photos
 * @param {number} salonId - Salon ID
 * @returns {Promise<{photos, total}>}
 */
export const getSalonPhotos = async (salonId) => {
  try {
    console.log('\n✨ [SalonDetailsService] GET salon photos');
    console.log(`   Salon: ${salonId}`);

    const response = await api.get(`/salons/${salonId}/photos`);

    console.log('   Status:', response.status);

    // Extract data
    const data = response.data?.data || response.data;
    const photos = data.photos || [];
    const total = data.total || photos.length;

    console.log('✅ [SalonDetailsService] Photos loaded');
    console.log(`   📊 Total: ${total}`);

    return { photos, total };
  } catch (error) {
    console.error('❌ [SalonDetailsService] Error loading photos');
    console.error('   Message:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Data:', error.response.data);
    }
    throw error;
  }
};

// ── Update Salon Info ──────────────────────────────────────────
/**
 * Update basic salon information
 * @param {number} salonId - Salon ID
 * @param {Object} info - { name, description, phone, whatsapp }
 * @returns {Promise<{message, salon}>}
 */
export const updateSalonInfo = async (salonId, info) => {
  try {
    console.log('\n✨ [SalonDetailsService] PUT salon info');
    console.log(`   Salon: ${salonId}`);
    console.log(`   Fields:`, Object.keys(info));

    const payload = {
      name: info.name,
      description: info.description,
      phone: info.phone,
      whatsapp: info.whatsapp,
    };

    const response = await api.put(`/salons/${salonId}/info`, payload);

    console.log('   Status:', response.status);

    // Extract data
    const data = response.data?.data || response.data;
    const message = data.message || 'Info mise à jour';
    const salon = data.salon || data;

    console.log('✅ [SalonDetailsService] Info updated');
    console.log(`   📊 Updated fields: ${Object.keys(info).join(', ')}`);

    return { message, salon };
  } catch (error) {
    console.error('❌ [SalonDetailsService] Error updating salon info');
    console.error('   Message:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Data:', error.response.data);
    }
    throw error;
  }
};

// ── Update Salon Location ──────────────────────────────────────
/**
 * Update salon location/address
 * @param {number} salonId - Salon ID
 * @param {Object} location - { address, city, lat, lng }
 * @returns {Promise<{message, salon}>}
 */
export const updateSalonLocation = async (salonId, location) => {
  try {
    console.log('\n✨ [SalonDetailsService] PUT salon location');
    console.log(`   Salon: ${salonId}`);
    console.log(`   Location: ${location.address}, ${location.city}`);
    console.log(`   GPS: ${location.lat.toFixed(3)}, ${location.lng.toFixed(3)}`);

    const payload = {
      address: location.address,
      city: location.city,
      lat: location.lat,
      lng: location.lng,
    };

    const response = await api.put(`/salons/${salonId}/location`, payload);

    console.log('   Status:', response.status);

    // Extract data
    const data = response.data?.data || response.data;
    const message = data.message || 'Localisation mise à jour';
    const salon = data.salon || data;

    console.log('✅ [SalonDetailsService] Location updated');

    return { message, salon };
  } catch (error) {
    console.error('❌ [SalonDetailsService] Error updating location');
    console.error('   Message:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Data:', error.response.data);
    }
    throw error;
  }
};

// ── Upload Salon Photo ────────────────────────────────────────
/**
 * Upload a new salon photo
 * @param {number} salonId - Salon ID
 * @param {Object} photoFile - File object from image picker
 * @param {string} placeholder - Photo placeholder text
 * @param {number} order - Order/position of photo
 * @returns {Promise<{message, photo}>}
 */
export const uploadSalonPhoto = async (salonId, photoFile, placeholder = '', order = 1) => {
  try {
    console.log('\n✨ [SalonDetailsService] POST upload photo');
    console.log(`   Salon: ${salonId}`);
    console.log(`   Placeholder: "${placeholder}"`);
    console.log(`   Order: ${order}`);

    const formData = new FormData();
    formData.append('file', photoFile);
    formData.append('placeholder', placeholder);
    formData.append('order', order);

    const response = await api.post(`/salons/${salonId}/photos`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });

    console.log('   Status:', response.status);

    // Extract data
    const data = response.data?.data || response.data;
    const message = data.message || 'Photo uploadée';
    const photo = data.photo || data;

    console.log('✅ [SalonDetailsService] Photo uploaded');
    console.log(`   📊 Photo ID: ${photo?.id}`);

    return { message, photo };
  } catch (error) {
    console.error('❌ [SalonDetailsService] Error uploading photo');
    console.error('   Message:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Data:', error.response.data);
    }
    throw error;
  }
};

// ── Delete Salon Photo ────────────────────────────────────────
/**
 * Delete a salon photo
 * @param {number} salonId - Salon ID
 * @param {string} photoId - Photo ID
 * @returns {Promise<{message, photoId}>}
 */
export const deleteSalonPhoto = async (salonId, photoId) => {
  try {
    console.log('\n✨ [SalonDetailsService] DELETE photo');
    console.log(`   Salon: ${salonId}`);
    console.log(`   Photo: ${photoId}`);

    const response = await api.delete(`/salons/${salonId}/photos/${photoId}`);

    console.log('   Status:', response.status);

    // Extract data
    const data = response.data?.data || response.data;
    const message = data.message || 'Photo supprimée';

    console.log('✅ [SalonDetailsService] Photo deleted');

    return { message, photoId };
  } catch (error) {
    console.error('❌ [SalonDetailsService] Error deleting photo');
    console.error('   Message:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Data:', error.response.data);
    }
    throw error;
  }
};

// ── Get Salon Hours ────────────────────────────────────────────
/**
 * Get salon working hours schedule
 * @param {number} salonId - Salon ID
 * @returns {Promise<{schedule, formatted}>}
 */
export const getSalonHours = async (salonId) => {
  try {
    console.log('\n✨ [SalonDetailsService] GET salon hours');
    console.log(`   Salon: ${salonId}`);

    const response = await api.get(`/salons/${salonId}/hours`);

    console.log('   Status:', response.status);

    // Extract data
    const data = response.data?.data || response.data;
    const schedule = data.schedule || {};
    const formatted = data.formatted || {};

    console.log('✅ [SalonDetailsService] Hours loaded');
    console.log(`   📊 Schedule: ${formatted.weekdays || 'N/A'}`);

    return { schedule, formatted };
  } catch (error) {
    console.error('❌ [SalonDetailsService] Error loading hours');
    console.error('   Message:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Data:', error.response.data);
    }
    throw error;
  }
};

// ── Get Salon Services ────────────────────────────────────────
/**
 * Get list of salon services
 * @param {number} salonId - Salon ID
 * @returns {Promise<{services, total}>}
 */
export const getSalonServices = async (salonId) => {
  try {
    console.log('\n✨ [SalonDetailsService] GET salon services');
    console.log(`   Salon: ${salonId}`);

    const response = await api.get(`/salons/${salonId}/services`);

    console.log('   Status:', response.status);

    // Extract data
    const data = response.data?.data || response.data;
    const services = data.services || [];
    const total = data.total || services.length;

    console.log('✅ [SalonDetailsService] Services loaded');
    console.log(`   📊 Total: ${total}`);

    return { services, total };
  } catch (error) {
    console.error('❌ [SalonDetailsService] Error loading services');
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
 * Format phone number for display
 * @param {string} phone - Phone number
 * @returns {string} Formatted phone number
 */
export const formatPhoneNumber = (phone) => {
  if (!phone) return '—';
  // Remove all non-digits
  const digits = phone.replace(/\D/g, '');
  // Format as XX XX XX XX XX
  return digits.replace(/(\d{2})(?=\d)/g, '$1 ').trim() || '—';
};

// ── Helper: Format Schedule Display ────────────────────────────
/**
 * Format schedule object for display
 * @param {Object} schedule - Schedule object with days
 * @returns {Object} Formatted display strings
 */
export const formatScheduleDisplay = (schedule) => {
  const formatTime = (open, close) => {
    if (!open || !close) return 'Fermé';
    return `${open} – ${close}`;
  };

  const weekdaysOpen = schedule.monday?.open;
  const weekdaysClose = schedule.monday?.close;
  const saturdayOpen = schedule.saturday?.open;
  const saturdayClose = schedule.saturday?.close;
  const sundayOpen = schedule.sunday?.open;

  return {
    weekdays: formatTime(weekdaysOpen, weekdaysClose),
    saturday: formatTime(saturdayOpen, saturdayClose),
    sunday: formatTime(sundayOpen, schedule.sunday?.close),
  };
};

// ── Helper: Get Hours with Pause Display ───────────────────────
/**
 * Get formatted hours string with pause information
 * @param {Object} daySchedule - Day schedule { open, close, pauseStart, pauseEnd }
 * @returns {string} Formatted hours string
 */
export const getHoursWithPause = (daySchedule) => {
  if (!daySchedule || !daySchedule.open || !daySchedule.close) {
    return 'Fermé';
  }

  let hours = `${daySchedule.open} – ${daySchedule.close}`;

  if (daySchedule.pauseStart && daySchedule.pauseEnd) {
    hours += ` (Pause: ${daySchedule.pauseStart}–${daySchedule.pauseEnd})`;
  }

  return hours;
};
