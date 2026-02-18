import { useState, useCallback, useEffect, useMemo } from 'react';
import * as salonClientsService from '../services/salonClientsService';

// ═══════════════════════════════════════════════════════════════
// ── SALON CLIENTS HOOK ──────────────────────────────────────
// ═══════════════════════════════════════════════════════════════

export const useSalonClients = (salonId) => {
  const [clients, setClients] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('name'); // 'name' | 'recent' | 'bookings'
  const [stats, setStats] = useState({
    totalClients: 0,
    activeClients: 0,
    inactiveClients: 0,
    avgBookingsPerClient: 0,
    topClients: [],
    newClientsThisMonth: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // ── Load initial clients ────────────────────────────────────
  const loadClients = useCallback(async (limit = 50, offset = 0) => {
    try {
      console.log('\n✨ [useSalonClients] LOAD clients');
      setLoading(true);
      setError(null);

      const result = await salonClientsService.getSalonClients(
        salonId,
        limit,
        offset,
        sortBy
      );

      setClients(result.clients);
      console.log(`✅ [useSalonClients] Loaded ${result.clients.length} clients`);
    } catch (err) {
      console.error('❌ [useSalonClients] Error loading clients:', err.message);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [salonId, sortBy]);

  // ── Refresh clients ─────────────────────────────────────────
  const refreshClients = useCallback(async () => {
    try {
      console.log('\n✨ [useSalonClients] REFRESH clients');
      setRefreshing(true);
      setError(null);

      const result = await salonClientsService.getSalonClients(
        salonId,
        50,
        0,
        sortBy
      );

      setClients(result.clients);
      console.log(`✅ [useSalonClients] Refreshed ${result.clients.length} clients`);
    } catch (err) {
      console.error('❌ [useSalonClients] Error refreshing clients:', err.message);
      setError(err.message);
    } finally {
      setRefreshing(false);
    }
  }, [salonId, sortBy]);

  // ── Search clients ──────────────────────────────────────────
  const searchClients = useCallback(async (query) => {
    try {
      console.log('\n✨ [useSalonClients] SEARCH clients');
      console.log(`   Query: "${query}"`);

      setSearchQuery(query);

      if (!query || query.trim().length === 0) {
        // Reset to all clients
        await loadClients();
        return;
      }

      setLoading(true);
      setError(null);

      const result = await salonClientsService.searchSalonClients(salonId, query);
      setClients(result.clients);
      console.log(`✅ [useSalonClients] Found ${result.clients.length} clients`);
    } catch (err) {
      console.error('❌ [useSalonClients] Error searching clients:', err.message);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [salonId, loadClients]);

  // ── Set sort option ─────────────────────────────────────────
  const handleSetSort = useCallback(async (sortOption) => {
    console.log('\n✨ [useSalonClients] SET sort');
    console.log(`   Sort: ${sortOption}`);

    setSortBy(sortOption);

    try {
      setLoading(true);
      setError(null);

      const result = await salonClientsService.getSalonClients(
        salonId,
        50,
        0,
        sortOption
      );

      setClients(result.clients);
      console.log(`✅ [useSalonClients] Sorted by ${sortOption}`);
    } catch (err) {
      console.error('❌ [useSalonClients] Error sorting clients:', err.message);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [salonId]);

  // ── Get client detail ───────────────────────────────────────
  const getClientDetail = useCallback(async (clientId) => {
    try {
      console.log('\n✨ [useSalonClients] GET client detail');
      console.log(`   Client ID: ${clientId}`);

      const result = await salonClientsService.getClientDetail(salonId, clientId);
      console.log(`✅ [useSalonClients] Client detail loaded`);
      return result.client;
    } catch (err) {
      console.error('❌ [useSalonClients] Error loading client detail:', err.message);
      throw err;
    }
  }, [salonId]);

  // ── Get client bookings history ─────────────────────────────
  const getClientBookingsHistory = useCallback(async (clientId, limit = 20) => {
    try {
      console.log('\n✨ [useSalonClients] GET client bookings history');
      console.log(`   Client ID: ${clientId}, Limit: ${limit}`);

      const result = await salonClientsService.getClientBookingsHistory(
        salonId,
        clientId,
        limit
      );

      console.log(`✅ [useSalonClients] Bookings history loaded (${result.bookings.length})`);
      return result.bookings;
    } catch (err) {
      console.error('❌ [useSalonClients] Error loading bookings history:', err.message);
      throw err;
    }
  }, [salonId]);

  // ── Load stats ──────────────────────────────────────────────
  const loadStats = useCallback(async () => {
    try {
      console.log('\n✨ [useSalonClients] LOAD stats');

      const result = await salonClientsService.getSalonClientsStats(salonId);
      setStats(result);
      console.log(`✅ [useSalonClients] Stats loaded`);
    } catch (err) {
      console.error('❌ [useSalonClients] Error loading stats:', err.message);
      setError(err.message);
    }
  }, [salonId]);

  // ── Filtered clients (search + sort) ────────────────────────
  const filteredClients = useMemo(() => {
    console.log('\n📊 [useSalonClients] COMPUTE filtered clients');
    console.log(`   Total: ${clients.length}, Search: "${searchQuery}", Sort: ${sortBy}`);

    let result = [...clients];

    // Filter by search
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (c) =>
          (c.name && c.name.toLowerCase().includes(q)) ||
          (c.phone && c.phone.includes(q))
      );
    }

    // Sort (re-sort if needed)
    switch (sortBy) {
      case 'name':
        result.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
        break;
      case 'recent':
        // Assume API returns in order (most recent first)
        break;
      case 'bookings':
        result.sort((a, b) => (b.bookingsCount || 0) - (a.bookingsCount || 0));
        break;
    }

    console.log(`   Filtered: ${result.length}`);
    return result;
  }, [clients, searchQuery, sortBy]);

  // ── Auto-load clients on mount ──────────────────────────────
  useEffect(() => {
    if (salonId) {
      console.log('\n🎬 [useSalonClients] MOUNT - Loading initial data');
      loadClients();
      loadStats();
    }
  }, [salonId]);

  // ═══════════════════════════════════════════════════════════════
  // ── RETURN ────────────────────────────────────────────────────
  // ═══════════════════════════════════════════════════════════════

  return {
    // State
    clients,
    filteredClients,
    searchQuery,
    sortBy,
    stats,
    loading,
    refreshing,
    error,

    // Methods
    loadClients,
    refreshClients,
    searchClients,
    setSortBy: handleSetSort,
    getClientDetail,
    getClientBookingsHistory,
    loadStats,
    setSearchQuery,
  };
};
