import api from './api';

const DEFAULT_AVATAR = 'https://images.unsplash.com/photo-1640952131659-49a06dd90ad2?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D';

/**
 * Service for User Profile API calls
 */

/**
 * Get complete user profile with statistics and preferences
 * GET /client/profile
 */
export const getUserProfile = async () => {
  try {
    const response = await api.get('/client/profile');
    console.log('[profileService] API Response:', JSON.stringify(response.data, null, 2));
    
    const profileData = response.data?.data || response.data;
    
    if (!profileData) {
      throw new Error('Response data is empty or undefined');
    }
    
    return mapApiProfileToUI(profileData);
  } catch (error) {
    console.error('[profileService] Erreur getUserProfile:', error.message);
    console.error('[profileService] Full error:', error);
    throw error;
  }
};

/**
 * Update user profile information
 * PUT /client/profile
 */
export const updateUserProfile = async (profileData) => {
  try {
    // profileData: { name, email, phone, date_of_birth, gender, bio, address, city, postal_code, country }
    const response = await api.put('/client/profile', profileData);
    return mapApiProfileToUI(response.data?.data || response.data);
  } catch (error) {
    console.error('[profileService] Erreur updateUserProfile:', error.message);
    throw error;
  }
};

/**
 * Update user preferences
 * PUT /user/preferences
 */
export const updateUserPreferences = async (preferences) => {
  try {
    // preferences: { language, theme, notifications_enabled, email_notifications, sms_notifications, currency }
    const response = await api.put('/user/preferences', preferences);
    return response.data?.data || response.data;
  } catch (error) {
    console.error('[profileService] Erreur updateUserPreferences:', error.message);
    throw error;
  }
};

/**
 * Upload user avatar
 * POST /user/avatar (multipart/form-data)
 */
export const uploadAvatar = async (imageUri) => {
  try {
    const formData = new FormData();
    
    // Extract filename from URI
    const filename = imageUri.split('/').pop();
    const fileType = filename.split('.').pop();
    
    formData.append('avatar', {
      uri: imageUri,
      type: `image/${fileType}`,
      name: filename,
    });

    const response = await api.post('/user/avatar', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    
    return response.data?.data?.avatar || response.data;
  } catch (error) {
    console.error('[profileService] Erreur uploadAvatar:', error.message);
    throw error;
  }
};

/**
 * Delete user account (careful!)
 * DELETE /user/account
 */
export const deleteUserAccount = async (password) => {
  try {
    const response = await api.delete('/user/account', {
      data: { password },
    });
    return response.data;
  } catch (error) {
    console.error('[profileService] Erreur deleteUserAccount:', error.message);
    throw error;
  }
};

/**
 * Get user statistics and activity
 * GET /user/statistics
 */
export const getUserStatistics = async () => {
  try {
    const response = await api.get('/user/statistics');
    return response.data?.data || response.data;
  } catch (error) {
    console.error('[profileService] Erreur getUserStatistics:', error.message);
    throw error;
  }
};

/**
 * Map API profile response to UI format
 */
const mapApiProfileToUI = (apiData) => {
  if (!apiData) {
    console.error('[mapApiProfileToUI] apiData is null/undefined');
    throw new Error('Invalid profile data: apiData is null/undefined');
  }

  console.log('[mapApiProfileToUI] Raw apiData keys:', Object.keys(apiData));

  // Handle nested structure or direct user object
  const userObj = apiData.user || apiData;
  
  // Add defensive check for userObj null
  if (!userObj || typeof userObj !== 'object') {
    console.error('[mapApiProfileToUI] userObj is null/invalid:', userObj);
    throw new Error('Invalid user object in profile data');
  }

  const statistics = apiData.statistics || {};
  const preferences = apiData.preferences || {};
  const recentReview = apiData.recent_review || {};
  const membership = apiData.membership || {};

  console.log('[mapApiProfileToUI] Extracted data:', {
    userId: userObj.id,
    userName: userObj.name,
    statisticsCount: Object.keys(statistics).length,
  });

  const profile = {
    // User info
    id: userObj.id || null,
    name: userObj.name || '',
    email: userObj.email || '',
    phone: userObj.phone || '',
    avatar: userObj.avatar && typeof userObj.avatar === 'string' && userObj.avatar.trim() ? userObj.avatar : DEFAULT_AVATAR,
    date_of_birth: userObj.date_of_birth || '',
    gender: userObj.gender || '',
    address: userObj.address || '',
    city: userObj.city || '',
    postal_code: userObj.postal_code || '',
    country: userObj.country || '',
    bio: userObj.bio || '',
    created_at: userObj.created_at || '',
    updated_at: userObj.updated_at || '',
    verification_status: userObj.verification_status || 'unverified',
    is_active: userObj.is_active !== false,

    // Statistics
    statistics: {
      total_bookings: statistics.total_bookings || 0,
      completed_bookings: statistics.completed_bookings || 0,
      cancelled_bookings: statistics.cancelled_bookings || 0,
      total_favorites: statistics.total_favorites || 0,
      total_reviews_written: statistics.total_reviews_written || 0,
      average_spending: statistics.average_spending || 0,
      member_since_days: statistics.member_since_days || 0,
    },

    // Preferences
    preferences: {
      preferred_category: preferences.preferred_category || '',
      preferred_salon_id: preferences.preferred_salon_id || null,
      notifications_enabled: preferences.notifications_enabled !== false,
      email_notifications: preferences.email_notifications !== false,
      sms_notifications: preferences.sms_notifications || false,
      language: preferences.language || 'fr',
      theme: preferences.theme || 'light',
      currency: preferences.currency || 'MAD',
    },

    // Recent review
    recent_review: {
      id: recentReview.id,
      salon_id: recentReview.salon_id,
      salon_name: recentReview.salon_name || '',
      rating: recentReview.rating || 0,
      comment: recentReview.comment || '',
      date: formatDate(recentReview.date),
    },

    // Membership
    membership: {
      level: membership.level || 'standard',
      has_loyalty_card: membership.has_loyalty_card || false,
      points_balance: membership.points_balance || 0,
      is_premium: membership.is_premium || false,
    },
  };

  console.log('[mapApiProfileToUI] Mapped profile:', JSON.stringify(profile, null, 2));
  return profile;
};

/**
 * Format date for display
 */
const formatDate = (dateString) => {
  if (!dateString) return '';
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return dateString;
  }
};

export default {
  getUserProfile,
  updateUserProfile,
  updateUserPreferences,
  uploadAvatar,
  deleteUserAccount,
  getUserStatistics,
};
