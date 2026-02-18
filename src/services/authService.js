import api from './api';

/**
 * Service d'authentification
 */

/**
 * Inscrit un nouvel utilisateur
 * @param {Object} userData - Données utilisateur {name, phone, email?, password}
 * @returns {Promise<Object>} Réponse avec user et token
 */
export const registerUser = async (userData) => {
  try {
    console.log('[authService] 📡 POST /auth/register avec:', userData);
    const response = await api.post('/auth/register', {
      name: userData.name,
      phone: userData.phone,
      email: userData.email || null,
      password: userData.password,
      password_confirmation: userData.password, // Utiliser le même password pour la confirmation
    });

    console.log('[authService] ✅ Réponse /auth/register:', response.data);
    return {
      success: true,
      data: response.data.data,
      message: response.data.message,
    };
  } catch (error) {
    console.error('[authService] ❌ Erreur /auth/register:', {
      status: error.response?.status,
      data: error.response?.data,
      message: error.message,
    });
    
    // Gérer les erreurs de validation du backend
    if (error.response && error.response.status === 422) {
      return {
        success: false,
        message: error.response.data.message || 'Erreur de validation',
        errors: error.response.data.errors || {},
      };
    }

    // Gérer les autres erreurs
    return {
      success: false,
      message:
        error.response?.data?.message ||
        'Une erreur est survenue. Veuillez réessayer.',
      errors: {},
    };
  }
};

/**
 * Enregistre le token du dispositif (Expo Push Token)
 * @param {Object} deviceData - {device_token, device_type, device_name?}
 * @returns {Promise<Object>} Réponse du serveur
 */
export const addDevice = async (deviceData) => {
  try {
    const response = await api.post('/auth/add-device', {
      device_token: deviceData.device_token,
      device_type: deviceData.device_type,
      device_name: deviceData.device_name || null,
    });

    return {
      success: true,
      data: response.data.data,
      message: response.data.message,
    };
  } catch (error) {
    // Token invalide : forcer logout
    if (error.response && error.response.status === 401) {
      console.error('[AuthService] Token invalide, logout requis');
      return {
        success: false,
        unauthorized: true,
        message: 'Session expirée',
        errors: {},
      };
    }

    // Erreur de validation
    if (error.response && error.response.status === 422) {
      console.warn('[AuthService] Erreur de validation du device:', error.response.data);
      return {
        success: false,
        message: error.response.data.message || 'Erreur lors de l\'enregistrement du device',
        errors: error.response.data.errors || {},
      };
    }

    // Autres erreurs
    console.error('[AuthService] Erreur lors de l\'enregistrement du device:', error);
    return {
      success: false,
      message: 'Erreur de connexion',
      errors: {},
    };
  }
};

/**
 * Connexion utilisateur
 * @param {string} emailOrPhone - Email ou téléphone
 * @param {string} password - Mot de passe
 * @returns {Promise<Object>} Réponse avec user et token
 */
export const loginUser = async (emailOrPhone, password) => {
  try {
    const response = await api.post('/auth/login', {
      email_or_phone: emailOrPhone,
      password,
    });

    return {
      success: true,
      data: response.data.data,
      message: response.data.message,
    };
  } catch (error) {
    if (error.response && error.response.status === 422) {
      return {
        success: false,
        message: error.response.data.message || 'Erreur de validation',
        errors: error.response.data.errors || {},
      };
    }

    if (error.response && error.response.status === 401) {
      return {
        success: false,
        message: 'Email/téléphone ou mot de passe incorrect',
        errors: { email_or_phone: ['Les identifiants fournis sont incorrects.'] },
      };
    }

    return {
      success: false,
      message:
        error.response?.data?.message ||
        'Une erreur est survenue. Veuillez réessayer.',
      errors: {},
    };
  }
};

/**
 * Déconnexion
 * @returns {Promise<Object>}
 */
export const logoutUser = async () => {
  try {
    const response = await api.post('/auth/logout');
    return {
      success: true,
      message: response.data.message,
    };
  } catch (error) {
    console.error('Erreur lors de la déconnexion:', error);
    return {
      success: false,
      message: 'Erreur lors de la déconnexion',
    };
  }
};
