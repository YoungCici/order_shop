import { api } from './request.js';

export const dictApi = {
  getList(params) {
    return api.get('/dict-entries', { params });
  },
  create(data) {
    return api.post('/dict-entries', data);
  },
  update(id, data) {
    return api.put(`/dict-entries/${id}`, data);
  },
  remove(id) {
    return api.delete(`/dict-entries/${id}`);
  },
};

export default dictApi;
