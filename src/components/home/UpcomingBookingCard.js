import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';

const COLORS = {
  primary: '#c39c56',
  primaryLight: '#d4b875',
  primaryDark: '#b8893d',
  secondary: '#f59e0b',
  background: '#0B0B0F',
  surface: '#1C1C1E',
  surfaceLight: '#2C2C2E',
  surfaceElevated: '#3C3C3E',
  card: '#1E293B',
  white: '#FFFFFF',
  text: '#ffffff',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  success: '#10B981',
  border: '#2C2C2E',
  borderLight: '#3C3C3E',
};

/**
 * Card premium pour afficher le prochain rendez-vous
 */
const UpcomingBookingCard = ({ booking, onPress }) => {
  useEffect(() => {
    if (!booking) {
      console.warn('⚠️ [UpcomingBookingCard] booking est null/undefined');
      return;
    }

    const requiredFields = ['date', 'salon_name', 'service_name', 'time', 'barber_name'];
    const missingFields = requiredFields.filter(
      (field) => booking[field] === undefined || booking[field] === null || booking[field] === ''
    );

    console.log('🧾 [UpcomingBookingCard] booking reçu:', {
      id: booking.id,
      date: booking.date,
      salon_name: booking.salon_name,
      service_name: booking.service_name,
      time: booking.time,
      barber_name: booking.barber_name,
      keys: Object.keys(booking),
      missingFields,
    });

    if (missingFields.length > 0) {
      console.warn('⚠️ [UpcomingBookingCard] Données manquantes à l\'affichage:', missingFields);
    }
  }, [booking]);

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    const options = { weekday: 'long', month: 'long', day: 'numeric' };
    return date.toLocaleDateString('fr-FR', options);
  };

  const formatDay = (dateStr) => {
    const date = new Date(dateStr);
    return date.getDate();
  };

  const formatMonth = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('fr-FR', { month: 'short' }).toUpperCase();
  };

  const serviceLabel = booking?.service_name || booking?.service || 'Service non renseigne';
  const barberLabel =
    booking?.barber_name || booking?.barber_full_name || booking?.barber || 'Coiffeur non attribue';

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPress}
      activeOpacity={0.85}
    >
      {/* Gold accent bar */}
      <View style={styles.accentBar} />

      {/* Top row: title + badge */}
      <View style={styles.topRow}>
        <View style={styles.headerLeft}>
          <View style={styles.iconCircle}>
            <MaterialCommunityIcons name="calendar-check" size={18} color={COLORS.primary} />
          </View>
          <Text style={styles.headerText}>Prochain rendez-vous</Text>
        </View>
        <View style={styles.statusBadge}>
          <View style={styles.statusDot} />
          <Text style={styles.statusText}>Confirmé</Text>
        </View>
      </View>

      {/* Content row */}
      <View style={styles.contentRow}>
        {/* Date block */}
        <View style={styles.dateBlock}>
          <Text style={styles.dateDay}>{formatDay(booking.date)}</Text>
          <Text style={styles.dateMonth}>{formatMonth(booking.date)}</Text>
        </View>

        {/* Separator */}
        <View style={styles.verticalSeparator} />

        {/* Details */}
        <View style={styles.detailsCol}>
          <Text style={styles.salonName} numberOfLines={1}>{booking.salon_name}</Text>
          <Text style={styles.serviceName} numberOfLines={1}>{serviceLabel}</Text>

          <View style={styles.infoRow}>
            <MaterialCommunityIcons name="clock-outline" size={13} color={COLORS.primaryLight} />
            <Text style={styles.infoText}>{booking.time}</Text>
          </View>

          <View style={styles.infoRow}>
            <Ionicons name="person-outline" size={13} color={COLORS.primaryLight} />
            <Text style={styles.infoText}>{barberLabel}</Text>
          </View>
        </View>
      </View>

      {/* Bottom action */}
      <View style={styles.bottomRow}>
        <Text style={styles.fullDate}>{formatDate(booking.date)}</Text>
        <TouchableOpacity style={styles.detailsButton} onPress={onPress}>
          <Text style={styles.detailsButtonText}>Détails</Text>
          <Ionicons name="chevron-forward" size={14} color={COLORS.white} />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginVertical: 10,
    backgroundColor: COLORS.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(195, 156, 86, 0.2)',
    elevation: 6,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    overflow: 'hidden',
  },
  accentBar: {
    height: 3,
    backgroundColor: COLORS.primary,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(195, 156, 86, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textSecondary,
    letterSpacing: 0.2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    gap: 5,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.success,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.success,
    letterSpacing: 0.3,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  dateBlock: {
    width: 56,
    height: 60,
    borderRadius: 14,
    backgroundColor: 'rgba(195, 156, 86, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(195, 156, 86, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dateDay: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.primary,
    lineHeight: 28,
  },
  dateMonth: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primaryLight,
    letterSpacing: 1,
    marginTop: 1,
  },
  verticalSeparator: {
    width: 1,
    height: 48,
    backgroundColor: COLORS.borderLight,
    marginHorizontal: 14,
  },
  detailsCol: {
    flex: 1,
    gap: 3,
  },
  salonName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    letterSpacing: 0.2,
    marginBottom: 1,
  },
  serviceName: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  infoText: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.textMuted,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(195, 156, 86, 0.1)',
    backgroundColor: 'rgba(195, 156, 86, 0.04)',
  },
  fullDate: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.textMuted,
    textTransform: 'capitalize',
  },
  detailsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 7,
    paddingHorizontal: 16,
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    gap: 4,
  },
  detailsButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.white,
    letterSpacing: 0.3,
  },
});

export default UpcomingBookingCard;
