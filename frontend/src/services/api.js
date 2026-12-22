import axios from 'axios';

// Relative base URL: Vite proxy forwards /api to backend and /assistant to chat API.
const api = axios.create({
  baseURL: '',
  headers: {
    'Content-Type': 'application/json',
  },
});

export function getStoredAuth() {
  const token = localStorage.getItem('doxa_token') || sessionStorage.getItem('doxa_token') || '';
  const role = localStorage.getItem('doxa_role') || sessionStorage.getItem('doxa_role') || '';
  return { token, role };
}

export function clearStoredAuth() {
  localStorage.removeItem('doxa_token');
  sessionStorage.removeItem('doxa_token');
  localStorage.removeItem('doxa_role');
  sessionStorage.removeItem('doxa_role');
}

export default api;
