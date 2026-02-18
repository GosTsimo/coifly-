import api from './api';

// ═══════════════════════════════════════════════════════════════
// ── SALON HOURS SERVICE ─────────────────────────────────────
// ═══════════════════════════════════════════════════════════════

// ── Get Salon Hours ────────────────────────────────────────────
/**
 * Fetch current salon hours schedule
 * @param {number} salonId - Salon ID
 * @returns {Promise<{schedule, timezone}>}
 */
export const getSalonHours = async (salonId) => {
  try {
    console.log('\n✨ [SalonHoursService] GET salon hours');
    console.log(`   Salon: ${salonId}`);

    const response = await api.get(`/salons/${salonId}/hours`);

    console.log('   Status:', response.status);

    // Extract data - support both nested and flat response
    const data = response.data?.data || response.data;
    const rawSchedule = data.schedule || [];
    const timezone = data.timezone || 'Africa/Casablanca';

    // Transform API array response to object format
    const dayMapping = {
      'Dimanche': 'sunday',
      'Lundi': 'monday',
      'Mardi': 'tuesday',
      'Mercredi': 'wednesday',
      'Jeudi': 'thursday',
      'Vendredi': 'friday',
      'Samedi': 'saturday',
    };

    const schedule = {};
    
    if (Array.isArray(rawSchedule)) {
      // Transform array format to object format
      rawSchedule.forEach(dayData => {
        const dayKey = dayMapping[dayData.day] || dayData.day.toLowerCase();
        schedule[dayKey] = {
          open: !dayData.is_closed,
          start: dayData.hours_start || '09:00',
          end: dayData.hours_end || '19:00',
          pauseStart: dayData.pause_start || '',
          pauseEnd: dayData.pause_end || '',
        };
      });
    } else {
      // Handle object format (for backward compatibility)
      Object.keys(rawSchedule).forEach(day => {
        schedule[day] = {
          open: rawSchedule[day]?.open ?? true,
          start: rawSchedule[day]?.start || '09:00',
          end: rawSchedule[day]?.end || '19:00',
          pauseStart: rawSchedule[day]?.pauseStart || '',
          pauseEnd: rawSchedule[day]?.pauseEnd || '',
        };
      });
    }

    // Count open/closed days
    const openDays = Object.values(schedule).filter(d => d?.open).length;
    const closedDays = 7 - openDays;

    console.log('✅ [SalonHoursService] Schedule loaded');
    console.log(`   📊 Open days: ${openDays}, Closed days: ${closedDays}`);
    console.log(`   🕐 Days configured: ${Object.keys(schedule).length}`);

    return {
      schedule,
      timezone,
      openDays,
      closedDays,
    };
  } catch (error) {
    console.error('❌ [SalonHoursService] Error loading salon hours');
    console.error('   Message:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Data:', error.response.data);
    }
    throw error;
  }
};

// ── Update Salon Hours ─────────────────────────────────────────
/**
 * Update salon hours schedule
 * @param {number} salonId - Salon ID
 * @param {Object} schedule - Schedule object with all 7 days
 * @returns {Promise<{schedule, updatedAt, message}>}
 */
export const updateSalonHours = async (salonId, schedule) => {
  try {
    console.log('\n✨ [SalonHoursService] PUT update salon hours');
    console.log(`   Salon: ${salonId}`);

    // Validate schedule
    if (!schedule || typeof schedule !== 'object') {
      throw new Error('Schedule must be a valid object');
    }

    const requiredDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    const missingDays = requiredDays.filter(day => !schedule[day]);
    
    if (missingDays.length > 0) {
      console.warn(`⚠️ [SalonHoursService] Missing days: ${missingDays.join(', ')}`);
    }

    console.log('   Sending schedule...');
    
    const response = await api.put(
      `/salons/${salonId}/hours`,
      { schedule }
    );

    console.log('   Status:', response.status);

    // Extract data
    const data = response.data?.data || response.data;
    const updatedSchedule = data.schedule || schedule;
    const updatedAt = data.updatedAt || new Date().toISOString();
    const message = data.message || 'Horaires mis à jour';

    // Count updated days
    const openDays = Object.values(updatedSchedule).filter(d => d?.open).length;

    console.log('✅ [SalonHoursService] Schedule updated successfully');
    console.log(`   📊 Open days: ${openDays}/7`);
    console.log(`   ⏰ Updated at: ${updatedAt}`);
    console.log(`   Message: ${message}`);

    return {
      schedule: updatedSchedule,
      updatedAt,
      message,
    };
  } catch (error) {
    console.error('❌ [SalonHoursService] Error updating salon hours');
    console.error('   Message:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Data:', error.response.data);
    }
    throw error;
  }
};

// ── Get Salon Hours Statistics ─────────────────────────────────
/**
 * Get statistics about salon hours
 * @param {number} salonId - Salon ID
 * @returns {Promise<{openDays, closedDays, avgHoursPerDay, totalWeeklyHours}>}
 */
export const getSalonHoursStats = async (salonId) => {
  try {
    console.log('\n✨ [SalonHoursService] GET salon hours stats');
    console.log(`   Salon: ${salonId}`);

    const response = await api.get(`/salons/${salonId}/hours/stats`);

    console.log('   Status:', response.status);

    // Extract data
    const data = response.data?.data || response.data;
    const stats = {
      openDays: data.openDays || 0,
      closedDays: data.closedDays || 0,
      avgHoursPerDay: data.avgHoursPerDay || 0,
      totalWeeklyHours: data.totalWeeklyHours || 0,
    };

    console.log('✅ [SalonHoursService] Stats loaded');
    console.log(`   📊 Open: ${stats.openDays}, Closed: ${stats.closedDays}`);
    console.log(`   ⏰ Avg per day: ${stats.avgHoursPerDay}h, Total: ${stats.totalWeeklyHours}h`);

    return stats;
  } catch (error) {
    console.error('❌ [SalonHoursService] Error loading hours stats');
    console.error('   Message:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Data:', error.response.data);
    }
    throw error;
  }
};

// ── Helper: Validate Schedule ───────────────────────────────────
/**
 * Validate schedule object
 * @param {Object} schedule - Schedule to validate
 * @returns {boolean} True if valid
 */
export const validateSchedule = (schedule) => {
  try {
    if (!schedule || typeof schedule !== 'object') {
      console.warn('⚠️ [SalonHoursService] Schedule is not an object');
      return false;
    }

    const requiredDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    
    for (const day of requiredDays) {
      if (!schedule[day]) {
        console.warn(`⚠️ [SalonHoursService] Missing day: ${day}`);
        return false;
      }

      const daySchedule = schedule[day];
      
      // Check required fields
      if (typeof daySchedule.open !== 'boolean') {
        console.warn(`⚠️ [SalonHoursService] Invalid open field for ${day}`);
        return false;
      }

      if (daySchedule.open) {
        // If open, require start and end times
        if (!daySchedule.start || !daySchedule.end) {
          console.warn(`⚠️ [SalonHoursService] Missing time for open day ${day}`);
          return false;
        }

        // Validate time format HH:MM
        const timeRegex = /^([0-1][0-9]|2[0-3]):([0-5][0-9])$/;
        if (!timeRegex.test(daySchedule.start) || !timeRegex.test(daySchedule.end)) {
          console.warn(`⚠️ [SalonHoursService] Invalid time format for ${day}`);
          return false;
        }

        // Start time should be less than end time
        const [sh, sm] = daySchedule.start.split(':').map(Number);
        const [eh, em] = daySchedule.end.split(':').map(Number);
        const startMins = sh * 60 + sm;
        const endMins = eh * 60 + em;

        if (startMins >= endMins) {
          console.warn(`⚠️ [SalonHoursService] Start time >= end time for ${day}`);
          return false;
        }

        // Validate pause times if present
        if (daySchedule.pauseStart && daySchedule.pauseEnd) {
          if (!timeRegex.test(daySchedule.pauseStart) || !timeRegex.test(daySchedule.pauseEnd)) {
            console.warn(`⚠️ [SalonHoursService] Invalid pause time format for ${day}`);
            return false;
          }

          const [ps, pms] = daySchedule.pauseStart.split(':').map(Number);
          const [pe, pme] = daySchedule.pauseEnd.split(':').map(Number);
          const pauseStartMins = ps * 60 + pms;
          const pauseEndMins = pe * 60 + pme;

          if (pauseStartMins >= pauseEndMins) {
            console.warn(`⚠️ [SalonHoursService] Pause start >= pause end for ${day}`);
            return false;
          }

          // Pause should be within working hours (with 1 minute buffer)
          if (pauseStartMins < startMins || pauseEndMins > endMins) {
            console.warn(`⚠️ [SalonHoursService] Pause outside working hours for ${day}`);
            console.warn(`   Working: ${String(Math.floor(startMins/60)).padStart(2,'0')}:${String(startMins%60).padStart(2,'0')} - ${String(Math.floor(endMins/60)).padStart(2,'0')}:${String(endMins%60).padStart(2,'0')}`);
            console.warn(`   Pause: ${daySchedule.pauseStart} - ${daySchedule.pauseEnd}`);
            return false;
          }
        } else if (daySchedule.pauseStart || daySchedule.pauseEnd) {
          // One is set but not the other - invalid
          console.warn(`⚠️ [SalonHoursService] Pause incomplete for ${day} - both start and end must be set or both must be empty`);
          return false;
        }
      }
    }

    console.log('✅ [SalonHoursService] Schedule validation passed');
    return true;
  } catch (error) {
    console.error('❌ [SalonHoursService] Validation error:', error.message);
    return false;
  }
};

// ── Helper: Calculate Day Hours ─────────────────────────────────
/**
 * Calculate working hours for a day (excluding pause)
 * @param {Object} daySchedule - Day schedule object
 * @returns {number} Total working hours
 */
export const calculateDayHours = (daySchedule) => {
  if (!daySchedule || !daySchedule.open || !daySchedule.start || !daySchedule.end) {
    return 0;
  }

  const [sh, sm] = daySchedule.start.split(':').map(Number);
  const [eh, em] = daySchedule.end.split(':').map(Number);
  let totalMins = eh * 60 + em - (sh * 60 + sm);

  // Subtract pause if present
  if (daySchedule.pauseStart && daySchedule.pauseEnd) {
    const [ps, pms] = daySchedule.pauseStart.split(':').map(Number);
    const [pe, pme] = daySchedule.pauseEnd.split(':').map(Number);
    const pauseMins = pe * 60 + pme - (ps * 60 + pms);
    totalMins -= pauseMins;
  }

  return totalMins / 60;
};
