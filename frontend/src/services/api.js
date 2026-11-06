/**
 * Retain-AI API Service Client
 * Handles authenticated API interactions with automatic Bearer token injection.
 */

const API_BASE = '/api';

export const authStorage = {
  getToken: () => localStorage.getItem('retain_token'),
  setToken: (token) => localStorage.setItem('retain_token', token),
  getUser: () => {
    try {
      const u = localStorage.getItem('retain_user');
      return u ? JSON.parse(u) : null;
    } catch {
      return null;
    }
  },
  setUser: (user) => localStorage.setItem('retain_user', JSON.stringify(user)),
  clear: () => {
    localStorage.removeItem('retain_token');
    localStorage.removeItem('retain_user');
  }
};

async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const token = authStorage.getToken();

  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    authStorage.clear();
    // Do not redirect if already on login/register
    if (!window.location.hash.includes('login') && !window.location.hash.includes('register')) {
      window.dispatchEvent(new Event('auth_change'));
    }
    const err = await response.json().catch(() => ({ detail: 'Unauthorized' }));
    throw new Error(err.detail || 'Session expired. Please log in again.');
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: response.statusText }));
    throw new Error(errorData.detail || `Request failed with status ${response.status}`);
  }

  return response.json();
}

export const api = {
  // Auth
  register: async (name, email, password) => {
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
    authStorage.setToken(data.access_token);
    authStorage.setUser(data.user);
    window.dispatchEvent(new Event('auth_change'));
    return data;
  },

  login: async (email, password) => {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    authStorage.setToken(data.access_token);
    authStorage.setUser(data.user);
    window.dispatchEvent(new Event('auth_change'));
    return data;
  },

  devBypass: async (role = 'student') => {
    const data = await apiRequest(`/auth/dev-bypass?role=${role}`, {
      method: 'POST',
      body: JSON.stringify({ role }),
    });
    authStorage.setToken(data.access_token);
    authStorage.setUser(data.user);
    window.dispatchEvent(new Event('auth_change'));
    return data;
  },

  getMe: async () => {
    const user = await apiRequest('/auth/me');
    authStorage.setUser(user);
    return user;
  },

  logout: async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch (e) {
      // ignore logout failure
    } finally {
      authStorage.clear();
      window.dispatchEvent(new Event('auth_change'));
    }
  },

  // Curriculum
  getSubjects: () => apiRequest('/subjects'),
  getConcept: (id) => apiRequest(`/concepts/${id}`),

  // Quiz
  getQuiz: (conceptId) => apiRequest(`/quiz/${conceptId}`),
  submitAttempt: (questionId, selectedOption, responseTimeSeconds, confidence, attemptType = 'practice') =>
    apiRequest('/attempt', {
      method: 'POST',
      body: JSON.stringify({
        question_id: questionId,
        selected_option: selectedOption,
        response_time_seconds: responseTimeSeconds,
        confidence,
        attempt_type: attemptType,
      }),
    }),

  // Revision
  startRevision: (conceptId, revisionType = 'concept_review', notes = '') =>
    apiRequest('/revision/start', {
      method: 'POST',
      body: JSON.stringify({
        concept_id: conceptId,
        revision_type: revisionType,
        notes,
      }),
    }),

  completeRevision: (sessionId, durationSeconds, notes = '') =>
    apiRequest(`/revision/${sessionId}/complete`, {
      method: 'POST',
      body: JSON.stringify({
        duration_seconds: durationSeconds,
        notes,
      }),
    }),

  getRevisionHistory: (conceptId = null) => {
    const q = conceptId ? `?concept_id=${conceptId}` : '';
    return apiRequest(`/revision/history${q}`);
  },

  // Revision Queue
  getRevisionQueue: () => apiRequest('/revision-queue'),

  // Delayed Recall
  scheduleRecall: (conceptId, scheduledForIso, targetHorizonHours = 72.0) =>
    apiRequest('/recall/schedule', {
      method: 'POST',
      body: JSON.stringify({
        concept_id: conceptId,
        scheduled_for: scheduledForIso,
        target_horizon_hours: targetHorizonHours,
      }),
    }),

  getPendingRecalls: () => apiRequest('/recall/pending'),
  getRecallDetails: (id) => apiRequest(`/recall/${id}`),
  submitRecall: (id, answers) =>
    apiRequest(`/recall/${id}/submit`, {
      method: 'POST',
      body: JSON.stringify({ answers }),
    }),

  // Analytics
  getAnalyticsSummary: () => apiRequest('/analytics/summary'),
  getRetentionCurve: () => apiRequest('/analytics/retention-curve'),
  getCalibration: () => apiRequest('/analytics/calibration'),
  getPredictionVsOutcome: () => apiRequest('/analytics/prediction-vs-outcome'),

  // Admin / Research
  getPilotQuality: () => apiRequest('/admin/pilot-quality'),
  trainModels: () => apiRequest('/admin/train-models', { method: 'POST' }),
  getExportUrl: (format = 'json') => `/api/admin/export?format=${format}`,
};

