/**
 * Données de test pour HomeScreen
 */

export const mockUser = {
  id: 1,
  name: 'Amina Bennani',
  email: 'amina.bennani@example.com',
  phone: '+212 6 12 34 56 78',
  photo_url: 'https://i.pravatar.cc/150?img=5',
};

export const mockSalons = [
  {
    id: 1,
    name: 'Salon Élégance',
    address: 'Avenue Hassan II, Beni Mellal',
    image: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=800',
    rating: 4.8,
    reviews_count: 156,
    distance: '1.2 km',
    is_open: true,
    is_favorite: false,
  },
  {
    id: 2,
    name: 'Beauty Palace',
    address: 'Quartier Administratif',
    image: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=800',
    rating: 4.6,
    reviews_count: 89,
    distance: '2.5 km',
    is_open: true,
    is_favorite: true,
  },
  {
    id: 3,
    name: 'Style & Co',
    address: 'Centre Ville',
    image: 'https://images.unsplash.com/photo-1562322140-8baeececf3df?w=800',
    rating: 4.9,
    reviews_count: 203,
    distance: '0.8 km',
    is_open: false,
    is_favorite: false,
  },
  {
    id: 4,
    name: 'Glamour Studio',
    address: 'Hay Massira',
    image: 'https://images.unsplash.com/photo-1633681926022-84c23e8cb2d6?w=800',
    rating: 4.7,
    reviews_count: 134,
    distance: '3.1 km',
    is_open: true,
    is_favorite: true,
  },
];





export const mockFavorites = [mockSalons[1], mockSalons[3]];

/**
 * Données de test pour SalonDetailScreen
 */
export const mockSalonDetail = {
  id: 1,
  name: 'Salon Beauty Luxe',
  rating: 4.8,
  reviews_count: 124,
  distance: '1.2 km',
  address: '12 Rue Hassan II, Casablanca',
  phone: '+212 5 22 33 44 55',
  is_open: true,
  open_today: '09:00 - 19:00',
  is_favorite: false,
  images: [
    'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=800',
    'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=800',
    'https://images.unsplash.com/photo-1562322140-8baeececf3df?w=800',
    'https://images.unsplash.com/photo-1633681926022-84c23e8cb2d6?w=800',
    'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=800',
  ],
  gallery: [
    'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=400',
    'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=400',
    'https://images.unsplash.com/photo-1562322140-8baeececf3df?w=400',
    'https://images.unsplash.com/photo-1633681926022-84c23e8cb2d6?w=400',
    'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=400',
    'https://images.unsplash.com/photo-1600948836101-f9ffda59d250?w=400',
  ],
  schedule: [
    { day: 'Lundi', hours: '9h - 19h' },
    { day: 'Mardi', hours: '9h - 19h' },
    { day: 'Mercredi', hours: '9h - 19h' },
    { day: 'Jeudi', hours: '9h - 19h' },
    { day: 'Vendredi', hours: '9h - 20h' },
    { day: 'Samedi', hours: '9h - 20h' },
    { day: 'Dimanche', hours: 'Fermé' },
  ],
  latitude: 33.5731,
  longitude: -7.5898,
};

export const mockServices = [
  { id: 1, name: 'Coupe femme', price: 120, duration: 45, icon: 'content-cut' },
  { id: 2, name: 'Brushing', price: 100, duration: 40, icon: 'hair-dryer' },
  { id: 3, name: 'Coloration', price: 300, duration: 90, icon: 'palette' },
  { id: 4, name: 'Manucure', price: 80, duration: 30, icon: 'hand-back-right' },
  { id: 5, name: 'Massage visage', price: 150, duration: 60, icon: 'face-woman' },
];

export const mockBarbers = [
  { id: 1, name: 'Sara', specialty: 'Coloration', rating: 4.9, photo: 'https://i.pravatar.cc/150?img=1' },
  { id: 2, name: 'Nadia', specialty: 'Brushing', rating: 4.7, photo: 'https://i.pravatar.cc/150?img=9' },
  { id: 3, name: 'Lina', specialty: 'Manucure', rating: 4.8, photo: 'https://i.pravatar.cc/150?img=16' },
];

export const mockReviews = [
  { id: 1, user: 'Imane', rating: 5, comment: 'Très professionnel, je recommande vivement !', date: '2026-01-20' },
  { id: 2, user: 'Salma', rating: 4, comment: 'Salon propre et service rapide.', date: '2026-01-15' },
  { id: 3, user: 'Fatima', rating: 5, comment: 'Super accueil, ambiance très agréable.', date: '2026-01-10' },
];

/**
 * Données de test pour BarberOnboardingScreen
 */
export const mockBarberOnboarding = {
  barber: {
    name: 'Ahmed Karim',
    phone: '0612345678',
    email: 'ahmed.karim@example.com',
    city: 'Casablanca',
    photo: null,
  },
  salons: [
    { id: 1, name: 'Barber Luxe', city: 'Casablanca', address: 'Maarif, Rue Mohamed V', distance: '0.8 km', rating: 4.8, reviews_count: 120, image: 'https://images.unsplash.com/photo-1585747860019-8587e tried47c?w=400' },
    { id: 2, name: 'Fresh Cut', city: 'Casablanca', address: 'Gauthier, Bd Zerktouni', distance: '1.5 km', rating: 4.6, reviews_count: 89, image: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=400' },
    { id: 3, name: 'Fade Pro', city: 'Rabat', address: 'Agdal, Av. France', distance: '3.2 km', rating: 4.9, reviews_count: 203, image: 'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=400' },
  ],
  services: ['Coupe', 'Dégradé', 'Barbe', 'Fade', 'Coloration'],
  selectedServices: ['Coupe', 'Dégradé', 'Barbe'],
  availability: {
    monday: { open: true, from: '10:00', to: '19:00' },
    tuesday: { open: true, from: '10:00', to: '19:00' },
    wednesday: { open: true, from: '10:00', to: '19:00' },
    thursday: { open: true, from: '10:00', to: '19:00' },
    friday: { open: true, from: '10:00', to: '20:00' },
    saturday: { open: true, from: '09:00', to: '20:00' },
    sunday: { open: false, from: '10:00', to: '19:00' },
  },
};
