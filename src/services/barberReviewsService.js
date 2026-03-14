import api from './api';

const getBaseEndpoints = (barberId) => [
  `/barber/${barberId}/reviews`,
  `/barbers/${barberId}/reviews`,
  `/reviews/barber/${barberId}`,
];

const shouldTryNextEndpoint = (error) => {
  const status = error?.response?.status;
  return status === 404 || status === 405;
};

const callWithFallback = async (barberId, executor) => {
  const endpoints = getBaseEndpoints(barberId);
  let lastError = null;

  for (const endpoint of endpoints) {
    try {
      return await executor(endpoint);
    } catch (error) {
      if (shouldTryNextEndpoint(error)) {
        lastError = error;
        continue;
      }
      throw error;
    }
  }

  throw lastError || new Error('No barber reviews endpoint available');
};

const normalizeReply = (reply) => {
  if (!reply) return null;
  if (typeof reply === 'string') return reply.trim() || null;
  return reply?.text || reply?.reply || reply?.message || reply?.body || null;
};

const normalizeReview = (review, index = 0) => ({
  id: String(review?.id || review?.review_id || `review-${index}`),
  name: review?.name || review?.client_name || review?.client?.name || review?.user?.name || 'Client',
  rating: Number(review?.rating || review?.stars || 0),
  comment: review?.comment || review?.review || review?.message || '',
  date: review?.date || review?.created_at || review?.createdAt || new Date().toISOString(),
  avatar: review?.avatar || review?.client_avatar || review?.client?.avatar || null,
  reply: normalizeReply(review?.reply || review?.owner_reply || review?.barber_reply),
  replyAt: review?.reply_at || review?.replied_at || review?.updated_at || null,
});

const pickReviews = (payload) => {
  const root = payload?.data || payload;
  if (Array.isArray(root)) return root;
  if (Array.isArray(root?.reviews)) return root.reviews;
  if (Array.isArray(root?.items)) return root.items;
  return [];
};

const buildRatingDistribution = (reviews) => {
  const total = reviews.length || 1;
  return [5, 4, 3, 2, 1].map((stars) => {
    const count = reviews.filter((review) => Math.round(review.rating) === stars).length;
    return {
      stars,
      count,
      percentage: Math.round((count / total) * 100),
    };
  });
};

export const calculateAverageRating = (reviews) => {
  if (!Array.isArray(reviews) || reviews.length === 0) return 0;
  const total = reviews.reduce((sum, review) => sum + (Number(review.rating) || 0), 0);
  return Math.round((total / reviews.length) * 10) / 10;
};

export const getUnrepliedCount = (reviews) => {
  if (!Array.isArray(reviews)) return 0;
  return reviews.filter((review) => !review.reply).length;
};

export const getReplyRate = (reviews) => {
  if (!Array.isArray(reviews) || reviews.length === 0) return 0;
  return Math.round(((reviews.length - getUnrepliedCount(reviews)) / reviews.length) * 100);
};

export const getBarberReviews = async (barberId, limit = 50) => {
  const response = await callWithFallback(barberId, (endpoint) =>
    api.get(endpoint, {
      params: { limit },
    })
  );

  const reviews = pickReviews(response.data).map(normalizeReview);
  return { reviews };
};

export const getBarberReviewStats = async (barberId) => {
  try {
    const response = await callWithFallback(barberId, (endpoint) => api.get(`${endpoint}/stats`));
    const root = response.data?.data || response.data || {};
    const stats = root?.stats || root;

    return {
      averageRating: Number(stats?.averageRating || stats?.average || stats?.rating || 0),
      totalReviews: Number(stats?.totalReviews || stats?.total || stats?.count || 0),
      unrepliedCount: Number(stats?.unrepliedCount || stats?.pendingReplies || 0),
      replyRate: Number(stats?.replyRate || 0),
      ratingDistribution: Array.isArray(stats?.ratingDistribution)
        ? stats.ratingDistribution
        : Array.isArray(stats?.distribution)
          ? stats.distribution
          : [],
    };
  } catch (error) {
    if (!shouldTryNextEndpoint(error)) {
      throw error;
    }

    const { reviews } = await getBarberReviews(barberId);
    return {
      averageRating: calculateAverageRating(reviews),
      totalReviews: reviews.length,
      unrepliedCount: getUnrepliedCount(reviews),
      replyRate: getReplyRate(reviews),
      ratingDistribution: buildRatingDistribution(reviews),
    };
  }
};

export const sendBarberReviewReply = async (barberId, reviewId, replyText) => {
  const payload = { reply: replyText.trim() };
  const response = await callWithFallback(barberId, (endpoint) => api.post(`${endpoint}/${reviewId}/reply`, payload));
  const root = response.data?.data || response.data || {};
  return {
    message: root?.message || 'Réponse envoyée',
    review: normalizeReview(root?.review || root, 0),
  };
};

export const editBarberReviewReply = async (barberId, reviewId, replyText) => {
  const payload = { reply: replyText.trim() };
  const response = await callWithFallback(barberId, (endpoint) => api.put(`${endpoint}/${reviewId}/reply`, payload));
  const root = response.data?.data || response.data || {};
  return {
    message: root?.message || 'Réponse mise à jour',
    review: normalizeReview(root?.review || root, 0),
  };
};

export const deleteBarberReviewReply = async (barberId, reviewId) => {
  const response = await callWithFallback(barberId, (endpoint) => api.delete(`${endpoint}/${reviewId}/reply`));
  const root = response.data?.data || response.data || {};
  return {
    message: root?.message || 'Réponse supprimée',
    reviewId: String(reviewId),
  };
};

export const calculateRatingDistribution = buildRatingDistribution;
