import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = 'http://151.241.228.247:3001/api';

const api = axios.create({
  baseURL: API_URL,
});

api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.log('API Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (userData) => api.post('/register', userData),
  login: (credentials) => api.post('/login', credentials),
};

export const userAPI = {
  getUsers: () => api.get('/users'),
};

export const messageAPI = {
  getMessages: (userId) => api.get(`/messages/${userId}`),
  sendMessage: (messageData) => api.post('/messages', messageData),
};

export const profileAPI = {
  getProfile: () => api.get('/profile'),
  updateProfile: (profileData) => api.put('/profile', profileData),
};

export const postAPI = {
  getPosts: () => api.get('/posts'),
  createPost: (postData) => api.post('/posts', postData),
  likePost: (postId) => api.post(`/posts/${postId}/like`),
  addComment: (postId, comment) => api.post(`/posts/${postId}/comments`, { comment }),
  getComments: (postId) => api.get(`/posts/${postId}/comments`),
};

export const friendAPI = {
  getFriends: () => api.get('/friends'),
  searchUsers: (query) => api.get(`/users/search?q=${query}`),
  sendFriendRequest: (userId) => api.post(`/friends/request/${userId}`),
  acceptFriend: (userId) => api.post(`/friends/accept/${userId}`),
  removeFriend: (userId) => api.delete(`/friends/${userId}`),
};

export default api;