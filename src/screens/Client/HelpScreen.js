import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  StatusBar,
  Linking,
  RefreshControl,
  Keyboard,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { MaterialIcons, Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Animatable from 'react-native-animatable';

// Activer LayoutAnimation sur Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// ═══════════════════════════════════════════════════════════════
// ── PALETTE ─────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const COLORS = {
  // Primary - Doré Barberia
  primary: '#c39c56',
  primaryLight: '#d4b875',
  primaryDark: '#b8893d',

  // Secondary
  secondary: '#f59e0b',
  secondaryLight: '#fbbf24',
  secondaryDark: '#d97706',

  // Background & Surface - Dark theme
  background: '#0B0B0F',
  surface: '#1C1C1E',
  surfaceLight: '#2C2C2E',
  surfaceElevated: '#3C3C3E',
  card: '#1E293B',

  // Text Colors
  white: '#FFFFFF',
  text: '#F1F5F9',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  textDisabled: '#475569',

  // Neutral/Gray
  black: '#000000',
  gray50: '#f9fafb',
  gray100: '#f3f4f6',
  gray200: '#e5e7eb',
  gray300: '#d1d5db',
  gray400: '#9ca3af',
  gray500: '#6b7280',
  gray600: '#4b5563',
  gray700: '#374151',
  gray800: '#1f2937',
  gray900: '#111827',

  // Status Colors
  success: '#10B981',
  successLight: '#d1fae5',
  successDark: '#065f46',

  error: '#EF4444',
  errorLight: '#fee2e2',
  errorDark: '#7f1d1d',

  warning: '#F59E0B',
  warningLight: '#fef3c7',
  warningDark: '#92400e',

  info: '#3B82F6',
  infoLight: '#dbeafe',
  infoDark: '#1e3a8a',

  // Border & Divider
  border: '#2C2C2E',
  borderLight: '#3C3C3E',
  divider: '#2C2C2E',

  // Transparent
  transparent: 'rgba(0, 0, 0, 0)',
  overlay: 'rgba(0, 0, 0, 0.7)',
  shadow: 'rgba(0, 0, 0, 0.25)',

  // Gradient
  gradientStart: '#c39c56',
  gradientEnd: '#f59e0b',
};

// ═══════════════════════════════════════════════════════════════
// ── DONNÉES ─────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const QUICK_ACTIONS = [
  {
    id: 'contact',
    icon: 'chat-bubble-outline',
    label: 'Envoyer un message',
    sublabel: 'Réponse sous 24h',
    color: COLORS.info,
    bgColor: COLORS.infoLight,
  },
  {
    id: 'booking_issue',
    icon: 'event-busy',
    label: 'Problème avec un RDV',
    sublabel: 'Gérer une réservation',
    color: COLORS.warning,
    bgColor: COLORS.warningLight,
  },
  {
    id: 'modify',
    icon: 'schedule',
    label: 'Modifier date/heure',
    sublabel: 'Jusqu\'à 4h avant le RDV',
    color: COLORS.success,
    bgColor: COLORS.successLight,
  },
  {
    id: 'cancel',
    icon: 'cancel',
    label: 'Annuler une réservation',
    sublabel: 'Selon conditions',
    color: COLORS.primary,
    bgColor: COLORS.errorLight,
  },
];

const FAQ_DATA = [
  {
    id: 1,
    question: 'Comment réserver un service ?',
    answer: 'Recherchez un salon, choisissez un service et un créneau horaire, puis confirmez votre réservation. Vous recevrez une notification de confirmation.',
  },
  {
    id: 2,
    question: 'Comment annuler un rendez-vous ?',
    answer: 'Allez dans "Mes rendez-vous", sélectionnez la réservation concernée et appuyez sur "Annuler". L\'annulation est gratuite jusqu\'à 4h avant le RDV.',
  },
  {
    id: 3,
    question: 'Comment modifier un rendez-vous ?',
    answer: 'Dans "Mes rendez-vous", appuyez sur "Modifier" pour changer la date ou l\'heure. La modification est possible jusqu\'à 4 heures avant le rendez-vous.',
  },
  {
    id: 4,
    question: 'Comment laisser un avis ?',
    answer: 'Après un rendez-vous terminé, allez dans "Mes rendez-vous" > Historique et appuyez sur "Laisser un avis". Notez de 1 à 5 étoiles avec un commentaire optionnel.',
  },
  {
    id: 5,
    question: 'Pourquoi mon RDV est en attente ?',
    answer: 'Le salon doit confirmer votre réservation. Vous recevrez une notification dès que le salon accepte. La confirmation prend généralement moins de 30 minutes.',
  },
  {
    id: 6,
    question: 'Comment contacter un salon ?',
    answer: 'Sur la page du salon, appuyez sur l\'icône téléphone ou message pour contacter directement le salon.',
  },
];

// ═══════════════════════════════════════════════════════════════
// ── QUICK ACTION CARD ───────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const QuickActionCard = ({ action, onPress, delay }) => (
  <Animatable.View animation="fadeInUp" delay={delay} duration={400} useNativeDriver>
    <TouchableOpacity
      style={styles.quickActionCard}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress(action.id);
      }}
      activeOpacity={0.7}
    >
      <View style={[styles.quickActionIcon, { backgroundColor: action.bgColor }]}>
        <MaterialIcons name={action.icon} size={22} color={action.color} />
      </View>
      <View style={styles.quickActionText}>
        <Text style={styles.quickActionLabel}>{action.label}</Text>
        <Text style={styles.quickActionSublabel}>{action.sublabel}</Text>
      </View>
      <MaterialIcons name="chevron-right" size={22} color={COLORS.border} />
    </TouchableOpacity>
  </Animatable.View>
);

// ═══════════════════════════════════════════════════════════════
// ── FAQ ITEM (Accordéon) ────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const FAQItem = ({ item, isOpen, onToggle, delay }) => (
  <Animatable.View animation="fadeInUp" delay={delay} duration={400} useNativeDriver>
    <TouchableOpacity
      style={[styles.faqItem, isOpen && styles.faqItemOpen]}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onToggle(item.id);
      }}
      activeOpacity={0.7}
    >
      <View style={styles.faqQuestionRow}>
        <View style={styles.faqQuestionIcon}>
          <Text style={styles.faqQuestionMark}>?</Text>
        </View>
        <Text style={[styles.faqQuestion, isOpen && styles.faqQuestionOpen]}>
          {item.question}
        </Text>
        <MaterialIcons
          name={isOpen ? 'keyboard-arrow-up' : 'keyboard-arrow-down'}
          size={24}
          color={isOpen ? COLORS.primary : COLORS.textMuted}
        />
      </View>
      {isOpen && (
        <Animatable.View animation="fadeIn" duration={300}>
          <View style={styles.faqDivider} />
          <Text style={styles.faqAnswer}>{item.answer}</Text>
        </Animatable.View>
      )}
    </TouchableOpacity>
  </Animatable.View>
);

// ═══════════════════════════════════════════════════════════════
// ── SKELETON ────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const SkeletonCard = () => (
  <View style={styles.skeletonCard}>
    <View style={styles.skeletonIcon} />
    <View style={styles.skeletonLines}>
      <View style={[styles.skeletonLine, { width: '60%' }]} />
      <View style={[styles.skeletonLine, { width: '40%', marginTop: 8 }]} />
    </View>
  </View>
);

// ═══════════════════════════════════════════════════════════════
// ── MAIN SCREEN ─────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const HelpScreen = ({ navigation }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [openFAQ, setOpenFAQ] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [isLoading] = useState(false);
  const searchInputRef = useRef(null);

  // ── Filtrage FAQ ────────────────────────
  const filteredFAQ = searchQuery.trim()
    ? FAQ_DATA.filter(
        (faq) =>
          faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
          faq.answer.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : FAQ_DATA;

  // ── Handlers ────────────────────────────
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  }, []);

  const handleToggleFAQ = (id) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpenFAQ((prev) => (prev === id ? null : id));
  };

  const handleQuickAction = (actionId) => {
    switch (actionId) {
      case 'contact':
        handleEmail();
        break;
      case 'booking_issue':
        navigation.navigate('MyBookings');
        break;
      case 'modify':
        navigation.navigate('MyBookings');
        break;
      case 'cancel':
        navigation.navigate('MyBookings');
        break;
    }
  };

  const handleEmail = () => {
    Linking.openURL('mailto:support@coifly.ma?subject=Support coifly');
  };

  const handlePhone = () => {
    Linking.openURL('tel:+212600000000');
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    searchInputRef.current?.focus();
  };

  // ── Loading ─────────────────────────────
  if (isLoading) {
    return (
      <View style={styles.screen}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />
        <View style={styles.header}>
          <View style={styles.headerTopRow}>
            <View style={styles.backButton} />
            <View style={styles.headerTitleBlock}>
              <View style={[styles.skeletonLine, { width: '50%', height: 16 }]} />
            </View>
          </View>
        </View>
        <View style={{ padding: 16, gap: 12 }}>
          {[0, 1, 2, 3].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />

      {/* ── HEADER ─────────────────────────── */}
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <MaterialIcons name="arrow-back" size={24} color={COLORS.text} />
          </TouchableOpacity>
          <View style={styles.headerTitleBlock}>
            <Text style={styles.headerTitle}>Aide & Support</Text>
            <Text style={styles.headerSubtitle}>Nous sommes là pour vous aider</Text>
          </View>
          <View style={styles.headerIconWrapper}>
            <MaterialIcons name="support-agent" size={24} color={COLORS.primary} />
          </View>
        </View>

        {/* Barre recherche */}
        <View style={styles.searchBarWrapper}>
          <View style={styles.searchBar}>
            <MaterialIcons name="search" size={20} color={COLORS.textMuted} />
            <TextInput
              ref={searchInputRef}
              style={styles.searchInput}
              placeholder="Rechercher une question"
              placeholderTextColor={COLORS.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
              returnKeyType="search"
              onSubmitEditing={Keyboard.dismiss}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={handleClearSearch}>
                <MaterialIcons name="close" size={18} color={COLORS.textMuted} />
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>

      {/* ── CONTENU ──────────────────────────── */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        onScrollBeginDrag={Keyboard.dismiss}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
      >
        {/* ── ACTIONS RAPIDES ──────────────────── */}
        {!searchQuery.trim() && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Actions rapides</Text>
            <View style={styles.actionsGroup}>
              {QUICK_ACTIONS.map((action, index) => (
                <QuickActionCard
                  key={action.id}
                  action={action}
                  onPress={handleQuickAction}
                  delay={100 + index * 60}
                />
              ))}
            </View>
          </View>
        )}

        {/* ── FAQ ──────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {searchQuery.trim() ? 'Résultats' : 'Questions fréquentes'}
          </Text>

          {filteredFAQ.length > 0 ? (
            <View style={styles.faqGroup}>
              {filteredFAQ.map((faq, index) => (
                <FAQItem
                  key={faq.id}
                  item={faq}
                  isOpen={openFAQ === faq.id}
                  onToggle={handleToggleFAQ}
                  delay={searchQuery.trim() ? 50 + index * 40 : 340 + index * 60}
                />
              ))}
            </View>
          ) : (
            <Animatable.View animation="fadeIn" style={styles.emptyContainer}>
              <MaterialIcons name="search-off" size={48} color={COLORS.border} />
              <Text style={styles.emptyTitle}>Aucune question trouvée</Text>
              <Text style={styles.emptyText}>
                Essayez un autre terme ou contactez le support
              </Text>
              <TouchableOpacity
                style={styles.emptyClearBtn}
                onPress={handleClearSearch}
                activeOpacity={0.8}
              >
                <Text style={styles.emptyClearBtnText}>Effacer la recherche</Text>
              </TouchableOpacity>
            </Animatable.View>
          )}
        </View>

        {/* ── CONTACT SUPPORT ──────────────────── */}
        <Animatable.View
          animation="fadeInUp"
          delay={600}
          duration={400}
          style={styles.section}
        >
          <Text style={styles.sectionTitle}>Nous contacter</Text>
          <View style={styles.contactCard}>
            <View style={styles.contactIconBig}>
              <MaterialIcons name="headset-mic" size={32} color={COLORS.primary} />
            </View>
            <Text style={styles.contactTitle}>Besoin d'aide ?</Text>
            <Text style={styles.contactSubtitle}>
              Notre équipe est disponible pour vous aider
            </Text>

            {/* Email */}
            <TouchableOpacity
              style={styles.contactRow}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                handleEmail();
              }}
              activeOpacity={0.7}
            >
              <View style={[styles.contactRowIcon, { backgroundColor: COLORS.infoLight }]}>
                <MaterialIcons name="email" size={18} color={COLORS.info} />
              </View>
              <View style={styles.contactRowText}>
                <Text style={styles.contactRowLabel}>Email</Text>
                <Text style={styles.contactRowValue}>support@beautyapp.com</Text>
              </View>
              <Feather name="external-link" size={16} color={COLORS.textMuted} />
            </TouchableOpacity>

            {/* Téléphone */}
            <TouchableOpacity
              style={styles.contactRow}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                handlePhone();
              }}
              activeOpacity={0.7}
            >
              <View style={[styles.contactRowIcon, { backgroundColor: COLORS.successLight }]}>
                <MaterialIcons name="phone" size={18} color={COLORS.success} />
              </View>
              <View style={styles.contactRowText}>
                <Text style={styles.contactRowLabel}>Téléphone</Text>
                <Text style={styles.contactRowValue}>+212 600 000 000</Text>
              </View>
              <Feather name="external-link" size={16} color={COLORS.textMuted} />
            </TouchableOpacity>

            {/* Bouton message */}
            <TouchableOpacity
              style={styles.contactBtn}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                handleEmail();
              }}
              activeOpacity={0.8}
            >
              <Feather name="send" size={16} color={COLORS.white} />
              <Text style={styles.contactBtnText}>Envoyer un message</Text>
            </TouchableOpacity>
          </View>
        </Animatable.View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
};

// ═══════════════════════════════════════════════════════════════
// ── STYLES ──────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },

  // ── Header ────────────────────────────
  header: {
    backgroundColor: COLORS.card,
    paddingTop: 48,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitleBlock: {
    flex: 1,
    marginLeft: 8,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.text,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  headerIconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: `${COLORS.primary}15`,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // ── Search ────────────────────────────
  searchBarWrapper: {
    paddingHorizontal: 16,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    paddingHorizontal: 14,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: COLORS.text,
    fontWeight: '500',
    paddingVertical: 0,
  },

  // ── Scroll ────────────────────────────
  scrollContent: {
    paddingTop: 8,
    paddingBottom: 24,
  },

  // ── Sections ──────────────────────────
  section: {
    marginTop: 20,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
    marginLeft: 4,
  },

  // ── Quick Actions ─────────────────────
  actionsGroup: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },
  quickActionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  quickActionIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  quickActionText: {
    flex: 1,
  },
  quickActionLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
  quickActionSublabel: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },

  // ── FAQ ───────────────────────────────
  faqGroup: {
    gap: 8,
  },
  faqItem: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },
  faqItemOpen: {
    borderWidth: 1.5,
    borderColor: `${COLORS.primary}30`,
  },
  faqQuestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  faqQuestionIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: `${COLORS.primary}12`,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  faqQuestionMark: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.primary,
  },
  faqQuestion: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    lineHeight: 20,
  },
  faqQuestionOpen: {
    color: COLORS.primary,
  },
  faqDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 12,
    marginLeft: 40,
  },
  faqAnswer: {
    fontSize: 13,
    color: COLORS.textMuted,
    lineHeight: 20,
    marginLeft: 40,
  },

  // ── Contact ───────────────────────────
  contactCard: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },
  contactIconBig: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: `${COLORS.primary}12`,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  contactTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },
  contactSubtitle: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginBottom: 20,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    marginBottom: 8,
  },
  contactRowIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  contactRowText: {
    flex: 1,
  },
  contactRowLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  contactRowValue: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginTop: 1,
  },
  contactBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 12,
  },
  contactBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.white,
  },

  // ── Empty ─────────────────────────────
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 14,
  },
  emptyText: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 4,
  },
  emptyClearBtn: {
    marginTop: 16,
    paddingVertical: 10,
    paddingHorizontal: 22,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
  emptyClearBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },

  // ── Skeleton ──────────────────────────
  skeletonCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
  },
  skeletonIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: COLORS.border,
    marginRight: 14,
  },
  skeletonLines: {
    flex: 1,
    justifyContent: 'center',
  },
  skeletonLine: {
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.border,
  },
});

export default HelpScreen;
