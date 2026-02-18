import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  RefreshControl,
  Linking,
  Alert,
  Animated,
  Modal,
  TextInput,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Animatable from 'react-native-animatable';
import { Swipeable } from 'react-native-gesture-handler';
import { useSalonClients } from '../../hooks/useSalonClients';
import * as salonClientsService from '../../services/salonClientsService';

// ═══════════════════════════════════════════════════════════════
// ── CONSTANTS ───────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const { width: SCREEN_WIDTH } = Dimensions.get('window');

const COLORS = {
  background: '#F8F8FA',
  white: '#FFFFFF',
  grisFonce: '#1A1A2E',
  grisMoyen: '#8E8E9A',
  grisLight: '#E8E8EE',
  grisUltraLight: '#F3F3F7',
  roseAccent: '#E06E6E',
  roseFonce: '#B33A3A',
  roseLight: '#FFF0F0',
  green: '#2ECC71',
  greenLight: '#E8F8F0',
  orange: '#F39C12',
  orangeLight: '#FEF5E7',
  red: '#E74C3C',
  redLight: '#FDEDEC',
  blue: '#3498DB',
  blueLight: '#EBF5FB',
};

// ── Données test ─────────────────────────────────────────────
const MOCK_CLIENTS = [
  {
    id: '1',
    name: 'Salma Benali',
    phone: '0612345678',
    lastVisit: '12 Jan 2026',
    bookings: 5,
    lastService: 'Brushing',
    notes: 'Préfère les créneaux matinaux',
    avatar: 'S',
  },
  {
    id: '2',
    name: 'Lina Karim',
    phone: '0622334455',
    lastVisit: 'Hier',
    bookings: 2,
    lastService: 'Coupe + Couleur',
    notes: '',
    avatar: 'L',
  },
  {
    id: '3',
    name: 'Sara Ahmed',
    phone: '0666777888',
    lastVisit: '2 jours',
    bookings: 8,
    lastService: 'Coloration',
    notes: 'Fidèle depuis 2024',
    avatar: 'S',
  },
  {
    id: '4',
    name: 'Nadia Ali',
    phone: '0655443322',
    lastVisit: '1 semaine',
    bookings: 3,
    lastService: 'Manucure',
    notes: 'Allergie à certains produits',
    avatar: 'N',
  },
  {
    id: '5',
    name: 'Fatima Zahra',
    phone: '0677889900',
    lastVisit: '3 jours',
    bookings: 12,
    lastService: 'Soin capillaire',
    notes: 'Meilleure cliente du mois',
    avatar: 'F',
  },
  {
    id: '6',
    name: 'Amina Radi',
    phone: '0699001122',
    lastVisit: '2 semaines',
    bookings: 1,
    lastService: 'Épilation',
    notes: '',
    avatar: 'A',
  },
];

const AVATAR_COLORS = [
  '#E06E6E', '#3498DB', '#2ECC71', '#F39C12', '#9B59B6', '#1ABC9C',
  '#E74C3C', '#2980B9', '#27AE60', '#F1C40F', '#8E44AD', '#16A085',
];

const getAvatarColor = (name) => {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
};

// ═══════════════════════════════════════════════════════════════
// ── SKELETON ────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const SkeletonBox = ({ width, height, borderRadius = 8, style }) => {
  const opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.7, duration: 800, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.3, duration: 800, useNativeDriver: true }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, []);

  return (
    <Animated.View
      style={[{ width, height, borderRadius, backgroundColor: COLORS.grisLight, opacity }, style]}
    />
  );
};

const ClientsSkeleton = () => (
  <View style={styles.skeletonContainer}>
    {/* Search bar skeleton */}
    <SkeletonBox width={SCREEN_WIDTH - 40} height={48} borderRadius={14} style={{ marginBottom: 20, alignSelf: 'center' }} />
    {/* Client cards */}
    {[1, 2, 3, 4, 5].map((i) => (
      <View key={i} style={styles.skeletonCard}>
        <SkeletonBox width={50} height={50} borderRadius={25} />
        <View style={{ flex: 1, marginLeft: 14 }}>
          <SkeletonBox width={140} height={16} style={{ marginBottom: 8 }} />
          <SkeletonBox width={100} height={12} style={{ marginBottom: 6 }} />
          <SkeletonBox width={80} height={12} />
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <SkeletonBox width={36} height={36} borderRadius={18} />
          <SkeletonBox width={36} height={36} borderRadius={18} />
        </View>
      </View>
    ))}
  </View>
);

// ═══════════════════════════════════════════════════════════════
// ── TOAST ───────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const Toast = ({ visible, message, type = 'success' }) => {
  const translateY = useRef(new Animated.Value(-80)).current;

  useEffect(() => {
    if (visible) {
      Animated.spring(translateY, { toValue: 60, friction: 8, useNativeDriver: true }).start();
      const timer = setTimeout(() => {
        Animated.timing(translateY, { toValue: -80, duration: 250, useNativeDriver: true }).start();
      }, 2500);
      return () => clearTimeout(timer);
    } else {
      translateY.setValue(-80);
    }
  }, [visible]);

  const bgColor = type === 'success' ? COLORS.green : type === 'error' ? COLORS.red : COLORS.orange;
  const icon = type === 'success' ? 'check-circle' : type === 'error' ? 'x-circle' : 'alert-circle';

  return (
    <Animated.View style={[styles.toast, { backgroundColor: bgColor, transform: [{ translateY }] }]}>
      <Feather name={icon} size={18} color={COLORS.white} />
      <Text style={styles.toastText}>{message}</Text>
    </Animated.View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── CLIENT CARD ─────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const ClientCard = ({ client, onPress, onCall, onWhatsApp, index }) => {
  const swipeRef = useRef(null);
  const avatarColor = getAvatarColor(client.name);

  const renderRightActions = (progress, dragX) => {
    const translateX = dragX.interpolate({
      inputRange: [-120, 0],
      outputRange: [0, 120],
      extrapolate: 'clamp',
    });

    return (
      <Animated.View style={[styles.swipeActions, { transform: [{ translateX }] }]}>
        <TouchableOpacity
          style={[styles.swipeBtn, { backgroundColor: COLORS.green }]}
          onPress={() => {
            swipeRef.current?.close();
            onCall(client);
          }}
          activeOpacity={0.8}
        >
          <Feather name="phone" size={18} color={COLORS.white} />
          <Text style={styles.swipeBtnText}>Appeler</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.swipeBtn, { backgroundColor: '#25D366' }]}
          onPress={() => {
            swipeRef.current?.close();
            onWhatsApp(client);
          }}
          activeOpacity={0.8}
        >
          <Feather name="message-circle" size={18} color={COLORS.white} />
          <Text style={styles.swipeBtnText}>WhatsApp</Text>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <Animatable.View animation="fadeInUp" delay={80 + index * 50} duration={350} useNativeDriver>
      <Swipeable
        ref={swipeRef}
        renderRightActions={renderRightActions}
        friction={2}
        overshootRight={false}
        rightThreshold={40}
      >
        <TouchableOpacity
          style={styles.clientCard}
          onPress={() => onPress(client)}
          activeOpacity={0.7}
        >
          {/* Avatar */}
          <View style={[styles.avatar, { backgroundColor: avatarColor + '18' }]}>
            <Text style={[styles.avatarText, { color: avatarColor }]}>
              {client.name.charAt(0)}
            </Text>
          </View>

          {/* Info */}
          <View style={styles.clientInfo}>
            <Text style={styles.clientName} numberOfLines={1}>{client.name}</Text>
            <View style={styles.clientMeta}>
              <Feather name="phone" size={11} color={COLORS.grisMoyen} />
              <Text style={styles.clientPhone}>{formatPhone(client.phone)}</Text>
            </View>
            <View style={styles.clientVisitRow}>
              <View style={styles.lastVisitBadge}>
                <View style={styles.lastVisitDot} />
                <Text style={styles.lastVisitText}>{client.lastVisit}</Text>
              </View>
              <View style={styles.bookingsBadge}>
                <Text style={styles.bookingsText}>{client.bookings} RDV</Text>
              </View>
            </View>
          </View>

          {/* Actions */}
          <View style={styles.cardActions}>
            <TouchableOpacity
              style={styles.cardActionBtn}
              onPress={() => onCall(client)}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="phone" size={16} color={COLORS.green} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.cardActionBtn, styles.whatsappBtn]}
              onPress={() => onWhatsApp(client)}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="message-circle" size={16} color="#25D366" />
            </TouchableOpacity>
            <Feather name="chevron-right" size={16} color={COLORS.grisLight} />
          </View>
        </TouchableOpacity>
      </Swipeable>
    </Animatable.View>
  );
};

// ── Helper: format phone ─────────────────────────────────
function formatPhone(phone) {
  if (!phone) return '';
  // Format: 06 12 34 56 78
  return phone.replace(/(\d{2})(?=\d)/g, '$1 ').trim();
}

// ═══════════════════════════════════════════════════════════════
// ── CLIENT PROFILE MODAL ────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const ClientProfileModal = ({ visible, client, onClose, onCall, onWhatsApp }) => {
  if (!client) return null;

  const avatarColor = getAvatarColor(client.name);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={onClose} />
        <Animatable.View animation="slideInUp" duration={300} useNativeDriver={false} style={styles.modalContent}>
          {/* Handle */}
          <View style={styles.modalHandle} />

          {/* Profile header */}
          <View style={styles.profileHeader}>
            <View style={[styles.profileAvatar, { backgroundColor: avatarColor + '18' }]}>
              <Text style={[styles.profileAvatarText, { color: avatarColor }]}>
                {client.name.charAt(0)}
              </Text>
            </View>
            <Text style={styles.profileName}>{client.name}</Text>
            <View style={styles.profilePhoneRow}>
              <Feather name="phone" size={13} color={COLORS.grisMoyen} />
              <Text style={styles.profilePhone}>{formatPhone(client.phone)}</Text>
            </View>
          </View>

          {/* Stats */}
          <View style={styles.profileStats}>
            <View style={styles.profileStatItem}>
              <Text style={styles.profileStatValue}>{client.bookings}</Text>
              <Text style={styles.profileStatLabel}>RDV total</Text>
            </View>
            <View style={styles.profileStatDivider} />
            <View style={styles.profileStatItem}>
              <Text style={styles.profileStatValue}>{client.lastVisit}</Text>
              <Text style={styles.profileStatLabel}>Dernière visite</Text>
            </View>
            <View style={styles.profileStatDivider} />
            <View style={styles.profileStatItem}>
              <Text style={[styles.profileStatValue, { fontSize: 14 }]}>{client.lastService}</Text>
              <Text style={styles.profileStatLabel}>Dernier service</Text>
            </View>
          </View>

          {/* Notes */}
          {client.notes ? (
            <View style={styles.profileNotesWrap}>
              <View style={styles.profileNotesHeader}>
                <Feather name="file-text" size={14} color={COLORS.grisMoyen} />
                <Text style={styles.profileNotesTitle}>Notes</Text>
              </View>
              <Text style={styles.profileNotesText}>{client.notes}</Text>
            </View>
          ) : null}

          {/* Actions */}
          <View style={styles.profileActions}>
            <TouchableOpacity
              style={[styles.profileActionBtn, { backgroundColor: COLORS.greenLight }]}
              onPress={() => onCall(client)}
              activeOpacity={0.7}
            >
              <Feather name="phone" size={18} color={COLORS.green} />
              <Text style={[styles.profileActionText, { color: COLORS.green }]}>Appeler</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.profileActionBtn, { backgroundColor: '#E8FFF0' }]}
              onPress={() => onWhatsApp(client)}
              activeOpacity={0.7}
            >
              <Feather name="message-circle" size={18} color="#25D366" />
              <Text style={[styles.profileActionText, { color: '#25D366' }]}>WhatsApp</Text>
            </TouchableOpacity>
          </View>

          {/* Close */}
          <TouchableOpacity style={styles.profileCloseBtn} onPress={onClose} activeOpacity={0.7}>
            <Text style={styles.profileCloseText}>Fermer</Text>
          </TouchableOpacity>
        </Animatable.View>
      </View>
    </Modal>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── EMPTY STATE ─────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const EmptyState = ({ searchQuery }) => (
  <Animatable.View animation="fadeIn" duration={400} useNativeDriver style={styles.emptyContainer}>
    <View style={styles.emptyIconWrap}>
      <Feather name="users" size={48} color={COLORS.grisLight} />
    </View>
    <Text style={styles.emptyTitle}>
      {searchQuery ? 'Aucun résultat' : 'Aucun client pour le moment'}
    </Text>
    <Text style={styles.emptySubtitle}>
      {searchQuery
        ? `Aucun client trouvé pour "${searchQuery}"`
        : 'Vos clients apparaîtront ici après leur première réservation'}
    </Text>
  </Animatable.View>
);

// ═══════════════════════════════════════════════════════════════
// ── MAIN COMPONENT ──────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const SalonClientsScreen = ({ navigation, route }) => {
  // Extract salonId from route params
  const salonId = route?.params?.salonId;

  // Initialize hook
  const salonClientsHook = useSalonClients(salonId);

  // Destructure hook state
  const {
    clients,
    filteredClients,
    searchQuery,
    sortBy,
    stats,
    loading,
    refreshing,
    error,
    loadClients,
    refreshClients,
    searchClients,
    setSortBy,
    setSearchQuery,
  } = salonClientsHook;

  // Local UI state
  const [searchFocused, setSearchFocused] = useState(false);
  const [sortModalVisible, setSortModalVisible] = useState(false);
  const [selectedClient, setSelectedClient] = useState(null);
  const [profileModalVisible, setProfileModalVisible] = useState(false);

  // Toast
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('success');

  const searchRef = useRef(null);

  // ── Log initialization ────────────────────────────────────
  useEffect(() => {
    if (salonId) {
      console.log(`\n🎬 [SalonClientsScreen] MOUNT - Salon: ${salonId}`);
    } else {
      console.warn('⚠️ [SalonClientsScreen] No salonId provided in route params');
    }
  }, [salonId]);

  // ── Show toast ────────────────────────────────────────
  const showToast = useCallback((message, type = 'success') => {
    setToastMessage(message);
    setToastType(type);
    setToastVisible(true);
    setTimeout(() => setToastVisible(false), 3000);
  }, []);

  // ── Pull-to-refresh ───────────────────────────────────
  const onRefresh = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    refreshClients().then(() => {
      showToast('Liste mise à jour');
    }).catch((err) => {
      showToast('Erreur lors de la mise à jour', 'error');
    });
  }, [refreshClients, showToast]);

  // ── Handle search input ────────────────────────────────
  const handleSearchChange = useCallback((query) => {
    setSearchQuery(query);
    if (query.length > 0) {
      searchClients(query);
    } else {
      loadClients();
    }
  }, [searchClients, setSearchQuery, loadClients]);

  // ── Call ───────────────────────────────────────────────
  const handleCall = useCallback((client) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const phoneUrl = `tel:${client.phone}`;
    Linking.canOpenURL(phoneUrl)
      .then((supported) => {
        if (supported) {
          Linking.openURL(phoneUrl);
        } else {
          showToast('Impossible d\'ouvrir le téléphone', 'error');
        }
      })
      .catch(() => showToast('Erreur lors de l\'appel', 'error'));
  }, [showToast]);

  // ── WhatsApp ──────────────────────────────────────────
  const handleWhatsApp = useCallback((client) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // Format phone for WhatsApp (add country code if needed)
    const phone = client.phone.startsWith('0')
      ? '212' + client.phone.substring(1)
      : client.phone;
    const whatsappUrl = `whatsapp://send?phone=${phone}`;
    Linking.canOpenURL(whatsappUrl)
      .then((supported) => {
        if (supported) {
          Linking.openURL(whatsappUrl);
        } else {
          showToast('WhatsApp non installé', 'error');
        }
      })
      .catch(() => showToast('Erreur WhatsApp', 'error'));
  }, [showToast]);

  // ── Open profile ──────────────────────────────────────
  const handleClientPress = useCallback((client) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedClient(client);
    setProfileModalVisible(true);
  }, []);

  // ── Sort options ──────────────────────────────────────
  const SORT_OPTIONS = [
    { key: 'name', label: 'Nom (A-Z)', icon: 'type' },
    { key: 'recent', label: 'Visite récente', icon: 'clock' },
    { key: 'bookings', label: 'Nb de RDV', icon: 'bar-chart-2' },
  ];

  // ═══════════════════════════════════════════════════════
  // ── RENDER ────────────────────────────────────────────
  // ═══════════════════════════════════════════════════════
  if (loading) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />
        <ClientsSkeleton />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />

      {/* ── HEADER ──────────────────────────────────────── */}
      <Animatable.View animation="fadeInDown" duration={400} useNativeDriver>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity
              style={styles.backBtn}
              onPress={() => navigation.goBack()}
              activeOpacity={0.7}
            >
              <Feather name="arrow-left" size={22} color={COLORS.grisFonce} />
            </TouchableOpacity>
            <View>
              <Text style={styles.headerTitle}>Clients</Text>
              <Text style={styles.headerSubtitle}>Gérez vos clientes</Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            <View style={styles.clientCountBadge}>
              <Feather name="users" size={14} color={COLORS.roseAccent} />
              <Text style={styles.clientCountText}>{filteredClients.length}</Text>
            </View>
          </View>
        </View>
      </Animatable.View>

      {/* ── SEARCH BAR ──────────────────────────────────── */}
      <Animatable.View animation="fadeIn" delay={100} duration={300} useNativeDriver>
        <View style={styles.searchSection}>
          <View style={[styles.searchBar, searchFocused && styles.searchBarFocused]}>
            <Feather name="search" size={18} color={searchFocused ? COLORS.roseAccent : COLORS.grisMoyen} />
            <TextInput
              ref={searchRef}
              style={styles.searchInput}
              placeholder="Rechercher cliente..."
              placeholderTextColor={COLORS.grisMoyen}
              value={searchQuery}
              onChangeText={handleSearchChange}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              returnKeyType="search"
              autoCapitalize="none"
              autoCorrect={false}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                onPress={() => {
                  handleSearchChange('');
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Feather name="x-circle" size={18} color={COLORS.grisMoyen} />
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity
            style={styles.sortBtn}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setSortModalVisible(true);
            }}
            activeOpacity={0.7}
          >
            <Feather name="sliders" size={18} color={COLORS.grisFonce} />
          </TouchableOpacity>
        </View>
      </Animatable.View>

      {/* ── SORT PILLS ──────────────────────────────────── */}
      <Animatable.View animation="fadeIn" delay={150} duration={300} useNativeDriver>
        <View style={styles.sortPills}>
          {SORT_OPTIONS.map((opt) => (
            <TouchableOpacity
              key={opt.key}
              style={[styles.sortPill, sortBy === opt.key && styles.sortPillActive]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setSortBy(opt.key);
              }}
              activeOpacity={0.7}
            >
              <Feather
                name={opt.icon}
                size={12}
                color={sortBy === opt.key ? COLORS.roseAccent : COLORS.grisMoyen}
              />
              <Text style={[styles.sortPillText, sortBy === opt.key && styles.sortPillTextActive]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </Animatable.View>

      {/* ── CLIENT LIST ─────────────────────────────────── */}
      <FlatList
        data={filteredClients}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.roseAccent} />
        }
        ListEmptyComponent={<EmptyState searchQuery={searchQuery} />}
        renderItem={({ item, index }) => (
          <ClientCard
            client={item}
            index={index}
            onPress={handleClientPress}
            onCall={handleCall}
            onWhatsApp={handleWhatsApp}
          />
        )}
        ListFooterComponent={
          filteredClients.length > 0 ? (
            <Animatable.View animation="fadeIn" delay={400} duration={300} useNativeDriver>
              <Text style={styles.listFooter}>
                {filteredClients.length} client{filteredClients.length > 1 ? 's' : ''}
              </Text>
            </Animatable.View>
          ) : null
        }
      />

      {/* ── CLIENT PROFILE MODAL ─────────────────────────── */}
      <ClientProfileModal
        visible={profileModalVisible}
        client={selectedClient}
        onClose={() => setProfileModalVisible(false)}
        onCall={handleCall}
        onWhatsApp={handleWhatsApp}
      />

      {/* ── SORT MODAL ───────────────────────────────────── */}
      <Modal visible={sortModalVisible} transparent animationType="slide" onRequestClose={() => setSortModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setSortModalVisible(false)} />
          <Animatable.View animation="slideInUp" duration={300} useNativeDriver={false} style={styles.sortModalContent}>
            <View style={styles.modalHandle} />
            <Text style={styles.sortModalTitle}>Trier par</Text>
            {SORT_OPTIONS.map((opt) => (
              <TouchableOpacity
                key={opt.key}
                style={[styles.sortModalItem, sortBy === opt.key && styles.sortModalItemActive]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setSortBy(opt.key);
                  setSortModalVisible(false);
                }}
                activeOpacity={0.7}
              >
                <Feather
                  name={opt.icon}
                  size={18}
                  color={sortBy === opt.key ? COLORS.roseAccent : COLORS.grisMoyen}
                />
                <Text style={[styles.sortModalItemText, sortBy === opt.key && styles.sortModalItemTextActive]}>
                  {opt.label}
                </Text>
                {sortBy === opt.key && <Feather name="check" size={18} color={COLORS.roseAccent} />}
              </TouchableOpacity>
            ))}
          </Animatable.View>
        </View>
      </Modal>

      {/* ── TOAST ─────────────────────────────────────── */}
      <Toast visible={toastVisible} message={toastMessage} type={toastType} />
    </View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── STYLES ──────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const styles = StyleSheet.create({
  // ── Container ──────────────────────────────────────
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  // ── Header ─────────────────────────────────────────
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 54,
    paddingBottom: 14,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.grisLight,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.grisUltraLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.grisFonce,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.grisMoyen,
    marginTop: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  clientCountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: COLORS.roseLight,
  },
  clientCountText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.roseAccent,
  },

  // ── Search ─────────────────────────────────────────
  searchSection: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 4,
    gap: 10,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.grisLight,
  },
  searchBarFocused: {
    borderColor: COLORS.roseAccent,
    backgroundColor: COLORS.white,
    shadowColor: COLORS.roseAccent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    color: COLORS.grisFonce,
    paddingVertical: 0,
  },
  sortBtn: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.grisLight,
  },

  // ── Sort Pills ──────────────────────────────────────
  sortPills: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 6,
    gap: 8,
  },
  sortPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.grisLight,
  },
  sortPillActive: {
    backgroundColor: COLORS.roseLight,
    borderColor: COLORS.roseAccent + '40',
  },
  sortPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.grisMoyen,
  },
  sortPillTextActive: {
    color: COLORS.roseAccent,
  },

  // ── List ───────────────────────────────────────────
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 30,
  },
  listFooter: {
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.grisMoyen,
    marginTop: 16,
    marginBottom: 20,
  },

  // ── Client Card ────────────────────────────────────
  clientCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 20,
    fontWeight: '800',
  },
  clientInfo: {
    flex: 1,
    marginLeft: 14,
  },
  clientName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.grisFonce,
    marginBottom: 3,
  },
  clientMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 6,
  },
  clientPhone: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.grisMoyen,
  },
  clientVisitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  lastVisitBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: COLORS.greenLight,
  },
  lastVisitDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: COLORS.green,
  },
  lastVisitText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.green,
  },
  bookingsBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: COLORS.grisUltraLight,
  },
  bookingsText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.grisMoyen,
  },

  // ── Card Actions ───────────────────────────────────
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginLeft: 8,
  },
  cardActionBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.greenLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  whatsappBtn: {
    backgroundColor: '#E8FFF0',
  },

  // ── Swipe Actions ──────────────────────────────────
  swipeActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    marginLeft: 8,
    gap: 4,
  },
  swipeBtn: {
    width: 56,
    height: '100%',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  swipeBtnText: {
    fontSize: 9,
    fontWeight: '600',
    color: COLORS.white,
  },

  // ── Empty State ────────────────────────────────────
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
    paddingHorizontal: 40,
  },
  emptyIconWrap: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORS.grisUltraLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.grisFonce,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.grisMoyen,
    textAlign: 'center',
    lineHeight: 20,
  },

  // ── Modal Overlay ──────────────────────────────────
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'transparent',
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.grisLight,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 20,
  },

  // ── Client Profile Modal ───────────────────────────
  modalContent: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingBottom: 40,
    maxHeight: '80%',
  },
  profileHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  profileAvatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  profileAvatarText: {
    fontSize: 28,
    fontWeight: '800',
  },
  profileName: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.grisFonce,
    marginBottom: 4,
  },
  profilePhoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  profilePhone: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.grisMoyen,
  },

  // ── Profile Stats ──────────────────────────────────
  profileStats: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 8,
    backgroundColor: COLORS.grisUltraLight,
    borderRadius: 16,
    marginBottom: 16,
  },
  profileStatItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  profileStatValue: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.grisFonce,
  },
  profileStatLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.grisMoyen,
  },
  profileStatDivider: {
    width: 1,
    height: 30,
    backgroundColor: COLORS.grisLight,
  },

  // ── Profile Notes ──────────────────────────────────
  profileNotesWrap: {
    backgroundColor: COLORS.grisUltraLight,
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
  },
  profileNotesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  profileNotesTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.grisMoyen,
  },
  profileNotesText: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.grisFonce,
    lineHeight: 20,
  },

  // ── Profile Actions ────────────────────────────────
  profileActions: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  profileActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
  },
  profileActionText: {
    fontSize: 15,
    fontWeight: '700',
  },
  profileCloseBtn: {
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: COLORS.grisUltraLight,
  },
  profileCloseText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.grisMoyen,
  },

  // ── Sort Modal ─────────────────────────────────────
  sortModalContent: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  sortModalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.grisFonce,
    marginBottom: 16,
  },
  sortModalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 14,
    marginBottom: 4,
  },
  sortModalItemActive: {
    backgroundColor: COLORS.roseLight,
  },
  sortModalItemText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.grisFonce,
  },
  sortModalItemTextActive: {
    color: COLORS.roseAccent,
    fontWeight: '700',
  },

  // ── Skeleton ───────────────────────────────────────
  skeletonContainer: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 120,
    backgroundColor: COLORS.background,
  },
  skeletonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
  },

  // ── Toast ──────────────────────────────────────────
  toast: {
    position: 'absolute',
    top: 0,
    left: 30,
    right: 30,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  toastText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.white,
  },
});

export default SalonClientsScreen;
