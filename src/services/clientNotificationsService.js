import api from './api';

// ═══════════════════════════════════════════════════════════════
// ── DEFAULT CONSTANTS ───────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const DEFAULT_AVATAR = 'https://images.unsplash.com/photo-1640952131659-49a06dd90ad2?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D';

// ═══════════════════════════════════════════════════════════════
// ── CLIENT NOTIFICATIONS SERVICE ────────────────────────────
// ═══════════════════════════════════════════════════════════════

/**
 * Get all client notifications with pagination and filters
 * @param {number} page - Page number (default: 1)
 * @param {number} perPage - Items per page (default: 20)
 * @param {string} type - Filter by notification type (optional)
 * @param {number} read - Filter by read status: 0 (unread), 1 (read) (optional)
 * @returns {Promise<Object>} Notifications data with unread_count and pagination
 */
export const getClientNotifications = async (page = 1, perPage = 20, type = null, read = null) => {
  try {
    const params = { page, per_page: perPage };
    if (type) params.type = type;
    if (read !== null) params.read = read;

    console.log('[clientNotificationsService] Fetching notifications:', params);
    const response = await api.get('/client/notifications', { params });

    if (!response.data.data || !response.data.data.notifications) {
      throw new Error('Invalid notifications response structure');
    }

    console.log('[clientNotificationsService] Notifications retrieved:', response.data.data.notifications.length);
    return mapApiNotificationsToUI(response.data.data);
  } catch (error) {
    console.error('[clientNotificationsService] Error fetching notifications:', error.message);
    throw error;
  }
};

/**
 * Get unread notifications count
 * @returns {Promise<number>} Count of unread notifications
 */
export const getUnreadNotificationsCount = async () => {
  try {
    console.log('[clientNotificationsService] Fetching unread count');
    const response = await api.get('/client/notifications', { params: { read: 0 } });
    const count = response.data.data?.unread_count || 0;
    console.log('[clientNotificationsService] Unread count:', count);
    return count;
  } catch (error) {
    console.error('[clientNotificationsService] Error fetching unread count:', error.message);
    return 0;
  }
};

/**
 * Mark a single notification as read
 * @param {number} notificationId - Notification ID
 * @returns {Promise<Object>} Updated notification
 */
export const markNotificationAsRead = async (notificationId) => {
  try {
    console.log('[clientNotificationsService] Marking notification as read:', notificationId);
    const response = await api.patch(`/client/notifications/${notificationId}/read`);

    if (!response.data.data) {
      throw new Error('Invalid read response');
    }

    console.log('[clientNotificationsService] Notification marked as read');
    return response.data.data;
  } catch (error) {
    console.error('[clientNotificationsService] Error marking as read:', error.message);
    throw error;
  }
};

/**
 * Mark all notifications as read
 * @returns {Promise<Object>} Operation result with marked_count
 */
export const markAllNotificationsAsRead = async () => {
  try {
    console.log('[clientNotificationsService] Marking all notifications as read');
    const response = await api.patch('/client/notifications/read-all');

    if (!response.data.data) {
      throw new Error('Invalid read-all response');
    }

    console.log('[clientNotificationsService] All notifications marked as read:', response.data.data.marked_count);
    return response.data.data;
  } catch (error) {
    console.error('[clientNotificationsService] Error marking all as read:', error.message);
    throw error;
  }
};

/**
 * Delete a single notification
 * @param {number} notificationId - Notification ID
 * @returns {Promise<void>}
 */
export const deleteNotification = async (notificationId) => {
  try {
    console.log('[clientNotificationsService] Deleting notification:', notificationId);
    await api.delete(`/client/notifications/${notificationId}`);
    console.log('[clientNotificationsService] Notification deleted');
  } catch (error) {
    console.error('[clientNotificationsService] Error deleting notification:', error.message);
    throw error;
  }
};

/**
 * Clear all old notifications (older than specified date)
 * @param {string} olderThan - ISO date string (optional)
 * @returns {Promise<Object>} Operation result with deleted_count
 */
export const clearAllNotifications = async (olderThan = null) => {
  try {
    const payload = {};
    if (olderThan) payload.older_than = olderThan;

    console.log('[clientNotificationsService] Clearing notifications');
    const response = await api.post('/client/notifications/clear-all', payload);

    if (!response.data.data) {
      throw new Error('Invalid clear-all response');
    }

    console.log('[clientNotificationsService] Notifications cleared:', response.data.data.deleted_count);
    return response.data.data;
  } catch (error) {
    console.error('[clientNotificationsService] Error clearing notifications:', error.message);
    throw error;
  }
};

/**
 * Get filtered notifications by type
 * @param {string} type - Notification type filter
 * @returns {Promise<Object>} Filtered notifications
 */
export const getNotificationsByType = async (type) => {
  try {
    console.log('[clientNotificationsService] Fetching notifications by type:', type);
    const response = await api.get('/client/notifications/filters', { 
      params: { type } 
    });

    if (!response.data.data || !response.data.data.notifications) {
      throw new Error('Invalid filtered notifications response');
    }

    console.log('[clientNotificationsService] Filtered notifications retrieved:', response.data.data.notifications.length);
    return mapApiNotificationsToUI(response.data.data);
  } catch (error) {
    console.error('[clientNotificationsService] Error fetching filtered notifications:', error.message);
    throw error;
  }
};

// ═══════════════════════════════════════════════════════════════
// ── DATA MAPPING FUNCTION ───────────────────────────────────
// ═══════════════════════════════════════════════════════════════

/**
 * Map API notifications response to UI format
 * @param {Object} apiData - Raw API response
 * @returns {Object} Formatted notifications data
 */
const mapApiNotificationsToUI = (apiData) => {
  if (!apiData || !apiData.notifications) {
    console.error('[mapApiNotificationsToUI] apiData is null or missing notifications');
    throw new Error('Invalid notifications data structure');
  }

  console.log('[mapApiNotificationsToUI] Processing notifications:', apiData.notifications.length);

  // Map each notification to UI format
  const mappedNotifications = apiData.notifications.map((notification) => {
    try {
      // Calculate relative time display
      const timeDisplay = calculateRelativeTime(notification.created_at);

      return {
        id: notification.id,
        type: notification.type || 'booking_confirmed',
        title: notification.title || '',
        message: notification.message || '',
        time: timeDisplay,
        read: Boolean(notification.read_at), // If read_at has a value, it's read
        read_at: notification.read_at,
        created_at: notification.created_at,

        // Metadata for navigation and details
        booking_id: notification.booking_id,
        salon_id: notification.salon_id,
        action_url: notification.action_url,
        
        // Extended metadata
        salon_name: notification.metadata?.salon_name || '',
        service_name: notification.metadata?.service_name || '',
        barber_name: notification.metadata?.barber_name || '',
        booking_time: notification.metadata?.booking_time,
        old_time: notification.metadata?.old_time,
        new_time: notification.metadata?.new_time,
        cancellation_reason: notification.metadata?.cancellation_reason,
        refund_status: notification.metadata?.refund_status,
        booking_number: notification.metadata?.booking_number,
        service_duration: notification.metadata?.service_duration,
      };
    } catch (err) {
      console.error('[mapApiNotificationsToUI] Error mapping notification:', err.message);
      return null;
    }
  }).filter(n => n !== null); // Remove any failed mappings

  // Calculate unread count
  const unreadCount = mappedNotifications.filter(n => !n.read).length;

  console.log('[mapApiNotificationsToUI] Mapping complete. Unread:', unreadCount, 'Total:', mappedNotifications.length);

  return {
    notifications: mappedNotifications,
    unread_count: unreadCount ?? apiData.unread_count ?? 0,
    total_count: apiData.total_count ?? mappedNotifications.length,
    pagination: apiData.pagination || {
      current_page: 1,
      per_page: 20,
      total: mappedNotifications.length,
      last_page: 1,
    },
  };
};

/**
 * Calculate relative time display (e.g., "il y a 2h", "hier", "3 jours")
 * @param {string} dateString - ISO date string
 * @returns {string} Relative time display
 */
const calculateRelativeTime = (dateString) => {
  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'À l\'instant';
    if (diffMins < 60) return `il y a ${diffMins}m`;
    if (diffHours < 24) return `il y a ${diffHours}h`;
    if (diffDays === 1) return 'hier';
    if (diffDays < 7) return `${diffDays} jours`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} semaines`;
    return `${Math.floor(diffDays / 30)} mois`;
  } catch (error) {
    console.error('[calculateRelativeTime] Error:', error.message);
    return 'Récemment';
  }
};

// ═══════════════════════════════════════════════════════════════
// ── EXPORT DEFAULT ──────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
export default {
  getClientNotifications,
  getUnreadNotificationsCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  clearAllNotifications,
  getNotificationsByType,
};
