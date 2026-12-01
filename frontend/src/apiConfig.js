const configuredApiUrl = import.meta.env.VITE_API_BASE_URL;

export const API_BASE_URL = (configuredApiUrl || 'http://localhost:5000/api').replace(/\\/+$/, '');

export const getHeaders = (includeJson = true) => {
  const token = localStorage.getItem('access_token');
  return {
    ...(includeJson ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
};
