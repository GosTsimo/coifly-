import api from './api';

const TICKETS_ENDPOINTS = [
  '/barber/support/tickets',
  '/support/tickets',
  '/tickets',
];

const SYSTEM_STATUS_ENDPOINTS = [
  '/support/system-status',
  '/system-status',
  '/status/support',
];

const MESSAGE_SUFFIXES = ['/messages', '/reply', '/replies'];

const normalizeStatus = (status) => {
  const s = String(status || '').toLowerCase();
  if (s === 'pending') return 'open';
  if (s === 'in-progress') return 'in_progress';
  if (s === 'done') return 'resolved';
  return s || 'open';
};

const normalizeUrgency = (urgency) => {
  const u = String(urgency || '').toLowerCase();
  if (u === 'high') return 'urgent';
  if (u === 'low') return 'normal';
  return u || 'normal';
};

const mapMessage = (msg, idx) => ({
  id: msg?.id || msg?.message_id || `m-${idx}`,
  from: msg?.from || msg?.sender || msg?.author_type || 'support',
  text: msg?.text || msg?.message || msg?.body || '',
  date: msg?.date || msg?.created_at || new Date().toISOString(),
});

const mapTicket = (ticket, idx) => {
  const messagesRaw = ticket?.messages || ticket?.conversation || [];
  const messages = Array.isArray(messagesRaw) ? messagesRaw.map(mapMessage) : [];

  return {
    id: String(ticket?.id || ticket?.ticket_id || `TKT-${idx + 1}`),
    subject: ticket?.subject || ticket?.title || 'Sans objet',
    category: ticket?.category || ticket?.category_id || 'other',
    status: normalizeStatus(ticket?.status),
    urgency: normalizeUrgency(ticket?.urgency || ticket?.priority),
    createdAt: ticket?.createdAt || ticket?.created_at || new Date().toISOString(),
    lastUpdate: ticket?.lastUpdate || ticket?.updated_at || ticket?.created_at || new Date().toISOString(),
    description: ticket?.description || ticket?.body || '',
    messages,
  };
};

const pickTicketsArray = (responseData) => {
  const root = responseData?.data || responseData;
  if (Array.isArray(root)) return root;
  if (Array.isArray(root?.tickets)) return root.tickets;
  if (Array.isArray(root?.items)) return root.items;
  return [];
};

const callWithFallback = async (executor) => {
  let lastError = null;

  for (const endpoint of TICKETS_ENDPOINTS) {
    try {
      return await executor(endpoint);
    } catch (error) {
      const status = error?.response?.status;
      if (status === 404 || status === 405) {
        lastError = error;
        continue;
      }
      throw error;
    }
  }

  throw lastError || new Error('No ticket endpoint available');
};

const callSystemStatusWithFallback = async (executor) => {
  let lastError = null;

  for (const endpoint of SYSTEM_STATUS_ENDPOINTS) {
    try {
      return await executor(endpoint);
    } catch (error) {
      const status = error?.response?.status;
      if (status === 404 || status === 405) {
        lastError = error;
        continue;
      }
      throw error;
    }
  }

  throw lastError || new Error('No system status endpoint available');
};

const callTicketDetailWithFallback = async (ticketId, executor) => {
  let lastError = null;

  for (const endpoint of TICKETS_ENDPOINTS) {
    try {
      return await executor(`${endpoint}/${ticketId}`);
    } catch (error) {
      const status = error?.response?.status;
      if (status === 404 || status === 405) {
        lastError = error;
        continue;
      }
      throw error;
    }
  }

  throw lastError || new Error('No ticket detail endpoint available');
};

const callTicketMessageWithFallback = async (ticketId, executor) => {
  let lastError = null;

  for (const endpoint of TICKETS_ENDPOINTS) {
    for (const suffix of MESSAGE_SUFFIXES) {
      try {
        return await executor(`${endpoint}/${ticketId}${suffix}`);
      } catch (error) {
        const status = error?.response?.status;
        if (status === 404 || status === 405) {
          lastError = error;
          continue;
        }
        throw error;
      }
    }
  }

  throw lastError || new Error('No ticket message endpoint available');
};

export const getSupportTickets = async ({ status = 'all', search = '', role } = {}) => {
  const response = await callWithFallback((endpoint) =>
    api.get(endpoint, {
      params: {
        role: role || undefined,
        status: status !== 'all' ? status : undefined,
        search: search || undefined,
      },
    })
  );

  const tickets = pickTicketsArray(response.data).map(mapTicket);
  return { tickets };
};

export const createSupportTicket = async (payload, { role } = {}) => {
  const response = await callWithFallback((endpoint) =>
    api.post(endpoint, {
      role: role || undefined,
      subject: payload.subject,
      category: payload.category,
      description: payload.description,
      urgency: payload.urgency || 'normal',
    })
  );

  const root = response.data?.data || response.data;
  const ticketRaw = root?.ticket || root;
  return { ticket: mapTicket(ticketRaw, 0) };
};

export const getSupportTicketDetail = async (ticketId, { role } = {}) => {
  const response = await callTicketDetailWithFallback(ticketId, (endpoint) =>
    api.get(endpoint, {
      params: {
        role: role || undefined,
      },
    })
  );

  const root = response.data?.data || response.data;
  const ticketRaw = root?.ticket || root;
  return { ticket: mapTicket(ticketRaw, 0) };
};

export const sendSupportTicketMessage = async (ticketId, message, { role } = {}) => {
  const response = await callTicketMessageWithFallback(ticketId, (endpoint) =>
    api.post(endpoint, {
      role: role || undefined,
      message,
      text: message,
      body: message,
    })
  );

  const root = response.data?.data || response.data;
  const ticketRaw = root?.ticket;
  const messageRaw = root?.message;

  return {
    ticket: ticketRaw ? mapTicket(ticketRaw, 0) : null,
    message: messageRaw ? mapMessage(messageRaw, 0) : null,
  };
};

export const getSupportSystemStatus = async () => {
  const response = await callSystemStatusWithFallback((endpoint) => api.get(endpoint));

  const root = response.data?.data || response.data || {};
  const servicesRaw = root.services || root.items || [];

  const services = Array.isArray(servicesRaw)
    ? servicesRaw.map((s, idx) => ({
        id: s?.id || `svc-${idx}`,
        name: s?.name || s?.service || 'Service',
        status: String(s?.status || 'operational').toLowerCase(),
      }))
    : [];

  return {
    overall: String(root.overall || root.status || 'operational').toLowerCase(),
    services,
  };
};

// Backward compatible aliases
export const getBarberSupportTickets = (params = {}) => getSupportTickets({ ...params, role: 'barber' });
export const createBarberSupportTicket = (payload) => createSupportTicket(payload, { role: 'barber' });
