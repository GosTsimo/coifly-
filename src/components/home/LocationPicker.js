import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

const COLORS = {
  white: '#FFFFFF',
  rosePastel: '#E06E6E',
  roseFonce: '#B33A3A',
  grisLight: '#E5E5E5',
  grisMoyen: '#777777',
  grisFonce: '#222222',
};

/**
 * Composant pour afficher et changer la localisation
 */
const LocationPicker = ({ location = 'Beni Mellal, Maroc', onChangePress }) => {
  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <MaterialIcons name="location-on" size={16} color={COLORS.rosePastel} />
        <Text style={styles.text}>{location}</Text>
      </View>
      <TouchableOpacity
        style={styles.button}
        onPress={onChangePress}
        activeOpacity={0.7}
      >
        <Text style={styles.buttonText}>Changer</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 16,
    marginVertical: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: COLORS.grisLight,
    borderRadius: 12,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 8,
  },
  text: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.grisFonce,
  },
  button: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: COLORS.rosePastel,
    borderRadius: 8,
    marginLeft: 10,
  },
  buttonText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.white,
  },
});

export default LocationPicker;
