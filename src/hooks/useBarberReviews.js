import { useCallback, useEffect, useMemo, useState } from 'react';
import * as barberReviewsService from '../services/barberReviewsService';

export const useBarberReviews = (barberId) => {
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState({
    averageRating: 0,
    totalReviews: 0,
    unrepliedCount: 0,
    ratingDistribution: [],
    replyRate: 0,
  });
  const [activeFilter, setActiveFilterState] = useState('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [replying, setReplying] = useState(false);
  const [error, setError] = useState(null);

  const loadAll = useCallback(async ({ silent = false } = {}) => {
    if (!barberId) {
      setReviews([]);
      setStats({ averageRating: 0, totalReviews: 0, unrepliedCount: 0, ratingDistribution: [], replyRate: 0 });
      setLoading(false);
      return;
    }

    try {
      if (!silent) setLoading(true);
      setError(null);

      const [reviewsResult, statsResult] = await Promise.all([
        barberReviewsService.getBarberReviews(barberId),
        barberReviewsService.getBarberReviewStats(barberId),
      ]);

      const nextReviews = Array.isArray(reviewsResult?.reviews) ? reviewsResult.reviews : [];
      setReviews(nextReviews);
      setStats({
        averageRating: statsResult?.averageRating || 0,
        totalReviews: statsResult?.totalReviews || nextReviews.length,
        unrepliedCount: statsResult?.unrepliedCount ?? barberReviewsService.getUnrepliedCount(nextReviews),
        ratingDistribution: Array.isArray(statsResult?.ratingDistribution)
          ? statsResult.ratingDistribution
          : barberReviewsService.calculateRatingDistribution(nextReviews),
        replyRate: statsResult?.replyRate ?? barberReviewsService.getReplyRate(nextReviews),
      });
    } catch (err) {
      console.error('[useBarberReviews] Error loading reviews:', err?.message || err);
      setError(err?.response?.data?.message || err?.message || 'Impossible de charger les avis.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [barberId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const refreshReviews = useCallback(async () => {
    setRefreshing(true);
    await loadAll({ silent: true });
  }, [loadAll]);

  const setActiveFilter = useCallback((filter) => {
    setActiveFilterState(filter);
  }, []);

  const filteredReviews = useMemo(() => {
    if (!Array.isArray(reviews)) return [];
    switch (activeFilter) {
      case 'no_reply':
        return reviews.filter((review) => !review.reply);
      case '5star':
        return reviews.filter((review) => Math.round(review.rating) === 5);
      case 'low':
        return reviews.filter((review) => Number(review.rating) > 0 && Number(review.rating) <= 3);
      default:
        return reviews;
    }
  }, [reviews, activeFilter]);

  const sendReply = useCallback(async (reviewId, replyText) => {
    setReplying(true);
    setError(null);
    try {
      const result = await barberReviewsService.sendBarberReviewReply(barberId, reviewId, replyText);
      setReviews((prev) => prev.map((review) => (
        review.id === String(reviewId)
          ? { ...review, reply: result?.review?.reply || replyText.trim(), replyAt: result?.review?.replyAt || new Date().toISOString() }
          : review
      )));
      return result;
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Impossible d\'envoyer la réponse.');
      throw err;
    } finally {
      setReplying(false);
    }
  }, [barberId]);

  const editReply = useCallback(async (reviewId, replyText) => {
    setReplying(true);
    setError(null);
    try {
      const result = await barberReviewsService.editBarberReviewReply(barberId, reviewId, replyText);
      setReviews((prev) => prev.map((review) => (
        review.id === String(reviewId)
          ? { ...review, reply: result?.review?.reply || replyText.trim(), replyAt: result?.review?.replyAt || new Date().toISOString() }
          : review
      )));
      return result;
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Impossible de modifier la réponse.');
      throw err;
    } finally {
      setReplying(false);
    }
  }, [barberId]);

  const deleteReply = useCallback(async (reviewId) => {
    setReplying(true);
    setError(null);
    try {
      const result = await barberReviewsService.deleteBarberReviewReply(barberId, reviewId);
      setReviews((prev) => prev.map((review) => (
        review.id === String(reviewId)
          ? { ...review, reply: null, replyAt: null }
          : review
      )));
      return result;
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Impossible de supprimer la réponse.');
      throw err;
    } finally {
      setReplying(false);
    }
  }, [barberId]);

  return {
    reviews,
    filteredReviews,
    stats,
    activeFilter,
    loading,
    refreshing,
    replying,
    error,
    unrepliedCount: barberReviewsService.getUnrepliedCount(reviews),
    setActiveFilter,
    sendReply,
    editReply,
    deleteReply,
    refreshReviews,
  };
};
