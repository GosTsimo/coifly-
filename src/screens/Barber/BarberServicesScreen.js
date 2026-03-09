import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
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
  Platform,
  Switch,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Animatable from 'react-native-animatable';
import barberServicesService from '../../services/barberServicesService';

// ═══════════════════════════════════════════════════════════════
// ── CONSTANTS ───────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const COLORS = {
  // Primary - Or Marocain
  primary: '#D4A84B',
  primaryLight: '#F0C96A',
  primaryDark: '#B8893D',

  // Secondary - Or Clair
  secondary: '#F0C96A',
  secondaryLight: '#F5D990',
  secondaryDark: '#D4A84B',

  // Background & Surface - Dark theme
  background: '#0B0B0F',       // Surface 1
  surface: '#1E1E1E',          // Surface 2
  surfaceLight: '#2A2A2A',     // Surface 3
  surfaceElevated: '#383838',
  card: '#1E1E1E',             // Surface 2

  // Text Colors
  white: '#FFFFFF',
  cream: '#F5ECD7',            // Crème Sable
  text: '#F5ECD7',             // Crème Sable
  textSecondary: '#9A8F88',    // Gris 2
  textMuted: '#6B6460',        // Gris Chaud
  textDisabled: '#4A4240',

  // Neutral/Gray
  black: '#0D0D0D',            // Noir Abyssal
  gray50: '#F5ECD7',
  gray100: '#E8DDD0',
  gray200: '#CFC4B8',
  gray300: '#B0A49A',
  gray400: '#9A8F88',          // Gris 2
  gray500: '#6B6460',          // Gris Chaud
  gray600: '#50403A',
  gray700: '#382C28',
  gray800: '#1E1E1E',          // Surface 2
  gray900: '#0D0D0D',          // Noir Abyssal

  // Status Colors
  success: '#2ECC71',          // Vert Actif
  successLight: 'rgba(46,204,113,0.15)',
  successDark: '#1A6B6B',      // Vert Menthe

  error: '#C44B2B',            // Cuivre Rouille
  errorLight: 'rgba(196,75,43,0.15)',
  errorDark: '#922015',

  warning: '#D4A84B',          // Or Marocain
  warningLight: 'rgba(212,168,75,0.15)',
  warningDark: '#B8893D',

  info: '#1A6B6B',             // Vert Menthe
  infoLight: 'rgba(26,107,107,0.15)',
  infoDark: '#0D3838',

  // Border & Divider
  border: '#2A2A2A',           // Surface 3
  borderLight: '#383838',
  divider: '#2A2A2A',

  // Transparent
  transparent: 'rgba(0, 0, 0, 0)',
  overlay: 'rgba(0, 0, 0, 0.7)',
  shadow: 'rgba(0, 0, 0, 0.25)',

  // Gradient
  gradientStart: '#D4A84B',
  gradientEnd: '#F0C96A',
};

// Mock data (non utilisé - utilise API réelle)
// Conservé en commentaire pour référence
/*
const MOCK_SERVICES = [
  { id: 1, name: 'Dégradé', duration: 30, price: 80, description: 'Coupe dégradé moderne avec finitions soignées', selected: true },
  { id: 2, name: 'Coupe classique', duration: 25, price: 70, description: 'Coupe classique homme, style traditionnel', selected: true },
  { id: 3, name: 'Barbe', duration: 15, price: 40, description: 'Taille et entretien de la barbe au rasoir', selected: false },
  { id: 4, name: 'Coloration', duration: 60, price: 200, description: 'Coloration complète avec produits professionnels', selected: false },
  { id: 5, name: 'Coupe + Barbe', duration: 45, price: 110, description: 'Combo coupe et barbe, service complet', selected: true },
  { id: 6, name: 'Fade', duration: 35, price: 90, description: 'Fade dégradé à blanc, style tendance', selected: false },
  { id: 7, name: 'Brushing', duration: 20, price: 50, description: 'Brushing et mise en forme', selected: false },
];
*/

// ═══════════════════════════════════════════════════════════════
// ── HELPERS ─────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const formatDuration = (minutes) => {
  if (minutes >= 60) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m > 0 ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`;
  }
  return `${minutes} min`;
};

const formatPrice = (price) => `${price} MAD`;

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
    <SkeletonBox width={SCREEN_WIDTH - 40} height={20} style={{ marginBottom: 20, alignSelf: 'center' }} />
    {[1, 2, 3, 4, 5].map((i) => (
      <View key={i} style={styles.skeletonCard}>
        <View style={{ flex: 1, gap: 8 }}>
          <SkeletonBox width={140} height={18} />
          <SkeletonBox width={100} height={14} />
          <SkeletonBox width={80} height={14} />
        </View>
        <SkeletonBox width={50} height={28} borderRadius={14} />
      </View>
    ))}
  </View>
);

// ═══════════════════════════════════════════════════════════════
// ── SERVICE CARD ────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const ServiceCard = React.memo(({ service, onToggle, onPress, toggling, delay }) => {
  const isActive = service.selected;

  return (
    <Animatable.View animation="fadeInUp" delay={delay} duration={350} useNativeDriver>
      <TouchableOpacity
        style={[styles.serviceCard, isActive && styles.serviceCardActive]}
        activeOpacity={0.7}
        onPress={() => onPress(service)}
      >
        {/* Left icon */}
        <View style={[styles.serviceIcon, isActive ? styles.serviceIconActive : styles.serviceIconInactive]}>
          <Feather
            name="scissors"
            size={18}
            color={isActive ? COLORS.primary : COLORS.textMuted}
          />
        </View>

        {/* Content */}
        <View style={styles.serviceContent}>
          <View style={styles.serviceNameRow}>
            <Text style={[styles.serviceName, isActive && styles.serviceNameActive]} numberOfLines={1}>
              {service.name}
            </Text>
            {isActive && (
              <View style={styles.activeBadge}>
                <Text style={styles.activeBadgeText}>Actif</Text>
              </View>
            )}
          </View>

          <View style={styles.serviceDetails}>
            <View style={styles.serviceDetailItem}>
              <Feather name="clock" size={12} color={COLORS.textMuted} />
              <Text style={styles.serviceDetailText}>{formatDuration(service.duration)}</Text>
            </View>
            <View style={styles.serviceDetailDot} />
            <View style={styles.serviceDetailItem}>
              <Feather name="tag" size={12} color={COLORS.textMuted} />
              <Text style={styles.serviceDetailText}>{formatPrice(service.price)}</Text>
            </View>
          </View>

          <View style={styles.priceNote}>
            <Feather name="lock" size={10} color={COLORS.textMuted} />
            <Text style={styles.priceNoteText}>Fixé par le salon</Text>
          </View>
        </View>

        {/* Toggle */}
        <View style={styles.toggleWrap}>
          <Switch
            value={isActive}
            onValueChange={(value) => onToggle(service, value)}
            trackColor={{ false: COLORS.border, true: COLORS.successLight }}
            thumbColor={isActive ? COLORS.success : COLORS.textMuted}
            ios_backgroundColor={COLORS.border}
            disabled={toggling}
            style={{ transform: [{ scaleX: 0.85 }, { scaleY: 0.85 }] }}
          />
        </View>
      </TouchableOpacity>
    </Animatable.View>
  );
});

// ═══════════════════════════════════════════════════════════════
// ── MAIN SCREEN ─────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const BarberServicesScreen = ({ navigation }) => {
  // ── States ──────────────────────────────────────────────
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [services, setServices] = useState([]);
  const [barberId, setBarberId] = useState(null);
  const [salonName, setSalonName] = useState('');
  const [error, setError] = useState(null);
  const [togglingId, setTogglingId] = useState(null);
  const [detailModal, setDetailModal] = useState(null);
  const [saving, setSaving] = useState(false);

  // ── Stats ───────────────────────────────────────────────
  const stats = useMemo(() => {
    const total = services.length;
    const active = services.filter((s) => s.selected).length;
    const inactive = total - active;
    return { total, active, inactive };
  }, [services]);

  // ── Load data ──────────────────────────────────────────
  const normalizeService = (apiService) => ({
    id: apiService.id,
    name: apiService.name,
    duration: apiService.duration || 30,
    price: apiService.price || 0,
    description: apiService.description || '',
    selected: apiService.selected || apiService.isActive || apiService.barberActive || false,
  });

  const loadServices = useCallback(async () => {
    try {
      setError(null);
      console.log('📋 [BarberServices] ═══════════════════════════════════');
      console.log('📋 [BarberServices] Chargement des services...');

      // Get barber info
      let id = barberId;
      if (!id) {
        const info = await barberServicesService.getBarberInfoFromStorage();
        console.log('🔑 [BarberServices] Info storage:', info);
        if (info.barberId) {
          setBarberId(info.barberId);
          id = info.barberId;
        }
        if (info.salonName) setSalonName(info.salonName);
      }

      if (!id) {
        console.warn('⚠️ [BarberServices] Aucun barber ID');
        setError('ID barber manquant');
        setServices([]);
        return;
      }

      // Appel API - services du salon avec statut barber
      console.log(`📤 [BarberServices] GET /barber/${id}/salon-services`);
      const salonResult = await barberServicesService.getSalonServices(id);
      console.log('📥 [BarberServices] Résultat API:', JSON.stringify({
        success: salonResult.success,
        count: Array.isArray(salonResult.data) ? salonResult.data.length : 0,
        error: salonResult.error || null,
      }));

      if (salonResult.success && Array.isArray(salonResult.data) && salonResult.data.length > 0) {
        console.log('✅ [BarberServices] Services chargés:', salonResult.data.length);
        const normalized = salonResult.data.map(normalizeService);
        normalized.forEach((s, i) => {
          console.log(`  📌 [${i}] ${s.name} | ${s.duration}min | ${s.price} MAD | selected=${s.selected}`);
        });
        setServices(normalized);
      } else {
        console.warn('❌ [BarberServices] Aucun service retourné par l\'API');
        setError('Aucun service disponible');
        setServices([]);
      }
    } catch (err) {
      console.error('❌ [BarberServices] Erreur chargement:', err);
      setError(err.message || 'Erreur de chargement');
      setServices([]);
    }
  }, [barberId]);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await loadServices();
      setLoading(false);
    };
    init();
  }, []);

  const onRefresh = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setRefreshing(true);
    await loadServices();
    setRefreshing(false);
  }, [loadServices]);

  // ── Toggle service ─────────────────────────────────────
  const handleToggle = useCallback(async (service, value) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setTogglingId(service.id);

    try {
      console.log(`🔄 [BarberServices] Toggle ${service.name}: ${value ? 'ON' : 'OFF'}`);

      // Optimistic update
      setServices((prev) =>
        prev.map((s) => (s.id === service.id ? { ...s, selected: value } : s))
      );

      if (barberId) {
        const result = await barberServicesService.toggleService(barberId, service.id, value);
        console.log('🔄 [BarberServices] Résultat toggle:', JSON.stringify(result));

        if (result.success) {
          Haptics.notificationAsync(
            value
              ? Haptics.NotificationFeedbackType.Success
              : Haptics.NotificationFeedbackType.Warning
          );
        } else {
          // Rollback
          console.warn('⚠️ [BarberServices] Erreur toggle, rollback');
          setServices((prev) =>
            prev.map((s) => (s.id === service.id ? { ...s, selected: !value } : s))
          );
          Alert.alert('Erreur', result.error || 'Impossible de modifier le service');
        }
      }
    } catch (err) {
      console.error('❌ [BarberServices] Erreur toggle:', err);
      // Rollback
      setServices((prev) =>
        prev.map((s) => (s.id === service.id ? { ...s, selected: !value } : s))
      );
    }
    setTogglingId(null);
  }, [barberId]);

  // ── Service detail ─────────────────────────────────────
  const handleServicePress = useCallback((service) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setDetailModal(service);
  }, []);

  // ── Save all (bulk) ────────────────────────────────────
  const handleSaveAll = useCallback(async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setSaving(true);

    try {
      const selectedIds = services.filter((s) => s.selected).map((s) => s.id);
      console.log('💾 [BarberServices] Sauvegarde bulk:', selectedIds);

      if (barberId) {
        const result = await barberServicesService.updateBarberServices(barberId, selectedIds);
        console.log('💾 [BarberServices] Résultat bulk:', JSON.stringify(result));

        if (result.success) {
          Alert.alert('✅ Services mis à jour', `${selectedIds.length} service(s) activé(s)`);
        } else {
          Alert.alert('Erreur', result.error || 'Impossible de sauvegarder');
        }
      } else {
        Alert.alert('✅ Services mis à jour', `${selectedIds.length} service(s) activé(s) (local)`);
      }
    } catch (err) {
      console.error('❌ [BarberServices] Erreur save:', err);
      Alert.alert('Erreur', 'Impossible de sauvegarder');
    }
    setSaving(false);
  }, [services, barberId]);

  // ═══════════════════════════════════════════════════════════════
  // ── RENDER ────────────────────────────────────────────────
  // ═══════════════════════════════════════════════════════════════
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />

      {/* ── HEADER ───────────────────────────────────────── */}
      <Animatable.View animation="fadeInDown" duration={400} useNativeDriver>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              navigation.goBack();
            }}
            activeOpacity={0.7}
          >
            <Feather name="arrow-left" size={22} color={COLORS.text} />
          </TouchableOpacity>

          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Mes services</Text>
            <Text style={styles.headerSubtitle}>Sélectionnez ceux que vous proposez</Text>
          </View>

          <TouchableOpacity
            style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
            onPress={handleSaveAll}
            activeOpacity={0.7}
            disabled={saving}
          >
            <Feather name="check" size={18} color={COLORS.white} />
          </TouchableOpacity>
        </View>
      </Animatable.View>

      {/* ── INFO BANNER ──────────────────────────────────── */}
      <Animatable.View animation="fadeIn" delay={100} duration={300} useNativeDriver>
        <View style={styles.infoBanner}>
          <Feather name="info" size={15} color={COLORS.info} />
          <Text style={styles.infoBannerText}>Les prix et durées sont définis par le salon{salonName ? ` "${salonName}"` : ''}</Text>
        </View>
      </Animatable.View>

      {/* ── STATS ────────────────────────────────────────── */}
      {!loading && (
        <Animatable.View animation="fadeIn" delay={150} duration={300} useNativeDriver>
          <View style={styles.statsRow}>
            <View style={[styles.statBadge, { backgroundColor: COLORS.surfaceLight }]}>
              <Feather name="list" size={13} color={COLORS.textMuted} />
              <Text style={[styles.statBadgeText, { color: COLORS.textMuted }]}>{stats.total} services</Text>
            </View>
            <View style={[styles.statBadge, { backgroundColor: COLORS.successLight }]}>
              <Feather name="check-circle" size={13} color={COLORS.success} />
              <Text style={[styles.statBadgeText, { color: COLORS.success }]}>{stats.active} actifs</Text>
            </View>
            <View style={[styles.statBadge, { backgroundColor: COLORS.surfaceLight }]}>
              <Feather name="x-circle" size={13} color={COLORS.textMuted} />
              <Text style={[styles.statBadgeText, { color: COLORS.textMuted }]}>{stats.inactive} inactifs</Text>
            </View>
          </View>
        </Animatable.View>
      )}

      {/* ── CONTENT ──────────────────────────────────────── */}
      {loading ? (
        <ServicesSkeleton />
      ) : (
        <ScrollView
          style={styles.contentScroll}
          contentContainerStyle={styles.contentContainer}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={COLORS.primary}
              colors={[COLORS.primary]}
            />
          }
        >
          {/* Error */}
          {error && (
            <Animatable.View animation="fadeIn" duration={300} useNativeDriver>
              <View style={styles.errorBanner}>
                <Feather name="alert-circle" size={15} color={COLORS.error} />
                <Text style={styles.errorBannerText}>{error}</Text>
              </View>
            </Animatable.View>
          )}

          {services.length === 0 ? (
            /* Empty state */
            <Animatable.View animation="fadeIn" delay={200} duration={400} useNativeDriver>
              <View style={styles.emptyState}>
                <View style={styles.emptyIconCircle}>
                  <Feather name="scissors" size={36} color={COLORS.textMuted} />
                </View>
                <Text style={styles.emptyTitle}>Aucun service disponible</Text>
                <Text style={styles.emptySubtitle}>
                  Le salon n'a pas encore créé de services.{'\n'}Contactez le propriétaire du salon.
                </Text>
              </View>
            </Animatable.View>
          ) : (
            /* Service List */
            <View style={styles.servicesList}>
              {/* Active header */}
              {stats.active > 0 && (
                <Animatable.View animation="fadeIn" delay={200} duration={300} useNativeDriver>
                  <Text style={styles.sectionHeader}>
                    <Feather name="check-circle" size={14} color={COLORS.success} /> Mes services actifs ({stats.active})
                  </Text>
                </Animatable.View>
              )}

              {services
                .filter((s) => s.selected)
                .map((service, index) => (
                  <ServiceCard
                    key={service.id}
                    service={service}
                    onToggle={handleToggle}
                    onPress={handleServicePress}
                    toggling={togglingId === service.id}
                    delay={250 + index * 50}
                  />
                ))}

              {/* Inactive header */}
              {stats.inactive > 0 && (
                <Animatable.View animation="fadeIn" delay={300 + stats.active * 50} duration={300} useNativeDriver>
                  <Text style={[styles.sectionHeader, { marginTop: 20 }]}>
                    <Feather name="list" size={14} color={COLORS.textMuted} /> Autres services du salon ({stats.inactive})
                  </Text>
                </Animatable.View>
              )}

              {services
                .filter((s) => !s.selected)
                .map((service, index) => (
                  <ServiceCard
                    key={service.id}
                    service={service}
                    onToggle={handleToggle}
                    onPress={handleServicePress}
                    toggling={togglingId === service.id}
                    delay={350 + (stats.active + index) * 50}
                  />
                ))}
            </View>
          )}

          <View style={{ height: 40 }} />
        </ScrollView>
      )}

      {/* ═══════════════════════════════════════════════════════ */}
      {/* ── DETAIL MODAL ────────────────────────────────────── */}
      {/* ═══════════════════════════════════════════════════════ */}
      <Modal
        visible={!!detailModal}
        transparent
        animationType="fade"
        onRequestClose={() => setDetailModal(null)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setDetailModal(null)}
        >
          <Animatable.View animation="fadeInUp" duration={300} style={styles.modalContainer}>
            <TouchableOpacity activeOpacity={1}>
              {/* Handle */}
              <View style={styles.modalHandle} />

              {detailModal && (
                <>
                  {/* Header */}
                  <View style={styles.modalHeader}>
                    <View style={[styles.modalIcon, detailModal.selected ? styles.modalIconActive : styles.modalIconInactive]}>
                      <Feather
                        name="scissors"
                        size={24}
                        color={detailModal.selected ? COLORS.primary : COLORS.textMuted}
                      />
                    </View>
                    <Text style={styles.modalTitle}>{detailModal.name}</Text>
                    {detailModal.selected && (
                      <View style={styles.modalActiveBadge}>
                        <Feather name="check" size={12} color={COLORS.success} />
                        <Text style={styles.modalActiveBadgeText}>Vous proposez ce service</Text>
                      </View>
                    )}
                  </View>

                  {/* Description */}
                  {detailModal.description && (
                    <Text style={styles.modalDescription}>{detailModal.description}</Text>
                  )}

                  {/* Info rows */}
                  <View style={styles.modalInfoSection}>
                    <View style={styles.modalInfoRow}>
                      <View style={styles.modalInfoIcon}>
                        <Feather name="clock" size={16} color={COLORS.warning} />
                      </View>
                      <View style={styles.modalInfoContent}>
                        <Text style={styles.modalInfoLabel}>Durée</Text>
                        <Text style={styles.modalInfoValue}>{formatDuration(detailModal.duration)}</Text>
                      </View>
                    </View>

                    <View style={styles.modalInfoDivider} />

                    <View style={styles.modalInfoRow}>
                      <View style={styles.modalInfoIcon}>
                        <Feather name="tag" size={16} color={COLORS.primary} />
                      </View>
                      <View style={styles.modalInfoContent}>
                        <Text style={styles.modalInfoLabel}>Prix</Text>
                        <Text style={styles.modalInfoValue}>{formatPrice(detailModal.price)}</Text>
                      </View>
                    </View>
                  </View>

                  {/* Salon note */}
                  <View style={styles.modalNote}>
                    <Feather name="lock" size={13} color={COLORS.textMuted} />
                    <Text style={styles.modalNoteText}>
                      Les prix et durées sont gérés par le salon
                    </Text>
                  </View>

                  {/* Toggle in modal */}
                  <View style={styles.modalToggleRow}>
                    <Text style={styles.modalToggleLabel}>
                      {detailModal.selected ? 'Service activé' : 'Service désactivé'}
                    </Text>
                    <Switch
                      value={detailModal.selected}
                      onValueChange={(value) => {
                        handleToggle(detailModal, value);
                        setDetailModal((prev) => prev ? { ...prev, selected: value } : null);
                      }}
                      trackColor={{ false: COLORS.border, true: COLORS.successLight }}
                      thumbColor={detailModal.selected ? COLORS.success : COLORS.textMuted}
                      ios_backgroundColor={COLORS.border}
                    />
                  </View>

                  {/* Close button */}
                  <TouchableOpacity
                    style={styles.modalCloseBtn}
                    onPress={() => setDetailModal(null)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.modalCloseBtnText}>Fermer</Text>
                  </TouchableOpacity>
                </>
              )}
            </TouchableOpacity>
          </Animatable.View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── STYLES ──────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  // ── Header ────────────────────────────────────────────
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 56 : 40,
    paddingHorizontal: 16,
    paddingBottom: 14,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceLight,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerCenter: {
    flex: 1,
    marginLeft: 12,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  saveBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.success,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveBtnDisabled: {
    opacity: 0.5,
  },

  // ── Info Banner ───────────────────────────────────────
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: COLORS.infoLight,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#C8E3F8',
  },
  infoBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.info,
    lineHeight: 17,
  },

  // ── Error Banner ──────────────────────────────────────
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: COLORS.errorLight,
    borderRadius: 12,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.error,
  },

  // ── Stats ─────────────────────────────────────────────
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 4,
  },
  statBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 18,
    gap: 4,
  },
  statBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },

  // ── Content ───────────────────────────────────────────
  contentScroll: {
    flex: 1,
  },
  contentContainer: {
    paddingTop: 12,
    paddingBottom: 20,
  },

  // ── Section Headers ───────────────────────────────────
  sectionHeader: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
    marginHorizontal: 20,
    marginBottom: 10,
    letterSpacing: -0.2,
  },

  // ── Service Card ──────────────────────────────────────
  servicesList: {
    paddingTop: 4,
  },
  serviceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 10,
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  serviceCardActive: {
    borderColor: COLORS.success,
    backgroundColor: '#E8F5ED',
  },
  serviceIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  serviceIconActive: {
    backgroundColor: COLORS.primaryLight,
  },
  serviceIconInactive: {
    backgroundColor: COLORS.surfaceLight,
  },
  serviceContent: {
    flex: 1,
  },
  serviceNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  serviceName: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
    flex: 1,
  },
  serviceNameActive: {
    fontWeight: '700',
    color: '#0D0D0D',
  },
  activeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: COLORS.successLight,
  },
  activeBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.success,
  },
  serviceDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 3,
  },
  serviceDetailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  serviceDetailText: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  serviceDetailDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: COLORS.border,
    marginHorizontal: 8,
  },
  priceNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  priceNoteText: {
    fontSize: 10,
    color: COLORS.textMuted,
    fontStyle: 'italic',
  },
  toggleWrap: {
    marginLeft: 8,
  },

  // ── Empty State ───────────────────────────────────────
  emptyState: {
    alignItems: 'center',
    paddingVertical: 56,
    paddingHorizontal: 32,
  },
  emptyIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 26,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 18,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 21,
  },

  // ── Modal ─────────────────────────────────────────────
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
  },
  modalHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 8,
  },
  modalHeader: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingBottom: 12,
  },
  modalIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalIconActive: {
    backgroundColor: COLORS.primaryLight,
  },
  modalIconInactive: {
    backgroundColor: COLORS.surfaceLight,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 6,
  },
  modalActiveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: COLORS.successLight,
  },
  modalActiveBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.success,
  },
  modalDescription: {
    fontSize: 14,
    color: COLORS.textMuted,
    lineHeight: 21,
    textAlign: 'center',
    marginHorizontal: 24,
    marginBottom: 16,
  },
  modalInfoSection: {
    marginHorizontal: 24,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  modalInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  modalInfoIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.card,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalInfoContent: {
    flex: 1,
  },
  modalInfoLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  modalInfoValue: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 1,
  },
  modalInfoDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 12,
  },
  modalNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginHorizontal: 24,
    marginBottom: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 10,
  },
  modalNoteText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.textMuted,
    fontStyle: 'italic',
  },
  modalToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 24,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 14,
    marginBottom: 16,
  },
  modalToggleLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
  modalCloseBtn: {
    alignItems: 'center',
    marginHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: COLORS.text,
  },
  modalCloseBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.white,
  },

  // ── Skeleton ──────────────────────────────────────────
  skeletonContainer: {
    flex: 1,
    paddingTop: 20,
    paddingHorizontal: 16,
  },
  skeletonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
  },
});

export default BarberServicesScreen;
