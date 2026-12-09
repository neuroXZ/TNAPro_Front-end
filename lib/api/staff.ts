import { api } from './client';
import { cachedGet, invalidateApiCache } from './cache';
import { createCrudApi } from './crud-factory';

export const staffAPI = {
  ...createCrudApi('/staff'),

  // getAll() is ACTIVE staff only (pickers, current lists). Deactivated staff
  // (Nyahaktif) are still in past results, so the admin staff list and the
  // report pages that pick or name the people behind results use this.
  getAllWithInactive: () => cachedGet('/staff?includeInactive=true'),

  // Nyahaktif / reactivate (for staff with results, who can't be deleted).
  deactivate: async (id: string) => {
    const response = await api.put(`/staff/${id}/deactivate`);
    invalidateApiCache('/staff');
    invalidateApiCache('/assessor');
    return response.data;
  },

  reactivate: async (id: string) => {
    const response = await api.put(`/staff/${id}/reactivate`);
    invalidateApiCache('/staff');
    return response.data;
  },

  import: async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await api.post('/staff/import', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    invalidateApiCache('/staff');
    return response.data;
  },

  export: async () => {
    const response = await api.get('/staff/export', {
      responseType: 'blob',
    });
    return response.data;
  },

  sendNotification: async (staffIds: string[], title: string, appBaseUrl?: string) => {
    const response = await api.post('/staff/notify', { staffIds, title, appBaseUrl });
    return response.data;
  },

  uploadPhoto: async (file: File) => {
    const formData = new FormData();
    formData.append('photo', file);

    const response = await api.post('/staff/upload-photo', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    invalidateApiCache('/staff');
    return response.data;
  },
};
