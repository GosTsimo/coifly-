import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  RefreshControl,
  Animated,
  Modal,
  TextInput,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Animatable from 'react-native-animatable';
import { useSalonReviews } from '../../hooks/useSalonReviews';
import * as salonReviewsService from '../../services/salonReviewsService';

// ═══════════════════════════════════════════════════════════════
// ── CONSTANTS ───────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const { width: SCREEN_WIDTH } = Dimensions.get('window');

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

  // Star rating (legacy support)
  star: '#F4C150',
  starLight: '#FFF8E7',
};

const FILTERS = [
  { key: 'all', label: 'Tous' },
  { key: 'no_reply', label: 'Sans réponse' },
  { key: '5star', label: '5 ⭐' },
  { key: 'low', label: '1-3 ⭐' },
];

// ── Données test ─────────────────────────────────────────────
const RATING_DISTRIBUTION = [
  { stars: 5, count: 90 },
  { stars: 4, count: 25 },
  { stars: 3, count: 8 },
  { stars: 2, count: 3 },
  { stars: 1, count: 2 },
];

const MOCK_REVIEWS = [
  {
    id: '1',
    name: 'Salma',
    rating: 5,
    comment: 'Super service et accueil ! Personnel très professionnel, je recommande vivement.',
    date: 'Hier',
    reply: null,
  },
  {
    id: '2',
    name: 'Lina',
    rating: 4,
    comment: 'Très bien mais attente longue. Le résultat est top quand même.',
    date: '2 jours',
    reply: 'Merci pour votre retour Lina ! Nous travaillons à réduire les temps d\'attente.',
  },
  {
    id: '3',
    name: 'Sara',
    rating: 3,
    comment: 'Service correct, rien de spécial.',
    date: '1 semaine',
    reply: null,
  },
  {
    id: '4',
    name: 'Fatima',
    rating: 5,
    comment: 'Magnifique ! Mon brushing est parfait, merci beaucoup.',
    date: '1 semaine',
    reply: 'Merci Fatima ! Au plaisir de vous revoir 💕',
  },
  {
    id: '5',
    name: 'Nadia',
    rating: 2,
    comment: 'Déçue de la coloration, pas le résultat attendu.',
    date: '2 semaines',
    reply: null,
  },
  {
    id: '6',
    name: 'Amina',
    rating: 5,
    comment: 'Toujours au top ! Fidèle depuis 2 ans.',
    date: '3 semaines',
    reply: null,
  },
];

const AVATAR_COLORS = [
  '#E06E6E', '#3498DB', '#2ECC71', '#F39C12', '#9B59B6', '#1ABC9C',
];

const getAvatarColor = (name) => {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
};

const AVERAGE_RATING = 4.7;
const TOTAL_REVIEWS = 128;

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

const ReviewsSkeleton = () => (
  <View style={styles.skeletonContainer}>
    <SkeletonBox width={SCREEN_WIDTH - 40} height={140} borderRadius={18} style={{ marginBottom: 16, alignSelf: 'center' }} />
    <SkeletonBox width={SCREEN_WIDTH - 40} height={36} borderRadius={10} style={{ marginBottom: 20, alignSelf: 'center' }} />
    {[1, 2, 3].map((i) => (
      <SkeletonBox
        key={i}
        width={SCREEN_WIDTH - 40}
        height={120}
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
// ── STARS ────────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const Stars = ({ rating, size = 14, gap = 2 }) => (
  <View style={[styles.starsRow, { gap }]}>
    {[1, 2, 3, 4, 5].map((s) => (
      <Feather
        key={s}
        name="star"
        size={size}
        color={s <= rating ? COLORS.star : COLORS.border}
        style={s <= rating ? { fill: COLORS.star } : {}}
      />
    ))}
  </View>
);

// ═══════════════════════════════════════════════════════════════
// ── RATING BAR ──────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const RatingBar = ({ stars, count, total, delay }) => {
  const widthAnim = useRef(new Animated.Value(0)).current;
  const pct = total > 0 ? (count / total) * 100 : 0;

  useEffect(() => {
    Animated.timing(widthAnim, {
      toValue: pct,
      duration: 600,
      delay: delay || 0,
      useNativeDriver: false,
    }).start();
  }, [pct]);

  const barWidth = widthAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.ratingBarRow}>
      <Text style={styles.ratingBarLabel}>{stars}</Text>
      <Feather name="star" size={10} color={COLORS.star} />
      <View style={styles.ratingBarTrack}>
        <Animated.View style={[styles.ratingBarFill, { width: barWidth }]} />
      </View>
      <Text style={styles.ratingBarCount}>{count}</Text>
    </View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── REVIEW CARD ─────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const ReviewCard = ({ review, onReply, index }) => {
  // Defensive check for review
  if (!review) {
    return null;
  }

  const avatarColor = getAvatarColor(review?.name || 'Unknown');
  const hasReply = !!review?.reply;

  return (
    <Animatable.View animation="fadeInUp" delay={80 + index * 50} duration={350} useNativeDriver>
      <View style={styles.reviewCard}>
        {/* Header */}
        <View style={styles.reviewHeader}>
          <View style={[styles.reviewAvatar, { backgroundColor: avatarColor + '18' }]}>
            <Text style={[styles.reviewAvatarText, { color: avatarColor }]}>
              {(review?.name || 'U').charAt(0)}
            </Text>
          </View>
          <View style={styles.reviewHeaderInfo}>
            <View style={styles.reviewNameRow}>
              <Text style={styles.reviewName}>{review?.name || 'Anonymous'}</Text>
              {!hasReply && (
                <View style={styles.noReplyBadge}>
                  <View style={styles.noReplyDot} />
                  <Text style={styles.noReplyText}>Sans réponse</Text>
                </View>
              )}
            </View>
            <View style={styles.reviewRatingRow}>
              <Stars rating={review?.rating || 0} size={12} />
              <Text style={styles.reviewDate}>{review?.date || '-'}</Text>
            </View>
          </View>
        </View>

        {/* Comment */}
        <Text style={styles.reviewComment}>{review?.comment || ''}</Text>

        {/* Reply */}
        {hasReply ? (
          <View style={styles.replyBlock}>
            <View style={styles.replyHeader}>
              <Feather name="corner-down-right" size={12} color={COLORS.primary} />
              <Text style={styles.replyLabel}>Votre réponse</Text>
            </View>
            <Text style={styles.replyText}>{review?.reply || ''}</Text>
          </View>
        ) : (
          <TouchableOpacity
            style={styles.replyBtn}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onReply(review);
            }}
            activeOpacity={0.7}
          >
            <Feather name="message-circle" size={14} color={COLORS.primary} />
            <Text style={styles.replyBtnText}>Répondre</Text>
          </TouchableOpacity>
        )}
      </View>
    </Animatable.View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── REPLY MODAL ─────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const ReplyModal = ({ visible, review, onSend, onClose }) => {
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (visible) {
      setReplyText('');
      setSending(false);
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [visible]);

  const handleSend = () => {
    if (!replyText.trim()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSending(true);
    setTimeout(() => {
      onSend(review, replyText.trim());
      setSending(false);
    }, 800);
  };

  if (!review) return null;

  const avatarColor = getAvatarColor(review.name);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={onClose} />
        <Animatable.View animation="slideInUp" duration={300} useNativeDriver={false} style={styles.replyModalContent}>
          {/* Handle */}
          <View style={styles.modalHandle} />

          {/* Review context */}
          <View style={styles.replyContext}>
            <View style={[styles.replyContextAvatar, { backgroundColor: avatarColor + '18' }]}>
              <Text style={[styles.replyContextAvatarText, { color: avatarColor }]}>
                {review.name.charAt(0)}
              </Text>
            </View>
            <View style={styles.replyContextInfo}>
              <View style={styles.replyContextNameRow}>
                <Text style={styles.replyContextName}>{review.name}</Text>
                <Stars rating={review.rating} size={11} />
              </View>
              <Text style={styles.replyContextComment} numberOfLines={2}>{review.comment}</Text>
            </View>
          </View>

          {/* Divider */}
          <View style={styles.replyDivider} />

          {/* Input */}
          <View style={styles.replyInputWrap}>
            <TextInput
              ref={inputRef}
              style={styles.replyInput}
              placeholder="Écrire une réponse..."
              placeholderTextColor={COLORS.textMuted}
              value={replyText}
              onChangeText={setReplyText}
              multiline
              numberOfLines={3}
              maxLength={300}
              textAlignVertical="top"
            />
            <Text style={styles.replyCharCount}>{replyText.length}/300</Text>
          </View>

          {/* Quick replies */}
          <View style={styles.quickReplies}>
            <Text style={styles.quickRepliesLabel}>Réponses rapides :</Text>
            <ScrollableQuickReplies onSelect={(text) => setReplyText(text)} />
          </View>

          {/* Send */}
          <TouchableOpacity
            style={[
              styles.replySendBtn,
              (!replyText.trim() || sending) && styles.replySendBtnDisabled,
            ]}
            onPress={handleSend}
            activeOpacity={0.8}
            disabled={!replyText.trim() || sending}
          >
            {sending ? (
              <Animatable.View animation="rotate" iterationCount="infinite" duration={800} useNativeDriver>
                <Feather name="loader" size={16} color={COLORS.white} />
              </Animatable.View>
            ) : (
              <>
                <Feather name="send" size={16} color={COLORS.white} />
                <Text style={styles.replySendText}>Envoyer</Text>
              </>
            )}
          </TouchableOpacity>
        </Animatable.View>
      </View>
    </Modal>
  );
};

// ── Quick replies scroll ─────────────────────────────────────
const QUICK_REPLIES = [
  'Merci pour votre avis ! 🙏',
  'Nous sommes ravis que vous ayez apprécié !',
  'Merci, au plaisir de vous revoir !',
  'Nous prenons note de votre retour.',
];

const ScrollableQuickReplies = ({ onSelect }) => (
  <FlatList
    horizontal
    data={QUICK_REPLIES}
    keyExtractor={(_, i) => String(i)}
    showsHorizontalScrollIndicator={false}
    contentContainerStyle={styles.quickRepliesList}
    renderItem={({ item }) => (
      <TouchableOpacity
        style={styles.quickReplyChip}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onSelect(item);
        }}
        activeOpacity={0.7}
      >
        <Text style={styles.quickReplyText} numberOfLines={1}>{item}</Text>
      </TouchableOpacity>
    )}
  />
);

// ═══════════════════════════════════════════════════════════════
// ── EMPTY STATE ─────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const EmptyState = () => (
  <Animatable.View animation="fadeIn" duration={400} useNativeDriver style={styles.emptyContainer}>
    <View style={styles.emptyIconWrap}>
      <Feather name="star" size={48} color={COLORS.border} />
    </View>
    <Text style={styles.emptyTitle}>Pas encore d'avis</Text>
    <Text style={styles.emptySubtitle}>Les avis de vos clients apparaîtront ici</Text>
  </Animatable.View>
);

// ═══════════════════════════════════════════════════════════════
// ── MAIN COMPONENT ──────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const SalonReviewsScreen = ({ navigation, route }) => {
  // Extract salonId from route params
  const salonId = route?.params?.salonId;

  // Initialize hook
  const reviewsHook = useSalonReviews(salonId);

  // Destructure hook state
  const {
    reviews,
    filteredReviews,
    stats,
    activeFilter,
    loading,
    refreshing,
    replying,
    error,
    unrepliedCount,
    setActiveFilter,
    sendReply,
    editReply,
    deleteReply,
    refreshReviews,
  } = reviewsHook;

  // Reply modal
  const [replyModalVisible, setReplyModalVisible] = useState(false);
  const [selectedReview, setSelectedReview] = useState(null);

  // Toast
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('success');

  // ── Log initialization ────────────────────────────────────
  useEffect(() => {
    if (salonId) {
      console.log(`\n🎬 [SalonReviewsScreen] MOUNT - Salon: ${salonId}`);
    } else {
      console.warn('⚠️ [SalonReviewsScreen] No salonId provided in route params');
    }
  }, [salonId]);

  // ── Show toast ────────────────────────────────────────
  const showToast = useCallback((message, type = 'success') => {
    setToastMessage(message);
    setToastType(type);
    setToastVisible(true);
    setTimeout(() => setToastVisible(false), 3000);
  }, []);

  // ── Pull-to-refresh ───────────────────────────────────
  const onRefresh = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    refreshReviews().then(() => {
      showToast('Avis mis à jour');
    }).catch((err) => {
      showToast('Erreur lors de la mise à jour', 'error');
    });
  }, [refreshReviews, showToast]);

  // ── Filtered reviews ──────────────────────────────────
  const computedFilteredReviews = useMemo(() => {
    return Array.isArray(filteredReviews) ? filteredReviews : [];
  }, [filteredReviews]);

  // ── Reply ──────────────────────────────────────────────
  const handleOpenReply = useCallback((review) => {
    setSelectedReview(review);
    setReplyModalVisible(true);
  }, []);

  const handleSendReply = useCallback((review, replyText) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    sendReply(review.id, replyText).then(() => {
      setReplyModalVisible(false);
      showToast('Réponse envoyée');
    }).catch((err) => {
      showToast('Erreur lors de l\'envoi', 'error');
    });
  }, [sendReply, showToast]);

  // ═══════════════════════════════════════════════════════
  // ── RENDER ────────────────────────────────────────────
  // ═══════════════════════════════════════════════════════
  if (loading) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />
        <ReviewsSkeleton />
      </View>
    );
  }

  // Safe stats extraction
  const ratingDistribution = Array.isArray(stats?.ratingDistribution) ? stats.ratingDistribution : [];
  const totalDistribution = Array.isArray(ratingDistribution) ? ratingDistribution.reduce((sum, d) => sum + (d.count || 0), 0) : 0;

  // Ensure FlatList data is always an array
  const flatListData = Array.isArray(computedFilteredReviews) ? computedFilteredReviews : [];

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
              <Text style={styles.headerTitle}>Avis clients</Text>
              <Text style={styles.headerSubtitle}>Votre réputation</Text>
            </View>
          </View>
          {unrepliedCount > 0 && (
            <TouchableOpacity
              style={styles.noReplyHeaderBadge}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setActiveFilter('no_reply');
              }}
              activeOpacity={0.7}
            >
              <View style={styles.noReplyHeaderDot} />
              <Text style={styles.noReplyHeaderText}>{unrepliedCount} sans réponse</Text>
            </TouchableOpacity>
          )}
        </View>
      </Animatable.View>

      <FlatList
        data={flatListData}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
        }
        ListEmptyComponent={<EmptyState />}
        ListHeaderComponent={
          <>
            {/* ── RATING SUMMARY ───────────────────────────── */}
            <Animatable.View animation="fadeIn" delay={100} duration={400} useNativeDriver>
              <View style={styles.ratingCard}>
                <View style={styles.ratingLeft}>
                  <Text style={styles.ratingBig}>{stats?.averageRating || 0}</Text>
                  <Stars rating={Math.round(stats?.averageRating || 0)} size={16} gap={3} />
                  <Text style={styles.ratingTotal}>{stats?.totalReviews || 0} avis</Text>
                </View>
                <View style={styles.ratingRight}>
                  {ratingDistribution && ratingDistribution.length > 0 ? (
                    ratingDistribution.map((d, idx) => (
                      <RatingBar
                        key={d?.stars || idx}
                        stars={d?.stars || 0}
                        count={d?.count || 0}
                        total={stats?.totalReviews || 1}
                        delay={200 + idx * 80}
                      />
                    ))
                  ) : (
                    <Text style={styles.noDataText}>Pas de données</Text>
                  )}
                </View>
              </View>
            </Animatable.View>

            {/* ── FILTERS ──────────────────────────────────── */}
            <Animatable.View animation="fadeIn" delay={200} duration={300} useNativeDriver>
              <View style={styles.filtersRow}>
                {FILTERS.map((f) => {
                  const isActive = activeFilter === f.key;
                  const showBadge = f.key === 'no_reply' && unrepliedCount > 0;
                  return (
                    <TouchableOpacity
                      key={f.key}
                      style={[styles.filterPill, isActive && styles.filterPillActive]}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setActiveFilter(f.key);
                      }}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.filterPillText, isActive && styles.filterPillTextActive]}>
                        {f.label}
                      </Text>
                      {showBadge && (
                        <View style={[styles.filterBadge, isActive && styles.filterBadgeActive]}>
                          <Text style={[styles.filterBadgeText, isActive && styles.filterBadgeTextActive]}>
                            {unrepliedCount}
                          </Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </Animatable.View>

            {/* Results count */}
            <View style={styles.resultsRow}>
              <Text style={styles.resultsText}>
                {Array.isArray(computedFilteredReviews) ? computedFilteredReviews.length : 0} avis
              </Text>
            </View>
          </>
        }
        renderItem={({ item, index }) => (
          <ReviewCard review={item} index={index} onReply={handleOpenReply} />
        )}
        ListFooterComponent={<View style={{ height: 30 }} />}
      />

      {/* ── REPLY MODAL ──────────────────────────────────── */}
      <ReplyModal
        visible={replyModalVisible}
        review={selectedReview}
        onSend={handleSendReply}
        onClose={() => setReplyModalVisible(false)}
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
  noReplyHeaderBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: COLORS.warningLight,
  },
  noReplyHeaderDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.warning,
  },
  noReplyHeaderText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.warning,
  },

  // ── List ───────────────────────────────────────────
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },

  // ── Rating Card ────────────────────────────────────
  ratingCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 20,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  ratingLeft: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingRight: 20,
    borderRightWidth: 1,
    borderRightColor: COLORS.border,
    minWidth: 90,
  },
  ratingBig: {
    fontSize: 36,
    fontWeight: '900',
    color: COLORS.text,
    lineHeight: 40,
  },
  ratingTotal: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.textMuted,
    marginTop: 4,
  },
  ratingRight: {
    flex: 1,
    paddingLeft: 16,
    justifyContent: 'center',
    gap: 4,
  },

  // ── Rating Bar ─────────────────────────────────────
  ratingBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  ratingBarLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
    width: 10,
    textAlign: 'center',
  },
  ratingBarTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.surfaceLight,
    overflow: 'hidden',
  },
  ratingBarFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: COLORS.star,
  },
  ratingBarCount: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.textMuted,
    width: 24,
    textAlign: 'right',
  },

  // ── Stars ──────────────────────────────────────────
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  // ── Filters ────────────────────────────────────────
  filtersRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterPillActive: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary + '40',
  },
  filterPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  filterPillTextActive: {
    color: COLORS.primary,
  },
  filterBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.warningLight,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  filterBadgeActive: {
    backgroundColor: COLORS.primary,
  },
  filterBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.warning,
  },
  filterBadgeTextActive: {
    color: COLORS.white,
  },

  // ── Results row ────────────────────────────────────
  resultsRow: {
    marginBottom: 10,
    marginTop: 4,
  },
  resultsText: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.textMuted,
  },

  // ── Review Card ────────────────────────────────────
  reviewCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 18,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  reviewAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewAvatarText: {
    fontSize: 17,
    fontWeight: '800',
  },
  reviewHeaderInfo: {
    flex: 1,
    marginLeft: 12,
  },
  reviewNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 3,
  },
  reviewName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  noReplyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: COLORS.warningLight,
  },
  noReplyDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: COLORS.warning,
  },
  noReplyText: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.warning,
  },
  reviewRatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  reviewDate: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.textMuted,
  },
  reviewComment: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.text,
    lineHeight: 20,
    marginBottom: 12,
  },

  // ── Reply block ────────────────────────────────────
  replyBlock: {
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 12,
    padding: 12,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary,
  },
  replyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  replyLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.primary,
  },
  replyText: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.text,
    lineHeight: 18,
  },
  replyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: COLORS.primaryLight,
    alignSelf: 'flex-start',
  },
  replyBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },

  // ── Reply Modal ────────────────────────────────────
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
    marginBottom: 18,
  },
  replyModalContent: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  replyContext: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  replyContextAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  replyContextAvatarText: {
    fontSize: 15,
    fontWeight: '800',
  },
  replyContextInfo: {
    flex: 1,
    marginLeft: 12,
  },
  replyContextNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  replyContextName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  replyContextComment: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.textMuted,
    lineHeight: 18,
  },
  replyDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginBottom: 16,
  },
  replyInputWrap: {
    marginBottom: 12,
  },
  replyInput: {
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
    fontSize: 15,
    fontWeight: '500',
    color: COLORS.text,
    backgroundColor: COLORS.surfaceLight,
    minHeight: 90,
    textAlignVertical: 'top',
  },
  replyCharCount: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.textMuted,
    textAlign: 'right',
    marginTop: 4,
  },

  // ── Quick Replies ──────────────────────────────────
  quickReplies: {
    marginBottom: 16,
  },
  quickRepliesLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
    marginBottom: 8,
  },
  quickRepliesList: {
    gap: 8,
  },
  quickReplyChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    maxWidth: 200,
  },
  quickReplyText: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.text,
  },

  // ── Send button ────────────────────────────────────
  replySendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 14,
  },
  replySendBtnDisabled: {
    opacity: 0.5,
  },
  replySendText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.white,
  },

  // ── Empty State ────────────────────────────────────
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
    paddingHorizontal: 40,
  },
  emptyIconWrap: {
    width: 100,
    height: 100,
    borderRadius: 50,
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
    fontWeight: '500',
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 20,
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

export default SalonReviewsScreen;
