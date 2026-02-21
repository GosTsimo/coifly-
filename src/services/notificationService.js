import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { NOTIFICATION_CHANNELS, NOTIFICATION_TYPES } from '../config/firebase';

/**
 * Service des notifications - Firebase Cloud Messaging (FCM) via expo-notifications
 * 
 * Architecture :
 * - expo-notifications gère la couche native (FCM sur Android, APNs sur iOS)
 * - Les tokens FCM natifs sont récupérés via getDevicePushTokenAsync()
 * - Les canaux Android sont configurés automatiquement
 * - Les listeners gèrent les notifications foreground/background/killed
 */

// ═══════════════════════════════════════════════════════════════
// ── CONFIGURATION ───────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════

/**
 * Configure les paramètres globaux des notifications
 * Appelé au démarrage de l'application dans App.js
 */
export const configureNotifications = async () => {
  try {
    // 1. Configurer le handler de notifications foreground
    Notifications.setNotificationHandler({
      handleNotification: async (notification) => {
        const data = notification.request.content.data;
        const type = data?.type;

        console.log('[FCM] Notification reçue en foreground, type:', type);

        // Personnaliser le comportement selon le type de notification
        return {
          shouldShowAlert: true,
          shouldPlaySound: true,
          shouldSetBadge: true,
          priority: Notifications.AndroidNotificationPriority.HIGH,
        };
      },
    });

    // 2. Configurer les canaux Android (Android 8+)
    if (Platform.OS === 'android') {
      await setupAndroidNotificationChannels();
    }

    console.log('[FCM] Configuration des notifications complétée');
  } catch (error) {
    console.error('[FCM] Erreur de configuration:', error);
  }
};

/**
 * Configure les canaux de notification Android
 * Chaque canal a ses propres paramètres de son, vibration, importance
 */
const setupAndroidNotificationChannels = async () => {
  try {
    const channels = Object.values(NOTIFICATION_CHANNELS);

    for (const channel of channels) {
      await Notifications.setNotificationChannelAsync(channel.id, {
        name: channel.name,
        description: channel.description,
        importance: channel.importance,
        sound: channel.sound,
        vibrationPattern: channel.vibrationPattern,
        lightColor: channel.lightColor,
        enableLights: true,
        enableVibrate: true,
        showBadge: true,
      });

      console.log(`[FCM] Canal Android créé: ${channel.id} (${channel.name})`);
    }

    console.log('[FCM] Tous les canaux Android configurés');
  } catch (error) {
    console.error('[FCM] Erreur lors de la création des canaux Android:', error);
  }
};

// ═══════════════════════════════════════════════════════════════
// ── PERMISSIONS ─────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════

/**
 * Demande la permission d'envoyer des notifications
 * @returns {Promise<boolean>} true si permission accordée
 */
export const requestNotificationPermissions = async () => {
  try {
    // Vérifier si c'est un appareil réel (pas un simulateur)
    if (!Device.isDevice) {
      console.log('[FCM] Simulateur détecté, permissions non nécessaires');
      return false;
    }

    // Vérifier le statut actuel des permissions
    const { status: existingStatus } =
      await Notifications.getPermissionsAsync();

    let finalStatus = existingStatus;

    // Demander les permissions si pas encore accordées
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync({
        ios: {
          allowAlert: true,
          allowBadge: true,
          allowSound: true,
          allowAnnouncements: true,
        },
      });
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('[FCM] Permission refusée par l\'utilisateur');
      return false;
    }

    console.log('[FCM] Permission accordée');
    return true;
  } catch (error) {
    console.error('[FCM] Erreur lors de la demande de permission:', error);
    return false;
  }
};

// ═══════════════════════════════════════════════════════════════
// ── TOKEN FCM ───────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════

/**
 * Récupère le token FCM natif (Firebase Cloud Messaging)
 * Ce token est utilisé côté serveur pour envoyer des notifications push via FCM
 * 
 * Inclut un mécanisme de retry avec backoff exponentiel pour gérer
 * l'erreur SERVICE_NOT_AVAILABLE qui survient quand Google Play Services
 * n'est pas encore prêt (fréquent au premier lancement).
 * 
 * @param {number} maxRetries - Nombre maximum de tentatives (défaut: 3)
 * @returns {Promise<string|null>} Token FCM natif ou null si erreur
 */
export const getFCMToken = async (maxRetries = 3) => {
  if (!Device.isDevice) {
    console.log('[FCM] Simulateur détecté, token FCM non disponible');
    return null;
  }

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`[FCM] Tentative ${attempt}/${maxRetries} de récupération du token...`);

      // Récupérer le token push natif (FCM sur Android, APNs sur iOS)
      const tokenData = await Notifications.getDevicePushTokenAsync();

      console.log('[FCM] Token FCM natif récupéré:', tokenData.data);
      console.log('[FCM] Type de token:', tokenData.type); // 'android' ou 'ios'

      return tokenData.data;
    } catch (error) {
      const isServiceUnavailable =
        error.message?.includes('SERVICE_NOT_AVAILABLE') ||
        error.message?.includes('TOO_MANY_REGISTRATIONS') ||
        error.message?.includes('AUTHENTICATION_FAILED');

      console.warn(
        `[FCM] Tentative ${attempt}/${maxRetries} échouée:`,
        error.message
      );

      // Si c'est une erreur récupérable et qu'on a encore des tentatives
      if (isServiceUnavailable && attempt < maxRetries) {
        const delay = Math.min(1000 * Math.pow(2, attempt - 1), 10000); // 1s, 2s, 4s... max 10s
        console.log(`[FCM] Retry dans ${delay / 1000}s (Google Play Services pas encore prêt)...`);
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      }

      console.error('[FCM] Erreur lors de la récupération du token FCM:', error.message);
      return null;
    }
  }

  return null;
};

/**
 * Récupère le token Expo Push (optionnel - pour utiliser le service Expo Push)
 * @returns {Promise<string|null>} Token Expo Push ou null si erreur
 */
export const getExpoPushToken = async () => {
  try {
    if (!Device.isDevice) {
      console.log('[FCM] Simulateur détecté, token Expo non disponible');
      return null;
    }

    const projectId =
      Constants.expoConfig?.eas?.projectId ||
      Constants.expoConfig?.extra?.eas?.projectId;

    if (!projectId) {
      console.warn('[FCM] projectId manquant, impossible de récupérer le token Expo Push');
      return null;
    }

    const token = await Notifications.getExpoPushTokenAsync({ projectId });

    console.log('[FCM] Token Expo Push récupéré:', token.data);
    return token.data;
  } catch (error) {
    console.error('[FCM] Erreur lors de la récupération du token Expo:', error.message);
    return null;
  }
};

/**
 * Récupère le token principal pour l'enregistrement côté serveur
 * Priorité : Token FCM natif > Token Expo Push
 * 
 * @returns {Promise<string|null>} Token ou null
 */
export const getDeviceToken = async () => {
  try {
    // Essayer d'abord le token FCM natif
    const fcmToken = await getFCMToken();
    if (fcmToken) {
      return fcmToken;
    }

    // Fallback sur le token Expo Push
    console.log('[FCM] Fallback sur le token Expo Push');
    const expoToken = await getExpoPushToken();
    return expoToken;
  } catch (error) {
    console.error('[FCM] Erreur lors de la récupération du token:', error.message);
    return null;
  }
};

// ═══════════════════════════════════════════════════════════════
// ── DEVICE INFO ─────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════

/**
 * Récupère les infos du device pour l'enregistrement côté serveur
 * @returns {Promise<Object>} {device_type, device_name, platform_version}
 */
export const getDeviceInfo = async () => {
  try {
    const type = Platform.OS === 'ios' ? 'ios' : 'android';
    const name = Device.deviceName || null;
    const platformVersion = Platform.Version?.toString() || null;

    console.log('[FCM] Info device:', { type, name, platformVersion });

    return {
      device_type: type,
      device_name: name,
      platform_version: platformVersion,
    };
  } catch (error) {
    console.error('[FCM] Erreur lors de la récupération des infos device:', error);
    return {
      device_type: Platform.OS === 'ios' ? 'ios' : 'android',
      device_name: null,
      platform_version: null,
    };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── ENREGISTREMENT COMPLET ──────────────────────────────────
// ═══════════════════════════════════════════════════════════════

/**
 * Logique complète pour obtenir le token FCM avec permissions
 * Appelé après login/register pour enregistrer le device côté serveur
 * 
 * @returns {Promise<{device_token: string, device_type: string, device_name: string|null, token_type: string}|null>}
 */
export const registerForPushNotifications = async () => {
  try {
    console.log('[FCM] Début de l\'enregistrement push...');

    // Étape 1 : Vérifier si c'est un appareil réel
    if (!Device.isDevice) {
      console.log('[FCM] Simulateur détecté, enregistrement ignoré');
      return null;
    }

    // Étape 2 : Demander les permissions
    const permissionGranted = await requestNotificationPermissions();

    if (!permissionGranted) {
      console.log('[FCM] Permissions non accordées, enregistrement annulé');
      return null;
    }

    // Étape 3 : Récupérer le token FCM natif (avec retry intégré)
    const fcmToken = await getFCMToken(3);

    if (!fcmToken) {
      // Fallback : essayer le token Expo Push
      console.warn('[FCM] Token FCM indisponible, tentative avec Expo Push Token...');
      const expoToken = await getExpoPushToken();

      if (!expoToken) {
        console.error('[FCM] Aucun token disponible (FCM ni Expo)');
        return null;
      }

      const deviceInfo = await getDeviceInfo();
      const fallbackResult = {
        device_token: expoToken,
        token_type: 'expo', // Indiquer au serveur que c'est un token Expo
        ...deviceInfo,
      };

      console.log('[FCM] Enregistrement avec token Expo:', {
        ...fallbackResult,
        device_token: fallbackResult.device_token.substring(0, 20) + '...',
      });

      return fallbackResult;
    }

    // Étape 4 : Récupérer les infos du device
    const deviceInfo = await getDeviceInfo();

    const result = {
      device_token: fcmToken,
      token_type: 'fcm', // Indiquer au serveur que c'est un token FCM
      ...deviceInfo,
    };

    console.log('[FCM] Enregistrement réussi:', {
      ...result,
      device_token: result.device_token.substring(0, 20) + '...', // Masquer le token dans les logs
    });

    return result;
  } catch (error) {
    console.error('[FCM] Erreur lors de l\'enregistrement:', error);
    return null;
  }
};

// ═══════════════════════════════════════════════════════════════
// ── LISTENERS ───────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════

/**
 * Configure les listeners de notifications
 * Gère 3 cas :
 * - Foreground : notification reçue pendant que l'app est ouverte
 * - Background/Killed : l'utilisateur clique sur la notification
 * - Token refresh : le token FCM est renouvelé
 * 
 * @param {Object} handlers - {onNotification, onNotificationResponse, onTokenRefresh}
 * @returns {Function} Fonction cleanup pour supprimer les listeners
 */
export const setupNotificationListeners = (handlers = {}) => {
  const {
    onNotification,
    onNotificationResponse,
    onTokenRefresh,
  } = handlers;

  const subscriptions = [];

  try {
    // 1. Notification reçue en foreground
    const receivedSub = Notifications.addNotificationReceivedListener(
      (notification) => {
        const data = notification.request.content.data;
        console.log('[FCM] Notification reçue en foreground:', {
          title: notification.request.content.title,
          type: data?.type,
        });

        onNotification?.(notification);
      }
    );
    subscriptions.push(receivedSub);

    // 2. Notification cliquée (background/killed)
    const responseSub = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const data = response.notification.request.content.data;
        console.log('[FCM] Notification cliquée:', {
          title: response.notification.request.content.title,
          type: data?.type,
          actionId: response.actionIdentifier,
        });

        onNotificationResponse?.(response);
      }
    );
    subscriptions.push(responseSub);

    // 3. Écouter le rafraîchissement du token FCM
    // Le token peut changer si l'utilisateur désinstalle/réinstalle, 
    // efface les données, ou après certaines mises à jour
    if (onTokenRefresh) {
      // Vérifier périodiquement si le token a changé
      // Note : expo-notifications ne fournit pas de listener natif pour le refresh
      // Le refresh est géré côté serveur ou au prochain lancement
      console.log('[FCM] Token refresh handler enregistré (sera vérifié au prochain lancement)');
    }

    console.log('[FCM] Listeners configurés avec succès');

    // Retourner fonction cleanup
    return () => {
      subscriptions.forEach((sub) => sub.remove());
      console.log('[FCM] Listeners supprimés');
    };
  } catch (error) {
    console.error('[FCM] Erreur lors de la configuration des listeners:', error);
    return () => {
      subscriptions.forEach((sub) => sub.remove());
    };
  }
};

/**
 * Récupère la notification qui a ouvert l'app (si lancée depuis une notification)
 * Utile pour la navigation vers l'écran approprié au démarrage
 * 
 * @returns {Promise<Object|null>} Réponse de notification ou null
 */
export const getInitialNotification = async () => {
  try {
    const response = await Notifications.getLastNotificationResponseAsync();

    if (response) {
      const data = response.notification.request.content.data;
      console.log('[FCM] App ouverte depuis notification:', {
        title: response.notification.request.content.title,
        type: data?.type,
      });
      return response;
    }

    return null;
  } catch (error) {
    console.error('[FCM] Erreur lors de la récupération de la notification initiale:', error);
    return null;
  }
};

// ═══════════════════════════════════════════════════════════════
// ── UTILITAIRES ─────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════

/**
 * Envoie une notification locale de test (pour développement)
 * @param {string} channelId - ID du canal Android (défaut: 'default')
 */
export const sendTestNotification = async (channelId = 'default') => {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '🎉 coifly - Test FCM',
        body: 'Les notifications Firebase sont configurées avec succès !',
        data: { type: 'test', test: true },
        sound: 'default',
        ...(Platform.OS === 'android' && { channelId }),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 2,
      },
    });

    console.log('[FCM] Notification de test envoyée');
  } catch (error) {
    console.error('[FCM] Erreur lors de l\'envoi de la notification de test:', error);
  }
};

/**
 * Réinitialise le badge de l'application (iOS)
 */
export const resetBadgeCount = async () => {
  try {
    await Notifications.setBadgeCountAsync(0);
    console.log('[FCM] Badge réinitialisé');
  } catch (error) {
    console.error('[FCM] Erreur lors de la réinitialisation du badge:', error);
  }
};

/**
 * Récupère le nombre actuel de badges
 * @returns {Promise<number>} Nombre de badges
 */
export const getBadgeCount = async () => {
  try {
    const count = await Notifications.getBadgeCountAsync();
    return count;
  } catch (error) {
    console.error('[FCM] Erreur lors de la récupération du badge count:', error);
    return 0;
  }
};

/**
 * Annule toutes les notifications programmées
 */
export const cancelAllScheduledNotifications = async () => {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    console.log('[FCM] Toutes les notifications programmées annulées');
  } catch (error) {
    console.error('[FCM] Erreur lors de l\'annulation des notifications:', error);
  }
};

/**
 * Détermine le canal Android approprié selon le type de notification
 * @param {string} notificationType - Type de notification (de NOTIFICATION_TYPES)
 * @returns {string} ID du canal Android
 */
export const getChannelForNotificationType = (notificationType) => {
  switch (notificationType) {
    case NOTIFICATION_TYPES.BOOKING_CONFIRMED:
    case NOTIFICATION_TYPES.BOOKING_CANCELLED:
    case NOTIFICATION_TYPES.BOOKING_REMINDER:
    case NOTIFICATION_TYPES.BOOKING_COMPLETED:
    case NOTIFICATION_TYPES.BOOKING_MODIFIED:
    case NOTIFICATION_TYPES.SALON_NEW_BOOKING:
    case NOTIFICATION_TYPES.SALON_BOOKING_CANCELLED:
      return NOTIFICATION_CHANNELS.BOOKINGS.id;

    case NOTIFICATION_TYPES.PROMOTION_NEW:
      return NOTIFICATION_CHANNELS.PROMOTIONS.id;

    case NOTIFICATION_TYPES.SALON_NEW_REVIEW:
      return NOTIFICATION_CHANNELS.MESSAGES.id;

    default:
      return NOTIFICATION_CHANNELS.DEFAULT.id;
  }
};
