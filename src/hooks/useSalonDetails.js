import { useState, useCallback, useEffect } from 'react';
import * as salonDetailsService from '../services/salonDetailsService';

// ═══════════════════════════════════════════════════════════════
// ── SALON DETAILS HOOK ──────────────────────────────────────
// ═══════════════════════════════════════════════════════════════

export const useSalonDetails = (salonId) => {
  const [salon, setSalon] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [schedule, setSchedule] = useState({});
  const [services, setServices] = useState([]);
  const [hasChanges, setHasChanges] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  // ── Load initial salon details ──────────────────────────────
  const loadSalonDetails = useCallback(async () => {
    try {
      console.log('\n✨ [useSalonDetails] LOAD salon details');
      setLoading(true);
      setError(null);

      // Parallel requests
      const [detailsResult, photosResult, hoursResult, servicesResult] = await Promise.all([
        salonDetailsService.getSalonDetails(salonId),
        salonDetailsService.getSalonPhotos(salonId),
        salonDetailsService.getSalonHours(salonId),
        salonDetailsService.getSalonServices(salonId),
      ]);

      setSalon(detailsResult.salon);
      setPhotos(photosResult.photos);
      setSchedule(hoursResult.schedule);
      setServices(servicesResult.services);
      setHasChanges(false);

      console.log(`✅ [useSalonDetails] Loaded all salon data`);
    } catch (err) {
      console.error('❌ [useSalonDetails] Error loading salon details:', err.message);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [salonId]);

  // ── Refresh salon details ──────────────────────────────────
  const refreshSalonDetails = useCallback(async () => {
    try {
      console.log('\n✨ [useSalonDetails] REFRESH salon details');
      setRefreshing(true);
      setError(null);

      // Parallel requests
      const [detailsResult, photosResult, hoursResult, servicesResult] = await Promise.all([
        salonDetailsService.getSalonDetails(salonId),
        salonDetailsService.getSalonPhotos(salonId),
        salonDetailsService.getSalonHours(salonId),
        salonDetailsService.getSalonServices(salonId),
      ]);

      setSalon(detailsResult.salon);
      setPhotos(photosResult.photos);
      setSchedule(hoursResult.schedule);
      setServices(servicesResult.services);

      console.log(`✅ [useSalonDetails] Refreshed all salon data`);
    } catch (err) {
      console.error('❌ [useSalonDetails] Error refreshing salon details:', err.message);
      setError(err.message);
    } finally {
      setRefreshing(false);
    }
  }, [salonId]);

  // ── Update salon info ──────────────────────────────────────
  const updateSalonInfo = useCallback(async (info) => {
    try {
      console.log('\n✨ [useSalonDetails] UPDATE salon info');
      console.log(`   Fields:`, Object.keys(info));

      setSaving(true);
      setError(null);

      const result = await salonDetailsService.updateSalonInfo(salonId, info);

      setSalon(result.salon);
      setHasChanges(false);

      console.log(`✅ [useSalonDetails] Salon info updated`);
      return result;
    } catch (err) {
      console.error('❌ [useSalonDetails] Error updating info:', err.message);
      setError(err.message);
      throw err;
    } finally {
      setSaving(false);
    }
  }, [salonId]);

  // ── Update salon location ──────────────────────────────────
  const updateSalonLocation = useCallback(async (location) => {
    try {
      console.log('\n✨ [useSalonDetails] UPDATE salon location');
      console.log(`   Location: ${location.address}, ${location.city}`);

      setSaving(true);
      setError(null);

      const result = await salonDetailsService.updateSalonLocation(salonId, location);

      setSalon(result.salon);
      setHasChanges(false);

      console.log(`✅ [useSalonDetails] Salon location updated`);
      return result;
    } catch (err) {
      console.error('❌ [useSalonDetails] Error updating location:', err.message);
      setError(err.message);
      throw err;
    } finally {
      setSaving(false);
    }
  }, [salonId]);

  // ── Upload salon photo ────────────────────────────────────
  const uploadPhoto = useCallback(async (photoFile, placeholder = '', order = 1) => {
    try {
      console.log('\n✨ [useSalonDetails] UPLOAD photo');
      console.log(`   Placeholder: "${placeholder}"`);

      setSaving(true);
      setError(null);

      const result = await salonDetailsService.uploadSalonPhoto(salonId, photoFile, placeholder, order);

      // Add to photos array
      setPhotos((prev) => [...prev, result.photo]);

      console.log(`✅ [useSalonDetails] Photo uploaded`);
      return result;
    } catch (err) {
      console.error('❌ [useSalonDetails] Error uploading photo:', err.message);
      setError(err.message);
      throw err;
    } finally {
      setSaving(false);
    }
  }, [salonId]);

  // ── Delete salon photo ────────────────────────────────────
  const deletePhoto = useCallback(async (photoId) => {
    try {
      console.log('\n✨ [useSalonDetails] DELETE photo');
      console.log(`   Photo ID: ${photoId}`);

      setSaving(true);
      setError(null);

      const result = await salonDetailsService.deleteSalonPhoto(salonId, photoId);

      // Remove from photos array
      setPhotos((prev) => prev.filter((p) => p.id !== photoId));

      console.log(`✅ [useSalonDetails] Photo deleted`);
      return result;
    } catch (err) {
      console.error('❌ [useSalonDetails] Error deleting photo:', err.message);
      setError(err.message);
      throw err;
    } finally {
      setSaving(false);
    }
  }, [salonId]);

  // ── Local state update (without saving) ─────────────────────
  const updateSalonLocal = useCallback((updates) => {
    console.log('\n✨ [useSalonDetails] LOCAL update');
    setSalon((prev) => ({ ...prev, ...updates }));
    setHasChanges(true);
  }, []);

  // ── Discard changes ────────────────────────────────────────
  const discardChanges = useCallback(async () => {
    console.log('\n✨ [useSalonDetails] DISCARD changes');
    await loadSalonDetails();
    setHasChanges(false);
  }, [loadSalonDetails]);

  // ── Format schedule display ────────────────────────────────
  const formattedSchedule = useCallback(() => {
    if (!schedule || Object.keys(schedule).length === 0) {
      return { weekdays: 'N/A', saturday: 'N/A', sunday: 'Fermé' };
    }
    return salonDetailsService.formatScheduleDisplay(schedule);
  }, [schedule]);

  // ── Auto-load details on mount ─────────────────────────────
  useEffect(() => {
    if (salonId) {
      console.log('\n🎬 [useSalonDetails] MOUNT - Loading initial data');
      loadSalonDetails();
    }
  }, [salonId]);

  // ═══════════════════════════════════════════════════════════════
  // ── RETURN ────────────────────────────────────────────────────
  // ═══════════════════════════════════════════════════════════════

  return {
    // State
    salon,
    photos,
    schedule,
    services,
    hasChanges,
    loading,
    refreshing,
    saving,
    error,

    // Methods - Data Loading
    loadSalonDetails,
    refreshSalonDetails,

    // Methods - Updates
    updateSalonInfo,
    updateSalonLocation,
    uploadPhoto,
    deletePhoto,
    updateSalonLocal,

    // Methods - Utils
    discardChanges,
    formattedSchedule,
  };
};
