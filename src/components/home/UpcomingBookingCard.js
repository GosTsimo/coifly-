import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const COLORS = {
  white: '#FFFFFF',
  rosePastel: '#E06E6E',
  roseFonce: '#B33A3A',
  roseLight: '#FDF5F5',
  grisLight: '#E5E5E5',
  grisMoyen: '#777777',
  grisFonce: '#222222',
};

/**
 * Card pour afficher le prochain rendez-vous
 */
const UpcomingBookingCard = ({ booking, onPress }) => {
  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    const options = { weekday: 'long', month: 'long', day: 'numeric' };
    return date.toLocaleDateString('fr-FR', options);
  };

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPress}
      activeOpacity={0.7}
    >
      {/* Icône calendrier + titre */}
      <View style={styles.header}>
        <MaterialCommunityIcons name="calendar-check" size={20} color={COLORS.roseFonce} />
        <Text style={styles.headerText}>Votre prochain rendez-vous</Text>
      </View>

      {/* Contenu principal */}
      <View style={styles.content}>
        {/* Salon et service */}
        <View>
          <Text style={styles.salonName}>{booking.salon_name}</Text>
          <Text style={styles.serviceName}>{booking.service_name}</Text>
          <Text style={styles.barberName}>Avec {booking.barber_name}</Text>
        </View>

        {/* Date et heure */}
        <View style={styles.dateTimeWrapper}>
          <View style={styles.dateTimeRow}>
            <MaterialCommunityIcons name="clock-outline" size={14} color={COLORS.grisFonce} />
            <Text style={styles.dateTime}>
              {booking.time} • {formatDate(booking.date)}
            </Text>
          </View>
        </View>
      </View>

      {/* Bouton voir détails */}
      <TouchableOpacity style={styles.detailsButton}>
        <Text style={styles.detailsButtonText}>Voir détails →</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    height: 250,
    marginHorizontal: 16,
    marginVertical: 10,
    paddingHorizontal: 14,
    paddingVertical: 27,
    backgroundColor: COLORS.roseLight,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.rosePastel,
    elevation: 2,
    shadowColor: COLORS.roseFonce,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 8,
  },
  calendarIcon: {
  },
  headerText: {
    fontSize: 19,
    fontWeight: '600',
    color: COLORS.roseFonce,
  },
  content: {
    marginBottom: 10,
  },
  salonName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.grisFonce,
    marginBottom: 2,
  },
  serviceName: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.grisFonce,
    marginBottom: 2,
  },
  barberName: {
    fontSize: 11,
    color: COLORS.grisMoyen,
    marginBottom: 6,
  },
  dateTimeWrapper: {
    marginTop: 8,
  },
  dateTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dateTime: {
    fontSize: 12,
    color: COLORS.grisFonce,
    fontWeight: '500',
  },
  detailsButton: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    backgroundColor: COLORS.rosePastel,
    borderRadius: 10,
    alignItems: 'center',
  },
  detailsButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.white,
  },
});

export default UpcomingBookingCard;
