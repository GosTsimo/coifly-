import { useCallback } from 'react';
import { useAuthStore } from '../store/authStore';
import { registerForPushNotifications } from '../services/notificationService';
import { addDevice } from '../services/authService';

/**
 * Hook pour enregistrer le device token après login/register
 * Gère complètement le flux d'enregistrement avec retry logic
 */
export const useDeviceRegistration = () => {
  /**
   * Enregistre le device après une action d'authentification
   * @param {Object} options - {retryCount: number, silent: boolean}
   */
  const registerDevice = useCallback(
    async (options = { retryCount: 0, silent: true }) => {
      try {
        console.log(`[DeviceRegistration] Début de l'enregistrement (tentative ${options.retryCount + 1})`);

        // Étape 1 : Récupérer le token et les infos du device
        // getFCMToken a déjà un retry interne pour SERVICE_NOT_AVAILABLE
        const deviceData = await registerForPushNotifications();

        if (!deviceData) {
          // Si c'est la première tentative, retenter après un délai
          // (Google Play Services peut avoir besoin de temps pour s'initialiser)
          if (options.retryCount < 2) {
            const delay = 5000 * (options.retryCount + 1); // 5s, 10s
            console.log(`[DeviceRegistration] Token indisponible, retry dans ${delay / 1000}s...`);
            await new Promise((resolve) => setTimeout(resolve, delay));
            return registerDevice({ retryCount: options.retryCount + 1, silent: options.silent });
          }
          console.log('[DeviceRegistration] Pas de token disponible après retries (simulateur ou permissions refusées)');
          return { success: false, skipped: true };
        }

        console.log('[DeviceRegistration] Device data reçues:', {
          token_type: deviceData.token_type,
          device_type: deviceData.device_type,
          device_name: deviceData.device_name,
        });

        // Étape 2 : Appeler l'API pour enregistrer le device
        const result = await addDevice(deviceData);

        if (result.success) {
          console.log('[DeviceRegistration] Device enregistré avec succès');
          return { success: true };
        }

        // Cas spécial : Token invalide (401) - Forcer logout
        if (result.unauthorized) {
          console.error('[DeviceRegistration] Token invalide, logout requis');
          // Le logout sera géré par l'intercepteur ou l'app
          return { success: false, unauthorized: true };
        }

        // Erreur 422 : Validation échouée
        if (result.errors && Object.keys(result.errors).length > 0) {
          console.warn('[DeviceRegistration] Erreur de validation:', result.errors);
          return { success: false, validationError: true };
        }

        // Erreur réseau : Retry logic
        if (options.retryCount < 2) {
          console.log(`[DeviceRegistration] Erreur réseau, tentative ${options.retryCount + 2} après 3 secondes...`);
          await new Promise((resolve) => setTimeout(resolve, 3000));
          return registerDevice({ retryCount: options.retryCount + 1, silent: options.silent });
        }

        console.error('[DeviceRegistration] Échec après retry');
        return { success: false, networkError: true };
      } catch (error) {
        console.error('[DeviceRegistration] Erreur non gérée:', error);
        return { success: false, error };
      }
    },
    []
  );

  return { registerDevice };
};

/**
 * Hook wrapper pour utiliser le device registration dans un composant
 */
export const useDeviceRegistrationEffect = () => {
  const { registerDevice } = useDeviceRegistration();
  const { token, deviceRegistered } = useAuthStore();

  const triggerRegistration = useCallback(async () => {
    if (!token || deviceRegistered) {
      console.log('[DeviceRegistrationEffect] Enregistrement ignoré (token ou deviceRegistered)');
      return;
    }

    const result = await registerDevice({ silent: true });

    if (result.success) {
      // Marquer le device comme enregistré dans le store
      useAuthStore.setState({ deviceRegistered: true });
    }
  }, [token, deviceRegistered, registerDevice]);

  return { triggerRegistration };
};
