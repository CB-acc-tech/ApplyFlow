import axios from 'axios';

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'NETWORK_ERROR', fields = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15_000,
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (!error.response) {
      return Promise.reject(
        new ApiError('Unable to reach the server. Please check your connection and try again.', {
          status: 0,
          code: 'NETWORK_ERROR',
        })
      );
    }

    const { status, data } = error.response;
    const serverError = data?.error;

    return Promise.reject(
      new ApiError(serverError?.message || 'Something went wrong. Please try again.', {
        status,
        code: serverError?.code || 'API_ERROR',
        fields: serverError?.fields || null,
      })
    );
  }
);
