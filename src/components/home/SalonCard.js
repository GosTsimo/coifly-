import React, { useState, useRef } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import * as Animatable from 'react-native-animatable';

const { width: screenWidth } = Dimensions.get('window');

const COLORS = {
  white: '#FFFFFF',
  rosePastel: '#E06E6E',
  roseFonce: '#B33A3A',
  grisLight: '#E5E5E5',
  grisMoyen: '#777777',
  grisFonce: '#222222',
  red: '#E74C3C',
  green: '#27AE60',
};

const DEFAULT_SALON_IMAGE = 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=800';

/**
 * Card réutilisable pour afficher un salon
 * Avec design luxury soft, animations et accessibilité complète
 */
const SalonCard = ({ salon, onPress, onFavoritePress }) => {
  const [isFavorite, setIsFavorite] = useState(salon.is_favorite);
  const heartRef = useRef(null);

  // Calculer card width dynamiquement
  const cardWidth = Math.min(screenWidth * 0.95, 320);

  const handleCardPress = () => {
    // Haptic feedback au tap
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress?.();
  };

  const handleFavoritePress = () => {
    // Animation et haptic feedback
    heartRef.current?.bounce(500);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    setIsFavorite(!isFavorite);
    onFavoritePress?.(salon.id, !isFavorite);
  };

  // Vérifier si salon est populaire (>100 avis)
  const isPopular = salon.reviews_count > 100;

  return (
    <TouchableOpacity
      style={[styles.card, { width: cardWidth }]}
      onPress={handleCardPress}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={`${salon.name}, ${salon.rating} étoiles, ${salon.distance}`}
    >
      {/* Image */}
      <Image
        source={{ uri: (salon.image && salon.image.trim()) ? salon.image : DEFAULT_SALON_IMAGE }}
        style={styles.image}
        accessible={true}
        accessibilityLabel={`Photo du ${salon.name}`}
      />

      {/* Gradient Overlay */}
      <LinearGradient
        colors={['transparent', 'rgba(0, 0, 0, 0.3)', 'rgba(0, 0, 0, 0.5)']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={styles.gradientOverlay}
      >
        {/* Badge Status - Haut Gauche */}
        <View style={styles.badgeContainer}>
          <View style={[styles.badge, salon.is_open ? styles.badgeOpen : styles.badgeClosed]}>
            {salon.is_open && <View style={styles.pulseIndicator} />}
            <Text style={styles.badgeText}>
              {salon.is_open ? 'Ouvert' : 'Fermé'}
            </Text>
          </View>
        </View>

        {/* Badge Populaire */}
        {isPopular && (
          <View style={styles.popularBadge}>
            <MaterialCommunityIcons name="fire" size={14} color={COLORS.white} />
            <Text style={styles.popularText}>Populaire</Text>
          </View>
        )}

        {/* Favorite Button - Haut Droit */}
        <Animatable.View ref={heartRef} style={styles.favoriteButtonContainer}>
          <TouchableOpacity
            style={styles.favoriteButton}
            onPress={handleFavoritePress}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel={isFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
          >
            <MaterialCommunityIcons
              name={isFavorite ? 'heart' : 'heart-outline'}
              size={24}
              color={isFavorite ? '#FF4757' : COLORS.white}
            />
          </TouchableOpacity>
        </Animatable.View>

      </LinearGradient>

      {/* Infos en Bas - Fond blanc */}
      <View style={styles.info}>
        {/* Nom Salon */}
        <View style={styles.salonNameContainer}>
          <Text style={styles.salonName} numberOfLines={1}>
            {salon.name}
          </Text>
          <Text style={styles.address} numberOfLines={1}>
            {salon.address}
          </Text>
        </View>

        {/* Rating et distance */}
        <View style={styles.ratingRow}>
          <View style={styles.ratingSection}>
            <MaterialCommunityIcons name="star" size={14} color="#FFC107" />
            <Text style={styles.rating}>{salon.rating}</Text>
            <Text style={styles.reviews}>({salon.reviews_count})</Text>
          </View>
          <View style={styles.distanceSection}>
            <MaterialCommunityIcons name="map-marker-distance" size={12} color={COLORS.grisMoyen} />
            <Text style={styles.distance}>{salon.distance}</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    height: 325,
    borderRadius: 16, // ✅ Plus rond
    overflow: 'hidden',
    backgroundColor: COLORS.white,
    marginRight: 12, // ✅ Plus d'espace entre cards
    marginBottom: 4,
    // ✅ Shadow noire professionnelle
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
  },
  
  image: {
    width: '100%',
    height: 225,
    resizeMode: 'cover',
    backgroundColor: COLORS.grisLight, // ✅ Placeholder pendant chargement
  },
  
  gradientOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 90, // ✅ Ne couvre pas la section info
    flexDirection: 'column',
    justifyContent: 'space-between',
    paddingTop: 12,
    paddingHorizontal: 12,
    paddingBottom: 16, // ✅ Plus d'espace en bas
  },
  
  badgeContainer: {
    flexDirection: 'column', // ✅ Badges empilés verticalement
    alignItems: 'flex-start',
    gap: 8, // ✅ Espace entre badges
  },
  
  badge: {
    paddingHorizontal: 12, // ✅ Plus de padding
    paddingVertical: 6,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    // ✅ Background plus opaque pour meilleure lisibilité
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  
  badgeOpen: {
    backgroundColor: 'rgba(39, 174, 96, 0.95)', // ✅ Plus opaque
  },
  
  badgeClosed: {
    backgroundColor: 'rgba(231, 76, 60, 0.95)', // ✅ Plus opaque
  },
  
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.white,
    letterSpacing: 0.5, // ✅ Meilleure lisibilité
    textTransform: 'uppercase', // ✅ Plus professionnel
  },
  
  pulseIndicator: {
    width: 7, // ✅ Légèrement plus grand
    height: 7,
    borderRadius: 3.5,
    backgroundColor: COLORS.white,
    shadowColor: COLORS.white,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 3,
  },
  
  // ✅ Badge populaire repositionné
  popularBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 107, 107, 0.95)',
    marginTop: 8, // ✅ Sous le badge Ouvert/Fermé
    alignSelf: 'flex-start',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  
  popularText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.white,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  
  favoriteButtonContainer: {
    position: 'absolute',
    top: 12,
    right: 12,
    zIndex: 10,
  },
  
  favoriteButton: {
    width: 44, // ✅ Touch target optimal (44x44)
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.3)', // ✅ Plus visible
    borderRadius: 22,
    borderWidth: 1.5, // ✅ Border plus visible
    borderColor: 'rgba(255, 255, 255, 0.6)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  
  salonNameContainer: {
    marginBottom: 12, // ✅ Espace avant le rating
  },
  
  // ✅ NOM EN NOIR POUR MEILLEURE LISIBILITÉ
  salonName: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.grisFonce, // ✅ NOIR au lieu de blanc
    lineHeight: 24,
    marginBottom: 4,
    textShadowColor: 'transparent', // ✅ Pas de shadow nécessaire
  },
  
  // ✅ ADRESSE EN GRIS
  address: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.grisMoyen, // ✅ Gris moyen pour meilleure lisibilité
    lineHeight: 16,
    textShadowColor: 'transparent', // ✅ Pas de shadow
  },
  
  // ✅ SECTION INFO PLUS AÉRÉE
  info: {
    paddingHorizontal: 16, // ✅ Plus de padding
    paddingVertical: 14,
    backgroundColor: COLORS.white,
    minHeight: 90, // ✅ Plus de hauteur
    justifyContent: 'center',
    borderTopWidth: 1, // ✅ Séparation subtile
    borderTopColor: 'rgba(0, 0, 0, 0.05)',
  },
  
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  
  ratingSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5, // ✅ Plus d'espace
    flex: 1,
  },
  
  rating: {
    fontSize: 14, // ✅ Plus grand
    fontWeight: '700',
    color: COLORS.grisFonce,
    marginLeft: 2,
  },
  
  reviews: {
    fontSize: 13, // ✅ Légèrement plus grand
    color: COLORS.grisMoyen,
    fontWeight: '500',
  },
  
  // ✅ DIVIDER ENTRE RATING ET DISTANCE
  distanceSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingLeft: 12, // ✅ Séparation visuelle
    borderLeftWidth: 1,
    borderLeftColor: COLORS.grisLight,
  },
  
  distance: {
    fontSize: 13, // ✅ Plus grand
    fontWeight: '600',
    color: COLORS.roseFonce, // ✅ Rose foncé pour plus de contraste
  },
});

export default SalonCard;
