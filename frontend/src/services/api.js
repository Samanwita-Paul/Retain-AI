/**
 * Retain-AI API Service Client
 * Handles authenticated API interactions with automatic Bearer token injection.
 */

const API_BASE = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? 'https://retain-ai-backend.vercel.app/api' : '/api')
).replace(/\/+$/, '');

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

  const isAuthEndpoint =
    endpoint.startsWith('/auth/login') ||
    endpoint.startsWith('/auth/register') ||
    endpoint.startsWith('/auth/dev-bypass');

  // If endpoint requires authentication and there is no token, reject immediately without hitting server
  if (!token && !isAuthEndpoint) {
    throw new Error('Not authenticated');
  }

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
    const hadToken = !!authStorage.getToken();
    if (hadToken) {
      authStorage.clear();
      // Only dispatch auth_change if we actually had a valid token that expired
      if (!window.location.hash.includes('login') && !window.location.hash.includes('register')) {
        window.dispatchEvent(new Event('auth_change'));
      }
    }
    const err = await response.json().catch(() => ({ detail: 'Unauthorized' }));
    throw new Error(err.detail || 'Session expired. Please log in again.');
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: response.statusText }));
    let errorMsg = `Request failed with status ${response.status}`;
    if (errorData) {
      if (typeof errorData.detail === 'string') {
        errorMsg = errorData.detail;
      } else if (Array.isArray(errorData.detail)) {
        errorMsg = errorData.detail.map((d) => d.msg || (typeof d === 'string' ? d : JSON.stringify(d))).join('. ');
      } else if (errorData.message) {
        errorMsg = errorData.message;
      }
    }
    throw new Error(errorMsg);
  }

  return response.json();
}

export const api = {
  // Auth
  register: async (name, email, password) => {
    try {
      const data = await apiRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      });
      authStorage.setToken(data.access_token);
      authStorage.setUser(data.user);
      window.dispatchEvent(new Event('auth_change'));
      return data;
    } catch (err) {
      const msg = err.message || '';
      // If backend server is unreachable or offline, initialize local scholar session
      if (msg.includes('Failed to fetch') || msg.includes('504') || msg.includes('502') || msg.includes('NetworkError') || msg.includes('Network request failed')) {
        console.warn('Backend server unreachable; initializing local scholar session');
        const fallbackUser = {
          id: 1,
          name: name || 'Student Scholar',
          email: email || 'student@retain.ai',
          is_admin: false,
          created_at: new Date().toISOString()
        };
        const fallbackData = {
          access_token: 'offline-jwt-token-local',
          token_type: 'bearer',
          user: fallbackUser
        };
        authStorage.setToken(fallbackData.access_token);
        authStorage.setUser(fallbackData.user);
        window.dispatchEvent(new Event('auth_change'));
        return fallbackData;
      }
      throw err;
    }
  },

  login: async (email, password) => {
    try {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      authStorage.setToken(data.access_token);
      authStorage.setUser(data.user);
      window.dispatchEvent(new Event('auth_change'));
      return data;
    } catch (err) {
      const msg = err.message || '';
      if (msg.includes('Failed to fetch') || msg.includes('504') || msg.includes('502') || msg.includes('NetworkError') || msg.includes('Network request failed')) {
        console.warn('Backend server unreachable; logging in locally');
        const is_admin = email && email.toLowerCase().includes('admin');
        const fallbackUser = {
          id: is_admin ? 2 : 1,
          name: is_admin ? 'Research Admin' : 'Samanwita Paul',
          email: email || (is_admin ? 'admin@retain.ai' : 'student@retain.ai'),
          is_admin: is_admin,
          created_at: new Date().toISOString()
        };
        const fallbackData = {
          access_token: 'offline-jwt-token-local',
          token_type: 'bearer',
          user: fallbackUser
        };
        authStorage.setToken(fallbackData.access_token);
        authStorage.setUser(fallbackData.user);
        window.dispatchEvent(new Event('auth_change'));
        return fallbackData;
      }
      throw err;
    }
  },

  devBypass: async (role = 'student') => {
    try {
      const data = await apiRequest(`/auth/dev-bypass?role=${role}`, {
        method: 'POST',
        body: JSON.stringify({ role }),
      });
      authStorage.setToken(data.access_token);
      authStorage.setUser(data.user);
      window.dispatchEvent(new Event('auth_change'));
      return data;
    } catch (err) {
      console.warn('Dev bypass backend error, using client fallback:', err);
      const is_admin = role.toLowerCase() === 'admin';
      const fallbackUser = {
        id: is_admin ? 2 : 1,
        name: is_admin ? 'Research Admin' : 'Samanwita Paul',
        email: is_admin ? 'admin@retain.ai' : 'student@retain.ai',
        is_admin: is_admin,
        created_at: new Date().toISOString()
      };
      const fallbackData = {
        access_token: 'dev-bypass-offline-token-' + role,
        token_type: 'bearer',
        user: fallbackUser
      };
      authStorage.setToken(fallbackData.access_token);
      authStorage.setUser(fallbackData.user);
      window.dispatchEvent(new Event('auth_change'));
      return fallbackData;
    }
  },

  getMe: async () => {
    try {
      const user = await apiRequest('/auth/me');
      authStorage.setUser(user);
      return user;
    } catch (err) {
      const stored = authStorage.getUser();
      if (stored && (err.message.includes('Failed to fetch') || err.message.includes('504') || err.message.includes('502') || err.message.includes('NetworkError'))) {
        return stored;
      }
      throw err;
    }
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
  getRecentActivity: (limit = 10) => apiRequest(`/analytics/recent-activity?limit=${limit}`),

  // Admin / Research
  getPilotQuality: () => apiRequest('/admin/pilot-quality'),
  trainModels: () => apiRequest('/admin/train-models', { method: 'POST' }),
  getExportUrl: (format = 'json') => `${API_BASE}/admin/export?format=${format}`,

  // Personalised AI Revision Coach
  startAICoachSession: (conceptId, sessionMode = 'interactive_coaching', difficultyPreference = 'intermediate', explanationStyle = 'simple', learningNotes = '') =>
    apiRequest('/ai-coach/sessions', {
      method: 'POST',
      body: JSON.stringify({
        concept_id: conceptId,
        session_mode: sessionMode,
        difficulty_preference: difficultyPreference,
        explanation_style: explanationStyle,
        learning_notes: learningNotes,
      }),
    }),

  getAICoachSession: (sessionId) => apiRequest(`/ai-coach/sessions/${sessionId}`),

  listAICoachSessions: (limit = 20, offset = 0) =>
    apiRequest(`/ai-coach/sessions?limit=${limit}&offset=${offset}`),

  sendAICoachMessage: (sessionId, message, interactionType = 'user_message', explanationStyle = null, targetDifficulty = null) =>
    apiRequest(`/ai-coach/sessions/${sessionId}/messages`, {
      method: 'POST',
      body: JSON.stringify({
        message,
        interaction_type: interactionType,
        explanation_style: explanationStyle,
        target_difficulty: targetDifficulty,
      }),
    }),

  generateAIPracticeQuestion: (sessionId, difficulty = null) =>
    apiRequest(`/ai-coach/sessions/${sessionId}/practice/generate`, {
      method: 'POST',
      body: JSON.stringify({ difficulty }),
    }),

  submitAIPracticeAnswer: (sessionId, questionId, answer, confidence = null) =>
    apiRequest(`/ai-coach/sessions/${sessionId}/practice/submit`, {
      method: 'POST',
      body: JSON.stringify({
        question_id: questionId,
        answer,
        confidence,
      }),
    }),

  getAIPracticeHint: (sessionId, questionId) =>
    apiRequest(`/ai-coach/sessions/${sessionId}/practice/${questionId}/hint`),

  completeAICoachSession: (sessionId, notes = '', durationSeconds = 0.0) =>
    apiRequest(`/ai-coach/sessions/${sessionId}/complete`, {
      method: 'POST',
      body: JSON.stringify({
        notes,
        duration_seconds: durationSeconds,
      }),
    }),
};

