import { useState, useCallback, useEffect } from 'react';
import * as salonNotificationsService from '../services/salonNotificationsService';

// ═══════════════════════════════════════════════════════════════
// ── SALON NOTIFICATIONS HOOK ──────────────────────────────────
// ═══════════════════════════════════════════════════════════════

export const useSalonNotifications = (salonId) => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [activeFilter, setActiveFilter] = useState('all');

  // Évite le skeleton infini si l'écran est ouvert sans salonId.
  useEffect(() => {
    if (!salonId) {
      setLoading(false);
      setRefreshing(false);
      setNotifications([]);
      setUnreadCount(0);
      setError('Salon ID manquant');
    }
  }, [salonId]);

  // ── Load notifications ──────────────────────────────────────
  const loadNotifications = useCallback(async (limit = 20, offset = 0) => {
    if (!salonId) {
      setLoading(false);
      return;
    }

    try {
      console.log('\n✨ [useSalonNotifications] LOAD notifications');
      setLoading(true);
      setError(null);

      const result = await salonNotificationsService.getSalonNotifications(
        salonId,
        limit,
        offset
      );

      const notificationsData = Array.isArray(result?.notifications)
        ? result.notifications
        : [];
      setNotifications(notificationsData);
      console.log(`✅ [useSalonNotifications] Loaded ${notificationsData.length} notifications`);
    } catch (err) {
      console.error('❌ [useSalonNotifications] Error loading notifications:', err.message);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [salonId]);

  // ── Refresh notifications and unread count ──────────────────
  const refreshNotifications = useCallback(async () => {
    if (!salonId) {
      setRefreshing(false);
      return;
    }

    try {
      console.log('\n✨ [useSalonNotifications] REFRESH notifications');
      setRefreshing(true);
      setError(null);

      const [notificationsResult, unreadResult] = await Promise.all([
        salonNotificationsService.getSalonNotifications(salonId, 20, 0),
        salonNotificationsService.getUnreadCount(salonId),
      ]);

      const notificationsData = Array.isArray(notificationsResult?.notifications)
        ? notificationsResult.notifications
        : [];
      const unreadData = unreadResult?.unreadCount || 0;

      setNotifications(notificationsData);
      setUnreadCount(unreadData);
      console.log(`✅ [useSalonNotifications] Refreshed ${notificationsData.length} notifications`);
    } catch (err) {
      console.error('❌ [useSalonNotifications] Error refreshing notifications:', err.message);
      setError(err.message);
    } finally {
      setRefreshing(false);
    }
  }, [salonId]);

  // ── Load unread count ───────────────────────────────────────
  const loadUnreadCount = useCallback(async () => {
    if (!salonId) {
      setUnreadCount(0);
      return;
    }

    try {
      console.log('\n✨ [useSalonNotifications] LOAD unread count');

      const result = await salonNotificationsService.getUnreadCount(salonId);
      const count = result?.unreadCount || 0;

      setUnreadCount(count);
      console.log(`✅ [useSalonNotifications] Unread count: ${count}`);
    } catch (err) {
      console.error('❌ [useSalonNotifications] Error loading unread count:', err.message);
      setError(err.message);
    }
  }, [salonId]);

  // ── Mark notification as read ───────────────────────────────
  const markAsRead = useCallback(
    async (notificationId) => {
      if (!salonId) return;

      try {
        console.log('\n✨ [useSalonNotifications] MARK as read');
        console.log(`   Notification: ${notificationId}`);

        await salonNotificationsService.markAsRead(salonId, notificationId);

        // Update local state
        setNotifications((prev) =>
          prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
        );

        // Decrement unread count
        setUnreadCount((prev) => Math.max(0, prev - 1));
        console.log(`✅ [useSalonNotifications] Marked as read`);
      } catch (err) {
        console.error('❌ [useSalonNotifications] Error marking as read:', err.message);
        setError(err.message);
      }
    },
    [salonId]
  );

  // ── Mark all notifications as read ──────────────────────────
  const markAllAsRead = useCallback(async () => {
    if (!salonId) return;

    try {
      console.log('\n✨ [useSalonNotifications] MARK all as read');

      await salonNotificationsService.markAllAsRead(salonId);

      // Update local state
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
      console.log(`✅ [useSalonNotifications] All marked as read`);
    } catch (err) {
      console.error('❌ [useSalonNotifications] Error marking all as read:', err.message);
      setError(err.message);
    }
  }, [salonId]);

  // ── Delete notification ─────────────────────────────────────
  const deleteNotification = useCallback(
    async (notificationId) => {
      if (!salonId) return;

      try {
        console.log('\n✨ [useSalonNotifications] DELETE notification');
        console.log(`   Notification: ${notificationId}`);

        await salonNotificationsService.deleteNotification(salonId, notificationId);

        // Update local state
        setNotifications((prev) => prev.filter((n) => n.id !== notificationId));

        // Adjust unread count if deleted was unread
        setNotifications((prev) => {
          const deleted = notifications.find((n) => n.id === notificationId);
          if (deleted && !deleted.read) {
            setUnreadCount((c) => Math.max(0, c - 1));
          }
          return prev.filter((n) => n.id !== notificationId);
        });

        console.log(`✅ [useSalonNotifications] Notification deleted`);
      } catch (err) {
        console.error('❌ [useSalonNotifications] Error deleting notification:', err.message);
        setError(err.message);
      }
    },
    [salonId, notifications]
  );

  // ── Delete all notifications ────────────────────────────────
  const deleteAllNotifications = useCallback(async () => {
    if (!salonId) return;

    try {
      console.log('\n✨ [useSalonNotifications] DELETE all notifications');

      await salonNotificationsService.deleteAllNotifications(salonId);

      // Update local state
      setNotifications([]);
      setUnreadCount(0);
      console.log(`✅ [useSalonNotifications] All notifications deleted`);
    } catch (err) {
      console.error('❌ [useSalonNotifications] Error deleting all notifications:', err.message);
      setError(err.message);
    }
  }, [salonId]);

  // ── Get filtered notifications ──────────────────────────────
  const getFilteredNotifications = useCallback(() => {
    const notificationsArray = Array.isArray(notifications) ? notifications : [];

    if (activeFilter === 'all') {
      return notificationsArray;
    }

    if (activeFilter === 'unread') {
      return notificationsArray.filter((n) => !n.read);
    }

    // Filter by type
    return notificationsArray.filter((n) => n.type === activeFilter);
  }, [notifications, activeFilter]);

  // ── Auto-load on mount ──────────────────────────────────────
  useEffect(() => {
    if (salonId) {
      console.log('\n🎬 [useSalonNotifications] MOUNT - Loading initial data');
      Promise.all([loadNotifications(), loadUnreadCount()]);
    }
  }, [salonId]);

  // ═══════════════════════════════════════════════════════════════
  // ── RETURN ────────────────────────────────────────────────────
  // ═══════════════════════════════════════════════════════════════

  // Ensure data is always safe
  const safeNotifications = Array.isArray(notifications) ? notifications : [];
  const filteredNotifications = getFilteredNotifications();
  const safeFiltered = Array.isArray(filteredNotifications) ? filteredNotifications : [];

  return {
    // State
    notifications: safeNotifications,
    filteredNotifications: safeFiltered,
    unreadCount: Math.max(0, unreadCount),
    activeFilter,
    loading,
    refreshing,
    error,

    // Methods - Data Loading
    loadNotifications,
    refreshNotifications,
    loadUnreadCount,

    // Methods - Mark as read
    markAsRead,
    markAllAsRead,

    // Methods - Delete
    deleteNotification,
    deleteAllNotifications,

    // Methods - Filter
    setActiveFilter,

    // Utils
    getNotificationIcon: salonNotificationsService.getNotificationIcon,
    getNotificationColor: salonNotificationsService.getNotificationColor,
    getNotificationBgColor: salonNotificationsService.getNotificationBgColor,
    getUnreadNotificationsCount: salonNotificationsService.getUnreadNotificationsCount,
    groupNotificationsByType: salonNotificationsService.groupNotificationsByType,
    sortNotifications: salonNotificationsService.sortNotifications,
  };
};
