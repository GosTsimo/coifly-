import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import * as SplashScreen from 'expo-splash-screen';
import AppNavigator from './src/navigation/AppNavigator';
import { useAuthStore } from './src/store/authStore';
import { configureNotifications } from './src/services/notificationService';

// Garder le splash screen visible pendant l'initialisation
SplashScreen.preventAutoHideAsync().catch(() => {});

export default function App() {
  const initializeAuth = useAuthStore((state) => state.initializeAuth);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  useEffect(() => {
    // Initialiser l'authentification et les notifications au démarrage
    const init = async () => {
      try {
        // Initialisation de l'authentification (charge depuis AsyncStorage)
        await initializeAuth();

        // Configuration des notifications
        await configureNotifications();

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

  return (
    <NavigationContainer>
      <AppNavigator isAuthenticated={isAuthenticated} />
    </NavigationContainer>
  );
}
