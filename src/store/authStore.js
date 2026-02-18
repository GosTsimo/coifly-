import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { registerUser, loginUser, logoutUser, addDevice } from '../services/authService';

/**
 * Store Zustand pour l'authentification
 */
export const useAuthStore = create((set) => ({
  // State
  user: null,
  token: null,
  isAuthenticated: false,
  loading: false,
  error: null,
  deviceRegistered: false,

  // Actions
  /**
   * Initialise le store depuis AsyncStorage
   */
  initializeAuth: async () => {
    try {
      const [storedToken, storedUser] = await Promise.all([
        AsyncStorage.getItem('authToken'),
        AsyncStorage.getItem('authUser'),
      ]);

      if (storedToken) {
        const user = storedUser ? JSON.parse(storedUser) : null;
        set({
          token: storedToken,
          user,
          isAuthenticated: !!storedToken,
        });
      }
    } catch (error) {
      console.error('Erreur lors de l\'initialisation du store:', error);
    }
  },

  /**
   * Enregistre un nouvel utilisateur
   */
  register: async (userData) => {
    console.log('[authStore] 🚀 register appelé avec:', userData);
    set({ loading: true, error: null });

    try {
      console.log('[authStore] 📡 Appel registerUser...');
      const result = await registerUser(userData);
      console.log('[authStore] 📤 Réponse registerUser:', result);

      if (result.success) {
        const { user, token } = result.data;

        console.log('[authStore] ✅ Inscription réussie, stockage des données...');
        // Stocker en AsyncStorage
        await Promise.all([
          AsyncStorage.setItem('authToken', token),
          AsyncStorage.setItem('authUser', JSON.stringify(user)),
        ]);

        set({
          user,
          token,
          isAuthenticated: true,
          loading: false,
          error: null,
        });

        console.log('[authStore] ✅ State mis à jour, retour du résultat');
        return {
          success: true,
          user,
          token,
        };
      } else {
        set({
          error: result.errors || { general: result.message },
          loading: false,
        });

        return {
          success: false,
          errors: result.errors || { general: result.message },
        };
      }
    } catch (error) {      console.error('[authStore] ❌ Erreur exception lors de l\'inscription:', error);      const errorMessage = 'Une erreur est survenue. Veuillez réessayer.';
      set({
        error: { general: errorMessage },
        loading: false,
      });

      return {
        success: false,
        errors: { general: errorMessage },
      };
    }
  },

  /**
   * Connecte un utilisateur existant
   */
  login: async (emailOrPhone, password) => {
    set({ loading: true, error: null });

    try {
      const result = await loginUser(emailOrPhone, password);

      if (result.success) {
        const { user, token } = result.data;

        // Stocker en AsyncStorage
        await Promise.all([
          AsyncStorage.setItem('authToken', token),
          AsyncStorage.setItem('authUser', JSON.stringify(user)),
        ]);

        set({
          user,
          token,
          isAuthenticated: true,
          loading: false,
          error: null,
        });

        return {
          success: true,
          user,
          token,
        };
      } else {
        set({
          error: result.errors || { general: result.message },
          loading: false,
        });

        return {
          success: false,
          errors: result.errors || { general: result.message },
        };
      }
    } catch (error) {
      const errorMessage = 'Une erreur est survenue. Veuillez réessayer.';
      set({
        error: { general: errorMessage },
        loading: false,
      });

      return {
        success: false,
        errors: { general: errorMessage },
      };
    }
  },

  /**
   * Définit l'utilisateur
   */
  setUser: (user) => {
    set({ user });
  },

  /**
   * Définit le token
   */
  setToken: (token) => {
    set({ token });
  },

  /**
   * Enregistre le device pour les notifications push
   */
  registerDevice: async (deviceData) => {
    try {
      if (!deviceData || !deviceData.device_token) {
        console.log('[AuthStore] Pas de device data, enregistrement ignoré');
        return { success: false, skipped: true };
      }

      console.log('[AuthStore] Enregistrement du device...');

      const result = await addDevice(deviceData);

      if (result.success) {
        console.log('[AuthStore] Device enregistré avec succès');
        set({ deviceRegistered: true });
        return { success: true };
      }

      if (result.unauthorized) {
        console.error('[AuthStore] Token invalide, logout requis');
        // Trigger logout automatiquement
        useAuthStore.getState().logout();
        return { success: false, unauthorized: true };
      }

      console.warn('[AuthStore] Erreur lors de l\'enregistrement du device:', result);
      return { success: false, error: result };
    } catch (error) {
      console.error('[AuthStore] Erreur non gérée lors de l\'enregistrement du device:', error);
      return { success: false, error };
    }
  },

  /**
   * Déconnecte l'utilisateur
   */
  logout: async () => {
    set({ loading: true });

    try {
      await logoutUser();
    } catch (error) {
      console.error('Erreur lors de la déconnexion:', error);
    }

    // Nettoyer l'AsyncStorage et le store
    await Promise.all([
      AsyncStorage.removeItem('authToken'),
      AsyncStorage.removeItem('authUser'),
    ]);

    set({
      user: null,
      token: null,
      isAuthenticated: false,
      loading: false,
      error: null,
      deviceRegistered: false,
    });
  },

  /**
   * Efface l'erreur
   */
  clearError: () => {
    set({ error: null });
  },

  /**
   * Définit une erreur
   */
  setError: (error) => {
    set({ error });
  },
}));
