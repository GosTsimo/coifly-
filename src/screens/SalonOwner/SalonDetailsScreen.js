import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  RefreshControl,
  Alert,
  Animated,
  Modal,
  TextInput,
  Image,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Animatable from 'react-native-animatable';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import * as MediaLibrary from 'expo-media-library';
import { useSalonDetails } from '../../hooks/useSalonDetails';
import * as salonDetailsService from '../../services/salonDetailsService';
import * as imageUploadService from '../../services/imageUploadService';

// ═══════════════════════════════════════════════════════════════
// ── CONSTANTS ───────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const { width: SCREEN_WIDTH } = Dimensions.get('window');
const PHOTO_WIDTH = SCREEN_WIDTH * 0.7;
const PHOTO_HEIGHT = 200;

const COLORS = {
  // — Brand Core —
  primary: '#D4A84B',
  primaryLight: '#F0C96A',
  primaryDark: '#B8903A',

  // — Fonds & Surfaces —
  background: '#000000',
  surface: '#1E1E1E',
  surfaceElevated: '#2A2A2A',
  card: '#1E1E1E',

  // — Textes —
  white: '#F5ECD7',
  text: '#ffffff',
  textSecondary: '#9A8F88',
  textMuted: '#6B6460',
  textDisabled: '#4A4440',

  // — Statuts —
  success: '#2ECC71',
  successLight: 'rgba(46, 204, 113, 0.12)',
  error: '#C44B2B',
  errorLight: 'rgba(196, 75, 43, 0.12)',
  warning: '#F0C96A',
  info: '#1A6B6B',

  // — Accents —
  teal: '#1A6B6B',
  copper: '#C44B2B',
  black: '#0D0D0D',

  // — Bordures & Séparateurs —
  border: '#2A2A2A',
  borderLight: '#333333',
  divider: '#2A2A2A',

  // — Utilitaires —
  transparent: 'rgba(0, 0, 0, 0)',
  overlay: 'rgba(13, 13, 13, 0.82)',
  shadow: 'rgba(0, 0, 0, 0.45)',

  // Compatibilité locale de ce screen
  surfaceLight: '#2A2A2A',
  infoLight: 'rgba(26, 107, 107, 0.12)',
};

// ── Données test ─────────────────────────────────────────────
const INITIAL_SALON = {
  name: 'Beauty Luxe',
  description: 'Salon coiffure moderne',
  phone: '0612345678',
  whatsapp: '0612345678',
  city: 'Casablanca',
  address: 'Maarif',
  lat: 33.589,
  lng: -7.603,
  photos: [
    { id: 'p1', uri: null, placeholder: 'Salon intérieur 1' },
    { id: 'p2', uri: null, placeholder: 'Salon intérieur 2' },
    { id: 'p3', uri: null, placeholder: 'Salon intérieur 3' },
  ],
  services: ['Coupe', 'Brushing', 'Coloration'],
  schedule: { weekdays: '09:00 – 19:00', saturday: '10:00 – 18:00', sunday: 'Fermé' },
  isOpen: true,
};

// ═══════════════════════════════════════════════════════════════
// ── SKELETON ────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const SkeletonBox = ({ width, height, borderRadius = 8, style }) => {
  const opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.7, duration: 800, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.3, duration: 800, useNativeDriver: true }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, []);

  return (
    <Animated.View
      style={[{ width, height, borderRadius, backgroundColor: COLORS.border, opacity }, style]}
    />
  );
};

const DetailsSkeleton = () => (
  <View style={styles.skeletonContainer}>
    {/* Photo carousel skeleton */}
    <SkeletonBox width={SCREEN_WIDTH - 40} height={200} borderRadius={18} style={{ marginBottom: 20, alignSelf: 'center' }} />
    {/* Title */}
    <SkeletonBox width={180} height={24} style={{ marginBottom: 8 }} />
    <SkeletonBox width={120} height={14} style={{ marginBottom: 28 }} />
    {/* Cards */}
    {[1, 2, 3, 4].map((i) => (
      <SkeletonBox
        key={i}
        width={SCREEN_WIDTH - 40}
        height={100}
        borderRadius={16}
        style={{ marginBottom: 12, alignSelf: 'center' }}
      />
    ))}
  </View>
);

// ═══════════════════════════════════════════════════════════════
// ── TOAST ───────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const Toast = ({ visible, message, type = 'success' }) => {
  const translateY = useRef(new Animated.Value(-80)).current;

  useEffect(() => {
    if (visible) {
      Animated.spring(translateY, { toValue: 60, friction: 8, useNativeDriver: true }).start();
      const timer = setTimeout(() => {
        Animated.timing(translateY, { toValue: -80, duration: 250, useNativeDriver: true }).start();
      }, 2500);
      return () => clearTimeout(timer);
    } else {
      translateY.setValue(-80);
    }
  }, [visible]);

  const bgColor = type === 'success' ? COLORS.success : type === 'error' ? COLORS.error : COLORS.warning;
  const icon = type === 'success' ? 'check-circle' : type === 'error' ? 'x-circle' : 'alert-circle';

  return (
    <Animated.View style={[styles.toast, { backgroundColor: bgColor, transform: [{ translateY }] }]}>
      <Feather name={icon} size={18} color={COLORS.white} />
      <Text style={styles.toastText}>{message}</Text>
    </Animated.View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── PHOTO PLACEHOLDER ───────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const PhotoCard = ({ photo, index, onRemove }) => {
  const photoUri = photo.url || photo.uri;

  return (
    <View>
      <View style={styles.photoCard}>
        {photoUri ? (
          <Image source={{ uri: photoUri }} style={styles.photoImage} />
        ) : (
          <View style={styles.photoPlaceholder}>
            <View style={styles.photoPlaceholderIcon}>
              <Feather name="image" size={28} color={COLORS.textMuted} />
            </View>
            <Text style={styles.photoPlaceholderText}>{photo.placeholder || 'Photo'}</Text>
          </View>
        )}
        {/* Remove button */}
        <TouchableOpacity
          style={styles.photoRemoveBtn}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            onRemove(photo);
          }}
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Feather name="trash-2" size={13} color={COLORS.white} />
        </TouchableOpacity>
        {/* Photo index */}
        <View style={styles.photoIndex}>
          <Text style={styles.photoIndexText}>{index + 1}</Text>
        </View>
      </View>
    </View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── SECTION CARD ────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const SectionCard = ({ title, icon, children, onEdit, delay = 0, editable = true }) => (
  <Animatable.View animation="fadeInUp" delay={delay} duration={350} useNativeDriver>
    <View style={styles.sectionCard}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionTitleRow}>
          <View style={styles.sectionIconWrap}>
            <Feather name={icon} size={16} color={COLORS.primary} />
          </View>
          <Text style={styles.sectionTitle}>{title}</Text>
        </View>
        {editable && (
          <TouchableOpacity
            style={styles.sectionEditBtn}
            onPress={onEdit}
            activeOpacity={0.7}
          >
            <Feather name="edit-2" size={14} color={COLORS.primary} />
            <Text style={styles.sectionEditText}>Modifier</Text>
          </TouchableOpacity>
        )}
      </View>
      {children}
    </View>
  </Animatable.View>
);

// ═══════════════════════════════════════════════════════════════
// ── INFO ROW ────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const InfoRow = ({ icon, label, value }) => (
  <View style={styles.infoRow}>
    <Feather name={icon} size={15} color={COLORS.textMuted} />
    <View style={styles.infoContent}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue} numberOfLines={2}>{value || '—'}</Text>
    </View>
  </View>
);

// ═══════════════════════════════════════════════════════════════
// ── EDIT MODAL ──────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const EditModal = ({ visible, title, fields, values, onSave, onClose }) => {
  const [formValues, setFormValues] = useState({});

  useEffect(() => {
    if (visible && values) {
      setFormValues({ ...values });
    }
  }, [visible, values]);

  const handleChange = (key, val) => {
    setFormValues((prev) => ({ ...prev, [key]: val }));
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={onClose} />
        <Animatable.View animation="slideInUp" duration={300} useNativeDriver={false} style={styles.editModalContent}>
          {/* Handle */}
          <View style={styles.modalHandle} />

          {/* Header */}
          <View style={styles.editModalHeader}>
            <Text style={styles.editModalTitle}>{title}</Text>
            <TouchableOpacity onPress={onClose} style={styles.editModalCloseBtn} activeOpacity={0.7}>
              <Feather name="x" size={20} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>

          {/* Fields */}
          <ScrollView showsVerticalScrollIndicator={false} style={styles.editFieldsScroll}>
            {fields.map((field) => (
              <View key={field.key} style={styles.editFieldWrap}>
                <Text style={styles.editFieldLabel}>{field.label}</Text>
                <TextInput
                  style={[
                    styles.editFieldInput,
                    field.multiline && styles.editFieldMultiline,
                  ]}
                  value={formValues[field.key] || ''}
                  onChangeText={(val) => handleChange(field.key, val)}
                  placeholder={field.placeholder || ''}
                  placeholderTextColor={COLORS.textMuted}
                  multiline={field.multiline}
                  numberOfLines={field.multiline ? 3 : 1}
                  keyboardType={field.keyboardType || 'default'}
                  autoCapitalize={field.autoCapitalize || 'sentences'}
                />
              </View>
            ))}
          </ScrollView>

          {/* Save */}
          <TouchableOpacity
            style={styles.editSaveBtn}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              onSave(formValues);
            }}
            activeOpacity={0.8}
          >
            <Feather name="check" size={18} color={COLORS.white} />
            <Text style={styles.editSaveBtnText}>Appliquer</Text>
          </TouchableOpacity>
        </Animatable.View>
      </View>
    </Modal>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── MAP PLACEHOLDER ─────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const MapPlaceholder = ({ lat, lng, address, city, onChangeLocation }) => (
  <View style={styles.mapContainer}>
    <View style={styles.mapPlaceholder}>
      {/* Static map representation */}
      <View style={styles.mapGrid}>
        {/* Grid lines */}
        {[0, 1, 2, 3].map((i) => (
          <View key={`h${i}`} style={[styles.mapGridLineH, { top: `${25 * (i + 1)}%` }]} />
        ))}
        {[0, 1, 2, 3].map((i) => (
          <View key={`v${i}`} style={[styles.mapGridLineV, { left: `${25 * (i + 1)}%` }]} />
        ))}
      </View>

      {/* Pin */}
      <Animatable.View animation="bounceIn" delay={400} duration={600} useNativeDriver style={styles.mapPin}>
        <View style={styles.mapPinHead}>
          <Feather name="map-pin" size={20} color={COLORS.white} />
        </View>
        <View style={styles.mapPinShadow} />
      </Animatable.View>

      {/* Coordinates badge */}
      <View style={styles.mapCoordsBadge}>
        <Feather name="navigation" size={10} color={COLORS.textMuted} />
        <Text style={styles.mapCoordsText}>{lat.toFixed(3)}, {lng.toFixed(3)}</Text>
      </View>
    </View>

    {/* Address bar */}
    <View style={styles.mapAddressBar}>
      <View style={styles.mapAddressInfo}>
        <Feather name="map-pin" size={14} color={COLORS.primary} />
        <View>
          <Text style={styles.mapAddressText}>{address}</Text>
          <Text style={styles.mapCityText}>{city}</Text>
        </View>
      </View>
      <TouchableOpacity
        style={styles.mapChangeBtn}
        onPress={onChangeLocation}
        activeOpacity={0.7}
      >
        <Feather name="edit-2" size={13} color={COLORS.primary} />
        <Text style={styles.mapChangeBtnText}>Modifier</Text>
      </TouchableOpacity>
    </View>

    {/* Quick actions */}
    <View style={styles.mapActions}>
      <TouchableOpacity
        style={styles.mapActionBtn}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          Alert.alert('Position actuelle', 'Utiliser votre position GPS actuelle ?', [
            { text: 'Annuler', style: 'cancel' },
            { text: 'Utiliser', onPress: () => onChangeLocation() },
          ]);
        }}
        activeOpacity={0.7}
      >
        <Feather name="crosshair" size={14} color={COLORS.info} />
        <Text style={styles.mapActionText}>Ma position</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.mapActionBtn}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onChangeLocation();
        }}
        activeOpacity={0.7}
      >
        <Feather name="search" size={14} color={COLORS.info} />
        <Text style={styles.mapActionText}>Rechercher</Text>
      </TouchableOpacity>
    </View>
  </View>
);

// ═══════════════════════════════════════════════════════════════
// ── MAIN COMPONENT ──────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const SalonDetailsScreen = ({ navigation, route }) => {
  // Extract salonId from route params
  const salonId = route?.params?.salonId;

  // Initialize hook
  const salonDetailsHook = useSalonDetails(salonId);

  // Destructure hook state
  const {
    salon,
    photos,
    schedule,
    services,
    hasChanges,
    loading,
    refreshing,
    saving,
    error,
    loadSalonDetails,
    refreshSalonDetails,
    updateSalonInfo,
    updateSalonLocation,
    uploadPhoto,
    deletePhoto,
    formattedSchedule,
  } = salonDetailsHook;

  // Edit modal
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editModalTitle, setEditModalTitle] = useState('');
  const [editModalFields, setEditModalFields] = useState([]);
  const [editModalValues, setEditModalValues] = useState({});
  const [editModalCallback, setEditModalCallback] = useState(null);

  // Toast
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('success');

  const scrollRef = useRef(null);
  const [qrData, setQrData] = useState(null);
  const [qrLoading, setQrLoading] = useState(false);
  const [qrImageFailed, setQrImageFailed] = useState(false);
  const [qrDownloading, setQrDownloading] = useState(false);

  // ── Log initialization ────────────────────────────────────
  useEffect(() => {
    if (salonId) {
      console.log(`\n🎬 [SalonDetailsScreen] MOUNT - Salon: ${salonId}`);
    } else {
      console.warn('⚠️ [SalonDetailsScreen] No salonId provided in route params');
    }
  }, [salonId]);

  // ── Show toast ────────────────────────────────────────
  const showToast = useCallback((message, type = 'success') => {
    setToastMessage(message);
    setToastType(type);
    setToastVisible(true);
    setTimeout(() => setToastVisible(false), 3000);
  }, []);

  // ── Load QR code data ─────────────────────────────────
  const loadSalonQrCode = useCallback(async () => {
    if (!salonId) return;
    try {
      setQrLoading(true);
      const data = await salonDetailsService.getSalonQrCode(salonId);
      setQrData(data || null);
      setQrImageFailed(false);
    } catch (err) {
      console.error('[SalonDetailsScreen] Erreur loadSalonQrCode:', err.message);
      setQrData(null);
    } finally {
      setQrLoading(false);
    }
  }, [salonId]);

  useEffect(() => {
    loadSalonQrCode();
  }, [loadSalonQrCode]);

  // ── Pull-to-refresh ───────────────────────────────────
  const onRefresh = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Promise.all([refreshSalonDetails(), loadSalonQrCode()]).then(() => {
      showToast('Salon mise à jour');
    }).catch((err) => {
      showToast('Erreur lors de la mise à jour', 'error');
    });
  }, [refreshSalonDetails, loadSalonQrCode, showToast]);



  // ── Open edit modal ───────────────────────────────────
  const openEditModal = useCallback((title, fields, values, callback) => {
    setEditModalTitle(title);
    setEditModalFields(fields);
    setEditModalValues(values);
    setEditModalCallback(() => callback);
    setEditModalVisible(true);
  }, []);

  // ── Edit info ─────────────────────────────────────────
  const handleEditInfo = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (!salon) return;
    openEditModal(
      'Infos générales',
      [
        { key: 'name', label: 'Nom du salon', placeholder: 'Ex: Beauty Luxe' },
        { key: 'description', label: 'Description', placeholder: 'Décrivez votre salon…', multiline: true },
        { key: 'phone', label: 'Téléphone', placeholder: '06...', keyboardType: 'phone-pad' },
      ],
      { name: salon.name, description: salon.description, phone: salon.phone },
      (values) => {
        updateSalonInfo(values).then(() => {
          setEditModalVisible(false);
          showToast('Infos mises à jour');
        }).catch((err) => {
          showToast('Erreur lors de la mise à jour', 'error');
        });
      }
    );
  }, [salon, openEditModal, showToast, updateSalonInfo]);

  // ── Edit location ─────────────────────────────────────
  const handleEditLocation = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (!salon) return;
    openEditModal(
      'Localisation',
      [
        { key: 'address', label: 'Adresse', placeholder: 'Ex: Maarif, Bd Zerktouni' },
        { key: 'city', label: 'Ville', placeholder: 'Ex: Casablanca' },
      ],
      { address: salon.address, city: salon.city, lat: salon.lat, lng: salon.lng },
      (values) => {
        updateSalonLocation(values).then(() => {
          setEditModalVisible(false);
          showToast('Localisation mise à jour');
        }).catch((err) => {
          showToast('Erreur lors de la mise à jour', 'error');
        });
      }
    );
  }, [salon, openEditModal, showToast, updateSalonLocation]);

  // ── Photo actions ─────────────────────────────────────
  const handlePickAndUploadPhoto = useCallback(() => {
    if (photos && photos.length >= 5) {
      showToast('Maximum 5 photos autorisées', 'warning');
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const doUpload = async (asset) => {
      if (!asset) {
        console.warn('⚠️ [doUpload] asset null — sélection annulée ou permission refusée');
        return;
      }

      console.log('\n📸 [doUpload] Asset reçu de ImagePicker :');
      console.log('   uri      :', asset.uri);
      console.log('   fileName :', asset.fileName);
      console.log('   fileSize :', asset.fileSize ? `${Math.round(asset.fileSize / 1024)} Ko` : 'inconnu');
      console.log('   width    :', asset.width, '| height:', asset.height);
      console.log('   type     :', asset.type);

      try {
        // On passe l'asset brut { uri, name, type } — le service fait la conversion base64
        const photoFile = imageUploadService.imageToFormData(asset);

        console.log('🖼️ [doUpload] photoFile construit :',
          photoFile ? `{ uri: ...${photoFile.uri?.slice(-40)}, name: ${photoFile.name}, type: ${photoFile.type} }` : '❌ NULL'
        );

        if (!photoFile) {
          throw new Error('imageToFormData a retourné null — URI manquant dans l\'asset');
        }

        console.log(`📤 [doUpload] Appel uploadPhoto — salonId: ${salonId}, ordre: ${(photos?.length || 0) + 1}`);

        await uploadPhoto(photoFile, `Photo ${(photos?.length || 0) + 1}`, (photos?.length || 0) + 1);

        console.log('✅ [doUpload] Photo ajoutée avec succès');
        showToast('Photo ajoutée avec succès');
      } catch (err) {
        console.error('\n❌ [doUpload] ERREUR lors de l\'upload :');
        console.error('   Message :', err.message);
        console.error('   Stack   :', err.stack);

        // Réponse backend si disponible
        if (err.response) {
          console.error('   ─── RÉPONSE BACKEND ───────────────────');
          console.error('   HTTP Status :', err.response.status);
          console.error('   Body        :', JSON.stringify(err.response.data, null, 2));
        }

        showToast(`Erreur ajout photo : ${err.message}`, 'error');
      }
    };

    Alert.alert(
      'Ajouter une photo',
      'Choisissez la source',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Galerie',
          onPress: () => imageUploadService.pickImage({ aspect: [16, 9] }).then(doUpload),
        },
        {
          text: 'Appareil photo',
          onPress: () => imageUploadService.takePhoto({ aspect: [16, 9] }).then(doUpload),
        },
      ]
    );
  }, [photos, uploadPhoto, showToast]);

  const handleRemovePhoto = useCallback((photo) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert(
      'Supprimer la photo',
      'Voulez-vous supprimer cette photo ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => {
            deletePhoto(photo.id).then(() => {
              showToast('Photo supprimée');
            }).catch(() => {
              showToast('Erreur lors de la suppression', 'error');
            });
          },
        },
      ]
    );
  }, [deletePhoto, showToast]);

  // ── Navigate to hours ─────────────────────────────────
  const handleGoToHours = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate('SalonHours', { salonId });
  }, [navigation, salonId]);

  // ── Navigate to services ──────────────────────────────
  const handleGoToServices = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate('SalonServices', { salonId });
  }, [navigation, salonId]);

  // ── Save ──────────────────────────────────────────────
  const handleSave = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    // Changes are saved automatically via API calls
    showToast('Salon mis à jour avec succès');
  }, [showToast]);

  // ── QR actions ──────────────────────────────────────
  const handleDownloadQr = useCallback(async () => {
    if (!salonId) {
      showToast('Salon introuvable', 'error');
      return;
    }

    if (!qrData?.download_url && !qrData?.qr_code_url) {
      showToast('QR indisponible pour le moment', 'warning');
      return;
    }

    try {
      setQrDownloading(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      console.log('\n📥 [SalonDetailsScreen] Début téléchargement QR');
      console.log(`   salonId: ${salonId}`);

      // Re-fetch via authenticated endpoint to ensure latest secure URLs.
      const latestQr = await salonDetailsService.getSalonQrCode(salonId);
      const token = await AsyncStorage.getItem('authToken');

      console.log('   slug:', latestQr?.slug || 'N/A');
      console.log('   download_url:', latestQr?.download_url || 'N/A');
      console.log('   qr_code_url:', latestQr?.qr_code_url || 'N/A');
      console.log('   token present:', token ? 'yes' : 'no');

      const targetUrl = latestQr?.download_url || latestQr?.qr_code_url || qrData?.download_url || qrData?.qr_code_url;
      if (!targetUrl) {
        throw new Error('download_url indisponible');
      }

      console.log('   target url selected:', targetUrl);

      // Gallery apps usually do not support SVG files well. Use PNG for reliable save/display.
      const salonDeepLink = latestQr?.salon_url || qrData?.salon_url || '';
      const generatedPngUrl = salonDeepLink
        ? `https://api.qrserver.com/v1/create-qr-code/?size=1024x1024&data=${encodeURIComponent(salonDeepLink)}`
        : null;
      const shouldForcePng = targetUrl.toLowerCase().includes('.svg') && !!generatedPngUrl;
      const downloadUrl = shouldForcePng ? generatedPngUrl : targetUrl;

      if (shouldForcePng) {
        console.log('   svg detected: switching download to png generator url');
        console.log('   png url:', downloadUrl);
      }

      const extension = shouldForcePng ? 'png' : (downloadUrl.toLowerCase().includes('.svg') ? 'svg' : 'png');
      const fileUri = `${FileSystem.cacheDirectory}coifly-qr-salon-${latestQr?.salon_id || salonId}.${extension}`;
      const isApiUrl = /\/api\//i.test(downloadUrl) || /beautybooking/i.test(downloadUrl);
      const headers = token && isApiUrl ? { Authorization: `Bearer ${token}` } : {};

      console.log('   local fileUri:', fileUri);
      console.log('   first attempt headers:', token && isApiUrl ? 'Authorization: Bearer ***' : 'none');
      console.log('   target considered API url:', isApiUrl ? 'yes' : 'no');

      let downloadResult = await FileSystem.downloadAsync(downloadUrl, fileUri, { headers });
      console.log('   first attempt status:', downloadResult?.status);
      console.log('   first attempt uri:', downloadResult?.uri || 'N/A');

      // Some storage providers reject custom auth headers (e.g. public S3 object URLs).
      if (downloadResult?.status >= 400 && token && isApiUrl) {
        console.warn('   first attempt with auth failed, retrying same URL without auth headers...');
        downloadResult = await FileSystem.downloadAsync(downloadUrl, fileUri);
        console.log('   retry without auth status:', downloadResult?.status);
        console.log('   retry without auth uri:', downloadResult?.uri || 'N/A');
      }

      // If secure download URL rejects, fallback to public qr_code_url when provided.
      if (downloadResult?.status >= 400 && latestQr?.qr_code_url && latestQr.qr_code_url !== targetUrl) {
        console.warn('   first attempt failed, trying fallback qr_code_url...');
        console.log('   fallback url:', latestQr.qr_code_url);
        downloadResult = await FileSystem.downloadAsync(latestQr.qr_code_url, fileUri);
        console.log('   fallback attempt status:', downloadResult?.status);
        console.log('   fallback attempt uri:', downloadResult?.uri || 'N/A');
      }

      if (!downloadResult?.uri || downloadResult.status >= 400) {
        console.error('   ❌ download failed after all attempts');
        console.error('   final status:', downloadResult?.status || 'unknown');
        console.error('   final uri:', downloadResult?.uri || 'N/A');
        throw new Error(`Téléchargement échoué (${downloadResult?.status || 'unknown'})`);
      }

      console.log('   ✅ download success');
      console.log('   shared file:', downloadResult.uri);

      const permission = await MediaLibrary.requestPermissionsAsync();
      console.log('   media permission status:', permission?.status || 'unknown');
      if (permission.status !== 'granted') {
        throw new Error('Permission galerie refusée');
      }

      const savedAsset = await MediaLibrary.createAssetAsync(downloadResult.uri);
      console.log('   saved asset id:', savedAsset?.id || 'N/A');

      showToast('QR enregistré dans la galerie');
    } catch (err) {
      console.error('[SalonDetailsScreen] Erreur téléchargement QR:', err.message);
      if (err?.stack) {
        console.error('[SalonDetailsScreen] Stack téléchargement QR:', err.stack);
      }
      showToast('Erreur téléchargement QR', 'error');
    } finally {
      setQrDownloading(false);
    }
  }, [qrData, salonId, showToast]);

  const qrPreviewUri = qrData?.salon_url
    ? `https://api.qrserver.com/v1/create-qr-code/?size=420x420&data=${encodeURIComponent(qrData.salon_url)}`
    : null;

  // ═══════════════════════════════════════════════════════
  // ── RENDER ────────────────────────────────────────────
  // ═══════════════════════════════════════════════════════
  if (loading) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />
        <DetailsSkeleton />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />

      {/* ── HEADER ──────────────────────────────────────── */}
      <Animatable.View animation="fadeInDown" duration={400} useNativeDriver>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity
              style={styles.backBtn}
              onPress={() => navigation.goBack()}
              activeOpacity={0.7}
            >
              <Feather name="arrow-left" size={22} color={COLORS.text} />
            </TouchableOpacity>
            <View>
              <Text style={styles.headerTitle}>Mon salon</Text>
              <Text style={styles.headerSubtitle}>Gérez votre établissement</Text>
            </View>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: salon?.isOpen ? COLORS.successLight : COLORS.errorLight }]}>
            <View style={[styles.statusDot, { backgroundColor: salon?.isOpen ? COLORS.success : COLORS.error }]} />
            <Text style={[styles.statusText, { color: salon?.isOpen ? COLORS.success : COLORS.error }]}>
              {salon?.isOpen ? 'Ouvert' : 'Fermé'}
            </Text>
          </View>
        </View>
      </Animatable.View>

      {/* ── BODY ────────────────────────────────────────── */}
      <ScrollView
        ref={scrollRef}
        style={styles.body}
        contentContainerStyle={styles.bodyContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
        }
      >
        {/* ── SALON HERO ─────────────────────────────────── */}
        <Animatable.View animation="fadeIn" delay={100} duration={400} useNativeDriver>
          <View style={styles.heroSection}>
            <View style={styles.heroAvatar}>
              <Text style={styles.heroAvatarText}>{salon?.name?.charAt(0) || 'S'}</Text>
            </View>
            <View style={styles.heroInfo}>
              <Text style={styles.heroName}>{salon?.name || 'Salon'}</Text>
              <View style={styles.heroLocationRow}>
                <Feather name="map-pin" size={13} color={COLORS.textMuted} />
                <Text style={styles.heroLocation}>{salon?.address}, {salon?.city}</Text>
              </View>
              <Text style={styles.heroDesc} numberOfLines={2}>{salon?.description || ''}</Text>
            </View>
          </View>
        </Animatable.View>

        {/* ── PHOTOS ─────────────────────────────────────── */}
        <SectionCard
          title="Photos"
          icon="camera"
          delay={150}
          editable={false}
        >
          {/* Counter */}
          <View style={styles.photoCountRow}>
            <Text style={styles.photoCountText}>
              {photos?.length || 0}/5 photos
            </Text>
            {saving && (
              <Animatable.View animation="rotate" iterationCount="infinite" duration={900} useNativeDriver>
                <Feather name="loader" size={13} color={COLORS.primary} />
              </Animatable.View>
            )}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.photosRow}
          >
            {photos && photos.map((photo, idx) => (
              <PhotoCard
                key={photo.id || idx}
                photo={photo}
                index={idx}
                onRemove={handleRemovePhoto}
              />
            ))}

            {/* Add photo button — hidden when 5 photos reached */}
            {(!photos || photos.length < 5) && (
              <TouchableOpacity
                style={[styles.addPhotoBtn, saving && styles.addPhotoBtnDisabled]}
                onPress={handlePickAndUploadPhoto}
                activeOpacity={0.7}
                disabled={saving}
              >
                <View style={styles.addPhotoInner}>
                  {saving ? (
                    <Animatable.View animation="rotate" iterationCount="infinite" duration={900} useNativeDriver>
                      <Feather name="loader" size={22} color={COLORS.primary} />
                    </Animatable.View>
                  ) : (
                    <>
                      <Feather name="plus" size={24} color={COLORS.primary} />
                      <Text style={styles.addPhotoText}>Ajouter</Text>
                    </>
                  )}
                </View>
              </TouchableOpacity>
            )}
          </ScrollView>
        </SectionCard>

        {/* ── INFOS GÉNÉRALES ────────────────────────────── */}
        <SectionCard
          title="Infos générales"
          icon="info"
          delay={200}
          onEdit={handleEditInfo}
        >
          <View style={styles.infosList}>
            <InfoRow icon="home" label="Nom" value={salon?.name} />
            <InfoRow icon="file-text" label="Description" value={salon?.description} />
            <InfoRow icon="phone" label="Téléphone" value={salon?.phone ? salonDetailsService.formatPhoneNumber(salon.phone) : '—'} />
          </View>
        </SectionCard>

        {/* ── LOCALISATION ───────────────────────────────── */}
        <SectionCard
          title="Localisation"
          icon="map-pin"
          delay={250}
          editable={false}
        >
          <MapPlaceholder
            lat={salon?.lat || 0}
            lng={salon?.lng || 0}
            address={salon?.address || 'N/A'}
            city={salon?.city || 'N/A'}
            onChangeLocation={handleEditLocation}
          />
        </SectionCard>

        {/* ── HORAIRES ───────────────────────────────────── */}
        <SectionCard
          title="Horaires"
          icon="clock"
          delay={300}
          onEdit={handleGoToHours}
        >
          <View style={styles.scheduleList}>
            {(() => {
              const DAYS = [
                { key: 'monday',    label: 'Lundi' },
                { key: 'tuesday',   label: 'Mardi' },
                { key: 'wednesday', label: 'Mercredi' },
                { key: 'thursday',  label: 'Jeudi' },
                { key: 'friday',    label: 'Vendredi' },
                { key: 'saturday',  label: 'Samedi' },
                { key: 'sunday',    label: 'Dimanche' },
              ];
              return DAYS.map(({ key, label }) => {
                const day = schedule?.[key];
                const isClosed = !day || day.is_closed || !day.open;
                const timeLabel = isClosed ? 'Fermé' : `${day.open} – ${day.close}`;
                return (
                  <View key={key} style={styles.scheduleRow}>
                    <View style={[styles.scheduleDayBadge, isClosed && { backgroundColor: COLORS.errorLight }]}>
                      <Text style={[styles.scheduleDayText, isClosed && { color: COLORS.error }]}>{label}</Text>
                    </View>
                    <Text style={[styles.scheduleTime, isClosed && { color: COLORS.error }]}>{timeLabel}</Text>
                  </View>
                );
              });
            })()}
          </View>
        </SectionCard>

        {/* ── SERVICES ───────────────────────────────────── */}
        <SectionCard
          title="Services"
          icon="scissors"
          delay={350}
          onEdit={handleGoToServices}
        >
          <View style={styles.serviceTags}>
            {services && services.length > 0 ? (
              <>
                {services.map((svc, idx) => (
                  <View key={svc.id || idx} style={styles.serviceTag}>
                    <Feather name="check-circle" size={12} color={COLORS.primary} />
                    <Text style={styles.serviceTagText}>{svc.name || svc}</Text>
                  </View>
                ))}
                <View style={styles.serviceCountBadge}>
                  <Text style={styles.serviceCountText}>{services.length} services</Text>
                </View>
              </>
            ) : (
              <Text style={styles.serviceTagText}>Aucun service</Text>
            )}
          </View>
        </SectionCard>

        {/* ── CODE QR ───────────────────────────────────── */}
        <SectionCard
          title="Code QR"
          icon="grid"
          delay={400}
          editable={false}
        >
          <View style={styles.qrCardWrap}>
            <View style={styles.qrTopRow}>
              <View>
                <Text style={styles.qrTitle}>Scan pour ouvrir le salon</Text>
                <Text style={styles.qrSubtitle}>/{qrData?.slug || salon?.name?.toLowerCase() || 'salon'}</Text>
              </View>
              <View style={styles.qrScanBadge}>
                <Feather name="bar-chart-2" size={12} color={COLORS.primary} />
                <Text style={styles.qrScanText}>{qrData?.qr_scan_count ?? 0} scans</Text>
              </View>
            </View>

            <View style={styles.qrPreviewWrap}>
              {qrLoading ? (
                <Animatable.View animation="rotate" iterationCount="infinite" duration={900} useNativeDriver>
                  <Feather name="loader" size={26} color={COLORS.primary} />
                </Animatable.View>
              ) : qrPreviewUri ? (
                <Image
                  source={{ uri: qrImageFailed ? qrPreviewUri : (qrData?.qr_code_url || qrPreviewUri) }}
                  style={styles.qrImage}
                  onError={() => setQrImageFailed(true)}
                />
              ) : (
                <View style={styles.qrEmptyState}>
                  <Feather name="alert-circle" size={20} color={COLORS.textMuted} />
                  <Text style={styles.qrEmptyText}>QR indisponible</Text>
                </View>
              )}
            </View>

            <View style={styles.qrLinkWrap}>
              <Feather name="link" size={13} color={COLORS.textMuted} />
              <Text style={styles.qrLinkText} numberOfLines={1}>{qrData?.salon_url || 'Lien salon indisponible'}</Text>
            </View>

            <TouchableOpacity
              style={[styles.qrDownloadBtn, (qrLoading || qrDownloading) && styles.qrDownloadBtnDisabled]}
              onPress={handleDownloadQr}
              activeOpacity={0.85}
              disabled={qrLoading || qrDownloading}
            >
              {qrDownloading ? (
                <Animatable.View animation="rotate" iterationCount="infinite" duration={900} useNativeDriver>
                  <Feather name="loader" size={16} color={COLORS.white} />
                </Animatable.View>
              ) : (
                <Feather name="download" size={16} color={COLORS.white} />
              )}
              <Text style={styles.qrDownloadText}>{qrDownloading ? 'Téléchargement...' : 'Télécharger le QR'}</Text>
            </TouchableOpacity>
          </View>
        </SectionCard>

        {/* Bottom space for save bar */}
        <View style={{ height: hasChanges ? 110 : 30 }} />
      </ScrollView>

      {/* ── SAVE BUTTON (STICKY BOTTOM) ──────────────────── */}
      {hasChanges && (
        <Animatable.View animation="slideInUp" duration={300} useNativeDriver style={styles.saveBarWrap}>
          <View style={styles.saveBar}>
            <View style={styles.saveBarInfo}>
              <Feather name="alert-circle" size={16} color={COLORS.warning} />
              <Text style={styles.saveBarText}>Modifications non sauvegardées</Text>
            </View>
            <TouchableOpacity
              style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
              onPress={handleSave}
              activeOpacity={0.8}
              disabled={saving}
            >
              {saving ? (
                <Animatable.View animation="rotate" iterationCount="infinite" duration={800} useNativeDriver>
                  <Feather name="loader" size={16} color={COLORS.white} />
                </Animatable.View>
              ) : (
                <>
                  <Feather name="save" size={16} color={COLORS.white} />
                  <Text style={styles.saveBtnText}>Sauvegarder</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </Animatable.View>
      )}

      {/* ── EDIT MODAL ───────────────────────────────────── */}
      <EditModal
        visible={editModalVisible}
        title={editModalTitle}
        fields={editModalFields}
        values={editModalValues}
        onSave={(values) => {
          if (editModalCallback) editModalCallback(values);
        }}
        onClose={() => setEditModalVisible(false)}
      />

      {/* ── TOAST ─────────────────────────────────────── */}
      <Toast visible={toastVisible} message={toastMessage} type={toastType} />
    </View>
  );
};

// ── Helper: format phone ─────────────────────────────────
function formatPhone(phone) {
  if (!phone) return '—';
  return phone.replace(/(\d{2})(?=\d)/g, '$1 ').trim();
}

// ═══════════════════════════════════════════════════════════════
// ── STYLES ──────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const styles = StyleSheet.create({
  // ── Container ──────────────────────────────────────
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  // ── Header ─────────────────────────────────────────
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 54,
    paddingBottom: 14,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.textMuted,
    marginTop: 1,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },

  // ── Body ───────────────────────────────────────────
  body: {
    flex: 1,
  },
  bodyContent: {
    paddingHorizontal: 20,
    paddingTop: 18,
  },

  // ── Hero ───────────────────────────────────────────
  heroSection: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 18,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  heroAvatar: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroAvatarText: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.primary,
  },
  heroInfo: {
    flex: 1,
    marginLeft: 16,
  },
  heroName: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 3,
  },
  heroLocationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  heroLocation: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.textMuted,
  },
  heroDesc: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.textMuted,
    lineHeight: 17,
  },

  // ── Section Card ───────────────────────────────────
  sectionCard: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 18,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sectionIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  sectionEditBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.primaryLight,
  },
  sectionEditText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
  },

  // ── Photos ─────────────────────────────────────────
  photoCountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  photoCountText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  photosRow: {
    paddingRight: 8,
    gap: 10,
  },
  photoCard: {
    width: 140,
    height: 110,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceLight,
    position: 'relative',
  },
  photoImage: {
    width: '100%',
    height: '100%',
    borderRadius: 14,
  },
  photoPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  photoPlaceholderIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoPlaceholderText: {
    fontSize: 10,
    fontWeight: '500',
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  photoRemoveBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoIndex: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoIndexText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.white,
  },
  addPhotoBtn: {
    width: 90,
    height: 110,
    borderRadius: 14,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: COLORS.primary + '50',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPhotoInner: {
    alignItems: 'center',
    gap: 6,
  },
  addPhotoText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.primary,
  },
  addPhotoBtnDisabled: {
    opacity: 0.4,
  },

  // ── Info rows ──────────────────────────────────────
  infosList: {
    gap: 2,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceLight,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.textMuted,
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },

  // ── Map ────────────────────────────────────────────
  mapContainer: {
    gap: 10,
  },
  mapPlaceholder: {
    height: 160,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceLight,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  mapGrid: {
    ...StyleSheet.absoluteFillObject,
  },
  mapGridLineH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: COLORS.border + '80',
  },
  mapGridLineV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: COLORS.border + '80',
  },
  mapPin: {
    alignItems: 'center',
  },
  mapPinHead: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  mapPinShadow: {
    width: 20,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(0,0,0,0.1)',
    marginTop: 4,
  },
  mapCoordsBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: COLORS.card,
  },
  mapCoordsText: {
    fontSize: 10,
    fontWeight: '500',
    color: COLORS.textMuted,
  },
  mapAddressBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  mapAddressInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  mapAddressText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  mapCityText: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.textMuted,
    marginTop: 1,
  },
  mapChangeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.primaryLight,
  },
  mapChangeBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.primary,
  },
  mapActions: {
    flexDirection: 'row',
    gap: 8,
  },
  mapActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: COLORS.infoLight,
  },
  mapActionText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.info,
  },

  // ── Schedule ───────────────────────────────────────
  scheduleList: {
    gap: 8,
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  scheduleDayBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceLight,
  },
  scheduleDayText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  scheduleTime: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },

  // ── Services ───────────────────────────────────────
  serviceTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
  },
  serviceTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.primaryLight,
  },
  serviceTagText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },
  serviceCountBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceLight,
  },
  serviceCountText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
  },

  // ── QR ─────────────────────────────────────────────
  qrCardWrap: {
    gap: 12,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  qrTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  qrTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  qrSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.textMuted,
    marginTop: 2,
  },
  qrScanBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.primaryLight,
  },
  qrScanText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },
  qrPreviewWrap: {
    alignSelf: 'center',
    padding: 10,
    width: 190,
    height: 190,
    borderRadius: 14,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  qrImage: {
    width: '100%',
    height: '100%',
  },
  qrEmptyState: {
    alignItems: 'center',
    gap: 6,
  },
  qrEmptyText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  qrLinkWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  qrLinkText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.textMuted,
  },
  qrDownloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
  },
  qrDownloadBtnDisabled: {
    opacity: 0.6,
  },
  qrDownloadText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.white,
  },

  // ── Save Bar ───────────────────────────────────────
  saveBarWrap: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  saveBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    paddingBottom: 34,
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 8,
  },
  saveBarInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  saveBarText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.warning,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  saveBtnDisabled: {
    opacity: 0.7,
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.white,
  },

  // ── Edit Modal ─────────────────────────────────────
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'transparent',
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 20,
  },
  editModalContent: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingBottom: 40,
    maxHeight: '80%',
  },
  editModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  editModalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  editModalCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editFieldsScroll: {
    maxHeight: 320,
  },
  editFieldWrap: {
    marginBottom: 16,
  },
  editFieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textMuted,
    marginBottom: 8,
  },
  editFieldInput: {
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    fontWeight: '500',
    color: COLORS.text,
    backgroundColor: COLORS.surfaceLight,
  },
  editFieldMultiline: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  editSaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 8,
  },
  editSaveBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.white,
  },

  // ── Skeleton ───────────────────────────────────────
  skeletonContainer: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 120,
    backgroundColor: COLORS.background,
  },

  // ── Toast ──────────────────────────────────────────
  toast: {
    position: 'absolute',
    top: 0,
    left: 30,
    right: 30,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  toastText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.white,
  },
});

export default SalonDetailsScreen;
