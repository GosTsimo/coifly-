/**
 * Exemple d'utilisation du store authStore
 */

import { useAuthStore } from '../store/authStore';

/**
 * Hook personnalisé pour utiliser l'authentification
 */
export const useAuth = () => {
  const { user, token, isAuthenticated, loading, error, register, logout, clearError } = useAuthStore();

  return {
    user,
    token,
    isAuthenticated,
    loading,
    error,
    register,
    logout,
    clearError,
  };
};

/**
 * Exemple d'utilisation dans un composant :
 *
 * import { useAuth } from '../hooks/useAuth';
 *
 * const MyComponent = () => {
 *   const { user, loading, error, register } = useAuth();
 *
 *   const handleRegister = async () => {
 *     const result = await register({
 *       name: 'Jean Dupont',
 *       phone: '+33612345678',
 *       email: 'jean@example.com',
 *       password: 'Password123!',
 *     });
 *
 *     if (result.success) {
 *       console.log('Inscription réussie:', result.user);
 *       // Navigation vers l'écran suivant
 *     } else {
 *       console.error('Erreurs:', result.errors);
 *     }
 *   };
 *
 *   return (
 *     <View>
 *       {loading && <ActivityIndicator />}
 *       {error && <Text>{error.general}</Text>}
 *       <Button title="S'inscrire" onPress={handleRegister} />
 *     </View>
 *   );
 * };
 */
