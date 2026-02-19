import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  Image,
  Modal,
  Alert,
  Animated,
  Dimensions,
  ActivityIndicator,
  StatusBar,
  Platform,
  Switch,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Animatable from 'react-native-animatable';
import * as Haptics from 'expo-haptics';
import {
  getSalonStaff,
  getStaffDetail,
  acceptStaffMember,
  refuseStaffMember,
  toggleStaffStatus,
  removeStaffMember,
} from '../../services/salonStaffService';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ═══════════════════════════════════════════════════════════════
// ── THEME ───────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const COLORS = {
  // Primary - Doré Barberia
  primary: '#c39c56',
  primaryLight: '#d4b875',
  primaryDark: '#b8893d',

  // Secondary
  secondary: '#f59e0b',
  secondaryLight: '#fbbf24',
  secondaryDark: '#d97706',

  // Background & Surface - Dark theme
  background: '#0B0B0F',
  surface: '#1C1C1E',
  surfaceLight: '#2C2C2E',
  surfaceElevated: '#3C3C3E',
  card: '#1E293B',

  // Text Colors
  white: '#FFFFFF',
  text: '#F1F5F9',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  textDisabled: '#475569',

  // Neutral/Gray
  black: '#000000',
  gray50: '#f9fafb',
  gray100: '#f3f4f6',
  gray200: '#e5e7eb',
  gray300: '#d1d5db',
  gray400: '#9ca3af',
  gray500: '#6b7280',
  gray600: '#4b5563',
  gray700: '#374151',
  gray800: '#1f2937',
  gray900: '#111827',

  // Status Colors
  success: '#10B981',
  successLight: '#d1fae5',
  successDark: '#065f46',

  error: '#EF4444',
  errorLight: '#fee2e2',
  errorDark: '#7f1d1d',

  warning: '#F59E0B',
  warningLight: '#fef3c7',
  warningDark: '#92400e',

  info: '#3B82F6',
  infoLight: '#dbeafe',
  infoDark: '#1e3a8a',

  // Border & Divider
  border: '#2C2C2E',
  borderLight: '#3C3C3E',
  divider: '#2C2C2E',

  // Transparent
  transparent: 'rgba(0, 0, 0, 0)',
  overlay: 'rgba(0, 0, 0, 0.7)',
  shadow: 'rgba(0, 0, 0, 0.25)',

  // Gradient
  gradientStart: '#c39c56',
  gradientEnd: '#f59e0b',
};

const TABS = [
  { key: 'active', label: 'Actifs', icon: 'check-circle' },
  { key: 'pending', label: 'En attente', icon: 'clock' },
  { key: 'disabled', label: 'Désactivés', icon: 'user-x' },
];

// ═══════════════════════════════════════════════════════════════
// ── SKELETON LOADER ─────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const SkeletonPulse = ({ style }) => {
  const pulseAnim = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0.3, duration: 800, useNativeDriver: true }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, []);

  return <Animated.View style={[styles.skeleton, style, { opacity: pulseAnim }]} />;
};

const StaffCardSkeleton = () => (
  <View style={styles.staffCard}>
    <View style={styles.cardRow}>
      <SkeletonPulse style={styles.skeletonAvatar} />
      <View style={{ flex: 1, marginLeft: 12 }}>
        <SkeletonPulse style={{ width: 120, height: 16, borderRadius: 4, marginBottom: 6 }} />
        <SkeletonPulse style={{ width: 80, height: 12, borderRadius: 4, marginBottom: 6 }} />
        <SkeletonPulse style={{ width: 60, height: 10, borderRadius: 4 }} />
      </View>
      <SkeletonPulse style={{ width: 50, height: 28, borderRadius: 14 }} />
    </View>
  </View>
);

const SkeletonList = () => (
  <View style={{ padding: 16 }}>
    {[1, 2, 3].map((i) => (
      <StaffCardSkeleton key={i} />
    ))}
  </View>
);

// ═══════════════════════════════════════════════════════════════
// ── AVATAR ──────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const StaffAvatar = ({ name, avatar, size = 48, style }) => {
  const initials = (name || 'S')
    .split(' ')
    .map((w) => w.charAt(0).toUpperCase())
    .slice(0, 2)
    .join('');

  if (avatar) {
    return (
      <Image
        source={{ uri: avatar }}
        style={[{ width: size, height: size, borderRadius: size / 2 }, style]}
      />
    );
  }

  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: COLORS.primaryLight,
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
    >
      <Text style={{ fontSize: size * 0.38, fontWeight: '700', color: COLORS.primary }}>
        {initials}
      </Text>
    </View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── STATUS BADGE ────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const StatusBadge = ({ status }) => {
  const config = {
    active: { label: 'Actif', color: COLORS.success, bg: COLORS.successLight, icon: 'check-circle' },
    pending: { label: 'En attente', color: COLORS.warning, bg: COLORS.warningLight, icon: 'clock' },
    inactive: { label: 'Désactivé', color: COLORS.error, bg: COLORS.errorLight, icon: 'x-circle' },
  };
  const c = config[status] || config.active;

  return (
    <View style={[styles.badge, { backgroundColor: c.bg }]}>
      <Feather name={c.icon} size={10} color={c.color} />
      <Text style={[styles.badgeText, { color: c.color }]}>{c.label}</Text>
    </View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── ACTIVE STAFF CARD ───────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const ActiveStaffCard = ({ member, onToggle, onPress, index }) => {
  const isActive = member.status === 'active';

  return (
    <Animatable.View animation="fadeInUp" delay={index * 80} duration={400} useNativeDriver>
      <TouchableOpacity
        style={styles.staffCard}
        onPress={() => onPress(member)}
        activeOpacity={0.7}
      >
        <View style={styles.cardRow}>
          <StaffAvatar name={member.name} avatar={member.avatar} size={48} />
          <View style={styles.cardInfo}>
            <View style={styles.cardNameRow}>
              <Text style={styles.cardName} numberOfLines={1}>{member.name}</Text>
              <StatusBadge status={member.status} />
            </View>
            <Text style={styles.cardRole} numberOfLines={1}>{member.role || 'Coiffeur'}</Text>
            <View style={styles.cardStatsRow}>
              <Feather name="calendar" size={12} color={COLORS.textMuted} />
              <Text style={styles.cardStatText}>
                {member.todayBookings} RDV aujourd'hui
              </Text>
              {member.rating > 0 && (
                <>
                  <Feather name="star" size={12} color={COLORS.warning} style={{ marginLeft: 10 }} />
                  <Text style={[styles.cardStatText, { color: COLORS.warning }]}>
                    {member.rating.toFixed(1)}
                  </Text>
                </>
              )}
            </View>
          </View>
          <Switch
            value={isActive}
            onValueChange={() => onToggle(member)}
            trackColor={{ false: COLORS.border, true: COLORS.primaryLight }}
            thumbColor={isActive ? COLORS.primary : COLORS.textMuted}
            ios_backgroundColor={COLORS.border}
          />
        </View>
      </TouchableOpacity>
    </Animatable.View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── PENDING STAFF CARD ──────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const PendingStaffCard = ({ member, onAccept, onRefuse, onPress, index, loading }) => (
  <Animatable.View animation="fadeInUp" delay={index * 80} duration={400} useNativeDriver>
    <TouchableOpacity
      style={[styles.staffCard, styles.pendingCard]}
      onPress={() => onPress(member)}
      activeOpacity={0.7}
    >
      <View style={styles.cardRow}>
        <StaffAvatar name={member.name} avatar={member.avatar} size={48} />
        <View style={styles.cardInfo}>
          <View style={styles.cardNameRow}>
            <Text style={styles.cardName} numberOfLines={1}>{member.name}</Text>
            <StatusBadge status="pending" />
          </View>
          <Text style={styles.cardRole} numberOfLines={1}>{member.role || 'Coiffeur'}</Text>
          {member.email ? (
            <View style={styles.cardStatsRow}>
              <Feather name="mail" size={12} color={COLORS.textMuted} />
              <Text style={styles.cardStatText} numberOfLines={1}>{member.email}</Text>
            </View>
          ) : null}
        </View>
      </View>
      <View style={styles.pendingActions}>
        <TouchableOpacity
          style={[styles.actionBtn, styles.refuseBtn]}
          onPress={() => onRefuse(member)}
          disabled={loading}
        >
          <Feather name="x" size={16} color={COLORS.error} />
          <Text style={[styles.actionBtnText, { color: COLORS.error }]}>Refuser</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionBtn, styles.acceptBtn]}
          onPress={() => onAccept(member)}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color={COLORS.white} />
          ) : (
            <>
              <Feather name="check" size={16} color={COLORS.white} />
              <Text style={[styles.actionBtnText, { color: COLORS.white }]}>Accepter</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  </Animatable.View>
);

// ═══════════════════════════════════════════════════════════════
// ── DISABLED STAFF CARD ─────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const DisabledStaffCard = ({ member, onReactivate, onRemove, onPress, index }) => (
  <Animatable.View animation="fadeInUp" delay={index * 80} duration={400} useNativeDriver>
    <TouchableOpacity
      style={[styles.staffCard, styles.disabledCard]}
      onPress={() => onPress(member)}
      activeOpacity={0.7}
    >
      <View style={styles.cardRow}>
        <View style={{ opacity: 0.5 }}>
          <StaffAvatar name={member.name} avatar={member.avatar} size={48} />
        </View>
        <View style={styles.cardInfo}>
          <View style={styles.cardNameRow}>
            <Text style={[styles.cardName, { color: COLORS.textSecondary }]} numberOfLines={1}>
              {member.name}
            </Text>
            <StatusBadge status="inactive" />
          </View>
          <Text style={styles.cardRole} numberOfLines={1}>{member.role || 'Coiffeur'}</Text>
        </View>
      </View>
      <View style={styles.pendingActions}>
        <TouchableOpacity
          style={[styles.actionBtn, styles.removeBtn]}
          onPress={() => onRemove(member)}
        >
          <Feather name="trash-2" size={14} color={COLORS.error} />
          <Text style={[styles.actionBtnText, { color: COLORS.error }]}>Retirer</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionBtn, styles.reactivateBtn]}
          onPress={() => onReactivate(member)}
        >
          <Feather name="refresh-cw" size={14} color={COLORS.success} />
          <Text style={[styles.actionBtnText, { color: COLORS.success }]}>Réactiver</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  </Animatable.View>
);

// ═══════════════════════════════════════════════════════════════
// ── PROFILE MODAL ───────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const ProfileModal = ({ visible, member, onClose, onToggle, onRemove, loading }) => {
  if (!member) return null;
  const isActive = member.status === 'active';

  return (
    <Modal visible={visible} animationType="slide" transparent statusBarTranslucent>
      <View style={styles.modalOverlay}>
        <Animatable.View animation="slideInUp" duration={350} style={styles.modalContent}>
          {/* Handle bar */}
          <View style={styles.modalHandle} />

          {/* Header */}
          <TouchableOpacity style={styles.modalCloseBtn} onPress={onClose}>
            <Feather name="x" size={22} color={COLORS.textSecondary} />
          </TouchableOpacity>

          {/* Avatar + Name */}
          <View style={styles.modalHeader}>
            <StaffAvatar name={member.name} avatar={member.avatar} size={72} />
            <Text style={styles.modalName}>{member.name}</Text>
            <Text style={styles.modalRole}>{member.role || 'Coiffeur'}</Text>
            <StatusBadge status={member.status} />
          </View>

          {/* Stats */}
          <View style={styles.modalStats}>
            <View style={styles.modalStatItem}>
              <Text style={styles.modalStatValue}>{member.todayBookings || 0}</Text>
              <Text style={styles.modalStatLabel}>Aujourd'hui</Text>
            </View>
            <View style={styles.modalStatDivider} />
            <View style={styles.modalStatItem}>
              <Text style={styles.modalStatValue}>{member.totalBookings || 0}</Text>
              <Text style={styles.modalStatLabel}>Total RDV</Text>
            </View>
            <View style={styles.modalStatDivider} />
            <View style={styles.modalStatItem}>
              <Text style={styles.modalStatValue}>
                {member.rating > 0 ? member.rating.toFixed(1) : '—'}
              </Text>
              <Text style={styles.modalStatLabel}>Note</Text>
            </View>
          </View>

          {/* Info rows */}
          <View style={styles.modalInfoSection}>
            {member.email ? (
              <View style={styles.modalInfoRow}>
                <Feather name="mail" size={16} color={COLORS.textSecondary} />
                <Text style={styles.modalInfoText}>{member.email}</Text>
              </View>
            ) : null}
            {member.phone ? (
              <View style={styles.modalInfoRow}>
                <Feather name="phone" size={16} color={COLORS.textSecondary} />
                <Text style={styles.modalInfoText}>{member.phone}</Text>
              </View>
            ) : null}
            {member.speciality ? (
              <View style={styles.modalInfoRow}>
                <Feather name="scissors" size={16} color={COLORS.textSecondary} />
                <Text style={styles.modalInfoText}>{member.speciality}</Text>
              </View>
            ) : null}
            {member.joinedAt ? (
              <View style={styles.modalInfoRow}>
                <Feather name="calendar" size={16} color={COLORS.textSecondary} />
                <Text style={styles.modalInfoText}>
                  Rejoint le {new Date(member.joinedAt).toLocaleDateString('fr-FR')}
                </Text>
              </View>
            ) : null}
          </View>

          {/* Actions */}
          <View style={styles.modalActions}>
            {member.status !== 'pending' && (
              <TouchableOpacity
                style={[
                  styles.modalActionBtn,
                  { backgroundColor: isActive ? COLORS.warningLight : COLORS.successLight },
                ]}
                onPress={() => onToggle(member)}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator size="small" color={isActive ? COLORS.warning : COLORS.success} />
                ) : (
                  <>
                    <Feather
                      name={isActive ? 'pause-circle' : 'play-circle'}
                      size={18}
                      color={isActive ? COLORS.warning : COLORS.success}
                    />
                    <Text
                      style={[
                        styles.modalActionText,
                        { color: isActive ? COLORS.warning : COLORS.success },
                      ]}
                    >
                      {isActive ? 'Désactiver' : 'Réactiver'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[styles.modalActionBtn, { backgroundColor: COLORS.errorLight }]}
              onPress={() => onRemove(member)}
              disabled={loading}
            >
              <Feather name="trash-2" size={18} color={COLORS.error} />
              <Text style={[styles.modalActionText, { color: COLORS.error }]}>
                Retirer du salon
              </Text>
            </TouchableOpacity>
          </View>
        </Animatable.View>
      </View>
    </Modal>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── EMPTY STATE ─────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const EmptyState = ({ tab }) => {
  const config = {
    active: {
      icon: 'users',
      title: 'Aucun staff actif',
      subtitle: 'Vos membres actifs apparaîtront ici',
    },
    pending: {
      icon: 'clock',
      title: 'Aucune demande en attente',
      subtitle: 'Les demandes de rejoindre votre salon apparaîtront ici',
    },
    disabled: {
      icon: 'user-x',
      title: 'Aucun membre désactivé',
      subtitle: 'Les membres désactivés apparaîtront ici',
    },
  };
  const c = config[tab] || config.active;

  return (
    <Animatable.View animation="fadeIn" duration={500} style={styles.emptyContainer}>
      <View style={styles.emptyIconCircle}>
        <Feather name={c.icon} size={32} color={COLORS.textMuted} />
      </View>
      <Text style={styles.emptyTitle}>{c.title}</Text>
      <Text style={styles.emptySubtitle}>{c.subtitle}</Text>
    </Animatable.View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── MAIN SCREEN ─────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const SalonOwnerStaffScreen = ({ navigation, route }) => {
  const { salonId } = route?.params || {};

  // State
  const [activeTab, setActiveTab] = useState('active');
  const [staffData, setStaffData] = useState({ active: [], pending: [], disabled: [] });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(null); // barberId being processed
  const [selectedMember, setSelectedMember] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);

  // Animated values
  const tabIndicatorAnim = useRef(new Animated.Value(0)).current;
  const headerOpacity = useRef(new Animated.Value(0)).current;

  // ── Load Staff ───────────────────────────────────────────
  const loadStaff = useCallback(async (showRefresh = false) => {
    if (!salonId) return;

    if (showRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const result = await getSalonStaff(salonId);

      if (result.success) {
        setStaffData({
          active: result.data.active || [],
          pending: result.data.pending || [],
          disabled: result.data.disabled || [],
        });
      } else {
        console.warn('⚠️ Staff load failed:', result.error);
      }
    } catch (error) {
      console.error('❌ Error loading staff:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [salonId]);

  useEffect(() => {
    loadStaff();
    Animated.timing(headerOpacity, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, [loadStaff]);

  // ── Tab Switch ───────────────────────────────────────────
  const switchTab = (tab) => {
    const index = TABS.findIndex((t) => t.key === tab);
    Animated.spring(tabIndicatorAnim, {
      toValue: index,
      useNativeDriver: true,
      friction: 8,
      tension: 100,
    }).start();
    setActiveTab(tab);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  // ── Actions ──────────────────────────────────────────────
  const handleToggleStatus = async (member) => {
    const newStatus = member.status === 'active' ? 'inactive' : 'active';
    const actionLabel = newStatus === 'active' ? 'réactiver' : 'désactiver';

    Alert.alert(
      `${newStatus === 'active' ? 'Réactiver' : 'Désactiver'} ${member.name} ?`,
      `Voulez-vous ${actionLabel} ce membre du staff ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Confirmer',
          style: newStatus === 'inactive' ? 'destructive' : 'default',
          onPress: async () => {
            setActionLoading(member.id);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

            const result = await toggleStaffStatus(salonId, member.id, newStatus);
            setActionLoading(null);

            if (result.success) {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              await loadStaff();
              if (modalVisible) setModalVisible(false);
            } else {
              Alert.alert('Erreur', result.error || 'Impossible de modifier le statut');
            }
          },
        },
      ]
    );
  };

  const handleAccept = async (member) => {
    setActionLoading(member.id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const result = await acceptStaffMember(salonId, member.id);
    setActionLoading(null);

    if (result.success) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await loadStaff();
    } else {
      Alert.alert('Erreur', result.error || "Impossible d'accepter ce membre");
    }
  };

  const handleRefuse = (member) => {
    Alert.alert(
      `Refuser ${member.name} ?`,
      'Cette personne ne pourra plus rejoindre votre salon.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Refuser',
          style: 'destructive',
          onPress: async () => {
            setActionLoading(member.id);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

            const result = await refuseStaffMember(salonId, member.id);
            setActionLoading(null);

            if (result.success) {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              await loadStaff();
            } else {
              Alert.alert('Erreur', result.error || 'Impossible de refuser ce membre');
            }
          },
        },
      ]
    );
  };

  const handleRemove = (member) => {
    Alert.alert(
      `Retirer ${member.name} ?`,
      'Ce membre sera définitivement retiré de votre salon.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Retirer',
          style: 'destructive',
          onPress: async () => {
            setActionLoading(member.id);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

            const result = await removeStaffMember(salonId, member.id);
            setActionLoading(null);

            if (result.success) {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              if (modalVisible) setModalVisible(false);
              await loadStaff();
            } else {
              Alert.alert('Erreur', result.error || 'Impossible de retirer ce membre');
            }
          },
        },
      ]
    );
  };

  const handleReactivate = async (member) => {
    setActionLoading(member.id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const result = await toggleStaffStatus(salonId, member.id, 'active');
    setActionLoading(null);

    if (result.success) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await loadStaff();
    } else {
      Alert.alert('Erreur', result.error || 'Impossible de réactiver ce membre');
    }
  };

  const handleOpenProfile = (member) => {
    setSelectedMember(member);
    setModalVisible(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  // ── Counts ───────────────────────────────────────────────
  const totalActive = staffData.active.length;
  const totalPending = staffData.pending.length;
  const totalDisabled = staffData.disabled.length;
  const totalStaff = totalActive + totalPending + totalDisabled;
  const currentList = staffData[activeTab] || [];

  // ── Tab indicator position ───────────────────────────────
  const tabWidth = (SCREEN_WIDTH - 32) / TABS.length;
  const indicatorTranslateX = tabIndicatorAnim.interpolate({
    inputRange: [0, 1, 2],
    outputRange: [0, tabWidth, tabWidth * 2],
  });

  // ── Render ───────────────────────────────────────────────
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />

      {/* ── HEADER ─────────────────────────────────────────── */}
      <Animated.View style={[styles.header, { opacity: headerOpacity }]}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Feather name="arrow-left" size={22} color={COLORS.text} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Staff</Text>
          <Text style={styles.headerSubtitle}>
            {totalStaff} membre{totalStaff > 1 ? 's' : ''}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.refreshBtn}
          onPress={() => loadStaff(true)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Feather name="refresh-cw" size={20} color={COLORS.textSecondary} />
        </TouchableOpacity>
      </Animated.View>

      {/* ── STATS ROW ──────────────────────────────────────── */}
      {!loading && (
        <Animatable.View animation="fadeInDown" delay={200} style={styles.statsRow}>
          <View style={[styles.statChip, { backgroundColor: COLORS.successLight }]}>
            <Feather name="check-circle" size={14} color={COLORS.success} />
            <Text style={[styles.statChipText, { color: COLORS.success }]}>
              {totalActive} actif{totalActive > 1 ? 's' : ''}
            </Text>
          </View>
          {totalPending > 0 && (
            <View style={[styles.statChip, { backgroundColor: COLORS.warningLight }]}>
              <Feather name="clock" size={14} color={COLORS.warning} />
              <Text style={[styles.statChipText, { color: COLORS.warning }]}>
                {totalPending} en attente
              </Text>
            </View>
          )}
          {totalDisabled > 0 && (
            <View style={[styles.statChip, { backgroundColor: COLORS.errorLight }]}>
              <Feather name="user-x" size={14} color={COLORS.error} />
              <Text style={[styles.statChipText, { color: COLORS.error }]}>
                {totalDisabled} désactivé{totalDisabled > 1 ? 's' : ''}
              </Text>
            </View>
          )}
        </Animatable.View>
      )}

      {/* ── TABS ───────────────────────────────────────────── */}
      <View style={styles.tabsContainer}>
        <View style={styles.tabsRow}>
          {TABS.map((tab) => {
            const isSelected = activeTab === tab.key;
            const count = staffData[tab.key]?.length || 0;

            return (
              <TouchableOpacity
                key={tab.key}
                style={styles.tabItem}
                onPress={() => switchTab(tab.key)}
                activeOpacity={0.7}
              >
                <Feather
                  name={tab.icon}
                  size={16}
                  color={isSelected ? COLORS.primary : COLORS.textMuted}
                />
                <Text
                  style={[
                    styles.tabLabel,
                    isSelected && styles.tabLabelActive,
                  ]}
                >
                  {tab.label}
                </Text>
                {count > 0 && (
                  <View
                    style={[
                      styles.tabBadge,
                      { backgroundColor: isSelected ? COLORS.primary : COLORS.textMuted },
                    ]}
                  >
                    <Text style={styles.tabBadgeText}>{count}</Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
        {/* Animated indicator */}
        <Animated.View
          style={[
            styles.tabIndicator,
            {
              width: tabWidth - 16,
              transform: [{ translateX: Animated.add(indicatorTranslateX, 8) }],
            },
          ]}
        />
      </View>

      {/* ── CONTENT ────────────────────────────────────────── */}
      {loading ? (
        <SkeletonList />
      ) : (
        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.contentInner}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadStaff(true)}
              tintColor={COLORS.primary}
              colors={[COLORS.primary]}
            />
          }
        >
          {currentList.length === 0 ? (
            <EmptyState tab={activeTab} />
          ) : (
            currentList.map((member, index) => {
              if (activeTab === 'active') {
                return (
                  <ActiveStaffCard
                    key={member.id}
                    member={member}
                    index={index}
                    onToggle={handleToggleStatus}
                    onPress={handleOpenProfile}
                  />
                );
              }
              if (activeTab === 'pending') {
                return (
                  <PendingStaffCard
                    key={member.id}
                    member={member}
                    index={index}
                    onAccept={handleAccept}
                    onRefuse={handleRefuse}
                    onPress={handleOpenProfile}
                    loading={actionLoading === member.id}
                  />
                );
              }
              // disabled
              return (
                <DisabledStaffCard
                  key={member.id}
                  member={member}
                  index={index}
                  onReactivate={handleReactivate}
                  onRemove={handleRemove}
                  onPress={handleOpenProfile}
                />
              );
            })
          )}
          <View style={{ height: 40 }} />
        </ScrollView>
      )}

      {/* ── PROFILE MODAL ──────────────────────────────────── */}
      <ProfileModal
        visible={modalVisible}
        member={selectedMember}
        onClose={() => setModalVisible(false)}
        onToggle={handleToggleStatus}
        onRemove={handleRemove}
        loading={actionLoading === selectedMember?.id}
      />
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

  // ── Header ─────────────────────────────
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 56 : 44,
    paddingBottom: 12,
    paddingHorizontal: 16,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  headerSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  refreshBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Stats Row ──────────────────────────
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: COLORS.card,
    gap: 8,
  },
  statChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    gap: 5,
  },
  statChipText: {
    fontSize: 12,
    fontWeight: '600',
  },

  // ── Tabs ───────────────────────────────
  tabsContainer: {
    backgroundColor: COLORS.card,
    paddingTop: 4,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tabsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
  },
  tabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 6,
  },
  tabLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.textMuted,
  },
  tabLabelActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  tabBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  tabBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.white,
  },
  tabIndicator: {
    height: 3,
    borderRadius: 2,
    backgroundColor: COLORS.primary,
    marginBottom: -1,
  },

  // ── Content ────────────────────────────
  content: {
    flex: 1,
  },
  contentInner: {
    padding: 16,
  },

  // ── Staff Card ─────────────────────────
  staffCard: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  pendingCard: {
    borderLeftWidth: 3,
    borderLeftColor: COLORS.warning,
  },
  disabledCard: {
    borderLeftWidth: 3,
    borderLeftColor: COLORS.error,
    opacity: 0.85,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardInfo: {
    flex: 1,
    marginLeft: 12,
  },
  cardNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  cardName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    flexShrink: 1,
  },
  cardRole: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  cardStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  cardStatText: {
    fontSize: 11,
    color: COLORS.textMuted,
  },

  // ── Badge ──────────────────────────────
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    gap: 4,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '600',
  },

  // ── Pending/Disabled Actions ───────────
  pendingActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 12,
    gap: 10,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  actionBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  acceptBtn: {
    backgroundColor: COLORS.success,
  },
  refuseBtn: {
    backgroundColor: COLORS.errorLight,
  },
  reactivateBtn: {
    backgroundColor: COLORS.successLight,
    borderWidth: 1,
    borderColor: COLORS.success,
  },
  removeBtn: {
    backgroundColor: COLORS.errorLight,
    borderWidth: 1,
    borderColor: COLORS.error,
  },

  // ── Empty State ────────────────────────
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
    paddingHorizontal: 32,
  },
  emptyIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },

  // ── Skeleton ───────────────────────────
  skeleton: {
    backgroundColor: '#E8E8E8',
  },
  skeletonAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },

  // ── Modal ──────────────────────────────
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    maxHeight: '85%',
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 8,
  },
  modalCloseBtn: {
    position: 'absolute',
    top: 14,
    right: 16,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  modalHeader: {
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 16,
  },
  modalName: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 12,
  },
  modalRole: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 2,
    marginBottom: 8,
  },
  modalStats: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 16,
    marginHorizontal: 24,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
  },
  modalStatItem: {
    flex: 1,
    alignItems: 'center',
  },
  modalStatValue: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
  },
  modalStatLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  modalStatDivider: {
    width: 1,
    height: 30,
    backgroundColor: COLORS.border,
  },
  modalInfoSection: {
    paddingHorizontal: 24,
    paddingVertical: 16,
    gap: 12,
  },
  modalInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  modalInfoText: {
    fontSize: 14,
    color: COLORS.text,
    flex: 1,
  },
  modalActions: {
    paddingHorizontal: 24,
    gap: 10,
  },
  modalActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  modalActionText: {
    fontSize: 15,
    fontWeight: '600',
  },
});

export default SalonOwnerStaffScreen;
