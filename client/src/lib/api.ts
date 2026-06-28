import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

export const chatAPI = {
  send: (messages: any[]) => api.post('/chat', { messages }),
};

export const documentsAPI = {
  list: () => api.get('/documents'),
  upload: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return api.post('/documents/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  delete: (id: string) => api.delete(`/documents/${id}`),
};

export const quizAPI = {
  topics: () => api.get('/quiz/topics'),
  generate: (params: any) => api.post('/quiz/generate', params),
  saveResult: (result: any) => api.post('/quiz/result', result),
  history: () => api.get('/quiz/history'),
};

export const flashcardsAPI = {
  list: () => api.get('/flashcards'),
  generate: (params: any) => api.post('/flashcards/generate', params),
  update: (id: string, data: any) => api.patch(`/flashcards/${id}`, data),
  delete: (id: string) => api.delete(`/flashcards/${id}`),
  deleteAll: () => api.delete('/flashcards'),
};

export const formulasAPI = {
  get: () => api.get('/formulas'),
};

export const notesAPI = {
  generate: (topic: string) => api.post('/notes/generate', { topic }),
  studyPlan: (duration: string, weakTopics: string[]) => api.post('/notes/study-plan', { duration, weakTopics }),
};

export const progressAPI = {
  get: () => api.get('/progress'),
  addTime: (minutes: number) => api.post('/progress/time', { minutes }),
};

export default api;
