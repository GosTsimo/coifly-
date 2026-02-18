import { useState, useCallback, useEffect } from 'react';
import {
  getSalonServices,
  createService,
  updateService,
  toggleService,
  deleteService,
} from '../services/salonServicesService';

/**
 * Hook personnalisé pour gérer les services du salon
 * @param {Number} salonId - ID du salon
 * @returns {Object} { services, loading, error, addService, editService, toggleServiceStatus, removeService, refreshServices }
 */
export const useSalonServices = (salonId) => {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  /**
   * Charger tous les services du salon
   */
  const loadServices = useCallback(async () => {
    if (!salonId) {
      console.warn('[useSalonServices] salonId non fourni');
      setLoading(false);
      return;
    }

    try {
      console.log('\n🎯 [useSalonServices] Début loadServices pour salonId:', salonId);
      setLoading(true);
      setError(null);

      const response = await getSalonServices(salonId);

      console.log('\n📦 [useSalonServices] Services reçus et structurés:');
      console.log('   services count:', response.services?.length || 0);
      console.log('   activeCount:', response.activeCount);
      console.log('   total:', response.total);
      console.log('   categories:', response.categories?.length || 0);

      setServices(Array.isArray(response.services) ? response.services : []);
      setError(null);

      console.log('✅ [useSalonServices] État du hook mis à jour avec succès');
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || 'Erreur lors du chargement';
      setError(errorMessage);
      console.error('❌ [useSalonServices] Erreur loadServices:', errorMessage);
      console.error('   Détails complets:', err);
    } finally {
      setLoading(false);
    }
  }, [salonId]);

  /**
   * Ajouter un nouveau service
   * @param {Object} serviceData - { name, description, price, duration, category }
   * @returns {Promise<Boolean>} true si succès
   */
  const addService = useCallback(
    async (serviceData) => {
      try {
        console.log('\n➕ [useSalonServices] Ajout service:', serviceData.name);
        setError(null);

        const response = await createService(salonId, serviceData);

        console.log('✅ [useSalonServices] Service ajouté avec succès');

        // Mettre à jour localement
        setServices((prev) => [...prev, response.service]);
        return true;
      } catch (err) {
        const errorMessage = err.response?.data?.message || err.message || 'Erreur lors de l\'ajout';
        setError(errorMessage);
        console.error('❌ [useSalonServices] Erreur addService:', errorMessage);
        return false;
      }
    },
    [salonId]
  );

  /**
   * Modifier un service
   * @param {Number} serviceId - ID du service
   * @param {Object} serviceData - Données à mettre à jour
   * @returns {Promise<Boolean>} true si succès
   */
  const editService = useCallback(
    async (serviceId, serviceData) => {
      try {
        console.log('\n✏️  [useSalonServices] Modification service #' + serviceId, serviceData.name);
        setError(null);

        const response = await updateService(salonId, serviceId, serviceData);

        console.log('✅ [useSalonServices] Service modifié avec succès');

        // Mettre à jour localement
        setServices((prev) =>
          prev.map((s) => (s.id === serviceId ? response.service : s))
        );
        return true;
      } catch (err) {
        const errorMessage = err.response?.data?.message || err.message || 'Erreur lors de la modification';
        setError(errorMessage);
        console.error('❌ [useSalonServices] Erreur editService:', errorMessage);
        return false;
      }
    },
    [salonId]
  );

  /**
   * Activer ou désactiver un service
   * @param {Number} serviceId - ID du service
   * @param {Boolean} active - État actif/inactif
   * @returns {Promise<Boolean>} true si succès
   */
  const toggleServiceStatus = useCallback(
    async (serviceId, active) => {
      try {
        console.log('\n🔄 [useSalonServices] Basculer service #' + serviceId + ' → ' + (active ? 'actif' : 'inactif'));
        setError(null);

        const response = await toggleService(salonId, serviceId, active);

        console.log('✅ [useSalonServices] Service basculé avec succès');

        // Mettre à jour localement
        setServices((prev) =>
          prev.map((s) => (s.id === serviceId ? response.service : s))
        );
        return true;
      } catch (err) {
        const errorMessage = err.response?.data?.message || err.message || 'Erreur lors du basculement';
        setError(errorMessage);
        console.error('❌ [useSalonServices] Erreur toggleServiceStatus:', errorMessage);
        return false;
      }
    },
    [salonId]
  );

  /**
   * Supprimer un service
   * @param {Number} serviceId - ID du service
   * @returns {Promise<Boolean>} true si succès
   */
  const removeService = useCallback(
    async (serviceId) => {
      try {
        console.log('\n🗑️  [useSalonServices] Suppression service #' + serviceId);
        setError(null);

        const response = await deleteService(salonId, serviceId);

        console.log('✅ [useSalonServices] Service supprimé avec succès');

        // Mettre à jour localement
        setServices((prev) => prev.filter((s) => s.id !== serviceId));
        return true;
      } catch (err) {
        const errorMessage = err.response?.data?.message || err.message || 'Erreur lors de la suppression';
        setError(errorMessage);
        console.error('❌ [useSalonServices] Erreur removeService:', errorMessage);
        return false;
      }
    },
    [salonId]
  );

  /**
   * Calculer les données dérivées utiles
   */
  const stats = {
    totalServices: services.length,
    activeServices: services.filter((s) => s.active).length,
    inactiveServices: services.filter((s) => !s.active).length,
    totalRevenuePotential: services.reduce((sum, s) => sum + (s.price || 0), 0),
    avgPrice: services.length > 0 ? services.reduce((sum, s) => sum + (s.price || 0), 0) / services.length : 0,
    avgDuration: services.length > 0 ? services.reduce((sum, s) => sum + (s.duration || 0), 0) / services.length : 0,
    categoriesCounts: services.reduce((acc, s) => {
      const cat = s.category || 'Autre';
      acc[cat] = (acc[cat] || 0) + 1;
      return acc;
    }, {}),
  };

  /**
   * Charger les services au montage
   */
  useEffect(() => {
    loadServices();
  }, [loadServices]);

  return {
    // State
    services,
    loading,
    error,

    // Stats dérivées
    stats,

    // Méthodes
    addService,
    editService,
    toggleServiceStatus,
    removeService,
    refreshServices: loadServices,
  };
};
