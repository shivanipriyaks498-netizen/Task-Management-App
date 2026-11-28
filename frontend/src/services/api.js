
import axios from "axios";

const api = axios.create({
  baseURL: "https://your-backend-name.onrender.com/api"
  headers: {
    "Content-Type": "application/json"
  }
});

// Automatically attach the JWT token to requests
api.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default api;
