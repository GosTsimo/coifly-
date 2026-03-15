import api from './api';

// ═══════════════════════════════════════════════════════════════
// ── SALON NOTIFICATIONS SERVICE ────────────────────────────────
// ═══════════════════════════════════════════════════════════════

/**
 * Get notifications for salon owner
 * @param {number} salonId - Salon ID
 * @param {number} limit - Number of notifications (default: 20)
 * @param {number} offset - Pagination offset (default: 0)
 * @returns {Promise<{notifications: Array, pagination: Object}>}
 */
export const getSalonNotifications = async (salonId, limit = 20, offset = 0) => {
  try {
    console.log('\n✨ [SalonNotificationsService] GET notifications');
    console.log(`   Salon: ${salonId}, Limit: ${limit}, Offset: ${offset}`);

    const response = await api.get(`/salons/${salonId}/notifications`, {
      params: { limit, offset },
    });

    console.log('   Status:', response.status);

    // Extract data - handle both nested and flat response
    const data = response.data?.data || response.data;
    const notifications = data.notifications || data;

    console.log(`✅ [SalonNotificationsService] Notifications loaded`);
    console.log(`   📊 Total: ${notifications?.length || 0}, Page size: ${limit}`);

    return {
      notifications: Array.isArray(notifications) ? notifications : [],
      pagination: data.pagination || { offset, limit, total: 0 },
    };
  } catch (error) {
    console.error('❌ [SalonNotificationsService] Error loading notifications');
    console.error('   Message:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Data:', error.response.data);
    }
    throw error;
  }
};

/**
 * Get unread notification count
 * @param {number} salonId - Salon ID
 * @returns {Promise<{unreadCount: number}>}
 */
export const getUnreadCount = async (salonId) => {
  try {
    console.log('\n✨ [SalonNotificationsService] GET unread count');
    console.log(`   Salon: ${salonId}`);

    const response = await api.get(`/salons/${salonId}/notifications/unread-count`);

    const data = response.data?.data || response.data;
    const unreadCount = data.unreadCount || data.count || 0;

    console.log(`✅ [SalonNotificationsService] Unread count: ${unreadCount}`);
    return { unreadCount };
  } catch (error) {
    console.error('❌ [SalonNotificationsService] Error getting unread count');
    console.error('   Message:', error.message);
    return { unreadCount: 0 };
  }
};

/**
 * Mark notification as read
 * @param {number} salonId - Salon ID
 * @param {number} notificationId - Notification ID
 * @returns {Promise<Object>}
 */
export const markAsRead = async (salonId, notificationId) => {
  try {
    console.log('\n✨ [SalonNotificationsService] MARK as read');
    console.log(`   Salon: ${salonId}, Notification: ${notificationId}`);

    // Backend route unifiée notifications (même route que clientNotificationsService).
    const response = await api.patch(`/client/notifications/${notificationId}/read`);

    const data = response.data?.data || response.data;

    console.log('✅ [SalonNotificationsService] Marked as read');
    return data;
  } catch (error) {
    console.error('❌ [SalonNotificationsService] Error marking as read');
    console.error('   Message:', error.message);
    throw error;
  }
};

/**
 * Mark all notifications as read
 * @param {number} salonId - Salon ID
 * @returns {Promise<Object>}
 */
export const markAllAsRead = async (salonId) => {
  try {
    console.log('\n✨ [SalonNotificationsService] MARK all as read');
    console.log(`   Salon: ${salonId}`);

    // Backend route unifiée notifications (même route que clientNotificationsService).
    const response = await api.patch('/client/notifications/read-all');

    const data = response.data?.data || response.data;

    console.log('✅ [SalonNotificationsService] All marked as read');
    return data;
  } catch (error) {
    console.error('❌ [SalonNotificationsService] Error marking all as read');
    console.error('   Message:', error.message);
    throw error;
  }
};

/**
 * Delete notification
 * @param {number} salonId - Salon ID
 * @param {number} notificationId - Notification ID
 * @returns {Promise<Object>}
 */
export const deleteNotification = async (salonId, notificationId) => {
  try {
    console.log('\n✨ [SalonNotificationsService] DELETE notification');
    console.log(`   Salon: ${salonId}, Notification: ${notificationId}`);

    const response = await api.delete(
      `/salons/${salonId}/notifications/${notificationId}`
    );

    const data = response.data?.data || response.data;

    console.log('✅ [SalonNotificationsService] Notification deleted');
    return data;
  } catch (error) {
    console.error('❌ [SalonNotificationsService] Error deleting notification');
    console.error('   Message:', error.message);
    throw error;
  }
};

/**
 * Delete all notifications
 * @param {number} salonId - Salon ID
 * @returns {Promise<Object>}
 */
export const deleteAllNotifications = async (salonId) => {
  try {
    console.log('\n✨ [SalonNotificationsService] DELETE all notifications');
    console.log(`   Salon: ${salonId}`);

    const response = await api.delete(`/salons/${salonId}/notifications`);

    const data = response.data?.data || response.data;

    console.log('✅ [SalonNotificationsService] All notifications deleted');
    return data;
  } catch (error) {
    console.error('❌ [SalonNotificationsService] Error deleting all notifications');
    console.error('   Message:', error.message);
    throw error;
  }
};

/**
 * Get notifications by type
 * @param {number} salonId - Salon ID
 * @param {string} type - Notification type (e.g., 'booking', 'review', 'cancelled')
 * @param {number} limit - Number of notifications
 * @returns {Promise<Array>}
 */
export const getNotificationsByType = async (salonId, type, limit = 10) => {
  try {
    console.log('\n✨ [SalonNotificationsService] GET notifications by type');
    console.log(`   Salon: ${salonId}, Type: ${type}`);

    const response = await api.get(
      `/salons/${salonId}/notifications/type/${type}`,
      { params: { limit } }
    );

    const data = response.data?.data || response.data;
    const notifications = data.notifications || data;

    console.log(`✅ [SalonNotificationsService] Loaded ${notifications?.length || 0} ${type} notifications`);
    return Array.isArray(notifications) ? notifications : [];
  } catch (error) {
    console.error('❌ [SalonNotificationsService] Error getting notifications by type');
    console.error('   Message:', error.message);
    return [];
  }
};

// ─── HELPER FUNCTIONS ──────────────────────────────────────────

/**
 * Get notification icon based on type
 * @param {string} type - Notification type
 * @returns {string} Icon name
 */
export const getNotificationIcon = (type) => {
  const iconMap = {
    new_booking: 'calendar',
    cancelled: 'x-circle',
    reminder: 'clock',
    review: 'star',
    message: 'message-circle',
    payment: 'credit-card',
    promotion: 'tag',
    system: 'bell',
  };
  return iconMap[type] || 'bell';
};

/**
 * Get notification color based on type
 * @param {string} type - Notification type
 * @returns {string} Color code
 */
export const getNotificationColor = (type) => {
  const colorMap = {
    new_booking: '#3498DB',
    cancelled: '#E74C3C',
    reminder: '#F39C12',
    review: '#F4C150',
    message: '#2ECC71',
    payment: '#9B59B6',
    promotion: '#E06E6E',
    system: '#8E8E9A',
  };
  return colorMap[type] || '#8E8E9A';
};

/**
 * Get notification background color based on type
 * @param {string} type - Notification type
 * @returns {string} Color code
 */
export const getNotificationBgColor = (type) => {
  const colorMap = {
    new_booking: '#EBF5FB',
    cancelled: '#FDEDEC',
    reminder: '#FEF5E7',
    review: '#FEF9E7',
    message: '#E8F8F0',
    payment: '#F4ECF7',
    promotion: '#FFF0F0',
    system: '#F3F3F7',
  };
  return colorMap[type] || '#F3F3F7';
};

/**
 * Get unread notifications count from list
 * @param {Array} notifications - Array of notifications
 * @returns {number} Unread count
 */
export const getUnreadNotificationsCount = (notifications) => {
  if (!Array.isArray(notifications)) return 0;
  return notifications.filter((n) => !n.read).length;
};

/**
 * Group notifications by type
 * @param {Array} notifications - Array of notifications
 * @returns {Object} Grouped notifications
 */
export const groupNotificationsByType = (notifications) => {
  const grouped = {};

  if (!Array.isArray(notifications)) return grouped;

  notifications.forEach((notification) => {
    const type = notification.type || 'system';
    if (!grouped[type]) {
      grouped[type] = [];
    }
    grouped[type].push(notification);
  });

  return grouped;
};

/**
 * Sort notifications by read status and time
 * @param {Array} notifications - Array of notifications
 * @returns {Array} Sorted notifications (unread first, then by time)
 */
export const sortNotifications = (notifications) => {
  if (!Array.isArray(notifications)) return [];

  return [...notifications].sort((a, b) => {
    // Unread first
    if (a.read !== b.read) {
      return a.read ? 1 : -1;
    }
    // Then by time (newest first)
    return (b.timestamp || 0) - (a.timestamp || 0);
  });
};
