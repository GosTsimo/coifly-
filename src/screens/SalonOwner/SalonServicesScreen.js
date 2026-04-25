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
};

// ── Données test ─────────────────────────────────────────
const MOCK_SERVICES = [
  {
    id: 1,
    name: 'Coupe homme',
    price: 120,
    duration: 45,
    active: true,
    description: 'Coupe classique ou moderne pour homme.',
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
const DURATION_OPTIONS = Array.from({ length: 16 }, (_, index) => (index + 1) * 15);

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
        <Feather name="scissors" size={48} color={COLORS.border} />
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
                trackColor={{ false: COLORS.border, true: COLORS.successLight }}
                thumbColor={service.active ? COLORS.success : COLORS.textMuted}
                ios_backgroundColor={COLORS.border}
                style={{ transform: [{ scaleX: 0.85 }, { scaleY: 0.85 }] }}
              />
            </View>

            {/* Row 2: Price + Duration */}
            <View style={styles.cardDetailsRow}>
              <View style={styles.cardDetailItem}>
                <Feather name="credit-card" size={14} color={COLORS.primary} />
                <Text style={styles.cardPrice}>{service.price} MAD</Text>
              </View>
              <View style={styles.cardDetailSep} />
              <View style={styles.cardDetailItem}>
                <Feather name="clock" size={14} color={COLORS.textMuted} />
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
                <Feather name="edit-2" size={16} color={COLORS.textMuted} />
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
                <Feather name="trash-2" size={16} color={COLORS.error} />
              </TouchableOpacity>
            </View>

            {/* Status indicator */}
            <View style={[styles.cardStatusStrip, { backgroundColor: service.active ? COLORS.success : COLORS.border }]} />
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
  const [durationMenuOpen, setDurationMenuOpen] = useState(false);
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
      setDurationMenuOpen(false);
      setCategory(service.category || 'Coiffure');
      setDescription(service.description || '');
    } else {
      setName('');
      setPrice('');
      setDuration('45');
      setDurationMenuOpen(false);
      setCategory('Coiffure');
      setDescription('');
    }
  }, [service, visible]);

  const durationLabel = duration ? `${duration} min` : 'Choisir une durée';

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
              <Feather name="x" size={20} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={styles.modalForm}>
            {/* Nom */}
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Nom du service</Text>
              <View style={styles.formInputWrap}>
                <Feather name="tag" size={16} color={COLORS.primary} style={styles.formInputIcon} />
                <TextInput
                  style={styles.formInput}
                  placeholder="Ex: Coupe homme"
                  placeholderTextColor={COLORS.border}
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
                  <Feather name="credit-card" size={16} color={COLORS.primary} style={styles.formInputIcon} />
                  <TextInput
                    style={styles.formInput}
                    placeholder="120"
                    placeholderTextColor={COLORS.border}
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
                  <TouchableOpacity
                    style={styles.formInputWrap}
                    onPress={() => setDurationMenuOpen((open) => !open)}
                    activeOpacity={0.8}
                  >
                    <Feather name="clock" size={16} color={COLORS.primary} style={styles.formInputIcon} />
                    <Text style={[styles.formInput, styles.dropdownValue, !duration && styles.dropdownPlaceholder]}>
                      {durationLabel}
                    </Text>
                    <Feather
                      name={durationMenuOpen ? 'chevron-up' : 'chevron-down'}
                      size={18}
                      color={COLORS.textMuted}
                    />
                  </TouchableOpacity>
                  {durationMenuOpen ? (
                    <View style={styles.dropdownMenu}>
                      <ScrollView showsVerticalScrollIndicator={false} nestedScrollEnabled>
                        {DURATION_OPTIONS.map((option) => {
                          const isActive = String(option) === duration;
                          return (
                            <TouchableOpacity
                              key={option}
                              style={[styles.dropdownItem, isActive && styles.dropdownItemActive]}
                              onPress={() => {
                                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                setDuration(String(option));
                                setDurationMenuOpen(false);
                              }}
                              activeOpacity={0.75}
                            >
                              <Text style={[styles.dropdownItemText, isActive && styles.dropdownItemTextActive]}>
                                {option} min
                              </Text>
                              {isActive ? <Feather name="check" size={16} color={COLORS.primary} /> : null}
                            </TouchableOpacity>
                          );
                        })}
                      </ScrollView>
                    </View>
                  ) : null}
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
                <Feather name="file-text" size={16} color={COLORS.primary} style={[styles.formInputIcon, { marginTop: 14 }]} />
                <TextInput
                  style={[styles.formInput, { height: 68, textAlignVertical: 'top' }]}
                  placeholder="Décrivez le service..."
                  placeholderTextColor={COLORS.border}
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
            <Feather name="alert-triangle" size={32} color={COLORS.error} />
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
        <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />
        <ServicesSkeleton />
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
            <Text style={[styles.summaryCount, { color: COLORS.success }]}>{activeServices}</Text>
            <Text style={styles.summaryLabel}>Actifs</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryCount, { color: COLORS.textMuted }]}>{inactiveServices}</Text>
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
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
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
    fontSize: 20,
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
  headerAddBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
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
    backgroundColor: COLORS.card,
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
    color: COLORS.text,
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.textMuted,
    marginTop: 2,
  },
  summaryDivider: {
    width: 1,
    height: 28,
    backgroundColor: COLORS.border,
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
    backgroundColor: COLORS.card,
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
    color: COLORS.text,
  },
  cardNameInactive: {
    color: COLORS.textMuted,
  },
  cardCategoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: COLORS.primaryLight,
  },
  cardCategoryText: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.primary,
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
    backgroundColor: COLORS.border,
    marginHorizontal: 12,
  },
  cardPrice: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
  },
  cardDuration: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  cardActionBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceLight,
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
    backgroundColor: COLORS.error,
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
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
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
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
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
    backgroundColor: COLORS.card,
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
    backgroundColor: COLORS.border,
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
    color: COLORS.text,
    letterSpacing: -0.3,
  },
  modalCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceLight,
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
    color: COLORS.text,
    marginBottom: 8,
  },
  formInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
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
    color: COLORS.text,
    height: 46,
  },
  dropdownValue: {
    lineHeight: 46,
    paddingRight: 10,
  },
  dropdownPlaceholder: {
    color: COLORS.textMuted,
  },
  dropdownMenu: {
    marginTop: 8,
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    maxHeight: 220,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  dropdownItemActive: {
    backgroundColor: 'rgba(212, 168, 75, 0.12)',
  },
  dropdownItemText: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.text,
  },
  dropdownItemTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },

  // ── Category Chips ─────────────────────────────────
  categoryList: {
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 22,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  categoryChipActive: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  categoryChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  categoryChipTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },

  // ── Save Button ────────────────────────────────────
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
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
    backgroundColor: COLORS.card,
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
    backgroundColor: COLORS.errorLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  deleteTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
    textAlign: 'center',
  },
  deleteSubtitle: {
    fontSize: 14,
    color: COLORS.textMuted,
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
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  deleteCancelText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  deleteConfirmBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: COLORS.error,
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
