import axios from "axios";
import { API_BASE_URL } from "./product.js";

// Create authenticated axios instance
const fileApi = axios.create({
  baseURL: `${API_BASE_URL}/api/files`
});

// Request interceptor to add token
fileApi.interceptors.request.use(
  (config) => {
    const adminStr = localStorage.getItem("currentAdmin");
    if (adminStr) {
      try {
        const admin = JSON.parse(adminStr);
        if (admin.token) {
          config.headers.Authorization = `Bearer ${admin.token}`;
        }
      } catch (e) {
        console.error("Error parsing admin token", e);
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Create folder
export const createFolder = (folderName) => {
  return fileApi.post('/folders', { name: folderName });
};

// Delete folder
export const deleteFolder = (folderName) => {
  const encodedPath = encodeURIComponent(folderName);
  return fileApi.delete(`/folders/${encodedPath}`);
};

// Upload single file
export const uploadFile = (file, folder) => {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("folder", folder);
  return fileApi.post('/upload', formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
};

// Upload multiple files
export const uploadMultipleFiles = (files, folder, onProgress) => {
  const formData = new FormData();

  files.forEach((file) => {
    formData.append("files", file);
    formData.append("paths", file.dndPath || file.webkitRelativePath || file.name);
  });

  formData.append("folder", folder);

  return fileApi.post('/upload/multiple', formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
    onUploadProgress: (progressEvent) => {
      if (onProgress) {
        const percentCompleted = Math.round(
          (progressEvent.loaded * 100) / progressEvent.total
        );
        onProgress(percentCompleted);
      }
    },
  });
};

// Get files in folder
export const getFiles = (folder) => {
  const encodedPath = encodeURIComponent(folder);
  return fileApi.get(`/folders/${encodedPath}`);
};

// Get all folders recursively
export const getAllFolders = () => {
  return fileApi.get('/folders/all');
};

// Delete file
export const deleteFile = (public_id) => {
  return fileApi.delete('/delete', {
    data: { publicId: public_id }
  });
};

// Delete multiple items
export const deleteMultipleItems = (items) => {
  return fileApi.post('/items/delete-multiple', {
    items
  });
};

// Rename item
export const renameItem = (oldPath, newName, itemType) => {
  return fileApi.post('/items/rename', {
    oldPath,
    newName,
    itemType
  });
};

// Download items
export const downloadItems = (items) => {
  return fileApi.post('/items/download', {
    items
  }, {
    responseType: 'blob'
  });
};

// Get image URL
export const getImageUrl = (publicId, includeVersion) => {
  return fileApi.post('/items/get-url', {
    publicId,
  });
};

// Import file to MongoDB
export const importToMongoDB = (file, collectionName) => {
  const formData = new FormData();
  formData.append("file", file);
  if (collectionName) {
    formData.append("collectionName", collectionName);
  }
  return fileApi.post('/import-db', formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
};

// List MongoDB collections
export const getCollections = () => {
  return fileApi.get('/collections');
};