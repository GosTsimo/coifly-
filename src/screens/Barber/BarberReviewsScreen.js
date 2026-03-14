import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Animatable from 'react-native-animatable';
import { useBarberReviews } from '../../hooks/useBarberReviews';
import barberHomeService from '../../services/barberHomeService';

const COLORS = {
  primary: '#D4A84B',
  primaryLight: '#F0C96A',
  primaryDark: '#B8893D',
  secondary: '#F0C96A',
  background: '#0B0B0F',
  surface: '#1E1E1E',
  surfaceLight: '#2A2A2A',
  surfaceElevated: '#383838',
  card: '#1E1E1E',
  white: '#FFFFFF',
  text: '#FFFFFF',
  textSecondary: '#9A8F88',
  textMuted: '#6B6460',
  textDisabled: '#4A4240',
  black: '#0D0D0D',
  success: '#2ECC71',
  successLight: 'rgba(46,204,113,0.15)',
  error: '#C44B2B',
  errorLight: 'rgba(196,75,43,0.15)',
  warning: '#D4A84B',
  warningLight: 'rgba(212,168,75,0.15)',
  info: '#1A6B6B',
  infoLight: 'rgba(26,107,107,0.15)',
  border: '#2A2A2A',
  borderLight: '#383838',
  overlay: 'rgba(0,0,0,0.75)',
};

const FILTERS = [
  { key: 'all', label: 'Tous' },
  { key: 'no_reply', label: 'Sans réponse' },
  { key: '5star', label: '5 étoiles' },
  { key: 'low', label: '1-3 étoiles' },
];

const AVATAR_COLORS = ['#E06E6E', '#3498DB', '#2ECC71', '#F39C12', '#9B59B6', '#1ABC9C'];

const getAvatarColor = (name = '') => {
  let hash = 0;
  for (let index = 0; index < name.length; index += 1) {
    hash = name.charCodeAt(index) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
};

const formatDate = (rawDate) => {
  if (!rawDate) return 'Maintenant';
  const date = new Date(rawDate);
  if (Number.isNaN(date.getTime())) return String(rawDate);

  const diffMs = Date.now() - date.getTime();
  const diffHours = Math.round(diffMs / (1000 * 60 * 60));
  if (diffHours < 24) return diffHours <= 1 ? 'Aujourd’hui' : `Il y a ${diffHours}h`;
  const diffDays = Math.round(diffHours / 24);
  if (diffDays <= 7) return diffDays === 1 ? 'Hier' : `Il y a ${diffDays} jours`;
  return date.toLocaleDateString('fr-FR');
};

const Stars = ({ rating, size = 14 }) => (
  <View style={{ flexDirection: 'row', gap: 4 }}>
    {[1, 2, 3, 4, 5].map((star) => (
      <Feather
        key={star}
        name="star"
        size={size}
        color={star <= Math.round(rating) ? COLORS.warning : COLORS.borderLight}
      />
    ))}
  </View>
);

const RatingBar = ({ stars, count, total }) => {
  const percentage = total > 0 ? (count / total) * 100 : 0;
  return (
    <View style={styles.ratingBarRow}>
      <Text style={styles.ratingBarLabel}>{stars}</Text>
      <Feather name="star" size={12} color={COLORS.warning} />
      <View style={styles.ratingBarTrack}>
        <View style={[styles.ratingBarFill, { width: `${percentage}%` }]} />
      </View>
      <Text style={styles.ratingBarCount}>{count}</Text>
    </View>
  );
};

const ReviewCard = ({ review, index, onReply, onEdit, onDelete }) => {
  const hasReply = !!review?.reply;
  return (
    <Animatable.View animation="fadeInUp" delay={index * 50} duration={320} useNativeDriver>
      <View style={styles.reviewCard}>
        <View style={styles.reviewHeader}>
          <View style={[styles.avatarCircle, { backgroundColor: getAvatarColor(review?.name) }]}>
            <Text style={styles.avatarText}>{String(review?.name || '?').charAt(0).toUpperCase()}</Text>
          </View>
          <View style={styles.reviewMeta}>
            <Text style={styles.reviewName}>{review?.name || 'Client'}</Text>
            <View style={styles.reviewMetaRow}>
              <Stars rating={review?.rating || 0} />
              <Text style={styles.reviewDate}>{formatDate(review?.date)}</Text>
            </View>
          </View>
        </View>

        <Text style={styles.reviewComment}>{review?.comment || 'Aucun commentaire.'}</Text>

        {hasReply ? (
          <View style={styles.replyBox}>
            <View style={styles.replyHeader}>
              <Text style={styles.replyTitle}>Votre réponse</Text>
              <Text style={styles.replyDate}>{formatDate(review?.replyAt)}</Text>
            </View>
            <Text style={styles.replyText}>{review.reply}</Text>
          </View>
        ) : null}

        <View style={styles.reviewActions}>
          <TouchableOpacity
            style={[styles.actionButton, styles.actionPrimary]}
            onPress={() => (hasReply ? onEdit(review) : onReply(review))}
            activeOpacity={0.8}
          >
            <Feather name={hasReply ? 'edit-2' : 'message-square'} size={15} color={COLORS.black} />
            <Text style={styles.actionPrimaryText}>{hasReply ? 'Modifier' : 'Répondre'}</Text>
          </TouchableOpacity>

          {hasReply ? (
            <TouchableOpacity style={styles.actionButton} onPress={() => onDelete(review)} activeOpacity={0.8}>
              <Feather name="trash-2" size={15} color={COLORS.error} />
              <Text style={styles.actionDangerText}>Supprimer</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </Animatable.View>
  );
};

const ReplyModal = ({ visible, review, mode, loading, onClose, onSubmit }) => {
  const [replyText, setReplyText] = useState('');

  useEffect(() => {
    setReplyText(review?.reply || '');
  }, [review]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalWrap}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{mode === 'edit' ? 'Modifier la réponse' : 'Répondre à l’avis'}</Text>
              <TouchableOpacity onPress={onClose} style={styles.modalCloseBtn}>
                <Feather name="x" size={18} color={COLORS.textMuted} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalContext}>
              <Text style={styles.modalContextName}>{review?.name || 'Client'}</Text>
              <Text style={styles.modalContextComment} numberOfLines={3}>{review?.comment || ''}</Text>
            </View>

            <TextInput
              value={replyText}
              onChangeText={setReplyText}
              style={styles.modalInput}
              multiline
              maxLength={400}
              placeholder="Écrivez votre réponse..."
              placeholderTextColor={COLORS.textDisabled}
              textAlignVertical="top"
            />

            <Text style={styles.modalCounter}>{replyText.length}/400</Text>

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalSecondaryBtn} onPress={onClose} disabled={loading}>
                <Text style={styles.modalSecondaryText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalPrimaryBtn, loading && { opacity: 0.6 }]}
                onPress={() => onSubmit(replyText)}
                disabled={loading || !replyText.trim()}
              >
                {loading ? <ActivityIndicator color={COLORS.black} /> : <Text style={styles.modalPrimaryText}>Envoyer</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};

const Toast = ({ visible, message, type }) => {
  const translateY = useRef(new Animated.Value(-100)).current;

  useEffect(() => {
    if (visible) {
      Animated.spring(translateY, { toValue: 0, friction: 8, useNativeDriver: true }).start();
    } else {
      Animated.timing(translateY, { toValue: -100, duration: 180, useNativeDriver: true }).start();
    }
  }, [translateY, visible]);

  const backgroundColor = type === 'error' ? COLORS.error : COLORS.success;
  return (
    <Animated.View style={[styles.toast, { backgroundColor, transform: [{ translateY }] }]}>
      <Text style={styles.toastText}>{message}</Text>
    </Animated.View>
  );
};

const EmptyState = ({ message }) => (
  <View style={styles.emptyState}>
    <View style={styles.emptyIconWrap}>
      <Feather name="star" size={26} color={COLORS.primary} />
    </View>
    <Text style={styles.emptyTitle}>Aucun avis</Text>
    <Text style={styles.emptyText}>{message}</Text>
  </View>
);

const BarberReviewsScreen = ({ navigation, route }) => {
  const routeBarberId = route?.params?.barberId || null;
  const [barberId, setBarberId] = useState(routeBarberId);
  const [replyModalVisible, setReplyModalVisible] = useState(false);
  const [selectedReview, setSelectedReview] = useState(null);
  const [replyMode, setReplyMode] = useState('create');
  const [toast, setToast] = useState({ visible: false, message: '', type: 'success' });

  useEffect(() => {
    if (routeBarberId) return;

    let mounted = true;
    barberHomeService.getBarberIdFromStorage().then((storedBarberId) => {
      if (mounted) {
        setBarberId(storedBarberId);
      }
    });

    return () => {
      mounted = false;
    };
  }, [routeBarberId]);

  const {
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
  } = useBarberReviews(barberId);

  const ratingDistribution = useMemo(
    () => (Array.isArray(stats?.ratingDistribution) ? stats.ratingDistribution : []),
    [stats?.ratingDistribution]
  );

  const showToast = useCallback((message, type = 'success') => {
    setToast({ visible: true, message, type });
    setTimeout(() => setToast({ visible: false, message: '', type: 'success' }), 2400);
  }, []);

  const handleRefresh = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    refreshReviews()
      .then(() => showToast('Avis mis à jour'))
      .catch(() => showToast('Erreur lors de la mise à jour', 'error'));
  }, [refreshReviews, showToast]);

  const handleOpenReply = useCallback((review, mode = 'create') => {
    setSelectedReview(review);
    setReplyMode(mode);
    setReplyModalVisible(true);
  }, []);

  const handleDeleteReply = useCallback((review) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    deleteReply(review.id)
      .then(() => showToast('Réponse supprimée'))
      .catch(() => showToast('Impossible de supprimer la réponse', 'error'));
  }, [deleteReply, showToast]);

  const handleSubmitReply = useCallback((text) => {
    if (!selectedReview) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const action = replyMode === 'edit' ? editReply : sendReply;
    action(selectedReview.id, text)
      .then(() => {
        setReplyModalVisible(false);
        showToast(replyMode === 'edit' ? 'Réponse modifiée' : 'Réponse envoyée');
      })
      .catch(() => showToast('Impossible d’envoyer la réponse', 'error'));
  }, [editReply, replyMode, selectedReview, sendReply, showToast]);

  const listData = Array.isArray(filteredReviews) ? filteredReviews : [];

  if (loading && !barberId) {
    return (
      <View style={styles.containerCentered}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />

      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()} activeOpacity={0.7}>
            <Feather name="arrow-left" size={22} color={COLORS.text} />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>Avis clients</Text>
            <Text style={styles.headerSubtitle}>Gérer votre réputation</Text>
          </View>
        </View>
        {unrepliedCount > 0 ? (
          <TouchableOpacity style={styles.headerBadge} onPress={() => setActiveFilter('no_reply')} activeOpacity={0.8}>
            <Text style={styles.headerBadgeText}>{unrepliedCount} sans réponse</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <FlatList
        data={listData}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={COLORS.primary} />}
        ListHeaderComponent={
          <>
            <View style={styles.summaryCard}>
              <View style={styles.summaryLeft}>
                <Text style={styles.summaryValue}>{stats?.averageRating || 0}</Text>
                <Stars rating={stats?.averageRating || 0} size={15} />
                <Text style={styles.summaryMeta}>{stats?.totalReviews || 0} avis</Text>
              </View>
              <View style={styles.summaryRight}>
                {ratingDistribution.length ? ratingDistribution.map((item) => (
                  <RatingBar key={item.stars} stars={item.stars} count={item.count || 0} total={stats?.totalReviews || 0} />
                )) : (
                  <Text style={styles.noDataText}>Pas encore de données</Text>
                )}
              </View>
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{stats?.replyRate || 0}%</Text>
                <Text style={styles.statLabel}>Taux de réponse</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{unrepliedCount}</Text>
                <Text style={styles.statLabel}>À traiter</Text>
              </View>
            </View>

            <View style={styles.filtersRow}>
              {FILTERS.map((filter) => {
                const active = activeFilter === filter.key;
                return (
                  <TouchableOpacity
                    key={filter.key}
                    style={[styles.filterPill, active && styles.filterPillActive]}
                    onPress={() => setActiveFilter(filter.key)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.filterText, active && styles.filterTextActive]}>{filter.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {error ? <Text style={styles.errorText}>{error}</Text> : null}
          </>
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.loadingBlock}>
              <ActivityIndicator color={COLORS.primary} />
            </View>
          ) : (
            <EmptyState message={barberId ? 'Les avis apparaîtront ici dès qu’un client laissera un retour.' : 'Impossible de récupérer votre profil coiffeur.'} />
          )
        }
        renderItem={({ item, index }) => (
          <ReviewCard
            review={item}
            index={index}
            onReply={(review) => handleOpenReply(review, 'create')}
            onEdit={(review) => handleOpenReply(review, 'edit')}
            onDelete={handleDeleteReply}
          />
        )}
        ListFooterComponent={<View style={{ height: 36 }} />}
      />

      <ReplyModal
        visible={replyModalVisible}
        review={selectedReview}
        mode={replyMode}
        loading={replying}
        onClose={() => setReplyModalVisible(false)}
        onSubmit={handleSubmitReply}
      />

      <Toast visible={toast.visible} message={toast.message} type={toast.type} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  containerCentered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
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
    flex: 1,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
  },
  headerSubtitle: {
    marginTop: 2,
    fontSize: 12,
    color: COLORS.textMuted,
  },
  headerBadge: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.warningLight,
    borderWidth: 1,
    borderColor: 'rgba(212,168,75,0.22)',
  },
  headerBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primaryLight,
  },
  listContent: {
    padding: 20,
    paddingBottom: 40,
  },
  summaryCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    gap: 18,
  },
  summaryLeft: {
    width: 96,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryValue: {
    fontSize: 36,
    fontWeight: '900',
    color: COLORS.text,
    marginBottom: 10,
  },
  summaryMeta: {
    marginTop: 8,
    fontSize: 12,
    color: COLORS.textMuted,
  },
  summaryRight: {
    flex: 1,
    justifyContent: 'center',
    gap: 8,
  },
  ratingBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ratingBarLabel: {
    width: 10,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  ratingBarTrack: {
    flex: 1,
    height: 8,
    borderRadius: 999,
    backgroundColor: COLORS.borderLight,
    overflow: 'hidden',
  },
  ratingBarFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: COLORS.primary,
  },
  ratingBarCount: {
    width: 24,
    fontSize: 12,
    textAlign: 'right',
    color: COLORS.textSecondary,
  },
  noDataText: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 14,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
  },
  statLabel: {
    marginTop: 6,
    fontSize: 12,
    color: COLORS.textMuted,
  },
  filtersRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 18,
    marginBottom: 12,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterPillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  filterTextActive: {
    color: COLORS.black,
  },
  errorText: {
    marginBottom: 12,
    color: COLORS.error,
    fontSize: 12,
  },
  reviewCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '800',
  },
  reviewMeta: {
    flex: 1,
  },
  reviewMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  reviewName: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  reviewDate: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  reviewComment: {
    marginTop: 14,
    fontSize: 14,
    lineHeight: 22,
    color: COLORS.textSecondary,
  },
  replyBox: {
    marginTop: 14,
    padding: 14,
    borderRadius: 16,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  replyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  replyTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primaryLight,
  },
  replyDate: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  replyText: {
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.textSecondary,
  },
  reviewActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  actionPrimary: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  actionPrimaryText: {
    color: COLORS.black,
    fontSize: 13,
    fontWeight: '800',
  },
  actionDangerText: {
    color: COLORS.error,
    fontSize: 13,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'center',
    padding: 20,
  },
  modalWrap: {
    justifyContent: 'center',
  },
  modalCard: {
    backgroundColor: COLORS.card,
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  modalCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceLight,
  },
  modalContext: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    marginBottom: 12,
  },
  modalContextName: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 6,
  },
  modalContextComment: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
  },
  modalInput: {
    minHeight: 120,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 14,
    color: COLORS.text,
  },
  modalCounter: {
    marginTop: 8,
    textAlign: 'right',
    fontSize: 11,
    color: COLORS.textMuted,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 16,
  },
  modalSecondaryBtn: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceLight,
  },
  modalSecondaryText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  modalPrimaryBtn: {
    minWidth: 110,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalPrimaryText: {
    color: COLORS.black,
    fontSize: 13,
    fontWeight: '800',
  },
  toast: {
    position: 'absolute',
    top: 62,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
  },
  toastText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },
  emptyState: {
    paddingVertical: 42,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  emptyIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.warningLight,
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  emptyText: {
    marginTop: 8,
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.textMuted,
  },
  loadingBlock: {
    paddingVertical: 30,
    alignItems: 'center',
  },
});

export default BarberReviewsScreen;
