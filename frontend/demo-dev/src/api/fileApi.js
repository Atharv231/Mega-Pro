import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:5000/api/files",
});

// GET full tree structure
export const getFiles = () => api.get("/");

// GET file content by path (supports nested: "utils/helper.js")
export const getFile = (filePath) =>
  api.get("/read", { params: { path: filePath } });

// Save file content
export const saveFile = (filePath, content) =>
  api.post("/save", { filePath, content });

// Create a new empty file
export const createFile = (filePath) =>
  api.post("/create", { filePath });

// Create a new folder
export const createFolder = (folderPath) =>
  api.post("/folder", { folderPath });

// Delete file OR folder (by path)
export const deleteItem = (itemPath) =>
  api.delete("/", { params: { path: itemPath } });

// Rename or move file/folder
export const renameItem = (oldPath, newPath) =>
  api.post("/rename", { oldPath, newPath });

// Keep backward-compat alias
export const deleteFile = deleteItem;
