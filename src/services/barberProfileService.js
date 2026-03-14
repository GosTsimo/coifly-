import api from './api';
import barberHomeService from './barberHomeService';

const getProfileEndpoints = (barberId) => [
  { method: 'get', url: `/barbers/${barberId}/profile` },
  { method: 'get', url: `/barber/${barberId}/profile` },
  { method: 'get', url: `/barbers/profile/${barberId}` },
  { method: 'get', url: `/barber/${barberId}/dashboard` },
];

const getUpdateEndpoints = (barberId) => [
  { method: 'put', url: `/barbers/${barberId}/profile` },
  { method: 'post', url: `/barbers/${barberId}/profile` },
  { method: 'patch', url: `/barbers/${barberId}/profile` },
  { method: 'put', url: `/barber/${barberId}/profile` },
  { method: 'post', url: `/barber/${barberId}/profile` },
];

const shouldTryNextEndpoint = (error) => {
  const status = error?.response?.status;
  return status === 404 || status === 405;
};

const callWithFallback = async (endpoints, payload) => {
  let lastError = null;

  for (const endpoint of endpoints) {
    const safePayload = payload && typeof payload === 'object'
      ? {
          ...payload,
          specialties: Array.isArray(payload.specialties) ? payload.specialties : undefined,
        }
      : payload;

    console.log('[barberProfileService] ▶️ Try endpoint', {
      method: endpoint.method,
      url: endpoint.url,
      payload: safePayload,
    });

    try {
      let response;

      if (endpoint.method === 'get') {
        response = await api.get(endpoint.url);
      } else if (endpoint.method === 'put') {
        response = await api.put(endpoint.url, payload);
      } else if (endpoint.method === 'patch') {
        response = await api.patch(endpoint.url, payload);
      } else {
        response = await api.post(endpoint.url, payload);
      }

      console.log('[barberProfileService] ✅ Endpoint success', {
        method: endpoint.method,
        url: endpoint.url,
        status: response?.status,
        data: response?.data,
      });

      return response;
    } catch (error) {
      console.log('[barberProfileService] ❌ Endpoint failed', {
        method: endpoint.method,
        url: endpoint.url,
        status: error?.response?.status,
        message: error?.response?.data?.message || error?.message,
        data: error?.response?.data,
      });

      if (shouldTryNextEndpoint(error)) {
        lastError = error;
        continue;
      }
      throw error;
    }
  }

  throw lastError || new Error('No barber profile endpoint available');
};

const normalizeSpecialties = (raw) => {
  if (Array.isArray(raw)) {
    return raw.map((item) => {
      if (typeof item === 'string') return item.trim();
      return item?.name || item?.title || item?.label || '';
    }).filter(Boolean);
  }

  if (typeof raw === 'string') {
    return raw.split(',').map((item) => item.trim()).filter(Boolean);
  }

  return [];
};

const normalizeProfile = (raw, barberId) => {
  const root = raw?.data || raw || {};
  const barber = root?.barber || root?.profile || root;
  const user = barber?.user || root?.user || {};

  return {
    barberId: barber?.id || barber?.barber_id || barberId,
    userId: barber?.user_id || user?.id || null,
    name: barber?.name || user?.name || '',
    email: barber?.email || user?.email || '',
    phone: barber?.phone || user?.phone || '',
    avatar: barber?.avatar || barber?.photo || barber?.profile_image || user?.avatar || null,
    bio: barber?.bio || barber?.description || user?.bio || '',
    experience: barber?.experience != null ? String(barber.experience) : '',
    specialties: normalizeSpecialties(barber?.specialties || barber?.skills || barber?.services),
    salonName: barber?.salon_name || barber?.salon?.name || root?.salon_name || '',
    status: barber?.status || 'available',
    city: barber?.city || user?.city || '',
    memberSince: barber?.created_at || user?.created_at || null,
  };
};

export const getResolvedBarberId = async () => {
  return barberHomeService.getBarberIdFromStorage();
};

export const getBarberProfile = async (barberId) => {
  console.log('[barberProfileService] 📥 Load barber profile', { barberId });
  const response = await callWithFallback(getProfileEndpoints(barberId));
  const normalized = normalizeProfile(response.data, barberId);

  console.log('[barberProfileService] ✅ Normalized barber profile', {
    barberId: normalized.barberId,
    name: normalized.name,
    email: normalized.email,
    phone: normalized.phone,
    experience: normalized.experience,
    specialties: normalized.specialties,
    salonName: normalized.salonName,
    status: normalized.status,
  });

  return normalized;
};

export const updateBarberProfile = async (barberId, profile) => {
  const payload = {
    name: profile.name,
    phone: profile.phone,
    bio: profile.bio,
    description: profile.bio,
    experience: profile.experience,
    specialties: Array.isArray(profile.specialties) ? profile.specialties : [],
  };

  console.log('[barberProfileService] 📤 Update barber profile request', {
    barberId,
    payload,
  });

  const response = await callWithFallback(getUpdateEndpoints(barberId), payload);
  console.log('[barberProfileService] 📥 Update barber profile raw response', {
    barberId,
    status: response?.status,
    data: response?.data,
  });

  const normalized = normalizeProfile(response.data, barberId);

  console.log('[barberProfileService] ✅ Update barber profile normalized response', {
    barberId: normalized.barberId,
    name: normalized.name,
    phone: normalized.phone,
    bio: normalized.bio,
    experience: normalized.experience,
    specialties: normalized.specialties,
    city: normalized.city,
    status: normalized.status,
  });

  return normalized;
};
