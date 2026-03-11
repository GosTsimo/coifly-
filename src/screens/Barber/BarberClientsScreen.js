import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Dimensions,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Animatable from 'react-native-animatable';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ═══════════════════════════════════════════════════════════════
// ── PALETTE ─────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const COLORS = {
  primary: '#D4A84B',
  primaryLight: '#F0C96A',
  primaryDark: '#B8893D',
  background: '#0B0B0F',
  surface: '#1E1E1E',
  surfaceLight: '#2A2A2A',
  surfaceElevated: '#383838',
  card: '#1E1E1E',
  white: '#FFFFFF',
  cream: '#F5ECD7',
  text: '#ffffff',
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
  divider: '#2A2A2A',
  transparent: 'rgba(0, 0, 0, 0)',
  overlay: 'rgba(0, 0, 0, 0.75)',
  shadow: 'rgba(0, 0, 0, 0.25)',
};

// ═══════════════════════════════════════════════════════════════
// ── MOCK DATA ───────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const MOCK_CLIENTS = [
  {
    id: 'c1',
    name: 'Yassine Ouali',
    phone: '0661234567',
    lastVisit: '08 Mars 2026',
    totalVisits: 12,
    totalSpent: 1440,
    lastService: 'Dégradé',
    status: 'regular',
  },
  {
    id: 'c2',
    name: 'Karim Benali',
    phone: '0672345678',
    lastVisit: '05 Mars 2026',
    totalVisits: 7,
    totalSpent: 640,
    lastService: 'Barbe',
    status: 'regular',
  },
  {
    id: 'c3',
    name: 'Hamza Tahiri',
    phone: '0683456789',
    lastVisit: '01 Mars 2026',
    totalVisits: 3,
    totalSpent: 280,
    lastService: 'Coupe classique',
    status: 'new',
  },
  {
    id: 'c4',
    name: 'Mehdi Rachidi',
    phone: '0694567890',
    lastVisit: '25 Fév 2026',
    totalVisits: 21,
    totalSpent: 2730,
    lastService: 'Fade + Barbe',
    status: 'vip',
  },
  {
    id: 'c5',
    name: 'Omar Kettani',
    phone: '0615678901',
    lastVisit: '20 Fév 2026',
    totalVisits: 5,
    totalSpent: 550,
    lastService: 'Coloration',
    status: 'regular',
  },
  {
    id: 'c6',
    name: 'Amine Berrada',
    phone: '0626789012',
    lastVisit: '15 Fév 2026',
    totalVisits: 1,
    totalSpent: 120,
    lastService: 'Coupe',
    status: 'new',
  },
  {
    id: 'c7',
    name: 'Soufiane Alami',
    phone: '0637890123',
    lastVisit: '10 Fév 2026',
    totalVisits: 18,
    totalSpent: 2100,
    lastService: 'Dégradé',
    status: 'vip',
  },
  {
    id: 'c8',
    name: 'Tariq Sebti',
    phone: '0648901234',
    lastVisit: '05 Fév 2026',
    totalVisits: 4,
    totalSpent: 360,
    lastService: 'Barbe',
    status: 'regular',
  },
  {
    id: 'c9',
    name: 'Walid Mansouri',
    phone: '—',
    lastVisit: '11 Mars 2026',
    totalVisits: 1,
    totalSpent: 100,
    lastService: 'Coupe',
    status: 'walk_in',
  },
  {
    id: 'c10',
    name: 'Client Sans RDV',
    phone: '—',
    lastVisit: '10 Mars 2026',
    totalVisits: 2,
    totalSpent: 200,
    lastService: 'Barbe',
    status: 'walk_in',
  },
];

// ═══════════════════════════════════════════════════════════════
// ── HELPERS ─────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const getStatusConfig = (status) => {
  switch (status) {
    case 'vip':
      return { label: 'VIP', color: COLORS.primary, bgColor: COLORS.warningLight, icon: 'star' };
    case 'new':
      return { label: 'Nouveau', color: COLORS.success, bgColor: COLORS.successLight, icon: 'user-plus' };
    case 'walk_in':
      return { label: 'Walk-in', color: COLORS.error, bgColor: COLORS.errorLight, icon: 'zap' };
    default:
      return { label: 'Régulier', color: COLORS.info, bgColor: COLORS.infoLight, icon: 'repeat' };
  }
};

const getInitials = (name) => {
  const parts = name.trim().split(' ');
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase();
};

// ═══════════════════════════════════════════════════════════════
// ── STAT CARD ───────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const StatCard = ({ icon, value, label, color, bgColor, delay }) => (
  <Animatable.View animation="fadeInUp" delay={delay} duration={400} useNativeDriver style={styles.statCard}>
    <View style={[styles.statIconWrap, { backgroundColor: bgColor }]}>
      <Feather name={icon} size={18} color={color} />
    </View>
    <Text style={[styles.statValue, { color }]}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </Animatable.View>
);

// ═══════════════════════════════════════════════════════════════
// ── CLIENT CARD ─────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const ClientCard = ({ client, delay, onPress }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const statusConfig = getStatusConfig(client.status);

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.97, duration: 80, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, friction: 4, useNativeDriver: true }),
    ]).start();
    onPress?.(client);
  };

  return (
    <Animatable.View animation="fadeInUp" delay={delay} duration={350} useNativeDriver>
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <TouchableOpacity style={styles.clientCard} onPress={handlePress} activeOpacity={0.85}>
          {/* Avatar */}
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{getInitials(client.name)}</Text>
          </View>

          {/* Info */}
          <View style={styles.clientInfo}>
            <View style={styles.clientNameRow}>
              <Text style={styles.clientName} numberOfLines={1}>{client.name}</Text>
              <View style={[styles.statusBadge, { backgroundColor: statusConfig.bgColor }]}>
                <Feather name={statusConfig.icon} size={10} color={statusConfig.color} />
                <Text style={[styles.statusText, { color: statusConfig.color }]}>{statusConfig.label}</Text>
              </View>
            </View>

            <Text style={styles.clientPhone}>{client.phone}</Text>

            <View style={styles.clientMeta}>
              <View style={styles.metaItem}>
                <Feather name="scissors" size={11} color={COLORS.textMuted} />
                <Text style={styles.metaText}>{client.lastService}</Text>
              </View>
              <View style={styles.metaDot} />
              <View style={styles.metaItem}>
                <Feather name="calendar" size={11} color={COLORS.textMuted} />
                <Text style={styles.metaText}>{client.lastVisit}</Text>
              </View>
            </View>
          </View>

          {/* Stats right */}
          <View style={styles.clientStats}>
            <Text style={styles.clientVisits}>{client.totalVisits}</Text>
            <Text style={styles.clientVisitsLabel}>visites</Text>
            <Text style={styles.clientSpent}>{client.totalSpent} MAD</Text>
          </View>

          <Feather name="chevron-right" size={16} color={COLORS.borderLight} style={{ marginLeft: 4 }} />
        </TouchableOpacity>
      </Animated.View>
    </Animatable.View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── FILTER CHIP ─────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const FILTERS = [
  { key: 'all', label: 'Tous' },
  { key: 'vip', label: 'VIP' },
  { key: 'regular', label: 'Réguliers' },
  { key: 'new', label: 'Nouveaux' },
  { key: 'walk_in', label: 'Walk-in' },
];

const FilterChip = ({ filter, isActive, onPress }) => (
  <TouchableOpacity
    style={[styles.filterChip, isActive && styles.filterChipActive]}
    onPress={() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onPress(filter.key);
    }}
    activeOpacity={0.7}
  >
    <Text style={[styles.filterChipText, isActive && styles.filterChipTextActive]}>
      {filter.label}
    </Text>
  </TouchableOpacity>
);

// ═══════════════════════════════════════════════════════════════
// ── MAIN SCREEN ─────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
export default function BarberClientsScreen({ navigation }) {
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');

  const totalClients = MOCK_CLIENTS.length;
  const vipClients = MOCK_CLIENTS.filter((c) => c.status === 'vip').length;
  const newClients = MOCK_CLIENTS.filter((c) => c.status === 'new').length;
  const walkInClients = MOCK_CLIENTS.filter((c) => c.status === 'walk_in').length;

  const filtered = MOCK_CLIENTS.filter((c) => {
    const matchSearch =
      search.trim() === '' ||
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.includes(search);
    const matchFilter = activeFilter === 'all' || c.status === activeFilter;
    return matchSearch && matchFilter;
  });

  const handleClientPress = useCallback((client) => {
    // Navigation vers le détail client (à implémenter)
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />

      {/* ── HEADER ────────────────────────────────────── */}
      <Animatable.View animation="fadeInDown" duration={400} useNativeDriver>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()} activeOpacity={0.7}>
            <Feather name="arrow-left" size={22} color={COLORS.text} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Mes clients</Text>
            <Text style={styles.headerSubtitle}>{totalClients} clients au total</Text>
          </View>
          <View style={{ width: 40 }} />
        </View>
      </Animatable.View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.body}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── STATS ─────────────────────────────────────── */}
        <View style={styles.statsRow}>
          <StatCard icon="users" value={totalClients} label="Total" color={COLORS.primary} bgColor={COLORS.warningLight} delay={100} />
          <StatCard icon="star" value={vipClients} label="VIP" color={COLORS.primary} bgColor={COLORS.warningLight} delay={160} />
          <StatCard icon="user-plus" value={newClients} label="Nouveaux" color={COLORS.primary} bgColor={COLORS.warningLight} delay={220} />
          <StatCard icon="zap" value={walkInClients} label="Walk-in" color={COLORS.primary} bgColor={COLORS.warningLight} delay={280} />
        </View>

        {/* ── SEARCH ────────────────────────────────────── */}
        <Animatable.View animation="fadeInUp" delay={320} duration={400} useNativeDriver>
          <View style={styles.searchBar}>
            <Feather name="search" size={18} color={COLORS.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Nom, téléphone..."
              placeholderTextColor={COLORS.textDisabled}
              value={search}
              onChangeText={setSearch}
              returnKeyType="search"
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch('')} activeOpacity={0.7}>
                <Feather name="x" size={16} color={COLORS.textMuted} />
              </TouchableOpacity>
            )}
          </View>
        </Animatable.View>

        {/* ── FILTERS ───────────────────────────────────── */}
        <Animatable.View animation="fadeInUp" delay={380} duration={400} useNativeDriver>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filtersRow}
          >
            {FILTERS.map((f) => (
              <FilterChip
                key={f.key}
                filter={f}
                isActive={activeFilter === f.key}
                onPress={setActiveFilter}
              />
            ))}
          </ScrollView>
        </Animatable.View>

        {/* ── LIST ──────────────────────────────────────── */}
        <View style={styles.listHeader}>
          <Text style={styles.listCount}>{filtered.length} résultat{filtered.length > 1 ? 's' : ''}</Text>
          <TouchableOpacity style={styles.sortBtn} activeOpacity={0.7}>
            <Feather name="sliders" size={14} color={COLORS.textMuted} />
            <Text style={styles.sortBtnText}>Trier</Text>
          </TouchableOpacity>
        </View>

        {filtered.length === 0 ? (
          <Animatable.View animation="fadeIn" duration={400} useNativeDriver style={styles.emptyState}>
            <View style={styles.emptyIconWrap}>
              <Feather name="users" size={40} color={COLORS.borderLight} />
            </View>
            <Text style={styles.emptyTitle}>Aucun client trouvé</Text>
            <Text style={styles.emptySubtitle}>Essayez un autre terme de recherche.</Text>
          </Animatable.View>
        ) : (
          <View style={styles.clientList}>
            {filtered.map((client, index) => (
              <ClientCard
                key={client.id}
                client={client}
                delay={400 + index * 60}
                onPress={handleClientPress}
              />
            ))}
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

// ═══════════════════════════════════════════════════════════════
// ── STYLES ──────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  // ── Header ─────────────────────────────────────────────
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 52,
    paddingBottom: 14,
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212,168,75,0.12)',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    letterSpacing: 0.2,
  },
  headerSubtitle: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  headerAction: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(212,168,75,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(212,168,75,0.25)',
  },

  // ── Body ───────────────────────────────────────────────
  body: {
    paddingTop: 16,
    paddingHorizontal: 16,
  },

  // ── Stats ──────────────────────────────────────────────
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    gap: 4,
  },
  statIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 10,
    color: COLORS.textMuted,
    fontWeight: '500',
  },

  // ── Search ─────────────────────────────────────────────
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    height: 48,
    paddingHorizontal: 14,
    gap: 10,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: COLORS.text,
  },

  // ── Filters ────────────────────────────────────────────
  filtersRow: {
    flexDirection: 'row',
    gap: 8,
    paddingBottom: 14,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  filterChipActive: {
    backgroundColor: 'rgba(212,168,75,0.15)',
    borderColor: COLORS.primary,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  filterChipTextActive: {
    color: COLORS.primary,
  },

  // ── List header ────────────────────────────────────────
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  listCount: {
    fontSize: 13,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  sortBtnText: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '500',
  },

  // ── Client list ────────────────────────────────────────
  clientList: {
    gap: 10,
  },

  // ── Client card ────────────────────────────────────────
  clientCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    gap: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    flexShrink: 0,
    backgroundColor: 'rgba(212,168,75,0.12)',
    borderColor: 'rgba(212,168,75,0.35)',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.primary,
  },
  clientInfo: {
    flex: 1,
    gap: 3,
    minWidth: 0,
  },
  clientNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  clientName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    flexShrink: 1,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
  },
  clientPhone: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  clientMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  metaText: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  metaDot: {
    width: 3,
    height: 3,
    borderRadius: 9999,
    backgroundColor: COLORS.borderLight,
  },
  clientStats: {
    alignItems: 'flex-end',
    gap: 1,
    flexShrink: 0,
  },
  clientVisits: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.primary,
  },
  clientVisitsLabel: {
    fontSize: 10,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  clientSpent: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
    marginTop: 2,
  },

  // ── Empty ──────────────────────────────────────────────
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
    gap: 10,
  },
  emptyIconWrap: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
  },
  emptySubtitle: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
});
