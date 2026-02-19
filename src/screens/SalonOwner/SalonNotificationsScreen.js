import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  RefreshControl,
  Animated as RNAnimated,
  Dimensions,
  StatusBar,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Animatable from 'react-native-animatable';
import { Swipeable } from 'react-native-gesture-handler';
import * as Haptics from 'expo-haptics';
import { useSalonNotifications } from '../../hooks/useSalonNotifications';
import * as salonNotificationsService from '../../services/salonNotificationsService';

const { width } = Dimensions.get('window');

// ─── COULEURS ────────────────────────────────────────────────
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

// ─── DONNÉES TEST ────────────────────────────────────────────
const MOCK_NOTIFICATIONS = [
  {
    id: 1,
    type: 'new_booking',
    title: 'Nouveau rendez-vous',
    message: 'Salma a réservé une coupe à 15:00',
    time: 'il y a 2 min',
    read: false,
  },
  {
    id: 2,
    type: 'cancelled',
    title: 'Annulation',
    message: 'Lina a annulé son RDV de 16:30',
    time: 'il y a 10 min',
    read: false,
  },
  {
    id: 3,
    type: 'new_booking',
    title: 'Nouveau rendez-vous',
    message: 'Nadia a réservé un brushing à 11:00',
    time: 'il y a 25 min',
    read: false,
  },
  {
    id: 4,
    type: 'reminder',
    title: 'RDV bientôt',
    message: 'RDV dans 30 minutes avec Sara',
    time: 'il y a 30 min',
    read: false,
  },
  {
    id: 5,
    type: 'review',
    title: 'Nouvel avis',
    message: 'Vous avez reçu un avis 5 étoiles ⭐',
    time: 'il y a 1h',
    read: true,
  },
  {
    id: 6,
    type: 'new_booking',
    title: 'Nouveau rendez-vous',
    message: 'Yasmine a réservé coloration + coupe à 14:00',
    time: 'il y a 2h',
    read: true,
  },
  {
    id: 7,
    type: 'cancelled',
    title: 'Annulation',
    message: 'Fatima a annulé son RDV de demain 10:00',
    time: 'il y a 3h',
    read: true,
  },
  {
    id: 8,
    type: 'review',
    title: 'Nouvel avis',
    message: 'Vous avez reçu un avis 4 étoiles',
    time: 'il y a 5h',
    read: true,
  },
  {
    id: 9,
    type: 'reminder',
    title: 'Rappel journée',
    message: '6 rendez-vous prévus demain',
    time: 'Hier',
    read: true,
  },
  {
    id: 10,
    type: 'new_booking',
    title: 'Nouveau rendez-vous',
    message: 'Amira a réservé soin kératine à 09:30',
    time: 'Hier',
    read: true,
  },
];

// ─── CONFIG TYPES ────────────────────────────────────────────
const TYPE_CONFIG = {
  new_booking: {
    icon: 'calendar',
    color: COLORS.success,
    bgColor: COLORS.successLight,
    label: 'Réservation',
  },
  cancelled: {
    icon: 'x-circle',
    color: COLORS.error,
    bgColor: COLORS.errorLight,
    label: 'Annulation',
  },
  review: {
    icon: 'star',
    color: COLORS.secondary,
    bgColor: COLORS.secondaryLight,
    label: 'Avis',
  },
  reminder: {
    icon: 'clock',
    color: COLORS.warning,
    bgColor: COLORS.warningLight,
    label: 'Rappel',
  },
};

// ─── FILTRES ─────────────────────────────────────────────────
const FILTER_TABS = [
  { id: 'all', label: 'Toutes' },
  { id: 'unread', label: 'Non lues' },
  { id: 'bookings', label: 'Réservations' },
  { id: 'reviews', label: 'Avis' },
];

// ─── SKELETON ────────────────────────────────────────────────
const SkeletonBox = ({ width: w, height: h, borderRadius = 8, style }) => {
  const animValue = useRef(new RNAnimated.Value(0.3)).current;

  useEffect(() => {
    const loop = RNAnimated.loop(
      RNAnimated.sequence([
        RNAnimated.timing(animValue, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        RNAnimated.timing(animValue, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  return (
    <RNAnimated.View
      style={[
        {
          width: w,
          height: h,
          borderRadius,
          backgroundColor: COLORS.border,
          opacity: animValue,
        },
        style,
      ]}
    />
  );
};

const SkeletonNotification = () => (
  <View style={styles.skeletonCard}>
    <SkeletonBox width={44} height={44} borderRadius={22} />
    <View style={styles.skeletonContent}>
      <SkeletonBox width={140} height={14} borderRadius={4} />
      <SkeletonBox
        width={220}
        height={12}
        borderRadius={4}
        style={{ marginTop: 8 }}
      />
      <SkeletonBox
        width={80}
        height={10}
        borderRadius={4}
        style={{ marginTop: 8 }}
      />
    </View>
  </View>
);

// ─── TOAST ───────────────────────────────────────────────────
const Toast = ({ visible, message, type = 'success' }) => {
  if (!visible) return null;

  const bgColor =
    type === 'success'
      ? COLORS.success
      : type === 'error'
      ? COLORS.error
      : COLORS.warning;

  const icon =
    type === 'success'
      ? 'check-circle'
      : type === 'error'
      ? 'alert-circle'
      : 'info';

  return (
    <Animatable.View
      animation="fadeInDown"
      duration={300}
      style={[styles.toast, { backgroundColor: bgColor }]}
    >
      <Feather name={icon} size={18} color={COLORS.white} />
      <Text style={styles.toastText}>{message}</Text>
    </Animatable.View>
  );
};

// ═══════════════════════════════════════════════════════════════
// COMPOSANT PRINCIPAL
// ═══════════════════════════════════════════════════════════════
export default function SalonNotificationsScreen({ navigation, route }) {
  // Extract salonId from route params
  const salonId = route?.params?.salonId;

  // Initialize hook
  const notificationsHook = useSalonNotifications(salonId);

  // Destructure hook state
  const {
    notifications,
    filteredNotifications,
    unreadCount,
    activeFilter,
    loading,
    refreshing,
    error,
    setActiveFilter,
    markAsRead: hookMarkAsRead,
    markAllAsRead: hookMarkAllAsRead,
    deleteNotification: hookDeleteNotification,
    refreshNotifications,
  } = notificationsHook;

  const swipeableRefs = useRef({});
  const [toast, setToast] = useState({ visible: false, message: '', type: 'success' });

  // ─── Log initialization ─────────────────────────────────
  useEffect(() => {
    if (salonId) {
      console.log(`\n🎬 [SalonNotificationsScreen] MOUNT - Salon: ${salonId}`);
    }
  }, [salonId]);

  // ─── Refresh ─────────────────────────────────────────────
  const onRefresh = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    refreshNotifications().then(() => {
      showToast('Notifications actualisées');
    }).catch(() => {
      showToast('Erreur lors de la mise à jour', 'error');
    });
  }, [refreshNotifications]);

  // ─── Toast ───────────────────────────────────────────────
  const showToast = useCallback((message, type = 'success') => {
    setToast({ visible: true, message, type });
    setTimeout(() => setToast({ visible: false, message: '', type: 'success' }), 2500);
  }, []);

  // ─── Marquer comme lu ────────────────────────────────────
  const handleMarkAsRead = useCallback((notificationId) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    hookMarkAsRead(notificationId).then(() => {
      // Fermer le swipeable
      if (swipeableRefs.current[notificationId]) {
        swipeableRefs.current[notificationId].close();
      }
    }).catch(() => {
      showToast('Erreur', 'error');
    });
  }, [hookMarkAsRead, showToast]);

  // ─── Supprimer notification ────────────────────────────────
  const handleDeleteNotification = useCallback((notificationId) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    hookDeleteNotification(notificationId).then(() => {
      showToast('Notification supprimée');
    }).catch(() => {
      showToast('Erreur', 'error');
    });
  }, [hookDeleteNotification, showToast]);

  // ─── Tout marquer comme lu ───────────────────────────────
  const markAllAsRead = useCallback(() => {
    if (unreadCount === 0) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    hookMarkAllAsRead().then(() => {
      showToast(`${unreadCount} notification${unreadCount > 1 ? 's' : ''} marquée${unreadCount > 1 ? 's' : ''} comme lue${unreadCount > 1 ? 's' : ''}`);
    }).catch(() => {
      showToast('Erreur', 'error');
    });
  }, [unreadCount, showToast, hookMarkAllAsRead]);

  // ─── Tap notification ────────────────────────────────────
  const handleNotificationTap = useCallback(
    (notification) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      // Marquer comme lu automatiquement
      if (!notification.read) {
        hookMarkAsRead(notification.id).catch(() => {
          showToast('Erreur', 'error');
        });
      }

      // Navigation selon type
      switch (notification.type) {
        case 'new_booking':
        case 'cancelled':
        case 'reminder':
          navigation.navigate('SalonBookings', { salonId });
          break;
        case 'review':
          navigation.navigate('SalonReviews', { salonId });
          break;
        default:
          break;
      }
    },
    [navigation, salonId, hookMarkAsRead, showToast]
  );

  // ─── Swipe action: marquer lu ────────────────────────────
  const renderRightActions = useCallback(
    (progress, dragX, notification) => {
      if (notification.read) return null;

      const translateX = dragX.interpolate({
        inputRange: [-80, 0],
        outputRange: [0, 80],
        extrapolate: 'clamp',
      });

      return (
        <RNAnimated.View
          style={[styles.swipeAction, { transform: [{ translateX }] }]}
        >
          <TouchableOpacity
            style={styles.swipeActionBtn}
            onPress={() => handleMarkAsRead(notification.id)}
            activeOpacity={0.7}
          >
            <Feather name="check" size={20} color={COLORS.white} />
            <Text style={styles.swipeActionText}>Lu</Text>
          </TouchableOpacity>
        </RNAnimated.View>
      );
    },
    [handleMarkAsRead]
  );

  // ═════════════════════════════════════════════════════════
  // RENDER NOTIFICATION CARD
  // ═════════════════════════════════════════════════════════
  const renderNotificationCard = useCallback(
    ({ item, index }) => {
      const config = TYPE_CONFIG[item.type] || TYPE_CONFIG.new_booking;

      const card = (
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => handleNotificationTap(item)}
          style={[
            styles.notificationCard,
            !item.read && styles.notificationCardUnread,
          ]}
        >
          {/* Indicateur non lu */}
          {!item.read && <View style={styles.unreadDot} />}

          {/* Icône type */}
          <View style={[styles.iconContainer, { backgroundColor: config.bgColor }]}>
            <Feather name={config.icon} size={20} color={config.color} />
          </View>

          {/* Contenu */}
          <View style={styles.notificationContent}>
            <View style={styles.notificationHeader}>
              <Text
                style={[
                  styles.notificationTitle,
                  !item.read && styles.notificationTitleUnread,
                ]}
                numberOfLines={1}
              >
                {item.title}
              </Text>
              <Text style={styles.notificationTime}>{item.time}</Text>
            </View>

            <Text style={styles.notificationMessage} numberOfLines={2}>
              {item.message}
            </Text>

            {/* Badge type */}
            <View style={[styles.typeBadge, { backgroundColor: config.bgColor }]}>
              <Text style={[styles.typeBadgeText, { color: config.color }]}>
                {config.label}
              </Text>
            </View>
          </View>

          {/* Chevron */}
          <Feather
            name="chevron-right"
            size={16}
            color={COLORS.border}
            style={styles.chevron}
          />
        </TouchableOpacity>
      );

      // Wrap non‑lues avec Swipeable
      if (!item.read) {
        return (
          <Animatable.View
            animation="fadeInUp"
            duration={400}
            delay={index * 60}
            useNativeDriver
          >
            <Swipeable
              ref={(ref) => {
                swipeableRefs.current[item.id] = ref;
              }}
              renderRightActions={(progress, dragX) =>
                renderRightActions(progress, dragX, item)
              }
              overshootRight={false}
              friction={2}
            >
              {card}
            </Swipeable>
          </Animatable.View>
        );
      }

      return (
        <Animatable.View
          animation="fadeInUp"
          duration={400}
          delay={index * 60}
          useNativeDriver
        >
          {card}
        </Animatable.View>
      );
    },
    [handleNotificationTap, renderRightActions]
  );

  // ═════════════════════════════════════════════════════════
  // EMPTY STATE
  // ═════════════════════════════════════════════════════════
  const renderEmptyState = () => (
    <Animatable.View animation="fadeIn" duration={500} style={styles.emptyContainer}>
      <View style={styles.emptyIconContainer}>
        <Feather name="bell-off" size={48} color={COLORS.border} />
      </View>
      <Text style={styles.emptyTitle}>Aucune activité récente</Text>
      <Text style={styles.emptySubtitle}>
        Les notifications de votre salon apparaîtront ici
      </Text>
    </Animatable.View>
  );

  // ═════════════════════════════════════════════════════════
  // RENDER PRINCIPAL
  // ═════════════════════════════════════════════════════════
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />

      {/* Toast */}
      <Toast visible={toast.visible} message={toast.message} type={toast.type} />

      {/* ── HEADER ──────────────────────────────────────── */}
      <Animatable.View animation="fadeInDown" duration={500} style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Feather name="arrow-left" size={22} color={COLORS.text} />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <View style={styles.headerTitleRow}>
            <Feather name="bell" size={20} color={COLORS.text} />
            <Text style={styles.headerTitle}>Notifications</Text>
            {unreadCount > 0 && (
              <View style={styles.headerBadge}>
                <Text style={styles.headerBadgeText}>{unreadCount}</Text>
              </View>
            )}
          </View>
          <Text style={styles.headerSubtitle}>Activité de votre salon</Text>
        </View>

        <TouchableOpacity
          style={[
            styles.markAllButton,
            unreadCount === 0 && styles.markAllButtonDisabled,
          ]}
          onPress={markAllAsRead}
          activeOpacity={0.7}
          disabled={unreadCount === 0}
        >
          <Feather
            name="check-circle"
            size={18}
            color={unreadCount > 0 ? COLORS.primary : COLORS.border}
          />
        </TouchableOpacity>
      </Animatable.View>

      {/* ── SUMMARY BAR ─────────────────────────────────── */}
      {!loading && unreadCount > 0 && (
        <Animatable.View animation="fadeIn" duration={400} delay={200} style={styles.summaryBar}>
          <View style={styles.summaryDot} />
          <Text style={styles.summaryText}>
            {unreadCount} notification{unreadCount > 1 ? 's' : ''} non lue{unreadCount > 1 ? 's' : ''}
          </Text>
          <TouchableOpacity onPress={markAllAsRead} activeOpacity={0.7}>
            <Text style={styles.summaryAction}>Tout marquer lu</Text>
          </TouchableOpacity>
        </Animatable.View>
      )}

      {/* ── FILTER TABS ─────────────────────────────────── */}
      <Animatable.View animation="fadeIn" duration={400} delay={300} style={styles.filterContainer}>
        <FlatList
          horizontal
          data={FILTER_TABS}
          keyExtractor={(item) => item.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterList}
          renderItem={({ item }) => {
            const isActive = activeFilter === item.id;
            // Compteur pour chaque filtre
            let count = 0;
            if (item.id === 'all') count = notifications.length;
            else if (item.id === 'unread') count = notifications.filter((n) => !n.read).length;
            else if (item.id === 'bookings')
              count = notifications.filter(
                (n) => n.type === 'new_booking' || n.type === 'cancelled' || n.type === 'reminder'
              ).length;
            else if (item.id === 'reviews')
              count = notifications.filter((n) => n.type === 'review').length;

            return (
              <TouchableOpacity
                style={[styles.filterTab, isActive && styles.filterTabActive]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setActiveFilter(item.id);
                }}
                activeOpacity={0.7}
              >
                <Text
                  style={[styles.filterTabText, isActive && styles.filterTabTextActive]}
                >
                  {item.label}
                </Text>
                {count > 0 && (
                  <View
                    style={[
                      styles.filterBadge,
                      isActive && styles.filterBadgeActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterBadgeText,
                        isActive && styles.filterBadgeTextActive,
                      ]}
                    >
                      {count}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          }}
        />
      </Animatable.View>

      {/* ── LISTE NOTIFICATIONS ─────────────────────────── */}
      {loading ? (
        <View style={styles.skeletonContainer}>
          {[1, 2, 3, 4, 5].map((i) => (
            <Animatable.View key={i} animation="fadeIn" delay={i * 100}>
              <SkeletonNotification />
            </Animatable.View>
          ))}
        </View>
      ) : (
      <FlatList
          data={Array.isArray(filteredNotifications) ? filteredNotifications : []}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderNotificationCard}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={renderEmptyState}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[COLORS.primary]}
              tintColor={COLORS.primary}
            />
          }
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      )}
    </View>
  );
}

// ═══════════════════════════════════════════════════════════════
// STYLES
// ═══════════════════════════════════════════════════════════════
const styles = StyleSheet.create({
  // ── Container ─────────────────────────────────────────
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  // ── Header ────────────────────────────────────────────
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 60 : 48,
    paddingBottom: 16,
    paddingHorizontal: 20,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceLight,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerCenter: {
    flex: 1,
    marginLeft: 14,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    letterSpacing: -0.3,
  },
  headerBadge: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.white,
  },
  headerSubtitle: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  markAllButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  markAllButtonDisabled: {
    backgroundColor: COLORS.surfaceLight,
  },

  // ── Summary Bar ───────────────────────────────────────
  summaryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  summaryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
    marginRight: 10,
  },
  summaryText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primaryDark,
  },
  summaryAction: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },

  // ── Filter Tabs ───────────────────────────────────────
  filterContainer: {
    backgroundColor: COLORS.card,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceLight,
  },
  filterList: {
    paddingHorizontal: 20,
    gap: 8,
  },
  filterTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: COLORS.surfaceLight,
    gap: 6,
  },
  filterTabActive: {
    backgroundColor: COLORS.text,
  },
  filterTabText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  filterTabTextActive: {
    color: COLORS.white,
  },
  filterBadge: {
    backgroundColor: COLORS.border,
    borderRadius: 8,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterBadgeActive: {
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  filterBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  filterBadgeTextActive: {
    color: COLORS.white,
  },

  // ── Notification List ─────────────────────────────────
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 100,
  },
  separator: {
    height: 8,
  },

  // ── Notification Card ─────────────────────────────────
  notificationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  notificationCardUnread: {
    backgroundColor: COLORS.surfaceLight,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary,
  },
  unreadDot: {
    position: 'absolute',
    top: 16,
    left: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationContent: {
    flex: 1,
    marginLeft: 14,
  },
  notificationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  notificationTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    flex: 1,
  },
  notificationTitleUnread: {
    fontWeight: '700',
  },
  notificationTime: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginLeft: 8,
  },
  notificationMessage: {
    fontSize: 13,
    color: COLORS.textMuted,
    lineHeight: 18,
    marginBottom: 8,
  },
  typeBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  typeBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  chevron: {
    marginLeft: 8,
  },

  // ── Swipe Actions ─────────────────────────────────────
  swipeAction: {
    width: 80,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.success,
    borderRadius: 16,
    marginLeft: 8,
  },
  swipeActionBtn: {
    justifyContent: 'center',
    alignItems: 'center',
    flex: 1,
    width: '100%',
  },
  swipeActionText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.white,
    marginTop: 4,
  },

  // ── Skeleton ──────────────────────────────────────────
  skeletonContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  skeletonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 8,
  },
  skeletonContent: {
    flex: 1,
    marginLeft: 14,
  },

  // ── Empty State ───────────────────────────────────────
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
    paddingHorizontal: 40,
  },
  emptyIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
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
    lineHeight: 20,
  },

  // ── Toast ─────────────────────────────────────────────
  toast: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 40,
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    zIndex: 9999,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  toastText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.white,
    flex: 1,
  },
});
