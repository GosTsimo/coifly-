# Configuration Firebase - Notifications Push (coifly)

## Vue d'ensemble

L'application utilise **Firebase Cloud Messaging (FCM)** via `expo-notifications` pour envoyer et recevoir des notifications push sur Android et iOS.

---

## Étapes de configuration

### 1. Créer un projet Firebase

1. Aller sur [Firebase Console](https://console.firebase.google.com)
2. Cliquer sur **"Ajouter un projet"**
3. Nommer le projet : `coifly`
4. Activer/désactiver Google Analytics selon vos besoins
5. Cliquer sur **"Créer le projet"**

### 2. Configurer l'application Android

1. Dans la console Firebase, cliquer sur l'icône **Android** pour ajouter une app
2. Renseigner le **nom du package** : `com.coifly.app`
3. (Optionnel) Renseigner le surnom de l'app : `coifly Android`
4. (Optionnel) Ajouter le certificat SHA-1 de signature
5. Cliquer sur **"Enregistrer l'application"**
6. **Télécharger** le fichier `google-services.json`
7. **Placer** ce fichier à la **racine du projet** : `./google-services.json`

### 3. Configurer l'application iOS

1. Dans la console Firebase, cliquer sur l'icône **iOS** pour ajouter une app
2. Renseigner le **Bundle ID** : `com.coifly.app`
3. (Optionnel) Renseigner le surnom de l'app : `coifly iOS`
4. Cliquer sur **"Enregistrer l'application"**
5. **Télécharger** le fichier `GoogleService-Info.plist`
6. **Placer** ce fichier à la **racine du projet** : `./GoogleService-Info.plist`

### 4. Configurer les clés serveur FCM

#### Pour le backend (envoi de notifications) :

1. Dans Firebase Console → **Paramètres du projet** → **Cloud Messaging**
2. Activer l'**API Cloud Messaging (V1)** si ce n'est pas déjà fait
3. Récupérer la **clé serveur** (Server key) pour l'API legacy, ou configurer un **compte de service** pour l'API V1
4. Transmettre ces informations au backend pour l'envoi des notifications

### 5. Mettre à jour la configuration Firebase

1. Ouvrir `src/config/firebase.js`
2. Remplacer les valeurs placeholder (`XXXXXX`) par les vraies valeurs depuis Firebase Console → **Paramètres du projet** → **Général**

```javascript
export const FIREBASE_CONFIG = {
  projectId: 'coifly-votre-id',
  apiKey: 'AIzaSy-votre-cle-api',
  appId: '1:123456789:android:abc123...',
  messagingSenderId: '123456789',
  storageBucket: 'coifly-votre-id.appspot.com',
  authDomain: 'coifly-votre-id.firebaseapp.com',
};
```

### 6. Build EAS (Development ou Production)

Les notifications FCM ne fonctionnent **PAS** dans Expo Go. Vous devez créer un **development build** :

```bash
# Installer EAS CLI si pas déjà fait
npm install -g eas-cli

# Se connecter à Expo
eas login

# Configurer EAS
eas build:configure

# Build de développement Android
eas build --platform android --profile development

# Build de développement iOS
eas build --platform ios --profile development
```

---

## Architecture des fichiers

```
src/
├── config/
│   └── firebase.js              # Configuration Firebase, canaux, topics, types
├── services/
│   └── notificationService.js   # Service complet FCM (tokens, permissions, listeners)
├── hooks/
│   └── useDeviceRegistration.js # Hook pour enregistrer le device après login
└── ...

Racine du projet/
├── google-services.json         # ⬅ Fichier Firebase Android (à télécharger)
├── GoogleService-Info.plist     # ⬅ Fichier Firebase iOS (à télécharger)
└── app.json                     # Configuration Expo avec références Firebase
```

---

## Flux des notifications

```
1. L'utilisateur se connecte (login/register)
2. useDeviceRegistration demande les permissions push
3. Le token FCM natif est récupéré via getDevicePushTokenAsync()
4. Le token + infos device sont envoyés au backend via POST /auth/add-device
5. Le backend stocke le token FCM pour cet utilisateur
6. Quand le backend veut notifier l'utilisateur :
   → Il envoie une requête à FCM avec le token
   → FCM livre la notification au device
   → expo-notifications gère l'affichage
```

---

## Canaux de notification Android

| Canal       | ID          | Description                                |
|-------------|-------------|--------------------------------------------|
| Général     | `default`   | Notifications générales                    |
| Rendez-vous | `bookings`  | Rappels et mises à jour des rendez-vous    |
| Promotions  | `promotions`| Offres spéciales et promotions             |
| Messages    | `messages`  | Messages du salon                          |

---

## API côté serveur

Le backend doit utiliser le **Firebase Admin SDK** pour envoyer des notifications :

```javascript
// Exemple Node.js avec firebase-admin
const admin = require('firebase-admin');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

// Envoyer une notification
await admin.messaging().send({
  token: userFcmToken, // Token récupéré via POST /auth/add-device
  notification: {
    title: 'Rendez-vous confirmé',
    body: 'Votre rendez-vous de 14h est confirmé',
  },
  data: {
    type: 'booking_confirmed',
    booking_id: '123',
  },
  android: {
    priority: 'high',
    notification: {
      channelId: 'bookings', // Canal Android
      sound: 'default',
    },
  },
  apns: {
    payload: {
      aps: {
        sound: 'default',
        badge: 1,
      },
    },
  },
});
```

---

## Tester les notifications

### En développement (avec dev build) :

```javascript
import { sendTestNotification } from './src/services/notificationService';

// Envoyer une notification locale de test
await sendTestNotification();
```

### Depuis Firebase Console :

1. Firebase Console → **Cloud Messaging** → **Créer votre première campagne**
2. Sélectionner **Messages Firebase Notifications**
3. Remplir le titre et le texte
4. Cibler votre app
5. Envoyer

---

## Dépannage

| Problème | Solution |
|----------|----------|
| Token null | Vérifier que c'est un device réel (pas un émulateur) |
| Permissions refusées | Vérifier les permissions Android/iOS dans app.json |
| Notifications non reçues | Vérifier que google-services.json est bien à la racine |
| Erreur build | Lancer `npx expo prebuild --clean` puis rebuild |
| Token FCM invalide | Le token peut expirer, implémenter le refresh côté serveur |
