import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  RefreshControl,
  Animated,
  Dimensions,
} from 'react-native';
import { MaterialIcons, Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Animatable from 'react-native-animatable';
import clientNotificationsService from '../../services/clientNotificationsService';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ═══════════════════════════════════════════════════════════════
// ── PALETTE ─────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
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
  text: '#fffffe',             // Crème Sable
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

// ═══════════════════════════════════════════════════════════════
// ── CONFIGURATION DES TYPES ─────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const NOTIFICATION_CONFIG = {
  booking_confirmed: {
    icon: 'check-circle',
    iconFamily: 'material',
    color: COLORS.success,
    bgColor: COLORS.successLight,
    label: 'Confirmation',
  },
  reminder: {
    icon: 'clock',
    iconFamily: 'feather',
    color: COLORS.warning,
    bgColor: COLORS.warningLight,
    label: 'Rappel',
  },
  cancelled: {
    icon: 'cancel',
    iconFamily: 'material',
    color: COLORS.error,
    bgColor: COLORS.errorLight,
    label: 'Annulation',
  },
  review: {
    icon: 'star',
    iconFamily: 'feather',
    color: COLORS.primary,
    bgColor: COLORS.surfaceLight,
    label: 'Avis',
  },
  modified: {
    icon: 'edit-2',
    iconFamily: 'feather',
    color: COLORS.warning,
    bgColor: COLORS.warningLight,
    label: 'Modification',
  },
  new_booking: {
    icon: 'calendar',
    iconFamily: 'feather',
    color: COLORS.primary,
    bgColor: COLORS.surfaceLight,
    label: 'Nouvelle réservation',
  },
};

// ═══════════════════════════════════════════════════════════════
// ── DONNÉES TEST ────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const NOTIFICATIONS_DATA = [
  {
    id: 1,
    type: 'booking_confirmed',
    title: 'RDV confirmé',
    message: 'Votre coupe chez Beauty Luxe est confirmée pour demain à 14h',
    time: 'il y a 2h',
    read: false,
  },
  {
    id: 2,
    type: 'reminder',
    title: 'Rappel RDV',
    message: 'Votre RDV commence dans 1h',
    time: 'il y a 1h',
    read: false,
  },
  {
    id: 3,
    type: 'review',
    title: 'Donnez votre avis',
    message: 'Comment s\'est passée votre prestation chez Lina Spa ?',
    time: 'hier',
    read: true,
  },
  {
    id: 4,
    type: 'cancelled',
    title: 'RDV annulé',
    message: 'Le salon a annulé votre réservation du 10 mars',
    time: '2 jours',
    read: true,
  },
  {
    id: 5,
    type: 'booking_confirmed',
    title: 'RDV confirmé',
    message: 'Votre brushing chez Nadia Hair est confirmé pour le 15 mars à 10h',
    time: '3 jours',
    read: true,
  },
  {
    id: 6,
    type: 'reminder',
    title: 'Rappel – demain',
    message: 'N\'oubliez pas votre RDV demain à 16h chez Sara Beauty',
    time: '4 jours',
    read: true,
  },
  {
    id: 7,
    type: 'modified',
    title: 'RDV modifié',
    message: 'Votre horaire a été changé à 15h30 chez Beauty Luxe',
    time: '5 jours',
    read: true,
  },
];

// ═══════════════════════════════════════════════════════════════
// ── SKELETON LOADER ─────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const SkeletonCard = ({ delay }) => {
  const pulseAnim = useRef(new Animated.Value(0.3)).current;

  React.useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );
    const timeout = setTimeout(() => pulse.start(), delay);
    return () => {
      clearTimeout(timeout);
      pulse.stop();
    };
  }, []);

  return (
    <Animated.View style={[styles.skeletonCard, { opacity: pulseAnim }]}>
      <View style={styles.skeletonIcon} />
      <View style={styles.skeletonContent}>
        <View style={styles.skeletonTitle} />
        <View style={styles.skeletonMessage} />
        <View style={styles.skeletonTime} />
      </View>
    </Animated.View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── NOTIFICATION CARD ───────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const NotificationCard = ({ notification, onPress, onSwipeRead, index }) => {
  const config = NOTIFICATION_CONFIG[notification.type] || NOTIFICATION_CONFIG.booking_confirmed;
  const translateX = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const panStartX = useRef(0);

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.97,
      friction: 8,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 8,
      useNativeDriver: true,
    }).start();
  };

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress(notification);
  };

  // Swipe handling via responder
  const handleMoveShouldSetResponder = (evt) => {
    return true;
  };

  const handleResponderGrant = (evt) => {
    panStartX.current = evt.nativeEvent.pageX;
  };

  const handleResponderMove = (evt) => {
    const dx = evt.nativeEvent.pageX - panStartX.current;
    if (dx < 0) {
      translateX.setValue(Math.max(dx, -120));
    }
  };

  const handleResponderRelease = (evt) => {
    const dx = evt.nativeEvent.pageX - panStartX.current;
    if (dx < -60 && !notification.read) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Animated.spring(translateX, {
        toValue: -100,
        friction: 8,
        useNativeDriver: true,
      }).start(() => {
        onSwipeRead(notification.id);
        Animated.spring(translateX, {
          toValue: 0,
          friction: 8,
          useNativeDriver: true,
        }).start();
      });
    } else {
      Animated.spring(translateX, {
        toValue: 0,
        friction: 8,
        useNativeDriver: true,
      }).start();
    }
  };

  return (
    <Animatable.View
      animation="fadeInUp"
      delay={index * 80}
      duration={400}
      useNativeDriver
    >
      {/* Swipe background */}
      <View style={styles.swipeBackground}>
        <View style={styles.swipeAction}>
          <Feather name="check" size={20} color={COLORS.white} />
          <Text style={styles.swipeText}>Lu</Text>
        </View>
      </View>

      <Animated.View
        style={[
          { transform: [{ translateX }, { scale: scaleAnim }] },
        ]}
        onMoveShouldSetResponder={handleMoveShouldSetResponder}
        onResponderGrant={handleResponderGrant}
        onResponderMove={handleResponderMove}
        onResponderRelease={handleResponderRelease}
      >
        <TouchableOpacity
          style={[
            styles.notificationCard,
            !notification.read && styles.notificationUnread,
          ]}
          onPress={handlePress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          activeOpacity={1}
        >
          {/* Unread indicator */}
          {!notification.read && <View style={[styles.unreadDot, { backgroundColor: config.color }]} />}

          {/* Icon */}
          <View style={[styles.iconWrapper, { backgroundColor: config.bgColor }]}>
            {config.iconFamily === 'feather' ? (
              <Feather name={config.icon} size={20} color={config.color} />
            ) : (
              <MaterialIcons name={config.icon} size={22} color={config.color} />
            )}
          </View>

          {/* Content */}
          <View style={styles.cardContent}>
            <View style={styles.cardHeader}>
              <Text
                style={[
                  styles.cardTitle,
                  !notification.read && styles.cardTitleUnread,
                ]}
                numberOfLines={1}
              >
                {notification.title}
              </Text>
              <Text style={styles.cardTime}>{notification.time}</Text>
            </View>
            <Text
              style={[
                styles.cardMessage,
                !notification.read && styles.cardMessageUnread,
              ]}
              numberOfLines={2}
            >
              {notification.message}
            </Text>
            <View style={styles.cardFooter}>
              <View style={[styles.typeBadge, { backgroundColor: config.bgColor }]}>
                <Text style={[styles.typeBadgeText, { color: config.color }]}>
                  {config.label}
                </Text>
              </View>
            </View>
          </View>

          {/* Arrow */}
          <MaterialIcons
            name="chevron-right"
            size={20}
            color={COLORS.border}
            style={styles.arrowIcon}
          />
        </TouchableOpacity>
      </Animated.View>
    </Animatable.View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── EMPTY STATE ─────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const EmptyState = () => (
  <Animatable.View animation="fadeIn" delay={200} duration={600} style={styles.emptyContainer}>
    <View style={styles.emptyIconCircle}>
      <Feather name="bell-off" size={48} color={COLORS.border} />
    </View>
    <Text style={styles.emptyTitle}>Aucune notification</Text>
    <Text style={styles.emptySubtitle}>
      Aucune notification pour le moment.{'\n'}
      Vos alertes de rendez-vous apparaîtront ici.
    </Text>
  </Animatable.View>
);

// ═══════════════════════════════════════════════════════════════
// ── ÉCRAN PRINCIPAL ─────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const NotificationsScreen = ({ navigation }) => {
  const [notifications, setNotifications] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);

  // ── Load notifications on mount ────────────────────────────────
  useEffect(() => {
    loadNotifications();
  }, []);

  // ── Load notifications from API ────────────────────────────────
  const loadNotifications = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await clientNotificationsService.getClientNotifications(1, 50);
      console.log('[NotificationsScreen] Notifications loaded:', data.notifications.length);
      setNotifications(data.notifications);
      setUnreadCount(data.unread_count);
    } catch (err) {
      console.error('[NotificationsScreen] Error loading notifications:', err.message);
      setError('Impossible de charger vos notifications');
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  // ── Pull to refresh ─────────────────────────────────────
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const data = await clientNotificationsService.getClientNotifications(1, 50);
      setNotifications(data.notifications);
      setUnreadCount(data.unread_count);
      console.log('[NotificationsScreen] Notifications refreshed');
    } catch (err) {
      console.error('[NotificationsScreen] Error refreshing:', err.message);
      setError('Erreur lors de la mise à jour');
    } finally {
      setRefreshing(false);
    }
  }, []);

  // ── Mark single as read ─────────────────────────────────
  const markAsRead = useCallback(async (id) => {
    try {
      await clientNotificationsService.markNotificationAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      console.log('[NotificationsScreen] Notification marked as read:', id);
    } catch (err) {
      console.error('[NotificationsScreen] Error marking as read:', err.message);
    }
  }, []);

  // ── Mark all as read ────────────────────────────────────
  const markAllAsRead = useCallback(async () => {
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await clientNotificationsService.markAllNotificationsAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
      console.log('[NotificationsScreen] All notifications marked as read');
    } catch (err) {
      console.error('[NotificationsScreen] Error marking all as read:', err.message);
    }
  }, []);

  // ── Handle notification press ───────────────────────────
  const handleNotificationPress = useCallback(
    (notification) => {
      // Mark as read
      markAsRead(notification.id);

      // Navigate based on type
      switch (notification.type) {
        case 'booking_confirmed':
        case 'reminder':
        case 'modified':
        case 'new_booking':
          navigation.navigate('MyBookings');
          break;
        case 'cancelled':
          navigation.navigate('MyBookings');
          break;
        case 'review':
          navigation.navigate('MyBookings');
          break;
        default:
          break;
      }
    },
    [navigation, markAsRead]
  );

  // ── Render notification item ────────────────────────────
  const renderNotification = useCallback(
    ({ item, index }) => (
      <NotificationCard
        notification={item}
        onPress={handleNotificationPress}
        onSwipeRead={markAsRead}
        index={index}
      />
    ),
    [handleNotificationPress, markAsRead]
  );

  const keyExtractor = useCallback((item) => item.id.toString(), []);

  // ── Loading state ───────────────────────────────────────
  if (loading) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />

        {/* Header skeleton */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Feather name="arrow-left" size={22} color={COLORS.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Notifications</Text>
          <View style={{ width: 40 }} />
        </View>

        <View style={styles.skeletonList}>
          {[0, 1, 2, 3].map((i) => (
            <SkeletonCard key={i} delay={i * 150} />
          ))}
        </View>
      </View>
    );
  }

  // ── Error state ─────────────────────────────────────────
  if (error && !loading) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              navigation.goBack();
            }}
          >
            <Feather name="arrow-left" size={22} color={COLORS.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Notifications</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.errorContainer}>
          <MaterialIcons name="error-outline" size={60} color={COLORS.error} />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={loadNotifications}>
            <Text style={styles.retryBtnText}>Réessayer</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // ── Main render ─────────────────────────────────────────
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />

      {/* ── HEADER ──────────────────────────────────────── */}
      <Animatable.View animation="fadeInDown" duration={400} useNativeDriver>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              navigation.goBack();
            }}
          >
            <Feather name="arrow-left" size={22} color={COLORS.text} />
          </TouchableOpacity>

          <View style={styles.headerCenter}>
            <View style={styles.headerTitleRow}>
              <Feather name="bell" size={20} color={COLORS.primary} style={{ marginRight: 8 }} />
              <Text style={styles.headerTitle}>Notifications</Text>
              {unreadCount > 0 && (
                <View style={styles.headerBadge}>
                  <Text style={styles.headerBadgeText}>{unreadCount}</Text>
                </View>
              )}
            </View>
            <Text style={styles.headerSubtitle}>Restez informée de vos rendez-vous</Text>
          </View>

          {unreadCount > 0 ? (
            <TouchableOpacity
              style={styles.markAllButton}
              onPress={markAllAsRead}
            >
              <Feather name="check-circle" size={20} color={COLORS.primary} />
            </TouchableOpacity>
          ) : (
            <View style={{ width: 40 }} />
          )}
        </View>
      </Animatable.View>

      {/* ── Mark all button bar ─────────────────────────── */}
      {unreadCount > 0 && (
        <Animatable.View animation="fadeIn" delay={300} duration={400}>
          <TouchableOpacity style={styles.markAllBar} onPress={markAllAsRead}>
            <Feather name="check-circle" size={16} color={COLORS.primary} />
            <Text style={styles.markAllBarText}>
              Tout marquer comme lu ({unreadCount})
            </Text>
          </TouchableOpacity>
        </Animatable.View>
      )}

      {/* ── NOTIFICATION LIST ──────────────────────────── */}
      <FlatList
        data={notifications}
        renderItem={renderNotification}
        keyExtractor={keyExtractor}
        contentContainerStyle={[
          styles.listContent,
          notifications.length === 0 && styles.listContentEmpty,
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
        ListEmptyComponent={<EmptyState />}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
      />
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
    paddingHorizontal: 16,
    paddingTop: 50,
    paddingBottom: 16,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    letterSpacing: 0.3,
  },
  headerSubtitle: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  headerBadge: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
    paddingHorizontal: 6,
  },
  headerBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.white,
  },
  markAllButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Mark all bar ───────────────────────────────────
  markAllBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 6,
  },
  markAllBarText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },

  // ── List ───────────────────────────────────────────
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 32,
  },
  listContentEmpty: {
    flex: 1,
    justifyContent: 'center',
  },

  // ── Swipe background ──────────────────────────────
  swipeBackground: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    left: 0,
    backgroundColor: COLORS.success,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingRight: 24,
  },
  swipeAction: {
    alignItems: 'center',
    gap: 2,
  },
  swipeText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.white,
  },

  // ── Notification card ─────────────────────────────
  notificationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  notificationUnread: {
    backgroundColor: '#201E16',
    borderWidth: 1,
    borderColor: 'rgba(212,168,75,0.35)',
    shadowOpacity: 0.14,
    elevation: 3,
  },
  unreadDot: {
    position: 'absolute',
    top: 16,
    left: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
  },

  // ── Icon ───────────────────────────────────────────
  iconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  // ── Card content ──────────────────────────────────
  cardContent: {
    flex: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
    flex: 1,
  },
  cardTitleUnread: {
    fontWeight: '700',
    color: COLORS.cream,
  },
  cardTime: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginLeft: 8,
  },
  cardMessage: {
    fontSize: 13,
    color: COLORS.textMuted,
    lineHeight: 18,
    marginBottom: 6,
  },
  cardMessageUnread: {
    color: COLORS.textSecondary,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  typeBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  arrowIcon: {
    marginLeft: 4,
  },

  // ── Empty state ───────────────────────────────────
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  emptyIconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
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

  // ── Skeleton ──────────────────────────────────────
  skeletonList: {
    paddingHorizontal: 16,
    paddingTop: 16,
    gap: 10,
  },
  skeletonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
  },
  skeletonIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: COLORS.border,
    marginRight: 12,
  },
  skeletonContent: {
    flex: 1,
    gap: 8,
  },
  skeletonTitle: {
    width: '50%',
    height: 14,
    borderRadius: 7,
    backgroundColor: COLORS.border,
  },
  skeletonMessage: {
    width: '85%',
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.border,
  },
  skeletonTime: {
    width: '30%',
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.border,
  },

  // ── Error state ────────────────────────────────────
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  errorText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    marginTop: 16,
    textAlign: 'center',
  },
  retryBtn: {
    marginTop: 24,
    paddingVertical: 12,
    paddingHorizontal: 32,
    backgroundColor: COLORS.primary,
    borderRadius: 16,
  },
  retryBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.white,
    textAlign: 'center',
  },
});

export default NotificationsScreen;
