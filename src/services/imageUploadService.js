import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { Alert } from 'react-native';
import api from './api';

// ─── PERMISSIONS & SÉLECTION ────────────────────────────────────────────────

export const pickImage = async (options = {}) => {
  try {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission requise', "Veuillez autoriser l'accès à la galerie pour ajouter une photo.");
      return null;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: options.aspect || [16, 9],
      quality: options.quality || 0.8,
      ...options,
    });

    if (result.canceled) return null;
    return result.assets[0];
  } catch (error) {
    console.error('❌ Erreur sélection image:', error);
    return null;
  }
};

export const takePhoto = async (options = {}) => {
  try {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission requise', "Veuillez autoriser l'accès à la caméra pour prendre une photo.");
      return null;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: options.aspect || [16, 9],
      quality: options.quality || 0.8,
      ...options,
    });

    if (result.canceled) return null;
    return result.assets[0];
  } catch (error) {
    console.error('❌ Erreur caméra:', error);
    return null;
  }
};

// ─── FORMDATA (legacy multipart) ────────────────────────────────────────────

/**
 * Convertit un asset ImagePicker en objet compatible FormData (multipart).
 * Conservé pour compatibilité avec salonDetailsService.uploadSalonPhoto.
 * @param {Object} imageAsset – asset retourné par ImagePicker
 * @returns {{ uri, name, type }|null}
 */
export const imageToFormData = (imageAsset) => {
  if (!imageAsset?.uri) {
    console.warn('⚠️ [imageToFormData] imageAsset ou uri manquant', imageAsset);
    return null;
  }

  const uri = imageAsset.uri;
  const filename = imageAsset.fileName || uri.split('/').pop() || `photo_${Date.now()}.jpg`;
  const match = /\.([a-zA-Z0-9]+)$/.exec(filename);
  const type = match ? `image/${match[1].toLowerCase().replace('jpg', 'jpeg')}` : 'image/jpeg';

  console.log('🖼️ [imageToFormData]', { uri, filename, type });

  return { uri, name: filename, type };
};

// ─── BASE64 ──────────────────────────────────────────────────────────────────

/**
 * Convertit un asset ImagePicker en chaîne base64 avec le préfixe data URI.
 * Utilise expo-file-system pour lire le fichier local.
 * @param {Object} imageAsset – asset retourné par ImagePicker
 * @returns {string|null}  "data:image/jpeg;base64,/9j/4AAQ..."
 */
export const imageAssetToBase64 = async (imageAsset) => {
  if (!imageAsset?.uri) {
    console.error('❌ [imageAssetToBase64] imageAsset ou uri manquant:', imageAsset);
    return null;
  }

  console.log('🔄 [imageAssetToBase64] Lecture fichier:', imageAsset.uri);

  try {
    const base64 = await FileSystem.readAsStringAsync(imageAsset.uri, {
      encoding: 'base64',
    });

    const uri = imageAsset.uri.toLowerCase();
    let mimeType = 'image/jpeg';
    if (uri.endsWith('.png'))  mimeType = 'image/png';
    if (uri.endsWith('.webp')) mimeType = 'image/webp';

    const sizeKB = Math.round((base64.length * 3) / 4 / 1024);
    console.log(`✅ [imageAssetToBase64] Converti — mime: ${mimeType}, taille estimée: ~${sizeKB} Ko`);

    return `data:${mimeType};base64,${base64}`;
  } catch (error) {
    console.error('❌ [imageAssetToBase64] Erreur lecture fichier:', error.message);
    console.error('   URI:', imageAsset.uri);
    return null;
  }
};

// ─── UPLOAD GÉNÉRIQUE ────────────────────────────────────────────────────────

/**
 * Upload une image vers le backend en base64 JSON.
 * Le backend stocke le fichier sur S3 et retourne l'URL publique.
 *
 * POST /upload-image
 * Body : { image: "data:image/jpeg;base64,...", folder: "salons" }
 * Response : { data: { url, key } }
 *
 * @param {Object} imageAsset – asset ImagePicker
 * @param {string} folder     – dossier S3 cible ('salons'|'profiles'|'services')
 * @returns {{ success, url?, key?, message? }}
 */
export const uploadImage = async (imageAsset, folder = 'salons') => {
  try {
    const base64Image = await imageAssetToBase64(imageAsset);
    if (!base64Image) throw new Error('Impossible de lire le fichier image.');

    console.log('📤 [Upload] Envoi base64 vers /upload-image...', { folder });

    const response = await api.post(
      '/upload-image',
      { image: base64Image, folder },
      { headers: { 'Content-Type': 'application/json' }, timeout: 60000 }
    );

    console.log('📥 [Upload] Image uploadée:', response.data.data?.url);

    return {
      success: true,
      url: response.data.data.url,
      key: response.data.data.key,
    };
  } catch (error) {
    console.error('❌ [Upload] Erreur upload image:', error);
    return {
      success: false,
      message: error.response?.data?.message || "Erreur lors de l'upload de l'image",
    };
  }
};

// ─── PHOTOS DE SALON ─────────────────────────────────────────────────────────

/**
 * Ajouter une photo au salon.
 * POST /salons/{salonId}/photos
 * Body : { image: "data:image/jpeg;base64,...", is_cover: false }
 * @returns {{ success, photo?: { id, url, is_cover }, message? }}
 */
export const addSalonPhoto = async (salonId, imageAsset, isCover = false) => {
  try {
    const base64Image = await imageAssetToBase64(imageAsset);
    if (!base64Image) throw new Error('Impossible de lire le fichier image.');

    console.log('📤 [SalonPhoto] Upload photo salon', { salonId, isCover });

    const response = await api.post(
      `/salons/${salonId}/photos`,
      { image: base64Image, is_cover: isCover },
      { headers: { 'Content-Type': 'application/json' }, timeout: 60000 }
    );

    return {
      success: true,
      photo: response.data.data,
    };
  } catch (error) {
    console.error('❌ [SalonPhoto] Erreur ajout photo:', error);
    return {
      success: false,
      message: error.response?.data?.message || "Erreur lors de l'ajout de la photo",
    };
  }
};

/**
 * Supprimer une photo du salon.
 * DELETE /salons/{salonId}/photos/{photoId}
 * @returns {{ success, message? }}
 */
export const deleteSalonPhoto = async (salonId, photoId) => {
  try {
    await api.delete(`/salons/${salonId}/photos/${photoId}`);
    return { success: true };
  } catch (error) {
    console.error('❌ [SalonPhoto] Erreur suppression photo:', error);
    return {
      success: false,
      message: error.response?.data?.message || 'Erreur lors de la suppression',
    };
  }
};

/**
 * Définir une photo comme photo de couverture du salon.
 * PUT /salons/{salonId}/photos/{photoId}/set-cover
 * @returns {{ success, message? }}
 */
export const setSalonCoverPhoto = async (salonId, photoId) => {
  try {
    const response = await api.put(`/salons/${salonId}/photos/${photoId}/set-cover`);
    return { success: true, photo: response.data.data };
  } catch (error) {
    console.error('❌ [SalonPhoto] Erreur set cover:', error);
    return {
      success: false,
      message: error.response?.data?.message || 'Erreur lors de la mise à jour',
    };
  }
};

/**
 * Récupérer toutes les photos d'un salon.
 * GET /salons/{salonId}/photos
 * @returns {{ success, photos?: Array<{ id, url, is_cover }>, message? }}
 */
export const getSalonPhotos = async (salonId) => {
  try {
    const response = await api.get(`/salons/${salonId}/photos`);
    return { success: true, photos: response.data.data };
  } catch (error) {
    console.error('❌ [SalonPhoto] Erreur récupération photos:', error);
    return {
      success: false,
      message: error.response?.data?.message || 'Erreur lors de la récupération des photos',
    };
  }
};
