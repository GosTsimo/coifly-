import api from './api';
import { imageAssetToBase64 } from './imageUploadService';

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
    const raw = data.salon || data;

    // Normalize fields to match app expectations
    const salon = {
      ...raw,
      // API uses latitude/longitude, app uses lat/lng
      lat: raw.latitude ?? raw.lat ?? 0,
      lng: raw.longitude ?? raw.lng ?? 0,
      // API has no separate city field — extract from address
      city: raw.city || (raw.address ? raw.address.split(',').pop().trim() : null),
      // API has is_open boolean, map to status string
      status: raw.status || (raw.is_open ? 'open' : 'closed'),
    };

    console.log('✅ [SalonDetailsService] Salon details loaded');
    console.log(`   Name: ${salon.name || 'N/A'}`);
    console.log(`   City: ${salon.city || 'N/A'}`);
    console.log(`   Status: ${salon.status || 'N/A'}`);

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
    console.log(`   Salon ID : ${salonId}`);
    console.log(`   Placeholder : "${placeholder}"`);
    console.log(`   Order : ${order}`);
    console.log(`   photoFile reçu :`, photoFile ? `{ uri: ...${photoFile.uri?.slice(-50)}, name: ${photoFile.name}, type: ${photoFile.type} }` : '⚠️ NULL / UNDEFINED');

    if (!photoFile) {
      throw new Error('[uploadSalonPhoto] photoFile est null ou undefined — vérifier imageToFormData()');
    }

    // Convertir le fichier local en base64 (attendu par le backend)
    console.log('   Conversion base64 en cours...');
    const base64Image = await imageAssetToBase64(photoFile);
    if (!base64Image) {
      throw new Error('[uploadSalonPhoto] Échec de la conversion base64 — URI inaccessible');
    }
    const sizeKB = Math.round((base64Image.length * 3) / 4 / 1024);
    console.log(`   Base64 prêt — taille estimée: ~${sizeKB} Ko`);

    console.log('   Endpoint :', `/salons/${salonId}/photos`);

    const response = await api.post(
      `/salons/${salonId}/photos`,
      { image: base64Image, placeholder, order },
      { headers: { 'Content-Type': 'application/json' }, timeout: 60000 }
    );

    console.log('   ✅ Réponse HTTP status :', response.status);
    console.log('   📦 Réponse data brute :', JSON.stringify(response.data, null, 2));

    const data = response.data?.data || response.data;
    const message = data?.message || 'Photo uploadée';
    const photo = data?.photo || data;

    console.log('✅ [SalonDetailsService] Photo uploadée — ID:', photo?.id, '| URL:', photo?.url);

    return { message, photo };
  } catch (error) {
    console.error('\n❌ [SalonDetailsService] ERREUR upload photo');
    console.error('   Message JS :', error.message);
    console.error('   Stack :', error.stack);

    if (error.response) {
      // Erreur HTTP (4xx / 5xx)
      console.error('   ─── RÉPONSE BACKEND ───────────────────');
      console.error('   HTTP Status      :', error.response.status);
      console.error('   HTTP StatusText  :', error.response.statusText);
      console.error('   Headers          :', JSON.stringify(error.response.headers, null, 2));
      console.error('   Body             :', JSON.stringify(error.response.data, null, 2));
    } else if (error.request) {
      // Requête envoyée mais pas de réponse (timeout, réseau)
      console.error('   ─── PAS DE RÉPONSE (timeout / réseau) ─');
      console.error('   Request :', error.request);
    } else {
      // Erreur avant même l'envoi
      console.error('   ─── ERREUR AVANT ENVOI ─────────────────');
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
    const rawSchedule = data.schedule || data.hours || [];

    // API returns an array [{day: 'Lundi', hours_start, hours_end, is_closed}]
    // Convert to object keyed by English day names for app compatibility
    const DAY_MAP = {
      'lundi': 'monday', 'mardi': 'tuesday', 'mercredi': 'wednesday',
      'jeudi': 'thursday', 'vendredi': 'friday', 'samedi': 'saturday', 'dimanche': 'sunday',
    };
    const schedule = {};
    if (Array.isArray(rawSchedule)) {
      rawSchedule.forEach(item => {
        const key = DAY_MAP[item.day?.toLowerCase()] || item.day?.toLowerCase();
        if (key) {
          schedule[key] = {
            open: item.hours_start || item.open || null,
            close: item.hours_end || item.close || null,
            is_closed: item.is_closed ?? false,
          };
        }
      });
    } else if (rawSchedule && typeof rawSchedule === 'object') {
      // API returns { sunday: { open: bool, start, end, pauseStart, pauseEnd }, ... }
      // Normalize to { sunday: { open: "09:00", close: "19:00", is_closed: bool, ... }, ... }
      Object.keys(rawSchedule).forEach(day => {
        const item = rawSchedule[day];
        schedule[day] = {
          open: item.start || item.open_time || null,
          close: item.end || item.close_time || null,
          is_closed: !(item.open ?? true),
          pauseStart: item.pauseStart || item.pause_start || '',
          pauseEnd: item.pauseEnd || item.pause_end || '',
        };
      });
    }

    const formatted = data.formatted || formatScheduleDisplay(schedule);

    console.log('✅ [SalonDetailsService] Hours loaded');
    console.log(`   📊 Schedule days: ${Object.keys(schedule).join(', ') || 'N/A'}`);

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

// ── Get Salon QR Code ─────────────────────────────────────────
/**
 * Get salon QR code metadata and URLs
 * @param {number} salonId - Salon ID
 * @returns {Promise<{salon_id:number, slug:string, salon_url:string, api_url:string, qr_code_url:string, qr_scan_count:number, download_url:string, last_generated_at:string}>}
 */
export const getSalonQrCode = async (salonId) => {
  try {
    console.log('\n✨ [SalonDetailsService] GET salon QR code');
    console.log(`   Salon: ${salonId}`);

    const response = await api.get(`/salons/${salonId}/qr-code`);
    console.log('   Status:', response.status);

    const data = response.data?.data || response.data;
    console.log('✅ [SalonDetailsService] QR loaded');
    console.log(`   Slug: ${data?.slug || 'N/A'}`);

    return data;
  } catch (error) {
    console.error('❌ [SalonDetailsService] Error loading salon QR code');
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
