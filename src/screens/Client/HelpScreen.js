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
    bgColor: 'rgba(59, 130, 246, 0.12)',
  },
  {
    id: 'booking_issue',
    icon: 'event-busy',
    label: 'Problème avec un RDV',
    sublabel: 'Gérer une réservation',
    color: COLORS.warning,
    bgColor: 'rgba(245, 158, 11, 0.12)',
  },
  {
    id: 'modify',
    icon: 'schedule',
    label: 'Modifier date/heure',
    sublabel: 'Jusqu\'à 4h avant le RDV',
    color: COLORS.success,
    bgColor: 'rgba(16, 185, 129, 0.12)',
  },
  {
    id: 'cancel',
    icon: 'cancel',
    label: 'Annuler une réservation',
    sublabel: 'Selon conditions',
    color: COLORS.error,
    bgColor: 'rgba(239, 68, 68, 0.12)',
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
      <View style={[styles.quickActionIcon, { backgroundColor: action.bgColor, shadowColor: action.color, shadowOpacity: 0.3, shadowRadius: 6 }]}>
        <MaterialIcons name={action.icon} size={20} color={action.color} />
      </View>
      <View style={styles.quickActionText}>
        <Text style={styles.quickActionLabel}>{action.label}</Text>
        <Text style={styles.quickActionSublabel}>{action.sublabel}</Text>
      </View>
      <View style={styles.quickActionArrow}>
        <Feather name="chevron-right" size={16} color={COLORS.primary} />
      </View>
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
        <View style={[styles.faqQuestionIcon, isOpen && styles.faqQuestionIconOpen]}>
          <Feather name={isOpen ? 'minus' : 'help-circle'} size={14} color={isOpen ? COLORS.white : COLORS.primary} />
        </View>
        <Text style={[styles.faqQuestion, isOpen && styles.faqQuestionOpen]}>
          {item.question}
        </Text>
        <View style={[styles.faqChevron, isOpen && styles.faqChevronOpen]}>
          <Feather
            name={isOpen ? 'chevron-up' : 'chevron-down'}
            size={16}
            color={isOpen ? COLORS.primary : COLORS.textMuted}
          />
        </View>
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
        <View style={styles.headerAccent} />
        <View style={styles.headerTopRow}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <Feather name="arrow-left" size={20} color={COLORS.primary} />
          </TouchableOpacity>
          <View style={styles.headerTitleBlock}>
            <Text style={styles.headerTitle}>Aide & Support</Text>
            <Text style={styles.headerSubtitle}>Nous sommes là pour vous aider</Text>
          </View>
          <View style={styles.headerIconWrapper}>
            <MaterialIcons name="support-agent" size={22} color={COLORS.primary} />
          </View>
        </View>

        {/* Barre recherche */}
        <View style={styles.searchBarWrapper}>
          <View style={styles.searchBar}>
            <Feather name="search" size={18} color={COLORS.primary} />
            <TextInput
              ref={searchInputRef}
              style={styles.searchInput}
              placeholder="Rechercher une question..."
              placeholderTextColor={COLORS.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
              returnKeyType="search"
              onSubmitEditing={Keyboard.dismiss}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={handleClearSearch} style={styles.searchClearBtn}>
                <Feather name="x" size={14} color={COLORS.textMuted} />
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
              <View style={styles.emptyIconRing}>
                <View style={styles.emptyIconWrap}>
                  <Feather name="search" size={32} color={COLORS.primary} />
                </View>
              </View>
              <Text style={styles.emptyTitle}>Aucune question trouvée</Text>
              <Text style={styles.emptyText}>
                Essayez un autre terme ou contactez le support
              </Text>
              <TouchableOpacity
                style={styles.emptyClearBtn}
                onPress={handleClearSearch}
                activeOpacity={0.8}
              >
                <Feather name="x" size={14} color={COLORS.primary} />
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
            <View style={styles.contactIconRing}>
              <View style={styles.contactIconBig}>
                <MaterialIcons name="headset-mic" size={28} color={COLORS.primary} />
              </View>
            </View>
            <Text style={styles.contactTitle}>Besoin d'aide ?</Text>
            <Text style={styles.contactSubtitle}>
              Notre équipe est disponible 7j/7 pour vous accompagner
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
              <View style={[styles.contactRowIcon, { backgroundColor: 'rgba(59, 130, 246, 0.1)' }]}>
                <Feather name="mail" size={16} color={COLORS.info} />
              </View>
              <View style={styles.contactRowText}>
                <Text style={styles.contactRowLabel}>Email</Text>
                <Text style={styles.contactRowValue}>support@coifly.ma</Text>
              </View>
              <View style={styles.contactRowArrow}>
                <Feather name="external-link" size={14} color={COLORS.primary} />
              </View>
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
              <View style={[styles.contactRowIcon, { backgroundColor: 'rgba(16, 185, 129, 0.1)' }]}>
                <Feather name="phone" size={16} color={COLORS.success} />
              </View>
              <View style={styles.contactRowText}>
                <Text style={styles.contactRowLabel}>Téléphone</Text>
                <Text style={styles.contactRowValue}>+212 600 000 000</Text>
              </View>
              <View style={styles.contactRowArrow}>
                <Feather name="external-link" size={14} color={COLORS.primary} />
              </View>
            </TouchableOpacity>

            {/* Horaires */}
            <View style={styles.contactHoursRow}>
              <Feather name="clock" size={13} color={COLORS.textMuted} />
              <Text style={styles.contactHoursText}>Lun - Dim : 9h00 - 21h00</Text>
            </View>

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
    backgroundColor: COLORS.background,
  },

  // ── Header ────────────────────────────
  header: {
    backgroundColor: '#111118',
    paddingTop: 48,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(195, 156, 86, 0.12)',
    overflow: 'hidden',
  },
  headerAccent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 2.5,
    backgroundColor: COLORS.primary,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    marginBottom: 16,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(195, 156, 86, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(195, 156, 86, 0.15)',
  },
  headerTitleBlock: {
    flex: 1,
    marginLeft: 12,
  },
  headerTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: COLORS.white,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 3,
    fontWeight: '500',
  },
  headerIconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(195, 156, 86, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(195, 156, 86, 0.18)',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },

  // ── Search ────────────────────────────
  searchBarWrapper: {
    paddingHorizontal: 18,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 46,
    backgroundColor: 'rgba(195, 156, 86, 0.06)',
    borderRadius: 14,
    paddingHorizontal: 14,
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(195, 156, 86, 0.1)',
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.white,
    fontWeight: '500',
    paddingVertical: 0,
  },
  searchClearBtn: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Scroll ────────────────────────────
  scrollContent: {
    paddingTop: 8,
    paddingBottom: 24,
  },

  // ── Sections ──────────────────────────
  section: {
    marginTop: 24,
    paddingHorizontal: 18,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 12,
    marginLeft: 2,
  },

  // ── Quick Actions ─────────────────────
  actionsGroup: {
    backgroundColor: '#151520',
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.04)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 4,
  },
  quickActionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.04)',
  },
  quickActionIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
    shadowOffset: { width: 0, height: 0 },
    elevation: 2,
  },
  quickActionText: {
    flex: 1,
  },
  quickActionLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.white,
  },
  quickActionSublabel: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 3,
  },
  quickActionArrow: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(195, 156, 86, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── FAQ ───────────────────────────────
  faqGroup: {
    gap: 10,
  },
  faqItem: {
    backgroundColor: '#151520',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.04)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  faqItemOpen: {
    borderColor: 'rgba(195, 156, 86, 0.2)',
    backgroundColor: '#18182A',
    shadowColor: COLORS.primary,
    shadowOpacity: 0.06,
  },
  faqQuestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  faqQuestionIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: 'rgba(195, 156, 86, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  faqQuestionIconOpen: {
    backgroundColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 3,
  },
  faqQuestion: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.white,
    lineHeight: 20,
  },
  faqQuestionOpen: {
    color: COLORS.primary,
  },
  faqChevron: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.04)',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  faqChevronOpen: {
    backgroundColor: 'rgba(195, 156, 86, 0.1)',
  },
  faqDivider: {
    height: 1,
    backgroundColor: 'rgba(195, 156, 86, 0.1)',
    marginVertical: 13,
    marginLeft: 42,
  },
  faqAnswer: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 21,
    marginLeft: 42,
  },

  // ── Contact ───────────────────────────
  contactCard: {
    backgroundColor: '#151520',
    borderRadius: 22,
    padding: 26,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(195, 156, 86, 0.1)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 4,
  },
  contactIconRing: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 2,
    borderColor: 'rgba(195, 156, 86, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
  },
  contactIconBig: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(195, 156, 86, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.white,
    marginBottom: 6,
  },
  contactSubtitle: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 22,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.03)',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.04)',
  },
  contactRowIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  contactRowText: {
    flex: 1,
  },
  contactRowLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  contactRowValue: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.white,
    marginTop: 2,
  },
  contactRowArrow: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(195, 156, 86, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactHoursRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    marginBottom: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
    backgroundColor: 'rgba(195, 156, 86, 0.05)',
    borderRadius: 10,
    alignSelf: 'center',
  },
  contactHoursText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  contactBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
    backgroundColor: COLORS.primary,
    paddingVertical: 15,
    borderRadius: 16,
    marginTop: 14,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 5,
  },
  contactBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.white,
  },

  // ── Empty ─────────────────────────────
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 44,
    paddingHorizontal: 24,
  },
  emptyIconRing: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 2,
    borderColor: 'rgba(195, 156, 86, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 18,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
  },
  emptyIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(195, 156, 86, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.white,
    marginTop: 4,
  },
  emptyText: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
  emptyClearBtn: {
    marginTop: 18,
    paddingVertical: 11,
    paddingHorizontal: 22,
    borderRadius: 14,
    backgroundColor: 'rgba(195, 156, 86, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(195, 156, 86, 0.2)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  emptyClearBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },

  // ── Skeleton ──────────────────────────
  skeletonCard: {
    flexDirection: 'row',
    backgroundColor: '#151520',
    borderRadius: 18,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.04)',
  },
  skeletonIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(195, 156, 86, 0.08)',
    marginRight: 14,
  },
  skeletonLines: {
    flex: 1,
    justifyContent: 'center',
  },
  skeletonLine: {
    height: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
});

export default HelpScreen;
