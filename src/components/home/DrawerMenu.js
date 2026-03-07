import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialIcons, MaterialCommunityIcons } from '@expo/vector-icons';
import { getCachedUserRoles } from '../../services/homeService';

const COLORS = {
  // — Brand Core —
  primary: '#D4A84B',        // Or Marocain
  primaryLight: '#F0C96A',   // Or Clair
  primaryDark: '#B8903A',    // Or Marocain profond
  transparentPrimary: 'rgba(0, 0, 0, 0)',

  // — Fonds & Surfaces —
  background: '#000000',     // Surface 1
  surface: '#1E1E1E',        // Surface 2
  surfaceElevated: '#2A2A2A',// Surface 3
  card: '#1E1E1E',           // Surface 2

  // — Textes —
  white: '#F5ECD7',          // Crème Sable
  text: '#F5ECD7',           // Crème Sable — texte principal
  textSecondary: '#9A8F88',  // Gris 2
  textMuted: '#6B6460',      // Gris Chaud
  textDisabled: '#4A4440',

  // — Statuts —
  success: '#2ECC71',        // Vert Actif
  successLight: 'rgba(46, 204, 113, 0.12)',
  error: '#C44B2B',          // Cuivre Rouille
  errorLight: 'rgba(196, 75, 43, 0.12)',
  warning: '#F0C96A',        // Or Clair
  info: '#1A6B6B',           // Vert Menthe

  // — Accents —
  teal: '#1A6B6B',           // Vert Menthe
  copper: '#C44B2B',         // Cuivre Rouille
  black: '#0D0D0D',          // Noir Abyssal

  // — Bordures & Séparateurs —
  border: '#2A2A2A',         // Surface 3
  borderLight: '#333333',
  divider: '#2A2A2A',

  // — Utilitaires —
  transparent: 'rgba(0, 0, 0, 0)',
  overlay: 'rgba(13, 13, 13, 0.82)',
  shadow: 'rgba(0, 0, 0, 0.45)',
};

/**
 * Menu hamburger (Drawer Navigation)
 */
const DrawerMenu = ({
  isVisible,
  onClose,
  user,
  onNavigate,
  bookingCount = 0,
  notificationCount = 0,
  navigation,
}) => {
  const [userRoles, setUserRoles] = useState([]);
  
  // Charger les rôles au montage
  useEffect(() => {
    if (isVisible) {
      loadUserRoles();
    }
  }, [isVisible]);
  
  const loadUserRoles = async () => {
    try {
      const roles = await getCachedUserRoles();
      setUserRoles(roles || []);
      console.log('[DrawerMenu] Rôles chargés:', roles);
    } catch (error) {
      console.error('[DrawerMenu] Erreur chargement rôles:', error);
    }
  };
  
  if (!isVisible) return null;

  const menuItems = [
    { id: 'home', label: 'Accueil', icon: 'home' },
    { id: 'bookings', label: 'Mes réservations', icon: 'calendar-today', badge: bookingCount },
    { id: 'search', label: 'Rechercher des salons', icon: 'search' },
    { id: 'profile', label: 'Mon profil', icon: 'person' },
    { id: 'notifications', label: 'Notifications', icon: 'notifications', badge: notificationCount },
    { id: 'settings', label: 'Paramètres', icon: 'settings' },
    { id: 'help', label: 'Aide & Support', icon: 'help' },
  ];

  const handleNavigate = (screenId) => {
    if (screenId === 'search') {
      onClose();
      navigation?.navigate('SalonSearch');
    } else {
      onNavigate(screenId);
      onClose();
    }
  };
  const handleSwitchRole = async (role) => {
    /**
     * Vérification des rôles pour les changements de rôle
     */
    if (role === 'salonOwner') {
      // Vérifier si l'utilisateur a le rôle 'salon_owner'
      const hasSalonOwnerRole = userRoles.some(r => 
        (typeof r === 'string' && r === 'salon_owner') || 
        (typeof r === 'object' && r?.name === 'salon_owner')
      );
      
      if (!hasSalonOwnerRole) {
        // L'utilisateur n'a pas le rôle - naviguer vers l'onboarding
        console.log('[DrawerMenu] Rôle salon_owner non détecté, redirection vers SalonOnboarding');
        onClose();
        navigation?.navigate('SalonOnboarding');
        return;
      }
      
      // L'utilisateur a le rôle - vérifier les salons
      try {
        const salonsJson = await AsyncStorage.getItem('user_salons');
        const salons = salonsJson ? JSON.parse(salonsJson) : [];
        
        console.log('📝 [DrawerMenu] Données brutes depuis AsyncStorage:', {
          salonsJson,
          salons,
        });
        
        console.log('[DrawerMenu] Salons de l\'utilisateur:', {
          count: salons.length,
          salons: salons.map(s => ({
            id: s.id,
            name: s.name,
            status: s.status,
            allProperties: Object.keys(s),
          })),
        });
        
        if (!salons || salons.length === 0) {
          // Aucun salon - naviguer vers SalonOnboarding
          console.log('[DrawerMenu] Aucun salon trouvé, redirection vers SalonOnboarding');
          Alert.alert(
            'Aucun salon',
            'Vous n\'avez pas encore créé de salon. Créez-en un maintenant!',
            [{ text: 'OK', onPress: () => {} }]
          );
          onClose();
          navigation?.navigate('SalonOnboarding');
          return;
        }
        
        // Chercher un salon actif/approuvé
        console.log('🔍 [DrawerMenu] Recherche d\'un salon actif parmi:', salons.map(s => ({ id: s.id, name: s.name, status: s.status })));
        const activeSalon = salons.find(s => s.status === 'approved' || s.status === 'active');
        
        if (activeSalon) {
          // Salon actif trouvé - naviguer vers SalonOwnerHomeScreen
          console.log('[DrawerMenu] ✅ Salon actif trouvé, redirection vers SalonOwnerHomeScreen:', {
            salonId: activeSalon.id,
            salonName: activeSalon.name,
            status: activeSalon.status,
          });
          onClose();
          navigation?.navigate('SalonOwnerHome', { salonId: activeSalon.id });
        } else {
          // Aucun salon actif - proposer le première salon ou onboarding
          const firstSalon = salons[0];
          console.log('[DrawerMenu] ⏳ Pas de salon actif, redirection vers le premier salon:', {
            salonId: firstSalon.id,
            salonName: firstSalon.name,
            status: firstSalon.status,
          });
          Alert.alert(
            'Salon en attente',
            `Votre salon "${firstSalon.name}" est en attente de validation. Vous serez notifié dès qu'il sera approuvé.`,
            [{ text: 'OK', onPress: () => {} }]
          );
          onClose();
          navigation?.navigate('SalonOwnerHome', { salonId: firstSalon.id });
        }
      } catch (error) {
        console.error('[DrawerMenu] Erreur lors de la récupération des salons:', error);
        Alert.alert('Erreur', 'Impossible de récupérer vos salons.');
        onClose();
      }
    } else if (role === 'barber') {
      // Vérifier si l'utilisateur a le rôle 'barber'
      const hasBarberRole = userRoles.some(r => 
        (typeof r === 'string' && r === 'barber') || 
        (typeof r === 'object' && r?.name === 'barber')
      );
      
      console.log('[DrawerMenu] 🔍 Vérification rôle barber:', {
        hasBarberRole,
        userRoles,
      });
      
      if (!hasBarberRole) {
        // L'utilisateur n'a pas le rôle barber - naviguer vers l'onboarding
        console.log('[DrawerMenu] ❌ Rôle barber non détecté, redirection vers BarberOnboarding');
        onClose();
        navigation?.navigate('BarberOnboarding');
        return;
      }
      
      // L'utilisateur a le rôle barber - récupérer le salon assigné depuis barber_salon
      try {
        const barberSalonJson = await AsyncStorage.getItem('barber_salon');
        const barberSalon = barberSalonJson ? JSON.parse(barberSalonJson) : null;
        
        console.log('[DrawerMenu] 📝 Données barber_salon depuis AsyncStorage:', {
          barberSalonJson,
          barberSalon,
          hasSalonId: !!barberSalon?.id,
          salonDetails: barberSalon ? {
            id: barberSalon.id,
            name: barberSalon.name,
            barber_id: barberSalon.barber_id,
            status: barberSalon.status,
          } : null,
        });
        
        if (barberSalon && barberSalon.id) {
          // Salon assigné trouvé - naviguer vers BarberHome avec salonId
          console.log('[DrawerMenu] ✅ Salon coiffeur assigné trouvé, redirection vers BarberHome:', {
            salonId: barberSalon.id,
            salonName: barberSalon.name,
            barberId: barberSalon.barber_id,
            status: barberSalon.status,
          });
          onClose();
          navigation?.navigate('BarberHome', { salonId: barberSalon.id });
        } else {
          // Pas de salon assigné - naviguer vers l'onboarding
          console.log('[DrawerMenu] ⚠️ Aucun salon coiffeur assigné, redirection vers BarberOnboarding:', {
            barberSalon,
          });
          Alert.alert(
            'Aucun salon assigné',
            'Vous n\'êtes pas encore associé à un salon. Complétez votre inscription de coiffeur.',
            [{ text: 'OK' }]
          );
          onClose();
          navigation?.navigate('BarberOnboarding');
        }
      } catch (error) {
        console.error('[DrawerMenu] ❌ Erreur lors de la récupération des données barber_salon:', error);
        Alert.alert('Erreur', 'Impossible de récupérer vos données de salon coiffeur.');
        onClose();
      }
    } else {
      // Pour les autres rôles
      onNavigate(`switchRole:${role}`);
      onClose();
    }
  };

  return (
    <>
      {/* Overlay */}
      <TouchableOpacity
        style={styles.overlay}
        onPress={onClose}
        activeOpacity={0.3}
      />

      {/* Drawer */}
      <SafeAreaView style={styles.drawer}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 30 }}>
          {/* Header avec profil - Design premium */}
          <View style={styles.drawerHeader}>
            {/* Decorative accent line */}
            <View style={styles.headerAccentLine} />

            {/* Avatar avec anneau doré */}
            <View style={styles.avatarWrapper}>
              <View style={styles.avatarRing}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarInitial}>
                    {user?.name?.charAt(0).toUpperCase()}
                  </Text>
                </View>
              </View>
              {/* Status indicator */}
              <View style={styles.onlineIndicator} />
            </View>

            {/* Infos utilisateur */}
            <Text style={styles.userName}>{user?.name || 'Utilisateur'}</Text>
            <Text style={styles.userEmail}>
              {user?.email || user?.phone || 'contact@example.com'}
            </Text>

            {/* Role badge */}
            <View style={styles.roleBadge}>
              <MaterialCommunityIcons name="crown" size={12} color={COLORS.primaryDark} />
              <Text style={styles.roleBadgeText}>Client</Text>
            </View>
          </View>

          {/* Role Switch Buttons - Design amélioré */}
          <View style={styles.roleSwitchSection}>
            <Text style={styles.roleSwitchTitle}>Changer de mode</Text>
            <TouchableOpacity
              style={styles.roleSwitchBtn}
              onPress={() => handleSwitchRole('salonOwner')}
              activeOpacity={0.7}
            >
              <View style={styles.roleSwitchIconWrapper}>
                <MaterialCommunityIcons name="store" size={20} />
              </View>
              <View style={styles.roleSwitchTextWrapper}>
                <Text style={styles.roleSwitchBtnText}>Propriétaire Salon</Text>
                <Text style={styles.roleSwitchBtnSubtext}>Gérez votre établissement</Text>
              </View>
              <MaterialIcons name="chevron-right" size={22}  />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.roleSwitchBtn]}
              onPress={() => handleSwitchRole('barber')}
              activeOpacity={0.7}
            >
              <View style={[styles.roleSwitchIconWrapper]}>
                <MaterialCommunityIcons name="scissors-cutting" size={20}  />
              </View>
              <View style={styles.roleSwitchTextWrapper}>
                <Text style={styles.roleSwitchBtnTextSecondary}>Barber / Coiffeur</Text>
                <Text style={styles.roleSwitchBtnSubtextSecondary}>Accédez à votre planning</Text>
              </View>
              <MaterialIcons name="chevron-right" size={22} color={COLORS.primary} />
            </TouchableOpacity>
          </View>

          {/* Divider élégant */}
          <View style={styles.dividerWrapper}>
            <View style={styles.dividerLine} />
            <View style={styles.dividerDot} />
            <View style={styles.dividerLine} />
          </View>

          {/* Menu items - Design amélioré */}
          <View style={styles.menuList}>
            {menuItems.map((item, index) => {
              const isActive = index === 0;
              return (
                <TouchableOpacity
                  key={item.id}
                  style={[
                    styles.menuItem,
                    isActive && styles.menuItemActive,
                  ]}
                  onPress={() => handleNavigate(item.id)}
                  activeOpacity={0.6}
                >
                  <View style={[
                    styles.menuIconWrapper,
                    isActive && styles.menuIconWrapperActive,
                  ]}>
                    <MaterialIcons
                      name={item.icon}
                      size={22}
                      color={isActive ? COLORS.white : COLORS.textMuted}
                    />
                  </View>
                  <Text style={[
                    styles.menuLabel,
                    isActive && styles.menuLabelActive,
                  ]}>
                    {item.label}
                  </Text>
                  {item.badge && item.badge > 0 ? (
                    <View style={styles.menuBadge}>
                      <Text style={styles.menuBadgeText}>{item.badge}</Text>
                    </View>
                  ) : (
                    !isActive && (
                      <MaterialIcons name="chevron-right" size={18} color={COLORS.surfaceElevated} />
                    )
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Divider élégant */}
          <View style={styles.dividerWrapper}>
            <View style={styles.dividerLine} />
            <View style={styles.dividerDot} />
            <View style={styles.dividerLine} />
          </View>

          {/* Logout - Design amélioré */}
          <TouchableOpacity
            style={styles.logoutButton}
            onPress={() => handleNavigate('logout')}
            activeOpacity={0.6}
          >
            <View style={styles.logoutIconWrapper}>
              <MaterialIcons name="logout" size={20} color={COLORS.error} />
            </View>
            <Text style={styles.logoutText}>Déconnexion</Text>
          </TouchableOpacity>

          {/* Footer branding */}
          <View style={styles.drawerFooter}>
            <Text style={styles.footerBrand}>Coifly</Text>
            <Text style={styles.footerVersion}>v1.0.0</Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(13, 13, 13, 0.75)',
    zIndex: 98,
  },
  drawer: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: '85%',
    maxWidth: 320,
    backgroundColor: COLORS.background,
    zIndex: 99,
    elevation: 10,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
  },

  // ── Header ────────────────────────────────────────────
  drawerHeader: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 24,
    paddingTop: 50,
    paddingBottom: 24,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212, 168, 75, 0.18)',
    overflow: 'hidden',
  },
  headerAccentLine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: COLORS.primary,
  },
  avatarWrapper: {
    marginBottom: 16,
    position: 'relative',
  },
  avatarRing: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 2.5,
    borderColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  avatar: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: COLORS.surfaceElevated,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitial: {
    fontSize: 34,
    fontWeight: '700',
    color: COLORS.primary,
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: COLORS.success,
    borderWidth: 3,
    borderColor: COLORS.surface,
  },
  userName: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.white,
    marginBottom: 4,
    letterSpacing: 0.3,
  },
  userEmail: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 12,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(212, 168, 75, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    gap: 5,
  },
  roleBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.primaryLight,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },

  // ── Role Switch ────────────────────────────────────────
  roleSwitchSection: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 8,
  },
  roleSwitchTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: 12,
    marginLeft: 4,
  },
  roleSwitchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: 'rgba(212, 168, 75, 0.12)',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(212, 168, 75, 0.28)',
  },
  roleSwitchBtnSecondary: {
    backgroundColor: 'rgba(42, 42, 42, 0.7)',
    borderWidth: 1,
    borderColor: 'rgba(212, 168, 75, 0.18)',
    marginBottom: 0,
  },
  roleSwitchIconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  roleSwitchIconSecondary: {
    backgroundColor: 'rgba(212, 168, 75, 0.15)',
  },
  roleSwitchTextWrapper: {
    flex: 1,
    marginLeft: 12,
  },
  roleSwitchBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.white,
  },
  roleSwitchBtnSubtext: {
    fontSize: 11,
    fontWeight: '400',
    color: COLORS.textMuted,
    marginTop: 2,
  },
  roleSwitchBtnTextSecondary: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primaryLight,
  },
  roleSwitchBtnSubtextSecondary: {
    fontSize: 11,
    fontWeight: '400',
    color: COLORS.textMuted,
    marginTop: 2,
  },

  // ── Divider ────────────────────────────────────────────
  dividerWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginVertical: 10,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(212, 168, 75, 0.12)',
  },
  dividerDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(212, 168, 75, 0.35)',
    marginHorizontal: 10,
  },

  // ── Menu Items ─────────────────────────────────────────
  menuList: {
    paddingVertical: 4,
    paddingHorizontal: 12,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 13,
    marginVertical: 2,
    borderRadius: 14,
  },
  menuItemActive: {
    backgroundColor: 'rgba(212, 168, 75, 0.13)',
    borderWidth: 1,
    borderColor: 'rgba(212, 168, 75, 0.25)',
  },
  menuIconWrapper: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: 'rgba(245, 236, 215, 0.05)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuIconWrapperActive: {
    backgroundColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 4,
  },
  menuLabel: {
    fontSize: 15,
    color: COLORS.textSecondary,
    fontWeight: '500',
    flex: 1,
    marginLeft: 14,
  },
  menuLabelActive: {
    color: COLORS.white,
    fontWeight: '600',
  },
  menuBadge: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 3,
    minWidth: 26,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 2,
  },
  menuBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.white,
  },

  // ── Logout ─────────────────────────────────────────────
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 13,
    marginHorizontal: 12,
    marginVertical: 4,
    borderRadius: 14,
    backgroundColor: 'rgba(68, 23, 10, 0.35)',
    borderWidth: 1,
    borderColor: 'rgba(196, 75, 43, 0.18)',
  },
  logoutIconWrapper: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: 'rgba(196, 75, 43, 0.14)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoutText: {
    fontSize: 15,
    color: COLORS.error,
    fontWeight: '600',
    marginLeft: 14,
  },

  // ── Footer ─────────────────────────────────────────────
  drawerFooter: {
    alignItems: 'center',
    paddingVertical: 20,
    marginTop: 10,
  },
  footerBrand: {
    fontSize: 15,
    fontWeight: '800',
    color: 'rgba(212, 169, 75, 0.64)',
    letterSpacing: 3,
    textTransform: 'uppercase',
  },
  footerVersion: {
    fontSize: 10,
    color: 'rgba(245, 236, 215, 0.2)',
    marginTop: 4,
  },
});

export default DrawerMenu;
