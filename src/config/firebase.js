/**
 * Configuration Firebase pour les notifications push
 * 
 * Ce fichier centralise la configuration Firebase utilisée par expo-notifications
 * pour envoyer et recevoir des notifications via Firebase Cloud Messaging (FCM).
 * 
 * Prérequis :
 * 1. Créer un projet Firebase sur https://console.firebase.google.com
 * 2. Ajouter une app Android avec le package name de votre app
 * 3. Ajouter une app iOS avec le bundle ID de votre app
 * 4. Télécharger google-services.json (Android) → placer à la racine du projet
 * 5. Télécharger GoogleService-Info.plist (iOS) → placer à la racine du projet
 * 6. Configurer la clé serveur FCM dans les paramètres du projet Firebase
 */

// ═══════════════════════════════════════════════════════════════
// ── FIREBASE CONFIGURATION ──────────────────────────────────
// ═══════════════════════════════════════════════════════════════

/**
 * Configuration Firebase
 * Ces valeurs proviennent de la console Firebase > Paramètres du projet > Général
 * 
 * ⚠️ IMPORTANT : Remplacez les valeurs ci-dessous par celles de votre projet Firebase
 */
export const FIREBASE_CONFIG = {
  // Identifiant unique du projet Firebase
  projectId: 'barberia-52461',

  // Clé API Web (Firebase Console > Paramètres > Général > Vos applications > Web)
  apiKey: 'AIzaSyApHxScJADKCnWvrHrbZyOqtr-QAgDtO4U',

  // ID de l'application (Firebase Console > Paramètres > Général)
  appId: '1:107251668167:android:039be75eb48272a08adae2',

  // Numéro du projet Google Cloud (Firebase Console > Paramètres > Général)
  messagingSenderId: '107251668167',

  // Bucket de stockage Firebase
  storageBucket: 'barberia-52461.firebasestorage.app',

  // Domaine d'authentification
  authDomain: 'barberia-52461.firebaseapp.com',
};

// ═══════════════════════════════════════════════════════════════
// ── NOTIFICATION CHANNELS (Android) ─────────────────────────
// ═══════════════════════════════════════════════════════════════

/**
 * Canaux de notification Android
 * Android 8+ (API 26+) nécessite des canaux de notification
 */
export const NOTIFICATION_CHANNELS = {
  // Canal par défaut pour les notifications générales
  DEFAULT: {
    id: 'default',
    name: 'Général',
    description: 'Notifications générales de l\'application',
    importance: 4, // HIGH
    sound: 'default',
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#E06E6E',
  },

  // Canal pour les rappels de rendez-vous
  BOOKINGS: {
    id: 'bookings',
    name: 'Rendez-vous',
    description: 'Rappels et mises à jour de vos rendez-vous',
    importance: 4, // HIGH
    sound: 'default',
    vibrationPattern: [0, 500, 200, 500],
    lightColor: '#E06E6E',
  },

  // Canal pour les promotions et offres
  PROMOTIONS: {
    id: 'promotions',
    name: 'Promotions',
    description: 'Offres spéciales et promotions',
    importance: 3, // DEFAULT
    sound: 'default',
    vibrationPattern: [0, 250],
    lightColor: '#E06E6E',
  },

  // Canal pour les messages du salon
  MESSAGES: {
    id: 'messages',
    name: 'Messages',
    description: 'Messages de votre salon',
    importance: 4, // HIGH
    sound: 'default',
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#E06E6E',
  },
};

// ═══════════════════════════════════════════════════════════════
// ── NOTIFICATION TOPICS (FCM) ───────────────────────────────
// ═══════════════════════════════════════════════════════════════

/**
 * Topics FCM pour les notifications ciblées par groupes
 * Permet d'envoyer des notifications à des groupes d'utilisateurs
 */
export const FCM_TOPICS = {
  // Tous les utilisateurs
  ALL_USERS: 'all_users',

  // Par rôle
  CLIENTS: 'clients',
  SALON_OWNERS: 'salon_owners',
  BARBERS: 'barbers',

  // Promotions
  PROMOTIONS: 'promotions',

  // Mises à jour de l'app
  APP_UPDATES: 'app_updates',
};

// ═══════════════════════════════════════════════════════════════
// ── NOTIFICATION TYPES ──────────────────────────────────────
// ═══════════════════════════════════════════════════════════════

/**
 * Types de notifications utilisés dans l'application
 * Ces types sont envoyés dans le champ `data.type` des notifications FCM
 */
export const NOTIFICATION_TYPES = {
  // Rendez-vous
  BOOKING_CONFIRMED: 'booking_confirmed',
  BOOKING_CANCELLED: 'booking_cancelled',
  BOOKING_REMINDER: 'booking_reminder',
  BOOKING_COMPLETED: 'booking_completed',
  BOOKING_MODIFIED: 'booking_modified',

  // Salon
  SALON_NEW_REVIEW: 'salon_new_review',
  SALON_NEW_BOOKING: 'salon_new_booking',
  SALON_BOOKING_CANCELLED: 'salon_booking_cancelled',

  // Promotions
  PROMOTION_NEW: 'promotion_new',

  // Système
  SYSTEM_UPDATE: 'system_update',
  SYSTEM_MAINTENANCE: 'system_maintenance',
};

export default {
  FIREBASE_CONFIG,
  NOTIFICATION_CHANNELS,
  FCM_TOPICS,
  NOTIFICATION_TYPES,
};
