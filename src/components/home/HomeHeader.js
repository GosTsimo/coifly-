import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StatusBar } from 'react-native';
import { MaterialIcons, Feather } from '@expo/vector-icons';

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
  text: '#ffffff',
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

/**
 * Header avec menu hamburger et notifications
 */
const HomeHeader = ({ onMenuPress, onNotificationsPress, notificationCount = 0, userName = '' }) => {
  const userInitial = (userName || '').trim().charAt(0).toUpperCase() || 'U';

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />
      <View style={styles.container}>
        {/* Menu Hamburger à gauche */}
        <TouchableOpacity
          style={styles.iconButton}
          onPress={onMenuPress}
        >
          <Feather name="menu" size={24} color={COLORS.text} />
        </TouchableOpacity>

        {/* Titre */}
        <View style={styles.titleWrapper}>
          <Text style={styles.title}>Coifly</Text>
        </View>

        {/* Icons à droite */}
        <View style={styles.rightIcons}>
          {/* Notifications */}
          <TouchableOpacity
            style={styles.iconButton}
            onPress={onNotificationsPress}
          >
            <MaterialIcons name="notifications-none" size={24} color={COLORS.text} />
            {notificationCount > 0 && (
              <View style={styles.notificationBadge}>
                <Text style={styles.badgeText}>
                  {notificationCount > 9 ? '9+' : notificationCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>

          {/* Logo */}
          <TouchableOpacity style={styles.rightLogoButton}>
            <View style={styles.logoBadge}>
              <Text style={styles.logoText}>{userInitial}</Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    height: 100,
    paddingTop: 25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  logoBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoText: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.white,
  },
  titleWrapper: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  rightIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rightLogoButton: {
    marginLeft: 2,
  },
  iconButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  notificationIcon: {
    fontSize: 20,
  },
  hamburgerIcon: {
    fontSize: 20,
    color: COLORS.text,
  },
  notificationBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: '#E74C3C',
    borderRadius: 10,
    paddingHorizontal: 5,
    paddingVertical: 2,
    minWidth: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.white,
  },
});

export default HomeHeader;
