/**
 * Données de test pour HomeScreen
 */

export const mockUser = {
  id: 1,
  name: 'Yassine Alami',
  email: 'yassine.alami@example.com',
  phone: '+212 6 61 23 45 78',
  photo_url: 'https://i.pravatar.cc/150?img=11',
};

export const mockUpcomingBooking = {
  id: 101,
  salon_name: 'Barber Luxe Casablanca',
  service_name: 'Coupe + Barbe',
  barber_name: 'Ahmed',
  date: '2026-03-15',
  time: '14:00',
  price: 120,
  status: 'confirmed',
};

export const mockSalons = [
  {
    id: 1,
    name: 'Barber Luxe',
    address: 'Avenue Hassan II, Casablanca',
    image: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=800',
    rating: 4.9,
    reviews_count: 214,
    distance: '0.8 km',
    is_open: true,
    is_favorite: false,
  },
  {
    id: 2,
    name: 'Fade & Blade',
    address: 'Quartier Gauthier, Casablanca',
    image: 'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=800',
    rating: 4.7,
    reviews_count: 98,
    distance: '1.4 km',
    is_open: true,
    is_favorite: true,
  },
  {
    id: 3,
    name: 'The Barber Shop',
    address: 'Centre Ville, Rabat',
    image: 'https://images.unsplash.com/photo-1585747860019-8587e47c1cdf?w=800',
    rating: 4.8,
    reviews_count: 176,
    distance: '2.1 km',
    is_open: true,
    is_favorite: false,
  },
  {
    id: 4,
    name: 'Classic Cut',
    address: 'Hay Riad, Rabat',
    image: 'https://images.unsplash.com/photo-1622287162716-f311baa1a2b8?w=800',
    rating: 4.6,
    reviews_count: 143,
    distance: '3.3 km',
    is_open: false,
    is_favorite: true,
  },
];

export const mockFavorites = [mockSalons[1], mockSalons[3]];

/**
 * Données de test pour SalonDetailScreen
 */
export const mockSalonDetail = {
  id: 1,
  name: 'Barber Luxe Casablanca',
  rating: 4.9,
  reviews_count: 214,
  distance: '0.8 km',
  address: '12 Avenue Hassan II, Casablanca',
  phone: '+212 5 22 33 44 55',
  is_open: true,
  open_today: '09:00 - 20:00',
  is_favorite: false,
  images: [
    'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=800',
    'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=800',
    'https://images.unsplash.com/photo-1585747860019-8587e47c1cdf?w=800',
    'https://images.unsplash.com/photo-1622287162716-f311baa1a2b8?w=800',
    'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?w=800',
  ],
  gallery: [
    'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=400',
    'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=400',
    'https://images.unsplash.com/photo-1585747860019-8587e47c1cdf?w=400',
    'https://images.unsplash.com/photo-1622287162716-f311baa1a2b8?w=400',
    'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?w=400',
    'https://images.unsplash.com/photo-1596728325488-58c87691e9af?w=400',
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
  { id: 1, name: 'Coupe homme', price: 80, duration: 30, icon: 'content-cut' },
  { id: 2, name: 'Barbe', price: 50, duration: 20, icon: 'face-man' },
  { id: 3, name: 'Coupe + Barbe', price: 120, duration: 45, icon: 'content-cut' },
  { id: 4, name: 'Dégradé', price: 90, duration: 35, icon: 'content-cut' },
  { id: 5, name: 'Rasage complet', price: 70, duration: 25, icon: 'face-man-shimmer' },
];

export const mockBarbers = [
  { id: 1, name: 'Ahmed', specialty: 'Dégradé', rating: 4.9, photo: 'https://i.pravatar.cc/150?img=12' },
  { id: 2, name: 'Khalid', specialty: 'Barbe', rating: 4.7, photo: 'https://i.pravatar.cc/150?img=57' },
  { id: 3, name: 'Youssef', specialty: 'Coupe + Barbe', rating: 4.8, photo: 'https://i.pravatar.cc/150?img=33' },
];

export const mockReviews = [
  { id: 1, user: 'Hamza', rating: 5, comment: 'Dégradé parfait, je reviens chaque semaine !', date: '2026-01-20' },
  { id: 2, user: 'Karim', rating: 4, comment: 'Barber propre et rapide, bonne ambiance.', date: '2026-01-15' },
  { id: 3, user: 'Mehdi', rating: 5, comment: 'Le meilleur barber de la ville, je recommande.', date: '2026-01-10' },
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
