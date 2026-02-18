import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StatusBar } from 'react-native';
import { MaterialIcons, Feather } from '@expo/vector-icons';

const COLORS = {
  white: '#FFFFFF',
  rosePastel: '#E06E6E',
  roseFonce: '#B33A3A',
  grisLight: '#E5E5E5',
  grisMoyen: '#777777',
  grisFonce: '#222222',
};

/**
 * Header avec menu hamburger et notifications
 */
const HomeHeader = ({ onMenuPress, onNotificationsPress, notificationCount = 0 }) => {
  return (
    <>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />
      <View style={styles.container}>
        {/* Logo à gauche */}
        <TouchableOpacity style={styles.logoButton}>
          <View style={styles.logoBadge}>
            <Text style={styles.logoText}>B</Text>
          </View>
        </TouchableOpacity>

        {/* Titre */}
        <View style={styles.titleWrapper}>
          <Text style={styles.title}>BeautyBooking</Text>
        </View>

        {/* Icons à droite */}
        <View style={styles.rightIcons}>
          {/* Notifications */}
          <TouchableOpacity
            style={styles.iconButton}
            onPress={onNotificationsPress}
          >
            <MaterialIcons name="notifications-none" size={24} color={COLORS.grisFonce} />
            {notificationCount > 0 && (
              <View style={styles.notificationBadge}>
                <Text style={styles.badgeText}>
                  {notificationCount > 9 ? '9+' : notificationCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>

          {/* Menu Hamburger */}
          <TouchableOpacity
            style={styles.iconButton}
            onPress={onMenuPress}
          >
            <Feather name="menu" size={24} color={COLORS.grisFonce} />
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
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.grisLight,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  logoButton: {
    marginRight: 12,
  },
  logoBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.rosePastel,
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
    color: COLORS.grisFonce,
  },
  rightIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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
    color: COLORS.grisFonce,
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
