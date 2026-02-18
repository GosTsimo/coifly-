import api from './api';

// ═══════════════════════════════════════════════════════════════
// ── SALON REVIEWS SERVICE ───────────────────────────────────
// ═══════════════════════════════════════════════════════════════

// ── Get Salon Reviews ──────────────────────────────────────────
/**
 * Fetch paginated list of salon reviews
 * @param {number} salonId - Salon ID
 * @param {number} limit - Number of reviews per page (default: 20)
 * @param {number} offset - Pagination offset (default: 0)
 * @param {string} sort - Sort order: 'recent', 'rating', 'helpful'
 * @param {string} filter - Filter: 'all', 'no_reply', '5star', 'low_rating'
 * @returns {Promise<{reviews, pagination}>}
 */
export const getSalonReviews = async (
  salonId,
  limit = 20,
  offset = 0,
  sort = 'recent',
  filter = 'all'
) => {
  try {
    console.log('\n✨ [SalonReviewsService] GET salon reviews');
    console.log(`   Salon: ${salonId}, Limit: ${limit}, Offset: ${offset}`);
    console.log(`   Sort: ${sort}, Filter: ${filter}`);

    const response = await api.get(
      `/salons/${salonId}/reviews?limit=${limit}&offset=${offset}&sort=${sort}&filter=${filter}`
    );

    console.log('   Status:', response.status);

    // Extract data
    const data = response.data?.data || response.data;
    const reviews = data.reviews || [];
    const pagination = data.pagination || { limit, offset, total: reviews.length, hasMore: false };

    console.log('✅ [SalonReviewsService] Reviews loaded');
    console.log(`   📊 Total: ${pagination.total}, Page size: ${reviews.length}`);

    return { reviews, pagination };
  } catch (error) {
    console.error('❌ [SalonReviewsService] Error loading reviews');
    console.error('   Message:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Data:', error.response.data);
    }
    throw error;
  }
};

// ── Get Review Statistics ──────────────────────────────────────
/**
 * Get review statistics for salon
 * @param {number} salonId - Salon ID
 * @returns {Promise<{stats}>}
 */
export const getReviewStats = async (salonId) => {
  try {
    console.log('\n✨ [SalonReviewsService] GET review stats');
    console.log(`   Salon: ${salonId}`);

    const response = await api.get(`/salons/${salonId}/reviews/stats`);

    console.log('   Status:', response.status);

    // Extract data
    const data = response.data?.data || response.data;
    const stats = data.stats || data;

    console.log('✅ [SalonReviewsService] Stats loaded');
    console.log(`   📊 Average rating: ${stats.averageRating || 0}`);
    console.log(`   Total reviews: ${stats.totalReviews || 0}`);
    console.log(`   Unreplied: ${stats.unrepliedCount || 0}`);

    return stats;
  } catch (error) {
    console.error('❌ [SalonReviewsService] Error loading stats');
    console.error('   Message:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Data:', error.response.data);
    }
    throw error;
  }
};

// ── Get Reviews by Filter ──────────────────────────────────────
/**
 * Get reviews filtered by type
 * @param {number} salonId - Salon ID
 * @param {string} filterType - 'no_reply', '5star', 'low_rating'
 * @param {number} limit - Number of reviews (default: 20)
 * @returns {Promise<{reviews, pagination}>}
 */
export const getReviewsByFilter = async (salonId, filterType, limit = 20) => {
  try {
    console.log('\n✨ [SalonReviewsService] GET filtered reviews');
    console.log(`   Salon: ${salonId}, Filter: ${filterType}`);

    const response = await api.get(
      `/salons/${salonId}/reviews/filter?type=${filterType}&limit=${limit}`
    );

    console.log('   Status:', response.status);

    // Extract data
    const data = response.data?.data || response.data;
    const reviews = data.reviews || [];
    const pagination = data.pagination || { limit, offset: 0, total: reviews.length, hasMore: false };

    console.log('✅ [SalonReviewsService] Filtered reviews loaded');
    console.log(`   📊 Results: ${reviews.length}`);

    return { reviews, pagination };
  } catch (error) {
    console.error('❌ [SalonReviewsService] Error loading filtered reviews');
    console.error('   Message:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Data:', error.response.data);
    }
    throw error;
  }
};

// ── Get Review Detail ──────────────────────────────────────────
/**
 * Get detailed information about a review
 * @param {number} salonId - Salon ID
 * @param {string} reviewId - Review ID
 * @returns {Promise<{review}>}
 */
export const getReviewDetail = async (salonId, reviewId) => {
  try {
    console.log('\n✨ [SalonReviewsService] GET review detail');
    console.log(`   Salon: ${salonId}, Review: ${reviewId}`);

    const response = await api.get(`/salons/${salonId}/reviews/${reviewId}`);

    console.log('   Status:', response.status);

    // Extract data
    const data = response.data?.data || response.data;
    const review = data.review || data;

    console.log('✅ [SalonReviewsService] Review detail loaded');
    console.log(`   Client: ${review?.clientName || 'N/A'}`);
    console.log(`   Rating: ${review?.rating || 0} ⭐`);

    return { review };
  } catch (error) {
    console.error('❌ [SalonReviewsService] Error loading review detail');
    console.error('   Message:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Data:', error.response.data);
    }
    throw error;
  }
};

// ── Send Reply to Review ───────────────────────────────────────
/**
 * Send a reply to a review
 * @param {number} salonId - Salon ID
 * @param {string} reviewId - Review ID
 * @param {string} replyText - Reply message
 * @returns {Promise<{message, review}>}
 */
export const sendReply = async (salonId, reviewId, replyText) => {
  try {
    console.log('\n✨ [SalonReviewsService] POST send reply');
    console.log(`   Salon: ${salonId}, Review: ${reviewId}`);
    console.log(`   Reply length: ${replyText?.length || 0} chars`);

    if (!replyText || replyText.trim().length === 0) {
      throw new Error('Reply text cannot be empty');
    }

    const payload = { reply: replyText.trim() };

    const response = await api.post(
      `/salons/${salonId}/reviews/${reviewId}/reply`,
      payload
    );

    console.log('   Status:', response.status);

    // Extract data
    const data = response.data?.data || response.data;
    const message = data.message || 'Réponse envoyée';
    const review = data.review || data;

    console.log('✅ [SalonReviewsService] Reply sent');
    console.log(`   Review ID: ${review?.id}`);

    return { message, review };
  } catch (error) {
    console.error('❌ [SalonReviewsService] Error sending reply');
    console.error('   Message:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Data:', error.response.data);
    }
    throw error;
  }
};

// ── Edit Reply ────────────────────────────────────────────────
/**
 * Edit an existing reply to a review
 * @param {number} salonId - Salon ID
 * @param {string} reviewId - Review ID
 * @param {string} replyText - Updated reply message
 * @returns {Promise<{message, review}>}
 */
export const editReply = async (salonId, reviewId, replyText) => {
  try {
    console.log('\n✨ [SalonReviewsService] PUT edit reply');
    console.log(`   Salon: ${salonId}, Review: ${reviewId}`);
    console.log(`   Reply length: ${replyText?.length || 0} chars`);

    if (!replyText || replyText.trim().length === 0) {
      throw new Error('Reply text cannot be empty');
    }

    const payload = { reply: replyText.trim() };

    const response = await api.put(
      `/salons/${salonId}/reviews/${reviewId}/reply`,
      payload
    );

    console.log('   Status:', response.status);

    // Extract data
    const data = response.data?.data || response.data;
    const message = data.message || 'Réponse mise à jour';
    const review = data.review || data;

    console.log('✅ [SalonReviewsService] Reply edited');

    return { message, review };
  } catch (error) {
    console.error('❌ [SalonReviewsService] Error editing reply');
    console.error('   Message:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Data:', error.response.data);
    }
    throw error;
  }
};

// ── Delete Reply ───────────────────────────────────────────────
/**
 * Delete a reply to a review
 * @param {number} salonId - Salon ID
 * @param {string} reviewId - Review ID
 * @returns {Promise<{message, reviewId}>}
 */
export const deleteReply = async (salonId, reviewId) => {
  try {
    console.log('\n✨ [SalonReviewsService] DELETE reply');
    console.log(`   Salon: ${salonId}, Review: ${reviewId}`);

    const response = await api.delete(
      `/salons/${salonId}/reviews/${reviewId}/reply`
    );

    console.log('   Status:', response.status);

    // Extract data
    const data = response.data?.data || response.data;
    const message = data.message || 'Réponse supprimée';

    console.log('✅ [SalonReviewsService] Reply deleted');

    return { message, reviewId };
  } catch (error) {
    console.error('❌ [SalonReviewsService] Error deleting reply');
    console.error('   Message:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Data:', error.response.data);
    }
    throw error;
  }
};

// ── Helper: Get Unreplied Count ────────────────────────────────
/**
 * Count reviews without replies
 * @param {Array} reviews - Array of review objects
 * @returns {number} Count of unreplied reviews
 */
export const getUnrepliedCount = (reviews) => {
  if (!Array.isArray(reviews)) return 0;
  return reviews.filter((r) => !r.reply).length;
};

// ── Helper: Get Reply Rate ────────────────────────────────────
/**
 * Calculate reply rate percentage
 * @param {Array} reviews - Array of review objects
 * @returns {number} Reply rate percentage (0-100)
 */
export const getReplyRate = (reviews) => {
  if (!Array.isArray(reviews) || reviews.length === 0) return 0;
  const unreplied = getUnrepliedCount(reviews);
  return ((reviews.length - unreplied) / reviews.length) * 100;
};

// ── Helper: Group Reviews by Rating ────────────────────────────
/**
 * Group reviews by star rating
 * @param {Array} reviews - Array of review objects
 * @returns {Object} Grouped reviews { 5: [], 4: [], 3: [], 2: [], 1: [] }
 */
export const groupByRating = (reviews) => {
  if (!Array.isArray(reviews)) {
    return { 5: [], 4: [], 3: [], 2: [], 1: [] };
  }

  const grouped = { 5: [], 4: [], 3: [], 2: [], 1: [] };

  reviews.forEach((review) => {
    const rating = review.rating || 0;
    if (rating >= 1 && rating <= 5) {
      grouped[rating].push(review);
    }
  });

  return grouped;
};

// ── Helper: Calculate Distribution ────────────────────────────
/**
 * Calculate rating distribution with counts and percentages
 * @param {Array} reviews - Array of review objects
 * @returns {Array} Distribution array
 */
export const calculateRatingDistribution = (reviews) => {
  if (!Array.isArray(reviews) || reviews.length === 0) {
    return [
      { stars: 5, count: 0, percentage: 0 },
      { stars: 4, count: 0, percentage: 0 },
      { stars: 3, count: 0, percentage: 0 },
      { stars: 2, count: 0, percentage: 0 },
      { stars: 1, count: 0, percentage: 0 },
    ];
  }

  const grouped = groupByRating(reviews);
  const total = reviews.length;

  return [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: grouped[stars].length,
    percentage: (grouped[stars].length / total) * 100,
  }));
};

// ── Helper: Calculate Average Rating ──────────────────────────
/**
 * Calculate average rating from reviews
 * @param {Array} reviews - Array of review objects
 * @returns {number} Average rating (rounded to 1 decimal)
 */
export const calculateAverageRating = (reviews) => {
  if (!Array.isArray(reviews) || reviews.length === 0) return 0;

  const sum = reviews.reduce((total, review) => total + (review.rating || 0), 0);
  const average = sum / reviews.length;

  return Math.round(average * 10) / 10;
};
