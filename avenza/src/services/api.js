// ------------------------------------------------------------------
// Native Fetch API client
//
// Every request is same-origin (`/api`) so the Vite dev proxy forwards it
// to the Express server and the httpOnly JWT cookie travels automatically.
// Components and Redux thunks must go through this module rather than
// calling fetch directly.
// ------------------------------------------------------------------

const BASE_URL = '/api';

export class ApiError extends Error {
  constructor(message, { status = 0, details = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
    this.field = details?.field ?? null;
  }
}

function buildUrl(path, params) {
  if (!params) return `${BASE_URL}${path}`;
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `${BASE_URL}${path}?${query}` : `${BASE_URL}${path}`;
}

export async function request(path, { method = 'GET', body, params, signal, headers } = {}) {
  const init = {
    method,
    credentials: 'include',
    signal,
    headers: { Accept: 'application/json', ...headers },
  };

  if (body !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(buildUrl(path, params), init);
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError('Could not reach the AVENZA API. Is the backend running?');
  }

  if (response.status === 204) return null;

  const text = await response.text();
  let payload = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = text;
    }
  }

  if (!response.ok) {
    const message = payload?.error?.message
      || (typeof payload === 'string' && payload)
      || `Request failed with status ${response.status}.`;
    throw new ApiError(message, { status: response.status, details: payload?.error?.details ?? null });
  }

  return payload;
}

export const authApi = {
  register: (payload) => request('/auth/register', { method: 'POST', body: payload }),
  login: (payload) => request('/auth/login', { method: 'POST', body: payload }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  me: () => request('/auth/me'),
};

export const profileApi = {
  get: () => request('/profile'),
  update: (payload) => request('/profile', { method: 'PUT', body: payload }),
};

export const careerApi = {
  list: (params, signal) => request('/careers', { params, signal }),
  detail: (slug, signal) => request(`/careers/${encodeURIComponent(slug)}`, { signal }),
  featured: (limit = 9) => request('/careers/featured', { params: { limit } }),
  stats: () => request('/careers/stats'),
  meta: () => request('/careers/meta'),
  compare: (slugs, signal) => request('/careers/compare', { params: { slugs: slugs.join(',') }, signal }),
  backup: (slug, limit = 6) => request(`/careers/${encodeURIComponent(slug)}/backup`, { params: { limit } }),
  switch: (payload) => request('/careers/switch', { method: 'POST', body: payload }),
};

export const recommendationApi = {
  preview: (payload, limit = 12) => request('/recommendations/preview', {
    method: 'POST',
    body: { ...payload, limit },
  }),
  latest: () => request('/recommendations/latest'),
};

export const assessmentApi = {
  list: () => request('/assessments'),
  create: (payload) => request('/assessments', { method: 'POST', body: payload }),
  detail: (id) => request(`/assessments/${id}`),
  answers: (id) => request(`/assessments/${id}/answers`),
};

export const savedApi = {
  list: () => request('/saved-careers'),
  count: () => request('/saved-careers/count'),
  add: (slug, personalReason) => request('/saved-careers', {
    method: 'POST',
    body: { slug, personalReason },
  }),
  remove: (slug) => request(`/saved-careers/${encodeURIComponent(slug)}`, { method: 'DELETE' }),
  clear: () => request('/saved-careers', { method: 'DELETE' }),
};

export const roadmapApi = {
  detail: (slug) => request(`/roadmaps/${encodeURIComponent(slug)}`),
  toggleStep: (stepId, completed) => request(`/roadmaps/steps/${stepId}`, {
    method: 'PUT',
    body: { completed },
  }),
  progress: () => request('/roadmaps/progress'),
  reset: (slug) => request(`/roadmaps/${encodeURIComponent(slug)}`, { method: 'DELETE' }),
};

export const collegeApi = {
  list: (params) => request('/colleges', { params }),
  detail: (id) => request(`/colleges/${id}`),
  options: () => request('/colleges/options'),
};

export const examApi = {
  list: (params) => request('/exams', { params }),
  detail: (id) => request(`/exams/${id}`),
};

export const scholarshipApi = {
  list: (params) => request('/scholarships', { params }),
  detail: (id) => request(`/scholarships/${id}`),
  options: () => request('/scholarships/options'),
  saved: () => request('/scholarships/saved'),
  save: (id) => request(`/scholarships/saved/${id}`, { method: 'POST' }),
  unsave: (id) => request(`/scholarships/saved/${id}`, { method: 'DELETE' }),
};

export const budgetApi = {
  list: () => request('/budgets'),
  detail: (id) => request(`/budgets/${id}`),
  preview: (payload) => request('/budgets/preview', { method: 'POST', body: payload }),
  create: (payload) => request('/budgets', { method: 'POST', body: payload }),
  update: (id, payload) => request(`/budgets/${id}`, { method: 'PUT', body: payload }),
  remove: (id) => request(`/budgets/${id}`, { method: 'DELETE' }),
};

export const adminApi = {
  dashboard: () => request('/admin/stats'),
  auditLogs: (params) => request('/admin/audit-logs', { params }),
  options: () => request('/admin/options'),

  careers: (params) => request('/admin/careers', { params }),
  career: (id) => request(`/admin/careers/${id}`),
  createCareer: (payload) => request('/admin/careers', { method: 'POST', body: payload }),
  updateCareer: (id, payload) => request(`/admin/careers/${id}`, { method: 'PUT', body: payload }),
  deleteCareer: (id) => request(`/admin/careers/${id}`, { method: 'DELETE' }),
  roadmap: (id) => request(`/admin/careers/${id}/roadmap`),
  saveRoadmap: (id, payload) => request(`/admin/careers/${id}/roadmap`, { method: 'PUT', body: payload }),

  categories: () => request('/admin/categories'),
  createCategory: (payload) => request('/admin/categories', { method: 'POST', body: payload }),
  updateCategory: (id, payload) => request(`/admin/categories/${id}`, { method: 'PUT', body: payload }),
  deleteCategory: (id) => request(`/admin/categories/${id}`, { method: 'DELETE' }),

  skills: () => request('/admin/skills'),
  createSkill: (payload) => request('/admin/skills', { method: 'POST', body: payload }),
  updateSkill: (id, payload) => request(`/admin/skills/${id}`, { method: 'PUT', body: payload }),
  deleteSkill: (id) => request(`/admin/skills/${id}`, { method: 'DELETE' }),

  colleges: (params) => request('/admin/colleges', { params }),
  college: (id) => request(`/admin/colleges/${id}`),
  createCollege: (payload) => request('/admin/colleges', { method: 'POST', body: payload }),
  updateCollege: (id, payload) => request(`/admin/colleges/${id}`, { method: 'PUT', body: payload }),
  deleteCollege: (id) => request(`/admin/colleges/${id}`, { method: 'DELETE' }),

  courses: () => request('/admin/courses'),
  createCourse: (payload) => request('/admin/courses', { method: 'POST', body: payload }),
  updateCourse: (id, payload) => request(`/admin/courses/${id}`, { method: 'PUT', body: payload }),
  deleteCourse: (id) => request(`/admin/courses/${id}`, { method: 'DELETE' }),

  exams: (params) => request('/admin/exams', { params }),
  createExam: (payload) => request('/admin/exams', { method: 'POST', body: payload }),
  updateExam: (id, payload) => request(`/admin/exams/${id}`, { method: 'PUT', body: payload }),
  deleteExam: (id) => request(`/admin/exams/${id}`, { method: 'DELETE' }),

  scholarships: (params) => request('/admin/scholarships', { params }),
  createScholarship: (payload) => request('/admin/scholarships', { method: 'POST', body: payload }),
  updateScholarship: (id, payload) => request(`/admin/scholarships/${id}`, { method: 'PUT', body: payload }),
  deleteScholarship: (id) => request(`/admin/scholarships/${id}`, { method: 'DELETE' }),
};

export const aiApi = {
  status: () => request('/ai/status'),
  conversations: () => request('/ai/counsellor/conversations'),
  createConversation: (payload) => request('/ai/counsellor/conversations', { method: 'POST', body: payload }),
  conversation: (id) => request(`/ai/counsellor/conversations/${id}`),
  deleteConversation: (id) => request(`/ai/counsellor/conversations/${id}`, { method: 'DELETE' }),
  sendMessage: (id, payload) => request(`/ai/counsellor/conversations/${id}/messages`, { method: 'POST', body: payload }),
  recommendationInsights: (payload, signal) => request('/ai/recommendations/insights', {
    method: 'POST',
    body: payload,
    signal,
  }),
  explainMatch: (payload, signal) => request('/ai/explain-match', { method: 'POST', body: payload, signal }),
  generateRoadmap: (payload, signal) => request('/ai/roadmaps/generate', { method: 'POST', body: payload, signal }),
  savedRoadmaps: () => request('/ai/roadmaps/saved'),
  saveRoadmap: (payload) => request('/ai/roadmaps/saved', { method: 'POST', body: payload }),
  deleteSavedRoadmap: (id) => request(`/ai/roadmaps/saved/${id}`, { method: 'DELETE' }),
  switchGuidance: (payload, signal) => request('/ai/switch', { method: 'POST', body: payload, signal }),
  compareSummary: (slugs, signal) => request('/ai/compare', { method: 'POST', body: { slugs }, signal }),
};
