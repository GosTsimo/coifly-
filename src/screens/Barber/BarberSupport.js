import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  Modal,
  SafeAreaView,
  StatusBar,
  Alert,
  FlatList,
  Linking,
  ActivityIndicator,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons, FontAwesome5, Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { styles } from './BarberSupport.styles';
import {
  getSupportTickets,
  createSupportTicket,
  getSupportTicketDetail,
  sendSupportTicketMessage,
  getSupportSystemStatus,
} from '../../services/barberSupportService';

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

// ============================================================================
// MOCK DATA
// ============================================================================
const TICKET_CATEGORIES = [
  { id: 'technical', name: 'Problème technique', icon: 'bug', color: COLORS.error },
  { id: 'payment', name: 'Paiement', icon: 'credit-card', color: COLORS.success },
  { id: 'booking', name: 'Réservation', icon: 'calendar', color: COLORS.info },
  { id: 'features', name: 'Fonctionnalités', icon: 'apps', color: COLORS.primaryDark },
  { id: 'account', name: 'Compte', icon: 'account-circle', color: COLORS.warning },
  { id: 'other', name: 'Autre', icon: 'help-circle', color: COLORS.gray500 },
];

const URGENCY_LEVELS = [
  { id: 'normal', name: 'Normal', color: COLORS.success },
  { id: 'urgent', name: 'Urgent', color: COLORS.secondary },
  { id: 'critical', name: 'Très Urgent', color: COLORS.error },
];

const MOCK_FAQ = [
  {
    id: 'faq-1',
    category: 'technical',
    question: 'Comment résoudre un problème de synchronisation ?',
    answer: 'Allez dans Paramètres > Intégrations > Calendrier, puis déconnectez et reconnectez votre compte. Si le problème persiste, redémarrez l\'application.',
    views: 1250
  },
  {
    id: 'faq-2',
    category: 'booking',
    question: 'Comment annuler une réservation client ?',
    answer: 'Depuis votre calendrier, cliquez sur la réservation concernée, puis appuyez sur "Annuler". Le client sera automatiquement notifié.',
    views: 890
  },
  {
    id: 'faq-3',
    category: 'payment',
    question: 'Quand sont effectués les virements ?',
    answer: 'Les virements sont effectués chaque lundi pour les paiements de la semaine précédente. Le délai bancaire est de 2-3 jours ouvrés.',
    views: 2100
  },
  {
    id: 'faq-4',
    category: 'features',
    question: 'Comment ajouter une photo au Lookbook ?',
    answer: 'Allez dans Portfolio > Ajouter, téléchargez votre photo, puis activez l\'option "Soumettre au Lookbook" avant de publier.',
    views: 567
  },
  {
    id: 'faq-5',
    category: 'account',
    question: 'Comment modifier mes horaires de travail ?',
    answer: 'Accédez à Paramètres > Disponibilités > Horaires de travail. Vous pouvez modifier chaque jour individuellement.',
    views: 1890
  },
];

const MOCK_TUTORIALS = [
  {
    id: 'tuto-1',
    title: 'Configurer son calendrier',
    duration: '5 min',
    type: 'video',
    thumbnail: 'https://images.unsplash.com/photo-1611532736597-de2d4265fba3?w=300',
    category: 'getting_started'
  },
  {
    id: 'tuto-2',
    title: 'Ajouter un nouveau client',
    duration: '3 min',
    type: 'video',
    thumbnail: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=300',
    category: 'getting_started'
  },
  {
    id: 'tuto-3',
    title: 'Gérer son portfolio',
    duration: '7 min',
    type: 'video',
    thumbnail: 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=300',
    category: 'advanced'
  },
  {
    id: 'tuto-4',
    title: 'Analyser ses statistiques',
    duration: '10 min',
    type: 'guide',
    thumbnail: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=300',
    category: 'advanced'
  },
];

const TICKET_STATUS_FILTERS = [
  { id: 'all', label: 'Tous' },
  { id: 'open', label: 'Ouverts' },
  { id: 'in_progress', label: 'En cours' },
  { id: 'resolved', label: 'Résolus' },
];

// ============================================================================
// SUB-COMPONENTS
// ============================================================================

const StatCard = ({ icon, value, label, color }) => (
  <View style={styles.statCard}>
    <View style={[styles.statIconContainer, { backgroundColor: `${color}15` }]}>
      <MaterialCommunityIcons name={icon} size={22} color={color} />
    </View>
    <Text style={styles.statValue}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

const QuickAction = ({ icon, label, onPress, color }) => (
  <TouchableOpacity style={styles.quickAction} onPress={onPress} activeOpacity={0.7}>
    <View style={[styles.quickActionIcon, { backgroundColor: `${color}15` }]}>
      <MaterialCommunityIcons name={icon} size={24} color={color} />
    </View>
    <Text style={styles.quickActionLabel}>{label}</Text>
  </TouchableOpacity>
);

const TicketCard = ({ ticket, onPress }) => {
  const category = TICKET_CATEGORIES.find(c => c.id === ticket.category);
  const urgency = URGENCY_LEVELS.find(u => u.id === ticket.urgency);
  
  const statusColors = {
    open: COLORS.secondary,
    in_progress: COLORS.primary,
    resolved: COLORS.success,
    closed: COLORS.gray500
  };
  
  const statusLabels = {
    open: 'Ouvert',
    in_progress: 'En cours',
    resolved: 'Résolu',
    closed: 'Fermé'
  };

  return (
    <TouchableOpacity style={styles.ticketCard} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.ticketHeader}>
        <View style={[styles.ticketCategoryIcon, { backgroundColor: `${category?.color}15` }]}>
          <MaterialCommunityIcons name={category?.icon} size={18} color={category?.color} />
        </View>
        <View style={styles.ticketHeaderInfo}>
          <Text style={styles.ticketId}>{ticket.id}</Text>
          <Text style={styles.ticketDate}>{new Date(ticket.createdAt).toLocaleDateString()}</Text>
        </View>
        <View style={[styles.ticketStatusBadge, { backgroundColor: `${statusColors[ticket.status]}20` }]}>
          <View style={[styles.ticketStatusDot, { backgroundColor: statusColors[ticket.status] }]} />
          <Text style={[styles.ticketStatusText, { color: statusColors[ticket.status] }]}>
            {statusLabels[ticket.status]}
          </Text>
        </View>
      </View>
      <Text style={styles.ticketSubject} numberOfLines={1}>{ticket.subject}</Text>
      <View style={styles.ticketFooter}>
        <View style={[styles.urgencyBadge, { backgroundColor: `${urgency?.color}15` }]}>
          <Text style={[styles.urgencyText, { color: urgency?.color }]}>{urgency?.name}</Text>
        </View>
        {(ticket.messages || []).length > 0 && (
          <View style={styles.messageCount}>
            <Ionicons name="chatbubble" size={14} color={COLORS.textSecondary} />
            <Text style={styles.messageCountText}>{(ticket.messages || []).length}</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
};

const FAQItem = ({ item, expanded, onToggle }) => (
  <TouchableOpacity 
    style={[styles.faqItem, expanded && styles.faqItemExpanded]} 
    onPress={onToggle}
    activeOpacity={0.8}
  >
    <View style={styles.faqHeader}>
      <Text style={styles.faqQuestion}>{item.question}</Text>
      <Ionicons 
        name={expanded ? "chevron-up" : "chevron-down"} 
        size={20} 
        color={COLORS.textSecondary} 
      />
    </View>
    {expanded && (
      <View style={styles.faqAnswer}>
        <Text style={styles.faqAnswerText}>{item.answer}</Text>
        <View style={styles.faqMeta}>
          <Ionicons name="eye" size={14} color={COLORS.gray500} />
          <Text style={styles.faqViews}>{item.views} vues</Text>
        </View>
      </View>
    )}
  </TouchableOpacity>
);

const TutorialCard = ({ tutorial, onPress }) => (
  <TouchableOpacity style={styles.tutorialCard} onPress={onPress} activeOpacity={0.8}>
    <Image source={{ uri: tutorial.thumbnail }} style={styles.tutorialThumbnail} />
    <View style={styles.tutorialOverlay}>
      <View style={styles.tutorialPlayButton}>
        <Ionicons name={tutorial.type === 'video' ? "play" : "document-text"} size={20} color="#FFF" />
      </View>
    </View>
    <View style={styles.tutorialInfo}>
      <Text style={styles.tutorialTitle} numberOfLines={2}>{tutorial.title}</Text>
      <View style={styles.tutorialMeta}>
        <Ionicons name="time-outline" size={12} color={COLORS.textSecondary} />
        <Text style={styles.tutorialDuration}>{tutorial.duration}</Text>
      </View>
    </View>
  </TouchableOpacity>
);

const SYSTEM_STATUS_CONFIG = {
  operational: { color: COLORS.success, label: 'Opérationnel', icon: 'check-circle' },
  degraded: { color: COLORS.secondary, label: 'Dégradé', icon: 'alert-circle' },
  outage: { color: COLORS.error, label: 'Panne', icon: 'close-circle' },
  unknown: { color: COLORS.gray400, label: 'Indisponible', icon: 'help-circle' },
};

const SystemStatusItem = ({ service }) => {
  const config = SYSTEM_STATUS_CONFIG[service.status] || SYSTEM_STATUS_CONFIG.unknown;
  
  return (
    <View style={styles.systemStatusItem}>
      <Text style={styles.systemServiceName}>{service.name}</Text>
      <View style={styles.systemStatusBadge}>
        <MaterialCommunityIcons name={config.icon} size={16} color={config.color} />
        <Text style={[styles.systemStatusText, { color: config.color }]}>{config.label}</Text>
      </View>
    </View>
  );
};

// ============================================================================
// MAIN COMPONENT
// ============================================================================

const SupportScreen = ({ route }) => {
  const navigation = useNavigation();
  const supportRole = route?.params?.supportRole;
  
  // State
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard', 'tickets', 'faq', 'tutorials'
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [ticketDetailVisible, setTicketDetailVisible] = useState(false);
  const [newTicketVisible, setNewTicketVisible] = useState(false);
  const [expandedFAQ, setExpandedFAQ] = useState(null);
  const [ticketFilter, setTicketFilter] = useState('all');
  const [tickets, setTickets] = useState([]);
  const [ticketsLoading, setTicketsLoading] = useState(false);
  const [ticketDetailLoading, setTicketDetailLoading] = useState(false);
  const [replyMessage, setReplyMessage] = useState('');
  const [replySending, setReplySending] = useState(false);
  const [systemStatusLoading, setSystemStatusLoading] = useState(false);
  const [systemStatus, setSystemStatus] = useState({ overall: 'unknown', services: [] });
  
  // New Ticket Form State
  const [ticketForm, setTicketForm] = useState({
    subject: '',
    category: '',
    description: '',
    urgency: 'normal',
    attachment: null
  });

  // Computed
  const stats = useMemo(() => ({
    open: tickets.filter(t => t.status === 'open').length,
    inProgress: tickets.filter(t => t.status === 'in_progress').length,
    resolved: tickets.filter(t => t.status === 'resolved' || t.status === 'closed').length,
    total: tickets.length,
  }), [tickets]);

  const loadTickets = useCallback(async () => {
    try {
      setTicketsLoading(true);
      const { tickets: apiTickets } = await getSupportTickets({
        status: 'all',
        role: supportRole,
      });
      setTickets(Array.isArray(apiTickets) ? apiTickets : []);
    } catch (error) {
      console.error('[SupportScreen] Error loading tickets:', error?.message || error);
      Alert.alert('Erreur', 'Impossible de charger les tickets pour le moment.');
      setTickets([]);
    } finally {
      setTicketsLoading(false);
    }
  }, [supportRole]);

  const loadSystemStatus = useCallback(async () => {
    try {
      setSystemStatusLoading(true);
      const apiStatus = await getSupportSystemStatus();
      setSystemStatus({
        overall: apiStatus?.overall || 'unknown',
        services: Array.isArray(apiStatus?.services) ? apiStatus.services : [],
      });
    } catch (error) {
      console.error('[SupportScreen] Error loading system status:', error?.message || error);
      setSystemStatus({ overall: 'unknown', services: [] });
    } finally {
      setSystemStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  useEffect(() => {
    loadSystemStatus();
  }, [loadSystemStatus]);

  const filteredTickets = useMemo(() => {
    let result = tickets;

    if (ticketFilter !== 'all') {
      if (ticketFilter === 'resolved') {
        result = result.filter((t) => t.status === 'resolved' || t.status === 'closed');
      } else {
        result = result.filter((t) => t.status === ticketFilter);
      }
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(t => 
        String(t.subject || '').toLowerCase().includes(q) ||
        String(t.id || '').toLowerCase().includes(q)
      );
    }
    return result;
  }, [tickets, ticketFilter, searchQuery]);

  const ticketFilterCounts = useMemo(() => ({
    all: tickets.length,
    open: tickets.filter((t) => t.status === 'open').length,
    in_progress: tickets.filter((t) => t.status === 'in_progress').length,
    resolved: tickets.filter((t) => t.status === 'resolved' || t.status === 'closed').length,
  }), [tickets]);

  const filteredFAQ = useMemo(() => {
    if (!searchQuery) return MOCK_FAQ;
    const q = searchQuery.toLowerCase();
    return MOCK_FAQ.filter(f => 
      f.question.toLowerCase().includes(q) ||
      f.answer.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  // Handlers
  const handleOpenTicket = useCallback(async (ticket) => {
    setSelectedTicket(ticket);
    setReplyMessage('');
    setTicketDetailVisible(true);

    try {
      setTicketDetailLoading(true);
      const { ticket: detailedTicket } = await getSupportTicketDetail(ticket.id, { role: supportRole });
      if (detailedTicket) {
        setSelectedTicket(detailedTicket);
      }
    } catch (error) {
      console.error('[SupportScreen] Error loading ticket detail:', error?.message || error);
    } finally {
      setTicketDetailLoading(false);
    }
  }, [supportRole]);

  const handleCloseTicketDetail = useCallback(() => {
    setTicketDetailVisible(false);
    setReplyMessage('');
    setSelectedTicket(null);
  }, []);

  const handleSendReply = useCallback(async () => {
    const trimmedMessage = replyMessage.trim();
    if (!selectedTicket?.id || !trimmedMessage) {
      return;
    }

    try {
      setReplySending(true);
      const { ticket: updatedTicket, message } = await sendSupportTicketMessage(
        selectedTicket.id,
        trimmedMessage,
        { role: supportRole }
      );

      if (updatedTicket) {
        setSelectedTicket(updatedTicket);
      } else if (message) {
        setSelectedTicket((prev) => ({
          ...prev,
          messages: [...(prev?.messages || []), message],
        }));
      }

      setReplyMessage('');
      loadTickets();
    } catch (error) {
      console.error('[SupportScreen] Error sending ticket reply:', error?.message || error);
      Alert.alert('Erreur', 'Impossible d\'envoyer votre message pour le moment.');
    } finally {
      setReplySending(false);
    }
  }, [replyMessage, selectedTicket?.id, supportRole, loadTickets]);

  const handleSubmitTicket = () => {
    if (!ticketForm.subject || !ticketForm.category || !ticketForm.description) {
      Alert.alert('Erreur', 'Veuillez remplir tous les champs obligatoires');
      return;
    }

    createSupportTicket(ticketForm, { role: supportRole })
      .then(() => {
        setNewTicketVisible(false);
        Alert.alert('Succès', 'Votre demande a été soumise. Vous recevrez une réponse sous 24h.');
        setTicketForm({ subject: '', category: '', description: '', urgency: 'normal', attachment: null });
        setActiveTab('tickets');
        loadTickets();
      })
      .catch((error) => {
        console.error('[SupportScreen] Error creating ticket:', error?.message || error);
        Alert.alert('Erreur', 'Impossible de créer votre ticket pour le moment.');
      });
  };

  const handleContactSupport = (method) => {
    switch(method) {
      case 'chat':
        Alert.alert('Chat direct', 'Cette fonctionnalité sera disponible prochainement.');
        break;
      case 'email':
        Linking.openURL('mailto:Oundir@oundir.tech?subject=Support%20Coifly');
        break;
      case 'whatsapp': {
        const rawPhone = '0633007985';
        const normalized = rawPhone.replace(/\D/g, '');
        const international = normalized.startsWith('0')
          ? `212${normalized.slice(1)}`
          : normalized;
        const message = encodeURIComponent('Bonjour, j\'ai besoin d\'aide sur Coifly Support.');
        Linking.openURL(`https://wa.me/${international}?text=${message}`);
        break;
      }
    }
  };

  const handleRateSupport = () => {
    Alert.alert(
      'Évaluer le support',
      'Comment évaluez-vous notre service ?',
      [
        { text: '⭐', onPress: () => {} },
        { text: '⭐⭐', onPress: () => {} },
        { text: '⭐⭐⭐', onPress: () => {} },
        { text: '⭐⭐⭐⭐', onPress: () => {} },
        { text: '⭐⭐⭐⭐⭐', onPress: () => Alert.alert('Merci !', 'Nous apprécions votre retour positif.') },
      ]
    );
  };

  // Render Tab Content
  const renderTabContent = () => {
    switch(activeTab) {
      case 'dashboard':
        return renderDashboard();
      case 'tickets':
        return renderTickets();
      case 'faq':
        return renderFAQ();
      case 'tutorials':
        return renderTutorials();
      default:
        return renderDashboard();
    }
  };

  // Dashboard Tab
  const renderDashboard = () => (
    <ScrollView showsVerticalScrollIndicator={false}>
      {/* Stats */}
      <View style={styles.statsRow}>
        <StatCard icon="ticket-outline" value={stats.open} label="Ouverts" color={COLORS.secondary} />
        <StatCard icon="progress-clock" value={stats.inProgress} label="En cours" color={COLORS.primary} />
        <StatCard icon="check-circle" value={stats.resolved} label="Résolus" color={COLORS.success} />
      </View>

      {/* Quick Actions */}
      <View style={styles.sectionContainer}>
        <Text style={styles.sectionTitle}>Actions rapides</Text>
        <View style={styles.quickActionsRow}>
          <QuickAction 
            icon="plus-circle" 
            label="Nouvelle demande" 
            color={COLORS.primary}
            onPress={() => setNewTicketVisible(true)} 
          />
          <QuickAction 
            icon="chat" 
            label="Chat direct" 
            color={COLORS.info}
            onPress={() => handleContactSupport('chat')} 
          />
          <QuickAction 
            icon="email" 
            label="Email" 
            color={COLORS.success}
            onPress={() => handleContactSupport('email')} 
          />
          <QuickAction 
            icon="phone" 
            label="WhatsApp" 
            color={COLORS.secondary}
            onPress={() => handleContactSupport('whatsapp')} 
          />
        </View>
      </View>

      {/* Recent Tickets */}
      <View style={styles.sectionContainer}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Demandes récentes</Text>
          <TouchableOpacity onPress={() => setActiveTab('tickets')}>
            <Text style={styles.seeAllText}>Voir tout</Text>
          </TouchableOpacity>
        </View>
        {tickets.slice(0, 3).map(ticket => (
          <TicketCard key={ticket.id} ticket={ticket} onPress={() => handleOpenTicket(ticket)} />
        ))}
      </View>

      {/* System Status */}
      <View style={styles.sectionContainer}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>État du système</Text>
          <View
            style={[
              styles.overallStatus,
              {
                backgroundColor: `${(SYSTEM_STATUS_CONFIG[systemStatus?.overall] || SYSTEM_STATUS_CONFIG.unknown).color}15`,
              },
            ]}
          >
            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor: (SYSTEM_STATUS_CONFIG[systemStatus?.overall] || SYSTEM_STATUS_CONFIG.unknown).color,
                },
              ]}
            />
            <Text
              style={[
                styles.overallStatusText,
                {
                  color: (SYSTEM_STATUS_CONFIG[systemStatus?.overall] || SYSTEM_STATUS_CONFIG.unknown).color,
                },
              ]}
            >
              {(SYSTEM_STATUS_CONFIG[systemStatus?.overall] || SYSTEM_STATUS_CONFIG.unknown).label}
            </Text>
          </View>
        </View>
        <View style={styles.systemStatusCard}>
          {systemStatusLoading ? (
            <View style={{ paddingVertical: 12, alignItems: 'center' }}>
              <ActivityIndicator size="small" color={COLORS.primary} />
            </View>
          ) : systemStatus.services.length ? (
            systemStatus.services.map((service, idx) => (
              <SystemStatusItem key={service.id || idx} service={service} />
            ))
          ) : (
            <Text style={{ color: COLORS.textSecondary, textAlign: 'center', paddingVertical: 8 }}>
              État du système indisponible pour le moment.
            </Text>
          )}
        </View>
      </View>

      {/* Popular FAQ */}
      <View style={styles.sectionContainer}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Questions fréquentes</Text>
          <TouchableOpacity onPress={() => setActiveTab('faq')}>
            <Text style={styles.seeAllText}>Voir tout</Text>
          </TouchableOpacity>
        </View>
        {MOCK_FAQ.slice(0, 3).map(faq => (
          <FAQItem 
            key={faq.id} 
            item={faq} 
            expanded={expandedFAQ === faq.id}
            onToggle={() => setExpandedFAQ(expandedFAQ === faq.id ? null : faq.id)}
          />
        ))}
      </View>

      {/* Feedback */}
      <View style={styles.sectionContainer}>
        <TouchableOpacity style={styles.feedbackCard} onPress={handleRateSupport}>
          <View style={styles.feedbackContent}>
            <MaterialCommunityIcons name="star-outline" size={28} color={COLORS.primary} />
            <View style={styles.feedbackText}>
              <Text style={styles.feedbackTitle}>Évaluer notre support</Text>
              <Text style={styles.feedbackSubtitle}>Votre avis nous aide à nous améliorer</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={20} color={COLORS.gray500} />
        </TouchableOpacity>
      </View>

      <View style={{ height: 100 }} />
    </ScrollView>
  );

  // Tickets Tab
  const renderTickets = () => (
    <View style={{ flex: 1 }}>
      {/* Filter */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterContainer}
        contentContainerStyle={styles.filterScrollContent}
      >
        {TICKET_STATUS_FILTERS.map(filter => (
          <TouchableOpacity
            key={filter.id}
            style={[styles.filterChip, ticketFilter === filter.id && styles.filterChipActive]}
            onPress={() => setTicketFilter(filter.id)}
            activeOpacity={0.8}
          >
            <View style={styles.filterChipTextRow}>
              <Text style={[styles.filterChipText, ticketFilter === filter.id && styles.filterChipTextActive]}>
                {filter.label}
              </Text>
              <Text style={[styles.filterChipCount, ticketFilter === filter.id && styles.filterChipCountActive]}>
                {ticketFilterCounts[filter.id] || 0}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <FlatList
        data={filteredTickets}
        keyExtractor={item => String(item.id)}
        renderItem={({ item }) => (
          <TicketCard ticket={item} onPress={() => handleOpenTicket(item)} />
        )}
        contentContainerStyle={styles.ticketsList}
        refreshing={ticketsLoading}
        onRefresh={loadTickets}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="ticket-outline" size={50} color={COLORS.gray600} />
            <Text style={styles.emptyStateText}>Aucun ticket trouvé</Text>
          </View>
        }
      />

      {/* FAB */}
      <TouchableOpacity 
        style={styles.fab}
        onPress={() => setNewTicketVisible(true)}
        activeOpacity={0.9}
      >
        <LinearGradient colors={[COLORS.gradientStart, COLORS.gradientEnd]} style={styles.fabGradient}>
          <Ionicons name="add" size={28} color={COLORS.black} />
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );

  // FAQ Tab
  const renderFAQ = () => (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.faqContainer}>
      {/* Categories */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.faqCategories}>
        {TICKET_CATEGORIES.map(cat => (
          <TouchableOpacity key={cat.id} style={styles.faqCategoryChip}>
            <MaterialCommunityIcons name={cat.icon} size={18} color={cat.color} />
            <Text style={styles.faqCategoryText}>{cat.name}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* FAQ List */}
      {filteredFAQ.map(faq => (
        <FAQItem 
          key={faq.id} 
          item={faq} 
          expanded={expandedFAQ === faq.id}
          onToggle={() => setExpandedFAQ(expandedFAQ === faq.id ? null : faq.id)}
        />
      ))}

      {/* Contact CTA */}
      <View style={styles.faqContactCard}>
        <MaterialCommunityIcons name="help-circle-outline" size={40} color={COLORS.primary} />
        <Text style={styles.faqContactTitle}>Vous n'avez pas trouvé votre réponse ?</Text>
        <Text style={styles.faqContactSubtitle}>Notre équipe est là pour vous aider</Text>
        <TouchableOpacity 
          style={styles.faqContactButton}
          onPress={() => setNewTicketVisible(true)}
        >
          <Text style={styles.faqContactButtonText}>Contacter le support</Text>
        </TouchableOpacity>
      </View>

      <View style={{ height: 40 }} />
    </ScrollView>
  );

  // Tutorials Tab
  const renderTutorials = () => (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.tutorialsContainer}>
      {/* Getting Started */}
      <View style={styles.tutorialSection}>
        <Text style={styles.tutorialSectionTitle}>🚀 Commencer avec Coifly</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {MOCK_TUTORIALS.filter(t => t.category === 'getting_started').map(tutorial => (
            <TutorialCard 
              key={tutorial.id} 
              tutorial={tutorial} 
              onPress={() => Alert.alert('Tutoriel', `Lecture de "${tutorial.title}"`)}
            />
          ))}
        </ScrollView>
      </View>

      {/* Advanced */}
      <View style={styles.tutorialSection}>
        <Text style={styles.tutorialSectionTitle}>⚡ Fonctionnalités avancées</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {MOCK_TUTORIALS.filter(t => t.category === 'advanced').map(tutorial => (
            <TutorialCard 
              key={tutorial.id} 
              tutorial={tutorial} 
              onPress={() => Alert.alert('Tutoriel', `Lecture de "${tutorial.title}"`)}
            />
          ))}
        </ScrollView>
      </View>

      {/* Resources */}
      <View style={styles.resourcesSection}>
        <Text style={styles.tutorialSectionTitle}>📚 Ressources</Text>
        
        <TouchableOpacity style={styles.resourceItem}>
          <View style={[styles.resourceIcon, { backgroundColor: COLORS.infoLight }]}>
            <MaterialCommunityIcons name="file-pdf-box" size={24} color={COLORS.info} />
          </View>
          <View style={styles.resourceInfo}>
            <Text style={styles.resourceTitle}>Guide utilisateur complet</Text>
            <Text style={styles.resourceMeta}>PDF • 2.4 MB</Text>
          </View>
          <Ionicons name="download-outline" size={22} color={COLORS.primary} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.resourceItem}>
          <View style={[styles.resourceIcon, { backgroundColor: COLORS.warningLight }]}>
            <MaterialCommunityIcons name="video" size={24} color={COLORS.warningDark} />
          </View>
          <View style={styles.resourceInfo}>
            <Text style={styles.resourceTitle}>Webinaires en replay</Text>
            <Text style={styles.resourceMeta}>12 vidéos disponibles</Text>
          </View>
          <Ionicons name="chevron-forward" size={22} color={COLORS.gray500} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.resourceItem}>
          <View style={[styles.resourceIcon, { backgroundColor: COLORS.warningLight }]}>
            <MaterialCommunityIcons name="certificate" size={24} color={COLORS.warning} />
          </View>
          <View style={styles.resourceInfo}>
            <Text style={styles.resourceTitle}>Certifications Coifly</Text>
            <Text style={styles.resourceMeta}>Obtenez vos badges pro</Text>
          </View>
          <Ionicons name="chevron-forward" size={22} color={COLORS.gray500} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.resourceItem}>
          <View style={[styles.resourceIcon, { backgroundColor: COLORS.successLight }]}>
            <MaterialCommunityIcons name="forum" size={24} color={COLORS.success} />
          </View>
          <View style={styles.resourceInfo}>
            <Text style={styles.resourceTitle}>Forum communautaire</Text>
            <Text style={styles.resourceMeta}>Échangez avec la communauté Coifly</Text>
          </View>
          <Ionicons name="chevron-forward" size={22} color={COLORS.gray500} />
        </TouchableOpacity>
      </View>

      <View style={{ height: 40 }} />
    </ScrollView>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.headerContainer}>
        <LinearGradient
          colors={[COLORS.surface, COLORS.surfaceElevated, COLORS.warningLight]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.header}
        >
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={COLORS.text} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <View style={styles.headerIcon}>
              <MaterialCommunityIcons name="headset" size={22} color={COLORS.primary} />
            </View>
            <View>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={styles.headerTitle}>Support</Text>
                <View style={styles.headerBadge}>
                  <Text style={styles.headerBadgeText}>24/7</Text>
                </View>
              </View>
              <Text style={styles.headerSubtitle}>Centre d'aide Coifly</Text>
            </View>
          </View>
          <TouchableOpacity 
            style={styles.headerAction}
            onPress={() => setNewTicketVisible(true)}
          >
            <Ionicons name="add-circle" size={28} color={COLORS.primary} />
          </TouchableOpacity>
        </LinearGradient>
      </View>

      {/* Search */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Ionicons name="search" size={20} color={COLORS.textSecondary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Rechercher une aide, FAQ, ticket..."
            placeholderTextColor={COLORS.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={20} color={COLORS.gray500} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Tabs */}
      <View style={styles.tabsContainer}>
        {[
          { id: 'dashboard', label: 'Accueil', icon: 'view-dashboard' },
          { id: 'tickets', label: 'Tickets', icon: 'ticket-outline' },
          { id: 'faq', label: 'FAQ', icon: 'frequently-asked-questions' },
          { id: 'tutorials', label: 'Guides', icon: 'school' },
        ].map(tab => (
          <TouchableOpacity
            key={tab.id}
            style={[styles.tab, activeTab === tab.id && styles.tabActive]}
            onPress={() => setActiveTab(tab.id)}
          >
            <MaterialCommunityIcons 
              name={tab.icon} 
              size={20} 
              color={activeTab === tab.id ? COLORS.primary : COLORS.textSecondary} 
            />
            <Text style={[styles.tabText, activeTab === tab.id && styles.tabTextActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Content */}
      <View style={styles.content}>
        {renderTabContent()}
      </View>

      {/* Ticket Detail Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={ticketDetailVisible}
        onRequestClose={handleCloseTicketDetail}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            {selectedTicket && (
              <>
                <View style={styles.modalHeader}>
                  <TouchableOpacity onPress={handleCloseTicketDetail}>
                    <Ionicons name="close" size={28} color={COLORS.text} />
                  </TouchableOpacity>
                  <Text style={styles.modalTitle}>{selectedTicket.id}</Text>
                  <TouchableOpacity>
                    <Ionicons name="ellipsis-vertical" size={24} color={COLORS.text} />
                  </TouchableOpacity>
                </View>

                <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
                  <Text style={styles.ticketDetailSubject}>{selectedTicket.subject}</Text>
                  
                  <View style={styles.ticketDetailMeta}>
                    <View style={styles.ticketDetailMetaItem}>
                      <Text style={styles.ticketDetailMetaLabel}>Statut</Text>
                      <View style={[styles.ticketStatusBadge, { backgroundColor: `${COLORS.primary}20` }]}>
                        <Text style={[styles.ticketStatusText, { color: COLORS.primary }]}>
                          {selectedTicket.status === 'open' ? 'Ouvert' : 
                           selectedTicket.status === 'in_progress' ? 'En cours' : 'Résolu'}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.ticketDetailMetaItem}>
                      <Text style={styles.ticketDetailMetaLabel}>Catégorie</Text>
                      <Text style={styles.ticketDetailMetaValue}>
                        {TICKET_CATEGORIES.find(c => c.id === selectedTicket.category)?.name}
                      </Text>
                    </View>
                    <View style={styles.ticketDetailMetaItem}>
                      <Text style={styles.ticketDetailMetaLabel}>Créé le</Text>
                      <Text style={styles.ticketDetailMetaValue}>
                        {new Date(selectedTicket.createdAt).toLocaleDateString()}
                      </Text>
                    </View>
                  </View>

                  {/* Messages */}
                  <View style={styles.messagesSection}>
                    <Text style={styles.messagesSectionTitle}>Conversation</Text>
                    {ticketDetailLoading ? (
                      <View style={{ paddingVertical: 20, alignItems: 'center' }}>
                        <ActivityIndicator size="small" color={COLORS.primary} />
                      </View>
                    ) : (selectedTicket.messages || []).length > 0 ? (
                      (selectedTicket.messages || []).map(msg => (
                        <View 
                          key={msg.id} 
                          style={[
                            styles.messageItem,
                            msg.from === 'user' ? styles.messageUser : styles.messageSupport
                          ]}
                        >
                          <View style={styles.messageHeader}>
                            <Text style={styles.messageSender}>
                              {msg.from === 'user' ? 'Vous' : 'Support Coifly'}
                            </Text>
                            <Text style={styles.messageDate}>
                              {new Date(msg.date).toLocaleString()}
                            </Text>
                          </View>
                          <Text style={styles.messageText}>{msg.text}</Text>
                        </View>
                      ))
                    ) : (
                      <Text style={[styles.emptyStateText, { paddingVertical: 12 }]}>Aucun message pour ce ticket.</Text>
                    )}
                  </View>

                  {/* Reply */}
                  {selectedTicket.status !== 'closed' && (
                    <View style={styles.replySection}>
                      <TextInput
                        style={styles.replyInput}
                        placeholder="Ajouter un commentaire..."
                        placeholderTextColor={COLORS.gray600}
                        multiline
                        value={replyMessage}
                        onChangeText={setReplyMessage}
                        editable={!replySending}
                      />
                      <TouchableOpacity style={styles.replyButton} onPress={handleSendReply} disabled={replySending}>
                        {replySending ? (
                          <ActivityIndicator size="small" color={COLORS.black} />
                        ) : (
                          <Ionicons name="send" size={20} color={COLORS.black} />
                        )}
                      </TouchableOpacity>
                    </View>
                  )}

                  <View style={{ height: 40 }} />
                </ScrollView>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* New Ticket Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={newTicketVisible}
        onRequestClose={() => setNewTicketVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={[styles.modalContent, { height: '90%' }]}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setNewTicketVisible(false)}>
                <Ionicons name="close" size={28} color={COLORS.text} />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Nouvelle demande</Text>
              <View style={{ width: 28 }} />
            </View>

            <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
              {/* Subject */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Sujet *</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="Décrivez brièvement votre problème"
                  placeholderTextColor={COLORS.gray600}
                  value={ticketForm.subject}
                  onChangeText={t => setTicketForm({...ticketForm, subject: t})}
                />
              </View>

              {/* Category */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Catégorie *</Text>
                <View style={styles.categoryGrid}>
                  {TICKET_CATEGORIES.map(cat => (
                    <TouchableOpacity
                      key={cat.id}
                      style={[
                        styles.categoryOption,
                        ticketForm.category === cat.id && styles.categoryOptionActive
                      ]}
                      onPress={() => setTicketForm({...ticketForm, category: cat.id})}
                    >
                      <MaterialCommunityIcons 
                        name={cat.icon} 
                        size={24} 
                        color={ticketForm.category === cat.id ? COLORS.black : cat.color} 
                      />
                      <Text style={[
                        styles.categoryOptionText,
                        ticketForm.category === cat.id && styles.categoryOptionTextActive
                      ]}>
                        {cat.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Description */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Description *</Text>
                <TextInput
                  style={[styles.formInput, { height: 120, textAlignVertical: 'top' }]}
                  placeholder="Décrivez votre problème en détail..."
                  placeholderTextColor={COLORS.gray600}
                  multiline
                  value={ticketForm.description}
                  onChangeText={t => setTicketForm({...ticketForm, description: t})}
                />
              </View>

              {/* Urgency */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Urgence</Text>
                <View style={styles.urgencyOptions}>
                  {URGENCY_LEVELS.map(level => (
                    <TouchableOpacity
                      key={level.id}
                      style={[
                        styles.urgencyOption,
                        ticketForm.urgency === level.id && { borderColor: level.color, backgroundColor: `${level.color}15` }
                      ]}
                      onPress={() => setTicketForm({...ticketForm, urgency: level.id})}
                    >
                      <View style={[styles.urgencyDot, { backgroundColor: level.color }]} />
                      <Text style={[
                        styles.urgencyOptionText,
                        ticketForm.urgency === level.id && { color: level.color }
                      ]}>
                        {level.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Attachment */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Pièce jointe (optionnel)</Text>
                <TouchableOpacity style={styles.attachmentButton}>
                  <Ionicons name="attach" size={22} color={COLORS.textSecondary} />
                  <Text style={styles.attachmentButtonText}>Ajouter un fichier</Text>
                </TouchableOpacity>
              </View>

              {/* Submit */}
              <TouchableOpacity style={styles.submitButton} onPress={handleSubmitTicket}>
                <Text style={styles.submitButtonText}>Envoyer la demande</Text>
              </TouchableOpacity>

              <View style={{ height: 40 }} />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

export default SupportScreen;
