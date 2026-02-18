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
  Switch,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Animatable from 'react-native-animatable';
import { Swipeable } from 'react-native-gesture-handler';
import { useSalonServices } from '../../hooks/useSalonServices';

// ═══════════════════════════════════════════════════════════════
// ── CONSTANTS ───────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const { width: SCREEN_WIDTH } = Dimensions.get('window');

const COLORS = {
  background: '#F8F8FA',
  white: '#FFFFFF',
  grisFonce: '#1A1A2E',
  grisMoyen: '#8E8E9A',
  grisLight: '#E8E8EE',
  grisUltraLight: '#F3F3F7',
  roseAccent: '#E06E6E',
  roseFonce: '#B33A3A',
  roseLight: '#FFF0F0',
  green: '#2ECC71',
  greenLight: '#E8F8F0',
  orange: '#F39C12',
  orangeLight: '#FEF5E7',
  red: '#E74C3C',
  redLight: '#FDEDEC',
  blue: '#3498DB',
  blueLight: '#EBF5FB',
};

// ── Données test ─────────────────────────────────────────
const MOCK_SERVICES = [
  {
    id: 1,
    name: 'Coupe femme',
    price: 120,
    duration: 45,
    active: true,
    description: 'Coupe classique ou moderne pour femme.',
    category: 'Coiffure',
  },
  {
    id: 2,
    name: 'Brushing',
    price: 100,
    duration: 30,
    active: true,
    description: 'Brushing lisse ou bouclé.',
    category: 'Coiffure',
  },
  {
    id: 3,
    name: 'Coloration',
    price: 300,
    duration: 120,
    active: true,
    description: 'Coloration complète, mèches ou balayage.',
    category: 'Coiffure',
  },
  {
    id: 4,
    name: 'Manucure',
    price: 150,
    duration: 60,
    active: false,
    description: 'Manucure classique ou semi-permanente.',
    category: 'Ongles',
  },
];

const CATEGORIES = ['Coiffure', 'Ongles', 'Visage', 'Corps', 'Autre'];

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
      style={[{ width, height, borderRadius, backgroundColor: COLORS.grisLight, opacity }, style]}
    />
  );
};

const ServicesSkeleton = () => (
  <View style={styles.skeletonContainer}>
    <View style={styles.skeletonHeader}>
      <SkeletonBox width={160} height={20} />
      <SkeletonBox width={120} height={14} style={{ marginTop: 6 }} />
    </View>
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
// ── EMPTY STATE ─────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const EmptyServices = ({ onAdd }) => (
  <Animatable.View animation="fadeIn" duration={500} useNativeDriver>
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIconWrap}>
        <Feather name="scissors" size={48} color={COLORS.grisLight} />
      </View>
      <Text style={styles.emptyTitle}>Aucun service ajouté</Text>
      <Text style={styles.emptySubtitle}>
        Ajoutez vos prestations pour que vos clients{'\n'}puissent réserver.
      </Text>
      <TouchableOpacity style={styles.emptyButton} onPress={onAdd} activeOpacity={0.8}>
        <Feather name="plus" size={18} color={COLORS.white} />
        <Text style={styles.emptyButtonText}>Ajouter un service</Text>
      </TouchableOpacity>
    </View>
  </Animatable.View>
);

// ═══════════════════════════════════════════════════════════════
// ── SERVICE CARD ────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const ServiceCard = ({ service, onToggle, onEdit, onDelete, delay }) => {
  const swipeRef = useRef(null);
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.97, duration: 80, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, friction: 4, useNativeDriver: true }),
    ]).start();
    onEdit(service);
  };

  // Swipe left → Delete
  const renderRightActions = (progress) => {
    const translateX = progress.interpolate({
      inputRange: [0, 1],
      outputRange: [80, 0],
    });
    return (
      <Animated.View style={[styles.swipeAction, styles.swipeDelete, { transform: [{ translateX }] }]}>
        <Feather name="trash-2" size={20} color={COLORS.white} />
        <Text style={styles.swipeActionText}>Supprimer</Text>
      </Animated.View>
    );
  };

  const handleSwipeRight = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onDelete(service);
    swipeRef.current?.close();
  };

  return (
    <Animatable.View animation="fadeInUp" delay={delay} duration={350} useNativeDriver>
      <Swipeable
        ref={swipeRef}
        renderRightActions={renderRightActions}
        onSwipeableOpen={(direction) => {
          if (direction === 'right') handleSwipeRight();
        }}
        overshootRight={false}
        friction={2}
      >
        <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
          <TouchableOpacity
            style={[styles.serviceCard, !service.active && styles.serviceCardInactive]}
            onPress={handlePress}
            activeOpacity={0.85}
          >
            {/* Row 1: Name + Toggle */}
            <View style={styles.cardTopRow}>
              <View style={styles.cardNameWrap}>
                <Text style={[styles.cardName, !service.active && styles.cardNameInactive]}>
                  {service.name}
                </Text>
                {service.category ? (
                  <View style={styles.cardCategoryBadge}>
                    <Text style={styles.cardCategoryText}>{service.category}</Text>
                  </View>
                ) : null}
              </View>
              <Switch
                value={service.active}
                onValueChange={() => onToggle(service.id)}
                trackColor={{ false: COLORS.grisLight, true: COLORS.greenLight }}
                thumbColor={service.active ? COLORS.green : COLORS.grisMoyen}
                ios_backgroundColor={COLORS.grisLight}
                style={{ transform: [{ scaleX: 0.85 }, { scaleY: 0.85 }] }}
              />
            </View>

            {/* Row 2: Price + Duration */}
            <View style={styles.cardDetailsRow}>
              <View style={styles.cardDetailItem}>
                <Feather name="credit-card" size={14} color={COLORS.roseAccent} />
                <Text style={styles.cardPrice}>{service.price} MAD</Text>
              </View>
              <View style={styles.cardDetailSep} />
              <View style={styles.cardDetailItem}>
                <Feather name="clock" size={14} color={COLORS.grisMoyen} />
                <Text style={styles.cardDuration}>{service.duration} min</Text>
              </View>
              <View style={{ flex: 1 }} />
              {/* Action icons */}
              <TouchableOpacity
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  onEdit(service);
                }}
                style={styles.cardActionBtn}
                activeOpacity={0.7}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Feather name="edit-2" size={16} color={COLORS.grisMoyen} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  onDelete(service);
                }}
                style={styles.cardActionBtn}
                activeOpacity={0.7}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Feather name="trash-2" size={16} color={COLORS.red} />
              </TouchableOpacity>
            </View>

            {/* Status indicator */}
            <View style={[styles.cardStatusStrip, { backgroundColor: service.active ? COLORS.green : COLORS.grisLight }]} />
          </TouchableOpacity>
        </Animated.View>
      </Swipeable>
    </Animatable.View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── ADD/EDIT MODAL ──────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const ServiceFormModal = ({ visible, service, onClose, onSave }) => {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [duration, setDuration] = useState('');
  const [category, setCategory] = useState('Coiffure');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const isEditing = !!service;

  // Pre-fill when editing
  useEffect(() => {
    if (service) {
      setName(service.name);
      setPrice(String(service.price));
      setDuration(String(service.duration));
      setCategory(service.category || 'Coiffure');
      setDescription(service.description || '');
    } else {
      setName('');
      setPrice('');
      setDuration('');
      setCategory('Coiffure');
      setDescription('');
    }
  }, [service, visible]);

  const handleSave = () => {
    if (!name.trim()) {
      Alert.alert('Erreur', 'Le nom du service est obligatoire.');
      return;
    }
    if (!price || isNaN(Number(price)) || Number(price) <= 0) {
      Alert.alert('Erreur', 'Veuillez entrer un prix valide.');
      return;
    }
    if (!duration || isNaN(Number(duration)) || Number(duration) <= 0) {
      Alert.alert('Erreur', 'Veuillez entrer une durée valide.');
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setSaving(true);

    // Call parent handler which will call the API
    onSave({
      id: service?.id,
      name: name.trim(),
      price: Number(price),
      duration: Number(duration),
      category,
      description: description.trim(),
      active: service?.active ?? true,
    }).finally(() => {
      setSaving(false);
    });
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalOverlay}
      >
        <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={onClose} />
        <Animatable.View animation="slideInUp" duration={300} useNativeDriver style={styles.modalContent}>
          {/* Handle */}
          <View style={styles.modalHandle} />

          {/* Header */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {isEditing ? 'Modifier le service' : 'Ajouter un service'}
            </Text>
            <TouchableOpacity onPress={onClose} style={styles.modalCloseBtn} activeOpacity={0.7}>
              <Feather name="x" size={20} color={COLORS.grisMoyen} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={styles.modalForm}>
            {/* Nom */}
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Nom du service</Text>
              <View style={styles.formInputWrap}>
                <Feather name="tag" size={16} color={COLORS.roseAccent} style={styles.formInputIcon} />
                <TextInput
                  style={styles.formInput}
                  placeholder="Ex: Coupe femme"
                  placeholderTextColor={COLORS.grisLight}
                  value={name}
                  onChangeText={setName}
                  maxLength={50}
                />
              </View>
            </View>

            {/* Prix + Durée (side by side) */}
            <View style={styles.formRow}>
              <View style={[styles.formGroup, { flex: 1 }]}>
                <Text style={styles.formLabel}>Prix (MAD)</Text>
                <View style={styles.formInputWrap}>
                  <Feather name="credit-card" size={16} color={COLORS.roseAccent} style={styles.formInputIcon} />
                  <TextInput
                    style={styles.formInput}
                    placeholder="120"
                    placeholderTextColor={COLORS.grisLight}
                    value={price}
                    onChangeText={setPrice}
                    keyboardType="numeric"
                    maxLength={6}
                  />
                </View>
              </View>
              <View style={{ width: 12 }} />
              <View style={[styles.formGroup, { flex: 1 }]}>
                <Text style={styles.formLabel}>Durée (min)</Text>
                <View style={styles.formInputWrap}>
                  <Feather name="clock" size={16} color={COLORS.roseAccent} style={styles.formInputIcon} />
                  <TextInput
                    style={styles.formInput}
                    placeholder="45"
                    placeholderTextColor={COLORS.grisLight}
                    value={duration}
                    onChangeText={setDuration}
                    keyboardType="numeric"
                    maxLength={4}
                  />
                </View>
              </View>
            </View>

            {/* Catégorie */}
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Catégorie</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.categoryList}
              >
                {CATEGORIES.map((cat) => {
                  const isActive = category === cat;
                  return (
                    <TouchableOpacity
                      key={cat}
                      style={[styles.categoryChip, isActive && styles.categoryChipActive]}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setCategory(cat);
                      }}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.categoryChipText, isActive && styles.categoryChipTextActive]}>
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* Description */}
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Description courte</Text>
              <View style={[styles.formInputWrap, { height: 80, alignItems: 'flex-start' }]}>
                <Feather name="file-text" size={16} color={COLORS.roseAccent} style={[styles.formInputIcon, { marginTop: 14 }]} />
                <TextInput
                  style={[styles.formInput, { height: 68, textAlignVertical: 'top' }]}
                  placeholder="Décrivez le service..."
                  placeholderTextColor={COLORS.grisLight}
                  value={description}
                  onChangeText={setDescription}
                  multiline
                  maxLength={150}
                />
              </View>
            </View>
          </ScrollView>

          {/* Save button */}
          <TouchableOpacity
            style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
            onPress={handleSave}
            activeOpacity={0.8}
            disabled={saving}
          >
            {saving ? (
              <Animatable.View animation="rotate" iterationCount="infinite" duration={800} useNativeDriver>
                <Feather name="loader" size={18} color={COLORS.white} />
              </Animatable.View>
            ) : (
              <>
                <Feather name="check" size={18} color={COLORS.white} />
                <Text style={styles.saveBtnText}>
                  {isEditing ? 'Sauvegarder' : 'Enregistrer'}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </Animatable.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── DELETE CONFIRMATION MODAL ───────────────────────────────
// ═══════════════════════════════════════════════════════════════
const DeleteModal = ({ visible, service, onClose, onConfirm }) => {
  if (!service) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.deleteOverlay}>
        <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={onClose} />
        <Animatable.View animation="zoomIn" duration={250} useNativeDriver style={styles.deleteCard}>
          <View style={styles.deleteIconWrap}>
            <Feather name="alert-triangle" size={32} color={COLORS.red} />
          </View>
          <Text style={styles.deleteTitle}>Supprimer ce service ?</Text>
          <Text style={styles.deleteSubtitle}>
            « {service.name} » sera définitivement supprimé.{'\n'}Cette action est irréversible.
          </Text>
          <View style={styles.deleteActions}>
            <TouchableOpacity style={styles.deleteCancelBtn} onPress={onClose} activeOpacity={0.7}>
              <Text style={styles.deleteCancelText}>Annuler</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.deleteConfirmBtn}
              onPress={() => {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                onConfirm(service.id);
              }}
              activeOpacity={0.7}
            >
              <Feather name="trash-2" size={16} color={COLORS.white} />
              <Text style={styles.deleteConfirmText}>Supprimer</Text>
            </TouchableOpacity>
          </View>
        </Animatable.View>
      </View>
    </Modal>
  );
};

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

  const bgColor = type === 'success' ? COLORS.green : type === 'error' ? COLORS.red : COLORS.orange;
  const icon = type === 'success' ? 'check-circle' : type === 'error' ? 'x-circle' : 'alert-circle';

  return (
    <Animated.View style={[styles.toast, { backgroundColor: bgColor, transform: [{ translateY }] }]}>
      <Feather name={icon} size={18} color={COLORS.white} />
      <Text style={styles.toastText}>{message}</Text>
    </Animated.View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── MAIN COMPONENT ──────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const SalonServicesScreen = ({ navigation, route }) => {
  // Récupérer salonId des params de route
  const salonId = route?.params?.salonId;
  
  // Récupérer les données via le hook personnalisé
  const {
    services,
    loading,
    error,
    addService: hookAddService,
    editService: hookEditService,
    toggleServiceStatus,
    removeService: hookRemoveService,
    refreshServices,
    stats,
  } = useSalonServices(salonId);

  const [refreshing, setRefreshing] = useState(false);

  // Modals
  const [formModalVisible, setFormModalVisible] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [deletingService, setDeletingService] = useState(null);

  // Toast
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('success');

  const scrollRef = useRef(null);
  const fabAnim = useRef(new Animated.Value(0)).current;

  // Vérifier que salonId est fourni
  useEffect(() => {
    if (!salonId) {
      console.error('❌ [SalonServicesScreen] Erreur: salonId manquant');
      Alert.alert(
        'Erreur',
        'ID du salon manquant. Veuillez réessayer.',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } else {
      console.log('\n📱 SALON SERVICES SCREEN MOUNTED');
      console.log('Route params:', route?.params);
      console.log('Salon ID:', salonId);
    }
  }, [salonId, navigation, route]);

  // Afficher erreur si applicable
  useEffect(() => {
    if (error) {
      console.error('❌ [SalonServicesScreen] Erreur globale:', error);
    }
  }, [error]);

  // FAB animation after loading
  useEffect(() => {
    if (!loading) {
      Animated.spring(fabAnim, { toValue: 1, friction: 5, tension: 60, useNativeDriver: true }).start();
    } else {
      fabAnim.setValue(0);
    }
  }, [loading]);

  // Pull-to-refresh
  const onRefresh = useCallback(async () => {
    console.log('\n🔄 [SalonServicesScreen] Pull-to-refresh activé');
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await refreshServices();
      console.log('✅ [SalonServicesScreen] Refresh terminé avec succès');
    } catch (err) {
      console.error('❌ [SalonServicesScreen] Erreur refresh:', err);
    } finally {
      setRefreshing(false);
    }
  }, [refreshServices]);

  // ── Show toast ──────────────────────────────────────────
  const showToast = useCallback((message, type = 'success') => {
    setToastMessage(message);
    setToastType(type);
    setToastVisible(true);
    setTimeout(() => setToastVisible(false), 3000);
  }, []);

  // ── Toggle active ──────────────────────────────────────
  const handleToggle = useCallback(async (serviceId) => {
    console.log('👆 [SalonServicesScreen] Basculer service #' + serviceId);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    const svc = services.find((s) => s.id === serviceId);
    const newStatus = !svc?.active;
    
    const success = await toggleServiceStatus(serviceId, newStatus);
    if (success) {
      showToast(newStatus ? 'Service activé' : 'Service désactivé', 'success');
    } else {
      showToast('Erreur lors de la modification', 'error');
    }
  }, [services, toggleServiceStatus, showToast]);

  // ── Edit ────────────────────────────────────────────────
  const handleEdit = useCallback((service) => {
    setEditingService(service);
    setFormModalVisible(true);
  }, []);

  // ── Add ─────────────────────────────────────────────────
  const handleAdd = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setEditingService(null);
    setFormModalVisible(true);
  }, []);

  // ── Save (add or edit) ──────────────────────────────────
  const handleSave = useCallback(async (serviceData) => {
    console.log('💾 [SalonServicesScreen] Sauvegarde service:', editingService ? 'mise à jour' : 'création');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    
    let success = false;
    
    if (editingService) {
      // Update existing
      console.log('   Modification service #' + serviceData.id);
      success = await hookEditService(editingService.id, serviceData);
      if (success) {
        showToast('Service modifié avec succès');
      } else {
        showToast('Erreur lors de la modification', 'error');
      }
    } else {
      // Add new
      console.log('   Création nouveau service:', serviceData.name);
      success = await hookAddService(serviceData);
      if (success) {
        showToast('Service ajouté avec succès');
      } else {
        showToast('Erreur lors de l\'ajout', 'error');
      }
    }
    
    if (success) {
      setFormModalVisible(false);
      setEditingService(null);
    }
  }, [editingService, hookAddService, hookEditService, showToast]);

  // ── Delete ──────────────────────────────────────────────
  const handleDeleteRequest = useCallback((service) => {
    console.log('👆 [SalonServicesScreen] Demande suppression service #' + service.id);
    setDeletingService(service);
    setDeleteModalVisible(true);
  }, []);

  const handleDeleteConfirm = useCallback(async (serviceId) => {
    console.log('🗑️  [SalonServicesScreen] Suppression confirmée service #' + serviceId);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    
    setDeleteModalVisible(false);
    const success = await hookRemoveService(serviceId);
    setDeletingService(null);
    
    if (success) {
      showToast('Service supprimé', 'info');
    } else {
      showToast('Erreur lors de la suppression', 'error');
    }
  }, [hookRemoveService, showToast]);

  // ── Stats ───────────────────────────────────────────────
  const totalServices = stats?.totalServices || 0;
  const activeServices = stats?.activeServices || 0;
  const inactiveServices = stats?.inactiveServices || 0;

  // ═══════════════════════════════════════════════════════════
  // ── RENDER ────────────────────────────────────────────────
  // ═══════════════════════════════════════════════════════════
  if (loading) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />
        <ServicesSkeleton />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />

      {/* ── HEADER ──────────────────────────────────────── */}
      <Animatable.View animation="fadeInDown" duration={400} useNativeDriver>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity
              style={styles.backBtn}
              onPress={() => navigation.goBack()}
              activeOpacity={0.7}
            >
              <Feather name="arrow-left" size={22} color={COLORS.grisFonce} />
            </TouchableOpacity>
            <View>
              <Text style={styles.headerTitle}>Services du salon</Text>
              <Text style={styles.headerSubtitle}>Gérez vos prestations</Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.headerAddBtn}
            onPress={handleAdd}
            activeOpacity={0.7}
          >
            <Feather name="plus" size={20} color={COLORS.white} />
          </TouchableOpacity>
        </View>
      </Animatable.View>

      {/* ── SUMMARY BAR ─────────────────────────────────── */}
      <Animatable.View animation="fadeIn" delay={150} duration={300} useNativeDriver>
        <View style={styles.summaryBar}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryCount}>{totalServices}</Text>
            <Text style={styles.summaryLabel}>Total</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryCount, { color: COLORS.green }]}>{activeServices}</Text>
            <Text style={styles.summaryLabel}>Actifs</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryCount, { color: COLORS.grisMoyen }]}>{inactiveServices}</Text>
            <Text style={styles.summaryLabel}>Inactifs</Text>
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
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.roseAccent} />
        }
      >
        {services.length === 0 ? (
          <EmptyServices onAdd={handleAdd} />
        ) : (
          services.map((service, index) => (
            <ServiceCard
              key={service.id}
              service={service}
              onToggle={handleToggle}
              onEdit={handleEdit}
              onDelete={handleDeleteRequest}
              delay={100 + index * 60}
            />
          ))
        )}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* ── FAB (FLOATING ADD BUTTON) ─────────────────── */}
      <Animated.View
        style={[
          styles.fabWrap,
          {
            transform: [
              { scale: fabAnim },
              {
                translateY: fabAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [80, 0],
                }),
              },
            ],
          },
        ]}
      >
        <TouchableOpacity style={styles.fab} onPress={handleAdd} activeOpacity={0.85}>
          <Feather name="plus" size={26} color={COLORS.white} />
        </TouchableOpacity>
      </Animated.View>

      {/* ── ADD/EDIT MODAL ────────────────────────────── */}
      <ServiceFormModal
        visible={formModalVisible}
        service={editingService}
        onClose={() => {
          setFormModalVisible(false);
          setEditingService(null);
        }}
        onSave={handleSave}
      />

      {/* ── DELETE MODAL ──────────────────────────────── */}
      <DeleteModal
        visible={deleteModalVisible}
        service={deletingService}
        onClose={() => {
          setDeleteModalVisible(false);
          setDeletingService(null);
        }}
        onConfirm={handleDeleteConfirm}
      />

      {/* ── TOAST ─────────────────────────────────────── */}
      <Toast visible={toastVisible} message={toastMessage} type={toastType} />
    </View>
  );
};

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
    paddingBottom: 16,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.grisLight,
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
    backgroundColor: COLORS.grisUltraLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.grisFonce,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.grisMoyen,
    marginTop: 1,
  },
  headerAddBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.roseAccent,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Summary Bar ────────────────────────────────────
  summaryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 30,
    backgroundColor: COLORS.white,
    marginHorizontal: 20,
    marginTop: 14,
    borderRadius: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  summaryCount: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.grisFonce,
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.grisMoyen,
    marginTop: 2,
  },
  summaryDivider: {
    width: 1,
    height: 28,
    backgroundColor: COLORS.grisLight,
  },

  // ── Body ───────────────────────────────────────────
  body: {
    flex: 1,
  },
  bodyContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },

  // ── Service Card ───────────────────────────────────
  serviceCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 18,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    overflow: 'hidden',
    position: 'relative',
  },
  serviceCardInactive: {
    opacity: 0.65,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  cardNameWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    marginRight: 10,
  },
  cardName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.grisFonce,
  },
  cardNameInactive: {
    color: COLORS.grisMoyen,
  },
  cardCategoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: COLORS.roseLight,
  },
  cardCategoryText: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.roseAccent,
  },
  cardDetailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardDetailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  cardDetailSep: {
    width: 1,
    height: 14,
    backgroundColor: COLORS.grisLight,
    marginHorizontal: 12,
  },
  cardPrice: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.roseAccent,
  },
  cardDuration: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.grisMoyen,
  },
  cardActionBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORS.grisUltraLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  cardStatusStrip: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
    borderTopLeftRadius: 18,
    borderBottomLeftRadius: 18,
  },

  // ── Swipe Action ───────────────────────────────────
  swipeAction: {
    width: 80,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    marginBottom: 12,
  },
  swipeDelete: {
    backgroundColor: COLORS.red,
  },
  swipeActionText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.white,
    marginTop: 4,
  },

  // ── FAB ────────────────────────────────────────────
  fabWrap: {
    position: 'absolute',
    bottom: 30,
    right: 24,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: COLORS.roseAccent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.roseAccent,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },

  // ── Empty State ────────────────────────────────────
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 30,
  },
  emptyIconWrap: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: COLORS.grisUltraLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.grisFonce,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    color: COLORS.grisMoyen,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.roseAccent,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 14,
  },
  emptyButtonText: {
    fontSize: 14,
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
  skeletonHeader: {
    marginBottom: 24,
  },

  // ── Modal (Form) ───────────────────────────────────
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingBottom: 40,
    maxHeight: '90%',
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.grisLight,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.grisFonce,
    letterSpacing: -0.3,
  },
  modalCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.grisUltraLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalForm: {
    marginBottom: 20,
  },

  // ── Form ───────────────────────────────────────────
  formGroup: {
    marginBottom: 18,
  },
  formRow: {
    flexDirection: 'row',
  },
  formLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.grisFonce,
    marginBottom: 8,
  },
  formInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.grisUltraLight,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.grisLight,
    paddingHorizontal: 12,
    height: 48,
  },
  formInputIcon: {
    marginRight: 10,
  },
  formInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.grisFonce,
    height: 46,
  },

  // ── Category Chips ─────────────────────────────────
  categoryList: {
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 22,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.grisLight,
  },
  categoryChipActive: {
    backgroundColor: COLORS.roseLight,
    borderColor: COLORS.roseAccent,
  },
  categoryChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.grisMoyen,
  },
  categoryChipTextActive: {
    color: COLORS.roseAccent,
    fontWeight: '700',
  },

  // ── Save Button ────────────────────────────────────
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.roseAccent,
    paddingVertical: 16,
    borderRadius: 14,
  },
  saveBtnDisabled: {
    opacity: 0.7,
  },
  saveBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.white,
  },

  // ── Delete Modal ───────────────────────────────────
  deleteOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteCard: {
    width: SCREEN_WIDTH - 60,
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 30,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 25,
    elevation: 10,
  },
  deleteIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.redLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  deleteTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.grisFonce,
    marginBottom: 8,
    textAlign: 'center',
  },
  deleteSubtitle: {
    fontSize: 14,
    color: COLORS.grisMoyen,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  deleteActions: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  deleteCancelBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: COLORS.grisUltraLight,
    borderWidth: 1,
    borderColor: COLORS.grisLight,
  },
  deleteCancelText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.grisFonce,
  },
  deleteConfirmBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: COLORS.red,
  },
  deleteConfirmText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.white,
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

export default SalonServicesScreen;
