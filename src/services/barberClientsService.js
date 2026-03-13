/**
 * BarberClientsService
 * Service API pour la gestion des clients d'un coiffeur (BarberClientsScreen)
 * Endpoints: /barber/{barberId}/clients
 */

import api from './api';

// ═══════════════════════════════════════════════════════════════
// ── CONSTANTS ───────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const API_BASE = '/barber';

// ═══════════════════════════════════════════════════════════════
// ── 1. GET CLIENTS LIST ─────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * Récupère la liste des clients d'un coiffeur avec filtres optionnels
 * GET /barber/{barberId}/clients?status=&search=&page=&limit=
 *
 * @param {number} barberId - ID du coiffeur
 * @param {Object} params - Paramètres de filtrage/pagination
 * @param {string}  [params.status]  - Filtre par statut : 'all' | 'vip' | 'regular' | 'new' | 'walk_in'
 * @param {string}  [params.search]  - Recherche par nom ou téléphone
 * @param {number}  [params.page=1]  - Numéro de page
 * @param {number}  [params.limit=20] - Nombre de résultats par page
 * @returns {Promise<Object>}
 *
 * Response structure:
 * {
 *   clients: [
 *     {
 *       id, name, phone,
 *       last_visit,      // "YYYY-MM-DD" ou date lisible
 *       total_visits,    // number
 *       total_spent,     // number (MAD)
 *       last_service,    // string
 *       status           // 'vip' | 'regular' | 'new' | 'walk_in'
 *     }
 *   ],
 *   total: number,
 *   page: number,
 *   limit: number
 * }
 */
export const getBarberClients = async (barberId, params = {}) => {
  try {
    const { status = 'all', search = '', page = 1, limit = 20 } = params;

    const queryParams = { page, limit };
    if (status && status !== 'all') queryParams.status = status;
    if (search && search.trim() !== '') queryParams.search = search.trim();

    console.log(`📤 [API] GET ${API_BASE}/${barberId}/clients - Requête envoyée`, {
      barberId,
      params: queryParams,
      timestamp: new Date().toISOString(),
    });

    const response = await api.get(`${API_BASE}/${barberId}/clients`, {
      params: queryParams,
    });

    const responseData = response.data?.data || response.data;

    console.log(`📥 [API] GET ${API_BASE}/${barberId}/clients - Réponse reçue:`, {
      total: responseData?.total || responseData?.clients?.length || 0,
      page: responseData?.page,
      clientsCount: responseData?.clients?.length || 0,
      clients: responseData?.clients?.map((c) => ({
        id: c.id,
        name: c.name,
        status: c.status,
        total_visits: c.total_visits,
        total_spent: c.total_spent,
      })),
      fullResponse: responseData,
    });

    return {
      success: true,
      data: responseData,
    };
  } catch (error) {
    console.error(`❌ [API] GET ${API_BASE}/${barberId}/clients - Erreur:`, {
      status: error.response?.status,
      message: error.response?.data?.message || error.message,
      data: error.response?.data,
    });

    return {
      success: false,
      error: error.response?.data?.message || error.message,
      statusCode: error.response?.status,
    };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── 2. GET CLIENT STATS ─────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * Récupère les statistiques globales des clients d'un coiffeur
 * GET /barber/{barberId}/clients/stats
 *
 * @param {number} barberId - ID du coiffeur
 * @returns {Promise<Object>}
 *
 * Response structure:
 * {
 *   total:    number,
 *   vip:      number,
 *   new:      number,
 *   walk_in:  number,
 *   regular:  number
 * }
 */
export const getBarberClientStats = async (barberId) => {
  try {
    console.log(`📤 [API] GET ${API_BASE}/${barberId}/clients/stats - Requête envoyée`, {
      barberId,
      timestamp: new Date().toISOString(),
    });

    const response = await api.get(`${API_BASE}/${barberId}/clients/stats`);

    const responseData = response.data?.data || response.data;

    console.log(`📥 [API] GET ${API_BASE}/${barberId}/clients/stats - Réponse reçue:`, {
      total: responseData?.total,
      vip: responseData?.vip,
      new: responseData?.new,
      walk_in: responseData?.walk_in,
      regular: responseData?.regular,
      fullResponse: responseData,
    });

    return {
      success: true,
      data: responseData,
    };
  } catch (error) {
    console.error(`❌ [API] GET ${API_BASE}/${barberId}/clients/stats - Erreur:`, {
      status: error.response?.status,
      message: error.response?.data?.message || error.message,
      data: error.response?.data,
    });

    return {
      success: false,
      error: error.response?.data?.message || error.message,
      statusCode: error.response?.status,
    };
  }
};

// ═══════════════════════════════════════════════════════════════
// ── 3. GET CLIENT DETAIL ────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
/**
 * Récupère le détail d'un client spécifique
 * GET /barber/{barberId}/clients/{clientId}
 *
 * @param {number} barberId  - ID du coiffeur
 * @param {number} clientId  - ID du client
 * @returns {Promise<Object>}
 *
 * Response structure:
 * {
 *   id, name, phone,
 *   last_visit, total_visits, total_spent, last_service, status,
 *   bookings_history: [{ id, date, service_name, price, status }]
 * }
 */
export const getBarberClientDetail = async (barberId, clientId) => {
  try {
    console.log(`📤 [API] GET ${API_BASE}/${barberId}/clients/${clientId} - Requête envoyée`, {
      barberId,
      clientId,
      timestamp: new Date().toISOString(),
    });

    const response = await api.get(`${API_BASE}/${barberId}/clients/${clientId}`);

    const responseData = response.data?.data || response.data;

    console.log(`📥 [API] GET ${API_BASE}/${barberId}/clients/${clientId} - Réponse reçue:`, {
      id: responseData?.id,
      name: responseData?.name,
      status: responseData?.status,
      total_visits: responseData?.total_visits,
      historyCount: responseData?.bookings_history?.length || 0,
      fullResponse: responseData,
    });

    return {
      success: true,
      data: responseData,
    };
  } catch (error) {
    console.error(`❌ [API] GET ${API_BASE}/${barberId}/clients/${clientId} - Erreur:`, {
      status: error.response?.status,
      message: error.response?.data?.message || error.message,
      data: error.response?.data,
    });

    return {
      success: false,
      error: error.response?.data?.message || error.message,
      statusCode: error.response?.status,
    };
  }
};
