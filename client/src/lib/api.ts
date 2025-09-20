import type { Host } from '@shared/schema';

const API_BASE = import.meta.env.VITE_API_BASE || '/api';

// Helper function to make authenticated requests
const authenticatedFetch = async (url: string, options: RequestInit = {}) => {
  const response = await fetch(url, {
    ...options,
    credentials: 'same-origin', // Include cookies for session auth
  });

  // If unauthorized, the auth context will handle redirect to login
  return response;
};

export const Auth = {
  login: async (data: { username: string; password: string }) => {
    return authenticatedFetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(r => r.json());
  },

  logout: async () => {
    return authenticatedFetch(`${API_BASE}/auth/logout`, {
      method: 'POST',
    }).then(r => r.json());
  },

  me: async () => {
    return authenticatedFetch(`${API_BASE}/auth/me`).then(r => r.json());
  },
};

const api = (path: string) => `${API_BASE}${path}`;

export const Hosts = {
  list: async () => {
    return authenticatedFetch(`${API_BASE}/hosts`).then(r => r.json());
  },
  create: async (data: { name: string; baseUrl: string; headers?: Record<string, string> }) => {
    return authenticatedFetch(`${API_BASE}/hosts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(r => r.json());
  },
  get: async (id: string) => {
    return authenticatedFetch(`${API_BASE}/hosts/${id}`).then(r => r.json());
  },
  update: async (id: string, data: Partial<{ name: string; baseUrl: string; headers?: Record<string, string>; enabled: boolean }>) => {
    return authenticatedFetch(`${API_BASE}/hosts/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(r => r.json());
  },
  delete: async (id: string) => {
    return authenticatedFetch(`${API_BASE}/hosts/${id}`, { method: 'DELETE' }).then(r => r.json());
  },
  getCameras: async (hostId: string) => {
    return authenticatedFetch(`${API_BASE}/hosts/${hostId}/cameras`).then(r => r.json());
  },
  getEvents: async (hostId: string, params?: Record<string, string>) => {
    const query = params ? `?${new URLSearchParams(params).toString()}` : '';
    return authenticatedFetch(`${API_BASE}/hosts/${hostId}/events${query}`).then(r => r.json());
  },
  getRecordings: async (hostId: string, params?: Record<string, string>) => {
    const query = params ? `?${new URLSearchParams(params).toString()}` : '';
    return authenticatedFetch(`${API_BASE}/hosts/${hostId}/recordings${query}`).then(r => r.json());
  },
};

export const Views = {
  list: async (query = '') => {
    return authenticatedFetch(`${API_BASE}/views${query}`).then(r => r.json());
  },
  create: async (data: any) => {
    return authenticatedFetch(`${API_BASE}/views`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(r => r.json());
  },
  get: async (id: string) => {
    return authenticatedFetch(`${API_BASE}/views/${id}`).then(r => r.json());
  },
  update: async (id: string, data: any) => {
    return authenticatedFetch(`${API_BASE}/views/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(r => r.json());
  },
  delete: async (id: string) => {
    return authenticatedFetch(`${API_BASE}/views/${id}`, { method: 'DELETE' }).then(r => r.json());
  },
  share: async (id: string, data: any) => {
    return authenticatedFetch(`${API_BASE}/views/${id}/share`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(r => r.json());
  },
};

export const Search = {
  events: async (params: Record<string, string>) => {
    const query = new URLSearchParams(params).toString();
    return authenticatedFetch(`${API_BASE}/search/events?${query}`).then(r => r.json());
  },
};

// Helper function to get all cameras from all hosts
export const getAllCameras = async () => {
  try {
    const hostsResponse = await Hosts.list();
    const hosts = hostsResponse.data || [];

    const cameraPromises = hosts.map((host: Host) => 
      Hosts.getCameras(host.id).then(result => ({
        cameras: result.data || [],
        hostUrl: host.baseUrl
      }))
    );
    const cameraResults = await Promise.all(cameraPromises);

    return cameraResults.flatMap(result => 
      result.cameras.map((camera: any) => ({
        ...camera,
        hostUrl: result.hostUrl
      }))
    );
  } catch (error) {
    console.error('Error fetching all cameras:', error);
    return [];
  }
};