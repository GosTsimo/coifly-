import { useState, useCallback, useEffect } from 'react';
import * as salonReviewsService from '../services/salonReviewsService';

// ═══════════════════════════════════════════════════════════════
// ── SALON REVIEWS HOOK ──────────────────────────────────────
// ═══════════════════════════════════════════════════════════════

export const useSalonReviews = (salonId) => {
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState({
    averageRating: 0,
    totalReviews: 0,
    unrepliedCount: 0,
    ratingDistribution: [],
    replyRate: 0,
  });
  const [activeFilter, setActiveFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [replying, setReplying] = useState(false);
  const [error, setError] = useState(null);

  // ── Load initial reviews ─────────────────────────────────────
  const loadReviews = useCallback(async (limit = 20, offset = 0) => {
    try {
      console.log('\n✨ [useSalonReviews] LOAD reviews');
      setLoading(true);
      setError(null);

      const result = await salonReviewsService.getSalonReviews(salonId, limit, offset, 'recent', activeFilter);
      console.log('📥 [useSalonReviews] GET /salons/:id/reviews - Réponse brute:', result);

      const reviewsData = Array.isArray(result?.reviews) ? result.reviews : [];
      setReviews(reviewsData);
      console.log(`✅ [useSalonReviews] Loaded ${reviewsData.length} reviews`);
    } catch (err) {
      console.error('❌ [useSalonReviews] Error loading reviews:', err.message);
      console.error('❌ [useSalonReviews] Détails erreur LOAD reviews:', {
        status: err?.response?.status,
        data: err?.response?.data,
        message: err?.message,
      });
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [salonId, activeFilter]);

  // ── Refresh reviews ─────────────────────────────────────────
  const refreshReviews = useCallback(async () => {
    try {
      console.log('\n✨ [useSalonReviews] REFRESH reviews');
      setRefreshing(true);
      setError(null);

      const [reviewsResult, statsResult] = await Promise.all([
        salonReviewsService.getSalonReviews(salonId, 20, 0, 'recent', activeFilter),
        salonReviewsService.getReviewStats(salonId),
      ]);
      console.log('📥 [useSalonReviews] REFRESH - Réponse brute reviews:', reviewsResult);
      console.log('📥 [useSalonReviews] REFRESH - Réponse brute stats:', statsResult);

      const reviewsData = Array.isArray(reviewsResult?.reviews) ? reviewsResult.reviews : [];
      const statsData = statsResult || {};
      
      setReviews(reviewsData);
      setStats(statsData);
      console.log(`✅ [useSalonReviews] Refreshed ${reviewsData.length} reviews`);
    } catch (err) {
      console.error('❌ [useSalonReviews] Error refreshing reviews:', err.message);
      console.error('❌ [useSalonReviews] Détails erreur REFRESH reviews:', {
        status: err?.response?.status,
        data: err?.response?.data,
        message: err?.message,
      });
      setError(err.message);
    } finally {
      setRefreshing(false);
    }
  }, [salonId, activeFilter]);

  // ── Load stats ──────────────────────────────────────────────
  const loadStats = useCallback(async () => {
    try {
      console.log('\n✨ [useSalonReviews] LOAD stats');

      const result = await salonReviewsService.getReviewStats(salonId);
      console.log('📥 [useSalonReviews] GET /salons/:id/reviews/stats - Réponse brute:', result);
      setStats(result);
      console.log(`✅ [useSalonReviews] Stats loaded`);
    } catch (err) {
      console.error('❌ [useSalonReviews] Error loading stats:', err.message);
      console.error('❌ [useSalonReviews] Détails erreur LOAD stats:', {
        status: err?.response?.status,
        data: err?.response?.data,
        message: err?.message,
      });
      setError(err.message);
    }
  }, [salonId]);

  // ── Set active filter ───────────────────────────────────────
  const handleSetFilter = useCallback(async (filterType) => {
    console.log('\n✨ [useSalonReviews] SET filter');
    console.log(`   Filter: ${filterType}`);

    setActiveFilter(filterType);

    try {
      setLoading(true);
      setError(null);

      if (filterType === 'all') {
        const result = await salonReviewsService.getSalonReviews(salonId, 20, 0, 'recent', 'all');
        console.log('📥 [useSalonReviews] FILTER all - Réponse brute:', result);
        const reviewsData = Array.isArray(result?.reviews) ? result.reviews : [];
        setReviews(reviewsData);
      } else {
        const result = await salonReviewsService.getReviewsByFilter(salonId, filterType, 20);
        console.log(`📥 [useSalonReviews] FILTER ${filterType} - Réponse brute:`, result);
        const reviewsData = Array.isArray(result?.reviews) ? result.reviews : [];
        setReviews(reviewsData);
      }

      console.log(`✅ [useSalonReviews] Filtered to ${filterType}`);
    } catch (err) {
      console.error('❌ [useSalonReviews] Error filtering reviews:', err.message);
      console.error('❌ [useSalonReviews] Détails erreur FILTER reviews:', {
        status: err?.response?.status,
        data: err?.response?.data,
        message: err?.message,
        filterType,
      });
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [salonId]);

  // ── Send reply to review ────────────────────────────────────
  const sendReply = useCallback(async (reviewId, replyText) => {
    try {
      console.log('\n✨ [useSalonReviews] SEND reply');
      console.log(`   Review: ${reviewId}`);

      setReplying(true);
      setError(null);

      const result = await salonReviewsService.sendReply(salonId, reviewId, replyText);
      console.log(`📥 [useSalonReviews] POST /salons/:id/reviews/${reviewId}/reply - Réponse brute:`, result);

      // Update reviews array with new reply
      setReviews((prev) =>
        prev.map((r) =>
          r.id === reviewId ? { ...r, reply: replyText, replyAt: new Date().toISOString() } : r
        )
      );

      console.log(`✅ [useSalonReviews] Reply sent`);
      return result;
    } catch (err) {
      console.error('❌ [useSalonReviews] Error sending reply:', err.message);
      console.error('❌ [useSalonReviews] Détails erreur SEND reply:', {
        status: err?.response?.status,
        data: err?.response?.data,
        message: err?.message,
        reviewId,
      });
      setError(err.message);
      throw err;
    } finally {
      setReplying(false);
    }
  }, [salonId]);

  // ── Edit reply ──────────────────────────────────────────────
  const editReply = useCallback(async (reviewId, replyText) => {
    try {
      console.log('\n✨ [useSalonReviews] EDIT reply');
      console.log(`   Review: ${reviewId}`);

      setReplying(true);
      setError(null);

      const result = await salonReviewsService.editReply(salonId, reviewId, replyText);
      console.log(`📥 [useSalonReviews] PUT /salons/:id/reviews/${reviewId}/reply - Réponse brute:`, result);

      // Update reviews array
      setReviews((prev) =>
        prev.map((r) =>
          r.id === reviewId ? { ...r, reply: replyText } : r
        )
      );

      console.log(`✅ [useSalonReviews] Reply edited`);
      return result;
    } catch (err) {
      console.error('❌ [useSalonReviews] Error editing reply:', err.message);
      console.error('❌ [useSalonReviews] Détails erreur EDIT reply:', {
        status: err?.response?.status,
        data: err?.response?.data,
        message: err?.message,
        reviewId,
      });
      setError(err.message);
      throw err;
    } finally {
      setReplying(false);
    }
  }, [salonId]);

  // ── Delete reply ────────────────────────────────────────────
  const deleteReply = useCallback(async (reviewId) => {
    try {
      console.log('\n✨ [useSalonReviews] DELETE reply');
      console.log(`   Review: ${reviewId}`);

      setReplying(true);
      setError(null);

      const result = await salonReviewsService.deleteReply(salonId, reviewId);
      console.log(`📥 [useSalonReviews] DELETE /salons/:id/reviews/${reviewId}/reply - Réponse brute:`, result);

      // Update reviews array - remove reply
      setReviews((prev) =>
        prev.map((r) =>
          r.id === reviewId ? { ...r, reply: null, replyAt: null } : r
        )
      );

      console.log(`✅ [useSalonReviews] Reply deleted`);
      return result;
    } catch (err) {
      console.error('❌ [useSalonReviews] Error deleting reply:', err.message);
      console.error('❌ [useSalonReviews] Détails erreur DELETE reply:', {
        status: err?.response?.status,
        data: err?.response?.data,
        message: err?.message,
        reviewId,
      });
      setError(err.message);
      throw err;
    } finally {
      setReplying(false);
    }
  }, [salonId]);

  // ── Get filtered reviews ────────────────────────────────────
  const filteredReviews = useCallback(() => {
    // Ensure reviews is always an array
    const reviewsArray = Array.isArray(reviews) ? reviews : [];
    
    if (activeFilter === 'all') {
      return reviewsArray;
    }

    // Client-side filtering to match UI expectations
    switch (activeFilter) {
      case 'no_reply':
        return reviewsArray.filter((r) => !r.reply);
      case '5star':
        return reviewsArray.filter((r) => r.rating === 5);
      case 'low':
        return reviewsArray.filter((r) => r.rating <= 3);
      default:
        return reviewsArray;
    }
  }, [reviews, activeFilter]);

  // ── Get unreplied count ────────────────────────────────────
  const unrepliedCount = useCallback(() => {
    const reviewsArray = Array.isArray(reviews) ? reviews : [];
    return salonReviewsService.getUnrepliedCount(reviewsArray);
  }, [reviews]);

  // ── Get reply rate ────────────────────────────────────────
  const replyRate = useCallback(() => {
    const reviewsArray = Array.isArray(reviews) ? reviews : [];
    return salonReviewsService.getReplyRate(reviewsArray);
  }, [reviews]);

  // ── Auto-load reviews and stats on mount ────────────────────
  useEffect(() => {
    if (salonId) {
      console.log('\n🎬 [useSalonReviews] MOUNT - Loading initial data');
      Promise.all([
        loadReviews(),
        loadStats(),
      ]);
    }
  }, [salonId]);

  // ═══════════════════════════════════════════════════════════════
  // ── RETURN ────────────────────────────────────────────────────
  // ═══════════════════════════════════════════════════════════════

  // Ensure stats always has required structure
  const safeStats = {
    averageRating: stats?.averageRating || 0,
    totalReviews: stats?.totalReviews || 0,
    unrepliedCount: stats?.unrepliedCount || 0,
    ratingDistribution: Array.isArray(stats?.ratingDistribution) ? stats.ratingDistribution : [],
    replyRate: stats?.replyRate || 0,
  };

  // Get filtered reviews result
  const filtered = filteredReviews();
  const safeFiltered = Array.isArray(filtered) ? filtered : [];

  return {
    // State - Always ensure these are arrays/objects
    reviews: Array.isArray(reviews) ? reviews : [],
    filteredReviews: safeFiltered,
    stats: safeStats,
    activeFilter,
    loading,
    refreshing,
    replying,
    error,
    unrepliedCount: unrepliedCount(),
    replyRate: replyRate(),

    // Methods - Data Loading
    loadReviews,
    refreshReviews,
    loadStats,

    // Methods - Filter
    setActiveFilter: handleSetFilter,

    // Methods - Reply Management
    sendReply,
    editReply,
    deleteReply,

    // Utils
    getUnrepliedCount: salonReviewsService.getUnrepliedCount,
    getReplyRate: salonReviewsService.getReplyRate,
    groupByRating: salonReviewsService.groupByRating,
    calculateAverageRating: salonReviewsService.calculateAverageRating,
    calculateRatingDistribution: salonReviewsService.calculateRatingDistribution,
  };
};
