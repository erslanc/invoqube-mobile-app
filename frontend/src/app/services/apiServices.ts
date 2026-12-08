import axios, { AxiosInstance, AxiosError } from 'axios';
import {getAccessToken} from "@/app/lib/actions";

const axiosInstance: AxiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  headers: {
    'Accept': 'application/json',
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

axiosInstance.interceptors.request.use(
  async (config) => {
    const token = await getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
axiosInstance.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response) {
      // Server responded with error status
      console.error('API Error:', error.response.data);
    } else if (error.request) {
      // Request made but no response
      console.error('Network Error:', error.request);
    } else {
      // Something else happened
      console.error('Error:', error.message);
    }
    return Promise.reject(error);
  }
);

// Helper function to log detailed error information
const logApiError = (error: AxiosError) => {
  // Construct full URL, handling both relative and absolute URLs
  let fullUrl = '';
  if (error.config?.url) {
    if (error.config.url.startsWith('http')) {
      fullUrl = error.config.url;
    } else {
      const base = error.config.baseURL || '';
      const path = error.config.url;
      // Ensure proper path joining with a single '/'
      if (base.endsWith('/') && path.startsWith('/')) {
        fullUrl = `${base}${path.substring(1)}`;
      } else if (!base.endsWith('/') && !path.startsWith('/')) {
        fullUrl = `${base}/${path}`;
      } else {
        fullUrl = `${base}${path}`;
      }
    }
  }
  
  console.log('API Error Details:', {
    url: fullUrl,
    method: error.config?.method?.toUpperCase(),
    status: error.response?.status,
    statusText: error.response?.statusText,
    data: error.response?.data,
    headers: error.response?.headers
  });
};

const apiService = {
  get: async function (url: string): Promise<any> {
    console.log('get', url);
    try {
      const response = await axiosInstance.get(url);
      console.log('Response', response.data);
      return response.data;
    } catch (error: any) {
      logApiError(error);
      throw error;
    }
  },

  post: async function (url: string, data: any): Promise<any> {
    console.log('post', url, data);
    try {
      const response = await axiosInstance.post(url, data);
      console.log('Response', response.data);
      return response.data;
    } catch (error: any) {
      logApiError(error);
      throw error;
    }
  },

  postWithoutToken: async function (url: string, data: any): Promise<any> {
    console.log('post without token', url, data);
    try {
      const response = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}${url}`, data, {
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
      });
      console.log('Response', response.data);
      return response.data;
    } catch (error: any) {
      logApiError(error);
      throw error;
    }
  },

  put: async function (url: string, data: any): Promise<any> {
    console.log('put', url, data);
    try {
      const response = await axiosInstance.put(url, data);
      console.log('Response', response.data);
      return response.data;
    } catch (error: any) {
      logApiError(error);
      throw error;
    }
  },

  delete: async function (url: string): Promise<any> {
    console.log('delete', url);
    try {
      const response = await axiosInstance.delete(url);
      console.log('Response', response.data);
      return response.data;
    } catch (error: any) {
      logApiError(error);
      throw error;
    }
  },
};

export default apiService;