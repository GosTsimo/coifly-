import * as ImagePicker from 'expo-image-picker';
import { Alert, Platform } from 'react-native';
import api from './api';

/**
 * Service d'upload d'images — Coifly
 * Gère la sélection d'images (galerie/caméra) et l'upload vers le backend → S3
 */

/**
 * Demander la permission et ouvrir le sélecteur d'images (galerie)
 * @param {Object} options - Options expo-image-picker
 * @returns {Object|null} Asset image { uri, width, height, type, fileName }
 */
export const pickImage = async (options = {}) => {
  try {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Permission requise',
        'Veuillez autoriser l\'accès à la galerie pour ajouter une photo.'
      );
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

/**
 * Ouvrir la caméra pour prendre une photo
 * @param {Object} options - Options expo-image-picker
 * @returns {Object|null} Asset image { uri, width, height, type, fileName }
 */
export const takePhoto = async (options = {}) => {
  try {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Permission requise',
        'Veuillez autoriser l\'accès à la caméra pour prendre une photo.'
      );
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

/**
 * Convertir un asset image en objet compatible FormData (multipart)
 * @param {Object} imageAsset - Asset retourné par ImagePicker
 * @returns {Object|null} { uri, name, type }
 */
export const imageToFormData = (imageAsset) => {
  if (!imageAsset) return null;

  const uri = imageAsset.uri;
  const filename = imageAsset.fileName || uri.split('/').pop();
  const match = /\.(\w+)$/.exec(filename);
  const type = match ? `image/${match[1]}` : 'image/jpeg';

  return {
    uri: Platform.OS === 'android' ? uri : uri.replace('file://', ''),
    name: filename,
    type,
  };
};

/**
 * Upload direct d'une image vers le backend (endpoint dédié /upload-image)
 * Le backend se charge de l'upload vers S3
 * @param {Object} imageAsset - Asset retourné par ImagePicker
 * @param {string} folder - Dossier S3 cible ('salons', 'profiles', 'services')
 * @returns {Object} { success, url?, key?, message? }
 */
export const uploadImage = async (imageAsset, folder = 'salons') => {
  try {
    const formData = new FormData();
    formData.append('image', imageToFormData(imageAsset));
    formData.append('folder', folder);

    console.log('📤 [Upload] Envoi image vers /upload-image...', { folder });

    const response = await api.post('/upload-image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 30000, // 30s pour les gros fichiers
    });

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
      message: error.response?.data?.message || 'Erreur lors de l\'upload de l\'image',
    };
  }
};
