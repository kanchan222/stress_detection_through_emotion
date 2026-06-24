import axios from "axios";

const API_URL = "http://localhost:5000/api";

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000, // 30 second timeout for camera processing
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("access_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem("access_token");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  },
);

export const register = async (userData) => {
  try {
    const response = await api.post("/register", userData);
    return response.data;
  } catch (error) {
    throw error.response ? error.response.data : error;
  }
};

export const login = async (credentials) => {
  try {
    const response = await api.post("/login", credentials);
    return response.data;
  } catch (error) {
    throw error.response ? error.response.data : error;
  }
};

export const submitAssessment = async (assessmentData) => {
  try {
    const response = await api.post("/assess", assessmentData);
    return response.data;
  } catch (error) {
    throw error.response ? error.response.data : error;
  }
};

export const getHistory = async (page = 1, perPage = 10) => {
  try {
    const response = await api.get("/history", {
      params: { page, per_page: perPage },
    });
    return response.data;
  } catch (error) {
    throw error.response ? error.response.data : error;
  }
};

export const getStats = async () => {
  try {
    const response = await api.get("/stats");
    return response.data;
  } catch (error) {
    throw error.response ? error.response.data : error;
  }
};

export const getRecentAssessments = async (limit = 5) => {
  try {
    const response = await api.get("/recent", {
      params: { limit },
    });
    return response.data;
  } catch (error) {
    throw error.response ? error.response.data : error;
  }
};

// Camera-based assessment endpoints
export const submitCameraAssessment = async (imageData) => {
  try {
    const response = await api.post("/detect-stress-camera", imageData, {
      timeout: 30000, // 30 second timeout
    });
    return response.data;
  } catch (error) {
    if (error.code === "ECONNABORTED") {
      throw { error: "Request timeout - please try again" };
    }
    throw error.response ? error.response.data : error;
  }
};

export const submitStreamAssessment = async (framesData) => {
  try {
    const response = await api.post("/detect-stress-stream", framesData, {
      timeout: 60000, // 60 second timeout for multiple frames
    });
    return response.data;
  } catch (error) {
    if (error.code === "ECONNABORTED") {
      throw { error: "Request timeout - please try again" };
    }
    throw error.response ? error.response.data : error;
  }
};

export default api;
