import React, { useEffect, useState, useRef } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import * as Linking from 'expo-linking';
import * as SplashScreen from 'expo-splash-screen';
import AppNavigator from './src/navigation/AppNavigator';
import { useAuthStore } from './src/store/authStore';
import {
  configureNotifications,
  setupNotificationListeners,
  getInitialNotification,
} from './src/services/notificationService';

// Garder le splash screen visible pendant l'initialisation
SplashScreen.preventAutoHideAsync().catch(() => {});

const linking = {
  prefixes: [
    Linking.createURL('/'),
    'coifly://',
    'https://coifly.app',
    'https://www.coifly.app',
  ],
  config: {
    screens: {
      SalonDetail: 'salon/:slug',
    },
  },
};

export default function App() {
  const initializeAuth = useAuthStore((state) => state.initializeAuth);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const navigationRef = useRef(null);

  useEffect(() => {
    // Initialiser l'authentification et les notifications au démarrage
    const init = async () => {
      try {
        // Initialisation de l'authentification (charge depuis AsyncStorage)
        await initializeAuth();

        // Configuration des notifications Firebase (canaux, handler foreground)
        await configureNotifications();

        // Vérifier si l'app a été ouverte depuis une notification
        const initialNotification = await getInitialNotification();
        if (initialNotification) {
          const data = initialNotification.notification.request.content.data;
          console.log('[App] Ouverte depuis notification, type:', data?.type);
          // TODO: Naviguer vers l'écran approprié selon data.type
        }

        // Masquer le splash screen après initialisation
        await SplashScreen.hideAsync();
      } catch (error) {
        console.error('[App] Erreur lors de l\'initialisation:', error);
        // Masquer le splash screen même en cas d'erreur
        await SplashScreen.hideAsync().catch(() => {});
      }
    };

    init();
  }, []);

  // Configurer les listeners de notifications
  useEffect(() => {
    const cleanup = setupNotificationListeners({
      onNotification: (notification) => {
        // Notification reçue en foreground
        const data = notification.request.content.data;
        console.log('[App] Notification foreground:', data?.type);
      },
      onNotificationResponse: (response) => {
        // L'utilisateur a cliqué sur une notification
        const data = response.notification.request.content.data;
        console.log('[App] Notification cliquée:', data?.type);

        // Navigation selon le type de notification
        if (navigationRef.current) {
          handleNotificationNavigation(data, navigationRef.current);
        }
      },
    });

    return () => {
      if (cleanup) cleanup();
    };
  }, []);

  return (
    <NavigationContainer ref={navigationRef} linking={linking}>
      <AppNavigator isAuthenticated={isAuthenticated} />
    </NavigationContainer>
  );
}

/**
 * Gère la navigation après un clic sur une notification
 * @param {Object} data - Données de la notification (contient type, ids, etc.)
 * @param {Object} navigation - Référence de navigation
 */
function handleNotificationNavigation(data, navigation) {
  if (!data?.type) return;

  try {
    switch (data.type) {
      case 'booking_confirmed':
      case 'booking_cancelled':
      case 'booking_reminder':
      case 'booking_completed':
      case 'booking_modified':
        navigation.navigate('MyBookings');
        break;

      case 'salon_new_booking':
      case 'salon_booking_cancelled':
        navigation.navigate('SalonBookings');
        break;

      case 'salon_new_review':
        navigation.navigate('SalonReviews');
        break;

      case 'promotion_new':
        // Naviguer vers le salon en promotion
        if (data.salon_id) {
          navigation.navigate('SalonDetail', { salonId: data.salon_id });
        }
        break;

      default:
        console.log('[App] Type de notification non géré pour la navigation:', data.type);
        break;
    }
  } catch (error) {
    console.error('[App] Erreur lors de la navigation depuis notification:', error);
  }
}
