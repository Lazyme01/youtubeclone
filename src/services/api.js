import axios from 'axios';
// const dotenv = require("dotenv");

// dotenv.config();
// const API_URL = 'http://localhost:4000/api';
const API_URL = process.env.REACT_APP_BASE_URL + '/api';
console.log(API_URL);

const api = axios.create({
  baseURL: API_URL,
});

// Add token to all requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Auth
export const register = (userData) => api.post('/auth/register', userData);
export const login = (credentials) => api.post('/auth/login', credentials);
export const verifyOtp = (data) => api.post('/auth/verify-otp', data);

// Videos
export const getVideos = () => api.get('/videos');
export const getVideo = (id) => api.get(`/videos/${id}`);
export const createVideo = (formData, onUploadProgress) => {
  const token = localStorage.getItem('token');
  return api.post('/videos', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
      'Authorization': token ? `Bearer ${token}` : undefined,
    },
    onUploadProgress: (progressEvent) => {
      if (onUploadProgress && progressEvent.total) {
        onUploadProgress(progressEvent);
      }
    }
  });
};
export const updateVideo = (id, videoData) => api.put(`/videos/${id}`, videoData);
export const deleteVideo = (id) => api.delete(`/videos/${id}`);
export const likeVideo = (id) => api.post(`/videos/${id}/like`);
export const dislikeVideo = (id) => api.post(`/videos/${id}/dislike`);
export const addToHistory = (id) => api.post(`/videos/${id}/history`);

// Users
export const getCurrentUser = () => api.get('/users/me');
export const getUser = (id) => api.get(`/users/${id}`);
export const getUserVideos = (id) => api.get(`/users/${id}/videos`);
export const getWatchHistory = () => api.get('/users/me/history');
export const getLikedVideos = () => api.get('/users/me/liked');
export const subscribe = (id) => api.post(`/users/${id}/subscribe`);
export const deleteChannel = (id) => api.delete(`/users/${id}`);
export const updateUser = (id, userData) => api.put(`/users/${id}`, userData);

// Comments
export const getComments = (videoId) => api.get(`/comments/video/${videoId}`);
export const createComment = (commentData) => api.post('/comments', commentData);
export const updateComment = (id, content) => api.put(`/comments/${id}`, { content });
export const deleteComment = (id) => api.delete(`/comments/${id}`);
export const addReply = (id, content) => api.post(`/comments/${id}/reply`, { content });

// Playlists
export const getPlaylists = () => api.get('/playlists/me');
export const getPlaylist = (id) => api.get(`/playlists/${id}`);
export const createPlaylist = (playlistData) => api.post('/playlists', playlistData);
export const updatePlaylist = (id, playlistData) => api.put(`/playlists/${id}`, playlistData);
export const deletePlaylist = (id) => api.delete(`/playlists/${id}`);
export const addVideoToPlaylist = (playlistId, videoId) => 
  api.post(`/playlists/${playlistId}/videos`, { videoId });
export const removeVideoFromPlaylist = (playlistId, videoId) => 
  api.delete(`/playlists/${playlistId}/videos/${videoId}`);

// Profile / Avatar
export const uploadAvatar = (file) => {
  const formData = new FormData();
  formData.append('avatar', file);
  return api.post('/users/me/avatar', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
};

// Search
export const searchVideos = (query) => api.get(`/search/videos?q=${encodeURIComponent(query)}`);
export const searchChannels = (query) => api.get(`/search/channels?q=${encodeURIComponent(query)}`);
export const searchAll = (query) => api.get(`/search?q=${encodeURIComponent(query)}`);

export default api;

