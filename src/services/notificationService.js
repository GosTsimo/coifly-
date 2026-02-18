import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';

/**
 * Service des notifications - Gestion du token Firebase et permissions
 */

/**
 * Configure les paramètres des notifications
 */
export const configureNotifications = async () => {
  try {
    // Configuration des notifications
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      }),
    });

    console.log('[Notifications] Configuration complétée');
  } catch (error) {
    console.error('[Notifications] Erreur de configuration:', error);
  }
};

/**
 * Demande la permission d'envoyer des notifications
 * @returns {Promise<boolean>} true si permission accordée
 */
export const requestNotificationPermissions = async () => {
  try {
    // Vérifier si c'est un appareil réel (pas un simulateur)
    if (!Device.isDevice) {
      console.log('[Notifications] Simulateur détecté, permissions non nécessaires');
      return false;
    }

    // Android 13+ : demande via popup système
    const { status: existingStatus } =
      await Notifications.getPermissionsAsync();

    let finalStatus = existingStatus;

    // Demander les permissions si nécessaire
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('[Notifications] Permission refusée par l\'utilisateur');
      return false;
    }

    console.log('[Notifications] Permission accordée');
    return true;
  } catch (error) {
    console.error('[Notifications] Erreur lors de la demande de permission:', error);
    return false;
  }
};

/**
 * Récupère le token Expo Push
 * @returns {Promise<string|null>} Token ou null si erreur
 */
export const getDeviceToken = async () => {
  try {
    // Vérifier si c'est un appareil réel
    if (!Device.isDevice) {
      console.log('[Notifications] Simulateur détecté, token non disponible');
      return null;
    }

    // Obtenir le projectId depuis app.json
    const projectId =
      Constants.expoConfig?.eas?.projectId ||
      Constants.expoConfig?.extra?.eas?.projectId ||
      '62a0dce0-cee9-41c5-87d0-0b4388b4d2d8'; // Fallback projectId

    if (!projectId) {
      throw new Error(
        'projectId manquant. Assurez-vous que projectId est configuré dans app.json sous "eas.projectId"'
      );
    }

    console.log('[Notifications] Utilisation du projectId:', projectId);

    // Récupérer le token Expo Push
    const token = await Notifications.getExpoPushTokenAsync({
      projectId,
    });

    console.log('[Notifications] Token récupéré:', token.data);
    return token.data;
  } catch (error) {
    console.error('[Notifications] Erreur lors de la récupération du token:', error.message);
    return null;
  }
};

/**
 * Récupère les infos du device
 * @returns {Promise<Object>} {type: 'android'|'ios', name: string|null}
 */
export const getDeviceInfo = async () => {
  try {
    const type = Device.osName === 'iOS' ? 'ios' : 'android';

    // Récupérer le nom du device si disponible
    const name = Device.deviceName || null;

    console.log('[Notifications] Info device:', { type, name });

    return {
      device_type: type,
      device_name: name,
    };
  } catch (error) {
    console.error('[Notifications] Erreur lors de la récupération des infos device:', error);
    return {
      device_type: Device.osName === 'iOS' ? 'ios' : 'android',
      device_name: null,
    };
  }
};

/**
 * Logique complète pour obtenir le token avec permissions
 * @returns {Promise<{token: string, deviceType: string, deviceName: string|null}|null>}
 */
export const registerForPushNotifications = async () => {
  try {
    console.log('[Notifications] Début de l\'enregistrement...');

    // Étape 1 : Vérifier si c'est un appareil réel
    if (!Device.isDevice) {
      console.log('[Notifications] Simulateur détecté, enregistrement ignoré');
      return null;
    }

    // Étape 2 : Demander les permissions
    const permissionGranted = await requestNotificationPermissions();

    if (!permissionGranted) {
      console.log('[Notifications] Permissions non accordées, enregistrement annulé');
      return null;
    }

    // Étape 3 : Récupérer le token
    const token = await getDeviceToken();

    if (!token) {
      console.error('[Notifications] Impossible de récupérer le token');
      return null;
    }

    // Étape 4 : Récupérer les infos du device
    const deviceInfo = await getDeviceInfo();

    const result = {
      device_token: token,
      ...deviceInfo,
    };

    console.log('[Notifications] Enregistrement réussi:', result);
    return result;
  } catch (error) {
    console.error('[Notifications] Erreur lors de l\'enregistrement:', error);
    return null;
  }
};

/**
 * Envoie une notification de test (pour développement)
 */
export const sendTestNotification = async () => {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'BeautyBooking',
        body: 'Notifications activées avec succès',
        data: { test: true },
      },
      trigger: {
        seconds: 1,
      },
    });

    console.log('[Notifications] Notification de test envoyée');
  } catch (error) {
    console.error('[Notifications] Erreur lors de l\'envoi de la notification de test:', error);
  }
};

/**
 * Écoute les notifications entrantes
 * @param {function} handler - Fonction appelée quand une notification arrive
 */
export const setupNotificationListeners = (handler) => {
  try {
    // Notification reçue
    const subscription1 = Notifications.addNotificationReceivedListener(
      (notification) => {
        console.log('[Notifications] Reçue:', notification);
        handler?.(notification);
      }
    );

    // Notification cliquée
    const subscription2 = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        console.log('[Notifications] Réponse:', response);
        handler?.(response);
      }
    );

    // Retourner fonction pour supprimer les listeners
    return () => {
      subscription1.remove();
      subscription2.remove();
    };
  } catch (error) {
    console.error('[Notifications] Erreur lors de la configuration des listeners:', error);
    return null;
  }
};
