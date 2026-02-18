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
  white: '#FFFFFF',
  rosePastel: '#E06E6E',
  roseFonce: '#B33A3A',
  roseLight: '#FDF5F5',
  grisLight: '#E5E5E5',
  grisMoyen: '#777777',
  grisFonce: '#222222',
  red: '#E74C3C',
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
        <ScrollView showsVerticalScrollIndicator={false}>
          {/* Header avec profil */}
          <View style={styles.drawerHeader}>
            {/* Avatar */}
            <View style={styles.avatarWrapper}>
              <View style={styles.avatar}>
                <Text style={styles.avatarInitial}>
                  {user?.name?.charAt(0).toUpperCase()}
                </Text>
              </View>
            </View>

            {/* Infos utilisateur */}
            <Text style={styles.userName}>{user?.name || 'Utilisateur'}</Text>
            <Text style={styles.userEmail}>
              {user?.email || user?.phone || 'contact@example.com'}
            </Text>
          </View>

          {/* Role Switch Buttons */}
          <View style={styles.roleSwitchSection}>
            <TouchableOpacity
              style={styles.roleSwitchBtn}
              onPress={() => handleSwitchRole('salonOwner')}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons name="store" size={18} color={COLORS.white} />
              <Text style={styles.roleSwitchBtnText}>Propriétaire Salon</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.roleSwitchBtn, styles.roleSwitchBtnSecondary]}
              onPress={() => handleSwitchRole('barber')}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons name="scissors-cutting" size={18} color={COLORS.roseFonce} />
              <Text style={styles.roleSwitchBtnTextSecondary}>Barber/Coiffeur</Text>
            </TouchableOpacity>
          </View>

          {/* Divider */}
          <View style={styles.divider} />

          {/* Menu items */}
          <View style={styles.menuList}>
            {menuItems.map((item, index) => (
              <TouchableOpacity
                key={item.id}
                style={[
                  styles.menuItem,
                  index === 0 && styles.menuItemActive,
                ]}
                onPress={() => handleNavigate(item.id)}
              >
                <MaterialIcons name={item.icon} size={24} color={index === 0 ? COLORS.roseFonce : COLORS.grisFonce} />
                <Text style={[styles.menuLabel, index === 0 && { color: COLORS.roseFonce }]}>
                  {item.label}
                </Text>
                {item.badge && item.badge > 0 && (
                  <View style={styles.menuBadge}>
                    <Text style={styles.menuBadgeText}>{item.badge}</Text>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </View>

          {/* Divider */}
          <View style={styles.divider} />

          {/* Logout */}
          <TouchableOpacity
            style={styles.logoutButton}
            onPress={() => handleNavigate('logout')}
          >
            <MaterialIcons name="logout" size={24} color={COLORS.red} />
            <Text style={styles.logoutText}>Déconnexion</Text>
          </TouchableOpacity>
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
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    zIndex: 98,
  },
  drawer: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: '85%',
    maxWidth: 320,
    backgroundColor: COLORS.white,
    zIndex: 99,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  drawerHeader: {
    backgroundColor: COLORS.rosePastel,
    paddingHorizontal: 24,
    paddingVertical: 24,
    alignItems: 'center',
  },
  avatarWrapper: {
    marginBottom: 16,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.roseFonce,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitial: {
    fontSize: 32,
    fontWeight: '700',
    color: COLORS.white,
  },
  userName: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.white,
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  menuList: {
    paddingVertical: 8,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
    marginHorizontal: 12,
    marginVertical: 2,
    borderRadius: 12,
  },
  menuItemActive: {
    backgroundColor: COLORS.roseLight,
  },
  menuLabel: {
    fontSize: 16,
    color: COLORS.grisFonce,
    fontWeight: '500',
    flex: 1,
    marginLeft: 16,
  },
  menuBadge: {
    backgroundColor: COLORS.rosePastel,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
    minWidth: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.white,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.grisLight,
    marginVertical: 8,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
    marginHorizontal: 12,
    marginVertical: 8,
    borderRadius: 12,
  },
  logoutText: {
    fontSize: 16,
    color: COLORS.red,
    fontWeight: '600',
    marginLeft: 16,
  },
  roleSwitchSection: {
    paddingHorizontal: 12,
    paddingVertical: 16,
  },
  roleSwitchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: COLORS.roseFonce,
    marginBottom: 10,
  },
  roleSwitchBtnSecondary: {
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.roseFonce,
    marginBottom: 0,
  },
  roleSwitchBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.white,
    marginLeft: 8,
  },
  roleSwitchBtnTextSecondary: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.roseFonce,
    marginLeft: 8,
  },
});

export default DrawerMenu;
