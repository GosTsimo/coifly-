import { StyleSheet, Dimensions } from 'react-native';

const COLORS = {
  // Primary - Or Marocain
  primary: '#D4A84B',
  primaryLight: '#F0C96A',
  primaryDark: '#B8893D',

  // Secondary - Or Clair
  secondary: '#F0C96A',
  secondaryLight: '#F5D990',
  secondaryDark: '#D4A84B',

  // Background & Surface - Dark theme
  background: '#0B0B0F',
  surface: '#1E1E1E',
  surfaceLight: '#2A2A2A',
  surfaceElevated: '#383838',
  card: '#1E1E1E',

  // Text Colors
  white: '#FFFFFF',
  cream: '#F5ECD7',
  text: '#ffffff',
  textSecondary: '#9A8F88',
  textMuted: '#6B6460',
  textDisabled: '#4A4240',

  // Neutral/Gray
  black: '#0D0D0D',
  gray50: '#F5ECD7',
  gray100: '#E8DDD0',
  gray200: '#CFC4B8',
  gray300: '#B0A49A',
  gray400: '#9A8F88',
  gray500: '#6B6460',
  gray600: '#50403A',
  gray700: '#382C28',
  gray800: '#1E1E1E',
  gray900: '#0D0D0D',

  // Status Colors
  success: '#2ECC71',
  successLight: 'rgba(46,204,113,0.15)',
  successDark: '#1A6B6B',

  error: '#C44B2B',
  errorLight: 'rgba(196,75,43,0.15)',
  errorDark: '#922015',

  warning: '#D4A84B',
  warningLight: 'rgba(212,168,75,0.15)',
  warningDark: '#B8893D',

  info: '#1A6B6B',
  infoLight: 'rgba(26,107,107,0.15)',
  infoDark: '#0D3838',

  // Border & Divider
  border: '#2A2A2A',
  borderLight: '#383838',
  divider: '#2A2A2A',

  // Transparent
  transparent: 'rgba(0, 0, 0, 0)',
  overlay: 'rgba(0, 0, 0, 0.7)',
  shadow: 'rgba(0, 0, 0, 0.25)',

  // Gradient
  gradientStart: '#D4A84B',
  gradientEnd: '#F0C96A',
};

const SPACING = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };

const { width } = Dimensions.get('window');

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  // ============================================================================
  // HEADER
  // ============================================================================
  headerContainer: {
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    zIndex: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    paddingTop: SPACING.xl + 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceElevated,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerCenter: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: SPACING.md,
  },
  headerIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.warningLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
  },
  headerBadge: {
    backgroundColor: COLORS.success,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginLeft: 10,
  },
  headerBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.white,
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  headerAction: {
    padding: 4,
  },

  // ============================================================================
  // SEARCH
  // ============================================================================
  searchContainer: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    paddingHorizontal: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchInput: {
    flex: 1,
    height: 44,
    fontSize: 15,
    color: COLORS.text,
    marginLeft: 10,
  },

  // ============================================================================
  // TABS
  // ============================================================================
  tabsContainer: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: COLORS.primary,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.textSecondary,
    marginLeft: 6,
  },
  tabTextActive: {
    color: COLORS.primary,
    fontWeight: '600',
  },

  // ============================================================================
  // CONTENT
  // ============================================================================
  content: {
    flex: 1,
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
  },

  // ============================================================================
  // STATS
  // ============================================================================
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: SPACING.md,
    marginHorizontal: 4,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.text,
  },
  statLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
  },

  // ============================================================================
  // QUICK ACTIONS
  // ============================================================================
  quickActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  quickAction: {
    alignItems: 'center',
    width: (width - 48) / 4,
  },
  quickActionIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  quickActionLabel: {
    fontSize: 11,
    color: COLORS.text,
    textAlign: 'center',
  },

  // ============================================================================
  // SECTIONS
  // ============================================================================
  sectionContainer: {
    marginTop: SPACING.lg,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
  },
  seeAllText: {
    fontSize: 13,
    color: COLORS.primary,
    fontWeight: '600',
  },

  // ============================================================================
  // TICKET CARD
  // ============================================================================
  ticketCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  ticketHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  ticketCategoryIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ticketHeaderInfo: {
    flex: 1,
    marginLeft: 10,
  },
  ticketId: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  ticketDate: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  ticketStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  ticketStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  ticketStatusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  ticketSubject: {
    fontSize: 15,
    fontWeight: '500',
    color: COLORS.text,
    marginBottom: 10,
  },
  ticketFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  urgencyBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  urgencyText: {
    fontSize: 11,
    fontWeight: '600',
  },
  messageCount: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  messageCountText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginLeft: 4,
  },

  // ============================================================================
  // SYSTEM STATUS
  // ============================================================================
  overallStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  overallStatusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  systemStatusCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  systemStatusItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  systemServiceName: {
    fontSize: 14,
    color: COLORS.text,
  },
  systemStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  systemStatusText: {
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 6,
  },

  // ============================================================================
  // FAQ
  // ============================================================================
  faqContainer: {
    paddingBottom: 20,
  },
  faqCategories: {
    marginBottom: SPACING.md,
  },
  faqCategoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    marginRight: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  faqCategoryText: {
    fontSize: 13,
    color: COLORS.text,
    marginLeft: 8,
  },
  faqItem: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  faqItemExpanded: {
    borderColor: COLORS.primary,
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  faqQuestion: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    flex: 1,
    marginRight: 10,
  },
  faqAnswer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  faqAnswerText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  faqMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  faqViews: {
    fontSize: 12,
    color: COLORS.gray500,
    marginLeft: 4,
  },
  faqContactCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: SPACING.lg,
    alignItems: 'center',
    marginTop: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  faqContactTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    marginTop: 12,
  },
  faqContactSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  faqContactButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 16,
  },
  faqContactButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.black,
  },

  // ============================================================================
  // TUTORIALS
  // ============================================================================
  tutorialsContainer: {
    paddingBottom: 20,
  },
  tutorialSection: {
    marginBottom: SPACING.lg,
  },
  tutorialSectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  tutorialCard: {
    width: 160,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    marginRight: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tutorialThumbnail: {
    width: '100%',
    height: 90,
  },
  tutorialOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 90,
    backgroundColor: COLORS.shadow,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tutorialPlayButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tutorialInfo: {
    padding: 10,
  },
  tutorialTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  tutorialMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  tutorialDuration: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginLeft: 4,
  },
  resourcesSection: {
    marginTop: SPACING.md,
  },
  resourceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  resourceIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  resourceInfo: {
    flex: 1,
    marginLeft: 12,
  },
  resourceTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  resourceMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },

  // ============================================================================
  // FEEDBACK
  // ============================================================================
  feedbackCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  feedbackContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  feedbackText: {
    marginLeft: 12,
  },
  feedbackTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
  feedbackSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },

  // ============================================================================
  // TICKETS LIST
  // ============================================================================
  filterContainer: {
    marginBottom: SPACING.md,
    maxHeight: 48,
  },
  filterScrollContent: {
    paddingRight: 10,
    alignItems: 'center',
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    marginRight: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    minWidth: 92,
  },
  filterChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterChipTextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  filterChipText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  filterChipTextActive: {
    color: COLORS.black,
    fontWeight: '700',
  },
  filterChipCount: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  filterChipCountActive: {
    color: COLORS.black,
  },
  ticketsList: {
    paddingBottom: 100,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyStateText: {
    fontSize: 16,
    color: COLORS.textSecondary,
    marginTop: 12,
  },

  // ============================================================================
  // FAB
  // ============================================================================
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 0,
    width: 56,
    height: 56,
    borderRadius: 28,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 10,
  },
  fabGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // ============================================================================
  // MODAL
  // ============================================================================
  modalContainer: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  modalScroll: {
    flex: 1,
    padding: SPACING.md,
  },

  // ============================================================================
  // TICKET DETAIL
  // ============================================================================
  ticketDetailSubject: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  ticketDetailMeta: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
  },
  ticketDetailMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  ticketDetailMetaLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  ticketDetailMetaValue: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.text,
  },
  messagesSection: {
    marginTop: SPACING.md,
  },
  messagesSectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  messageItem: {
    borderRadius: 14,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    maxWidth: '85%',
  },
  messageUser: {
    backgroundColor: COLORS.primary,
    alignSelf: 'flex-end',
  },
  messageSupport: {
    backgroundColor: COLORS.surface,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  messageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  messageSender: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.text,
  },
  messageDate: {
    fontSize: 10,
    color: COLORS.textSecondary,
  },
  messageText: {
    fontSize: 14,
    color: COLORS.text,
    lineHeight: 20,
  },
  replySection: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginTop: SPACING.lg,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  replyInput: {
    flex: 1,
    minHeight: 40,
    maxHeight: 100,
    fontSize: 14,
    color: COLORS.text,
    paddingHorizontal: 10,
  },
  replyButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // ============================================================================
  // NEW TICKET FORM
  // ============================================================================
  formGroup: {
    marginBottom: SPACING.lg,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 10,
  },
  formInput: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    paddingHorizontal: SPACING.md,
    paddingVertical: 14,
    fontSize: 15,
    color: COLORS.text,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  categoryOption: {
    width: (width - 56) / 3,
    alignItems: 'center',
    padding: SPACING.md,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    marginRight: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  categoryOptionActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  categoryOptionText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 8,
    textAlign: 'center',
  },
  categoryOptionTextActive: {
    color: COLORS.black,
    fontWeight: '600',
  },
  urgencyOptions: {
    flexDirection: 'row',
  },
  urgencyOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    marginRight: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  urgencyDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  urgencyOptionText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  attachmentButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    paddingVertical: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.gray600,
  },
  attachmentButtonText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginLeft: 8,
  },
  submitButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.black,
  },
});
