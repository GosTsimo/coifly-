import { useState, useCallback, useEffect } from 'react';
import * as salonHoursService from '../services/salonHoursService';

// ═══════════════════════════════════════════════════════════════
// ── CUSTOM HOOK: useSalonHours ────────────────────────────
// ═══════════════════════════════════════════════════════════════

/**
 * Custom hook for managing salon hours schedule
 * @param {number} salonId - Salon ID
 * @returns {Object} Schedule state and methods
 */
export const useSalonHours = (salonId) => {
  // ── State ────────────────────────────────────────────────
  const [schedule, setSchedule] = useState({
    monday: { open: true, start: '09:00', end: '19:00', pauseStart: '', pauseEnd: '' },
    tuesday: { open: true, start: '09:00', end: '19:00', pauseStart: '', pauseEnd: '' },
    wednesday: { open: true, start: '09:00', end: '19:00', pauseStart: '', pauseEnd: '' },
    thursday: { open: true, start: '09:00', end: '19:00', pauseStart: '', pauseEnd: '' },
    friday: { open: true, start: '09:00', end: '19:00', pauseStart: '', pauseEnd: '' },
    saturday: { open: true, start: '10:00', end: '18:00', pauseStart: '', pauseEnd: '' },
    sunday: { open: false, start: '09:00', end: '19:00', pauseStart: '', pauseEnd: '' },
  });

  const [stats, setStats] = useState({
    openDays: 6,
    closedDays: 1,
    avgHoursPerDay: 9,
    totalWeeklyHours: 54,
  });

  const [hasChanges, setHasChanges] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  // ── Mount: Load initial schedule ───────────────────────────
  useEffect(() => {
    if (!salonId) {
      console.warn('⚠️ [useSalonHours] salonId manquant');
      return;
    }

    console.log('\n╔════════════════════════════════════════════════════════════════╗');
    console.log('║  📱 HOOK: useSalonHours MOUNTED                                 ║');
    console.log('╚════════════════════════════════════════════════════════════════╝');
    console.log('Salon ID:', salonId);

    loadSchedule();
  }, [salonId]);

  // ── Load Schedule from API ───────────────────────────────────
  const loadSchedule = useCallback(async () => {
    if (!salonId) {
      console.warn('⚠️ [useSalonHours] salonId manquant pour loadSchedule');
      setError('salonId manquant');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      console.log('\n⏳ [useSalonHours] Chargement horaires...');

      const { schedule: data, openDays, closedDays } = 
        await salonHoursService.getSalonHours(salonId);

      console.log(`✅ [useSalonHours] Horaires chargés: ${openDays} jours ouverts`);

      // Normalize schedule: ensure pauseStart/pauseEnd are empty strings (not null/undefined)
      const normalizedSchedule = {};
      Object.keys(data).forEach(day => {
        normalizedSchedule[day] = {
          open: data[day]?.open ?? true,
          start: data[day]?.start || '09:00',
          end: data[day]?.end || '19:00',
          pauseStart: data[day]?.pauseStart || '',
          pauseEnd: data[day]?.pauseEnd || '',
        };
      });

      setSchedule(normalizedSchedule);
      
      // Calculate stats
      calculateStats(normalizedSchedule);
      setHasChanges(false);
      setError(null);
    } catch (err) {
      console.error('❌ [useSalonHours] Error loadSchedule:', err.message);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [salonId]);

  // ── Refresh Schedule ──────────────────────────────────────────
  const refreshSchedule = useCallback(async () => {
    if (!salonId) {
      console.warn('⚠️ [useSalonHours] salonId manquant pour refreshSchedule');
      return;
    }

    try {
      console.log('\n🔄 [useSalonHours] Refresh en cours...');

      const { schedule: data } = await salonHoursService.getSalonHours(salonId);

      console.log('✅ [useSalonHours] Refresh terminé');

      // Normalize schedule: ensure pauseStart/pauseEnd are empty strings (not null/undefined)
      const normalizedSchedule = {};
      Object.keys(data).forEach(day => {
        normalizedSchedule[day] = {
          open: data[day]?.open ?? true,
          start: data[day]?.start || '09:00',
          end: data[day]?.end || '19:00',
          pauseStart: data[day]?.pauseStart || '',
          pauseEnd: data[day]?.pauseEnd || '',
        };
      });

      setSchedule(normalizedSchedule);
      calculateStats(normalizedSchedule);
      setHasChanges(false);
      setError(null);
    } catch (err) {
      console.error('❌ [useSalonHours] Error refreshSchedule:', err.message);
      setError(err.message);
    }
  }, [salonId]);

  // ── Calculate Statistics ──────────────────────────────────────
  const calculateStats = useCallback((scheduleData) => {
    const openDays = Object.values(scheduleData).filter(d => d?.open).length;
    const closedDays = 7 - openDays;
    
    let totalHours = 0;
    Object.values(scheduleData).forEach(day => {
      if (day?.open) {
        const hours = salonHoursService.calculateDayHours(day);
        totalHours += hours;
      }
    });

    const avgHours = openDays > 0 ? (totalHours / openDays).toFixed(1) : 0;

    const newStats = {
      openDays,
      closedDays,
      avgHoursPerDay: parseFloat(avgHours),
      totalWeeklyHours: parseFloat(totalHours.toFixed(1)),
    };

    console.log(`📊 [useSalonHours] Stats calculées:`, newStats);
    setStats(newStats);
  }, []);

  // ── Update Day ────────────────────────────────────────────────
  const updateDay = useCallback((dayKey, updates) => {
    console.log(`👆 [useSalonHours] updateDay: ${dayKey}`, updates);

    setSchedule((prev) => {
      const updated = {
        ...prev,
        [dayKey]: { ...prev[dayKey], ...updates },
      };
      
      // Recalculate stats
      calculateStats(updated);
      return updated;
    });

    setHasChanges(true);
    setError(null);
  }, [calculateStats]);

  // ── Toggle Day Open/Closed ────────────────────────────────────
  const toggleDayOpen = useCallback((dayKey) => {
    console.log(`👆 [useSalonHours] toggleDayOpen: ${dayKey}`);

    updateDay(dayKey, { open: !schedule[dayKey]?.open });
  }, [schedule, updateDay]);

  // ── Set Day Start Time ────────────────────────────────────────
  const setDayStart = useCallback((dayKey, time) => {
    console.log(`👆 [useSalonHours] setDayStart: ${dayKey} → ${time}`);

    updateDay(dayKey, { start: time });
  }, [updateDay]);

  // ── Set Day End Time ──────────────────────────────────────────
  const setDayEnd = useCallback((dayKey, time) => {
    console.log(`👆 [useSalonHours] setDayEnd: ${dayKey} → ${time}`);

    updateDay(dayKey, { end: time });
  }, [updateDay]);

  // ── Toggle Pause ──────────────────────────────────────────────
  const togglePause = useCallback((dayKey, enabled) => {
    console.log(`👆 [useSalonHours] togglePause: ${dayKey} → ${enabled}`);

    if (enabled) {
      // Calculate smart defaults: 1 hour pause at midday
      const daySchedule = schedule[dayKey];
      let pauseStart = '13:00';
      let pauseEnd = '14:00';

      if (daySchedule?.start && daySchedule?.end) {
        // Calculate midpoint of working hours
        const [sh, sm] = daySchedule.start.split(':').map(Number);
        const [eh, em] = daySchedule.end.split(':').map(Number);
        const startMins = sh * 60 + sm;
        const endMins = eh * 60 + em;
        const midMins = Math.floor((startMins + endMins) / 2);

        // Set pause as 1 hour centered around midday
        const pauseStartMins = Math.max(startMins + 30, midMins - 30); // At least 30 mins after start
        const pauseEndMins = Math.min(pauseStartMins + 60, endMins); // Max 1 hour, before end time

        pauseStart = `${String(Math.floor(pauseStartMins / 60)).padStart(2, '0')}:${String(pauseStartMins % 60).padStart(2, '0')}`;
        pauseEnd = `${String(Math.floor(pauseEndMins / 60)).padStart(2, '0')}:${String(pauseEndMins % 60).padStart(2, '0')}`;
      }

      console.log(`   ⏸ Smart pause: ${pauseStart} - ${pauseEnd}`);
      updateDay(dayKey, { pauseStart, pauseEnd });
    } else {
      updateDay(dayKey, { pauseStart: '', pauseEnd: '' });
    }
  }, [schedule, updateDay]);

  // ── Set Pause Start Time ──────────────────────────────────────
  const setPauseStart = useCallback((dayKey, time) => {
    console.log(`👆 [useSalonHours] setPauseStart: ${dayKey} → ${time}`);

    updateDay(dayKey, { pauseStart: time });
  }, [updateDay]);

  // ── Set Pause End Time ────────────────────────────────────────
  const setPauseEnd = useCallback((dayKey, time) => {
    console.log(`👆 [useSalonHours] setPauseEnd: ${dayKey} → ${time}`);

    updateDay(dayKey, { pauseEnd: time });
  }, [updateDay]);

  // ── Copy Day to All Open Days ─────────────────────────────────
  const copyDayToAll = useCallback((sourceDay) => {
    console.log(`👆 [useSalonHours] copyDayToAll: ${sourceDay}`);

    const sourceSchedule = schedule[sourceDay];
    
    setSchedule((prev) => {
      const updated = { ...prev };
      
      Object.keys(updated).forEach((day) => {
        if (day !== sourceDay && updated[day]?.open) {
          updated[day] = {
            ...updated[day],
            start: sourceSchedule.start,
            end: sourceSchedule.end,
            pauseStart: sourceSchedule.pauseStart,
            pauseEnd: sourceSchedule.pauseEnd,
          };
        }
      });
      
      // Recalculate stats
      calculateStats(updated);
      return updated;
    });

    setHasChanges(true);
  }, [schedule, calculateStats]);

  // ── Copy Monday to All ────────────────────────────────────────
  const copyMondayToAll = useCallback(() => {
    console.log('👆 [useSalonHours] copyMondayToAll');

    copyDayToAll('monday');
  }, [copyDayToAll]);

  // ── Save Schedule ─────────────────────────────────────────────
  const saveSchedule = useCallback(async () => {
    if (!salonId) {
      console.warn('⚠️ [useSalonHours] salonId manquant pour saveSchedule');
      setError('salonId manquant');
      return;
    }

    try {
      setSaving(true);
      setError(null);

      console.log('\n⏳ [useSalonHours] Sauvegarde en cours...');

      // Validate before saving
      if (!salonHoursService.validateSchedule(schedule)) {
        throw new Error('Horaires invalides - vérifiez que les pauses sont dans les heures de travail');
      }

      // Normalize schedule before sending
      const scheduleToSave = {};
      Object.keys(schedule).forEach(day => {
        scheduleToSave[day] = {
          open: schedule[day]?.open ?? true,
          start: schedule[day]?.start || '09:00',
          end: schedule[day]?.end || '19:00',
          pauseStart: schedule[day]?.pauseStart || '',
          pauseEnd: schedule[day]?.pauseEnd || '',
        };
      });

      const { schedule: savedSchedule } = await salonHoursService.updateSalonHours(
        salonId,
        scheduleToSave
      );

      console.log('✅ [useSalonHours] Sauvegarde réussie');

      setSchedule(savedSchedule);
      calculateStats(savedSchedule);
      setHasChanges(false);
      setError(null);

      return { success: true, message: 'Horaires enregistrés avec succès' };
    } catch (err) {
      console.error('❌ [useSalonHours] Error saveSchedule:', err.message);
      setError(err.message);

      return { success: false, message: err.message };
    } finally {
      setSaving(false);
    }
  }, [salonId, schedule, calculateStats]);

  // ── Get Day Hours ─────────────────────────────────────────────
  const getDayHours = useCallback((dayKey) => {
    return salonHoursService.calculateDayHours(schedule[dayKey]);
  }, [schedule]);

  // ── Validate Schedule ─────────────────────────────────────────
  const isScheduleValid = useCallback(() => {
    return salonHoursService.validateSchedule(schedule);
  }, [schedule]);

  // ── Reset to Initial ──────────────────────────────────────────
  const resetToInitial = useCallback(() => {
    console.log('👆 [useSalonHours] resetToInitial');

    loadSchedule();
  }, [loadSchedule]);

  // ── Return hook state and methods ──────────────────────────────
  return {
    // State
    schedule,
    stats,
    hasChanges,
    loading,
    saving,
    error,

    // Methods
    loadSchedule,
    refreshSchedule,
    updateDay,
    toggleDayOpen,
    setDayStart,
    setDayEnd,
    togglePause,
    setPauseStart,
    setPauseEnd,
    copyDayToAll,
    copyMondayToAll,
    saveSchedule,
    getDayHours,
    isScheduleValid,
    resetToInitial,
  };
};
