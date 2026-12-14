// routes/file.routes.js
// ================================
// File & Folder API — supports nested paths / tree structure
// ================================

import express from "express";
import fs from "fs";
import path from "path";

const router = express.Router();
const BASE_DIR = path.resolve("app");

// Ensure workspace exists
if (!fs.existsSync(BASE_DIR)) fs.mkdirSync(BASE_DIR, { recursive: true });

// --------------------------------
// Helpers
// --------------------------------

function safePath(relativePath) {
  const resolved = path.resolve(BASE_DIR, relativePath || "");
  if (!resolved.startsWith(BASE_DIR)) throw new Error("Invalid path");
  return resolved;
}

function buildTree(dirPath, relPath = "") {
  let items;
  try {
    items = fs.readdirSync(dirPath);
  } catch {
    return [];
  }

  return items
    .filter((name) => !name.startsWith("."))
    .map((name) => {
      const full = path.join(dirPath, name);
      const rel = relPath ? `${relPath}/${name}` : name;
      const stat = fs.statSync(full);

      if (stat.isDirectory()) {
        return {
          name,
          type: "folder",
          path: rel,
          children: buildTree(full, rel),
        };
      }
      return { name, type: "file", path: rel };
    })
    .sort((a, b) => {
      // Folders first, then files, natural case-insensitive alphabetical
      if (a.type !== b.type) return a.type === "folder" ? -1 : 1;
      return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" });
    });
}

// ================================
// GET /api/files/  — return full tree
// ================================
router.get("/", (req, res) => {
  try {
    res.json(buildTree(BASE_DIR));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ================================
// GET /api/files/read?path=...  — read file content
// ================================
router.get("/read", (req, res) => {
  try {
    const p = safePath(req.query.path);
    const content = fs.existsSync(p) ? fs.readFileSync(p, "utf-8") : "";
    res.json({ content });
  } catch (err) {
    res.status(403).json({ error: err.message });
  }
});

// ================================
// POST /api/files/create  — create a new file
// Body: { filePath: "utils/helper.js" }
// ================================
router.post("/create", (req, res) => {
  try {
    const p = safePath(req.body.filePath);

    if (fs.existsSync(p)) {
      return res.status(400).json({ error: "File already exists" });
    }

    // Ensure parent dirs exist
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, "// New file\n");
    res.json({ message: "File created" });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ================================
// POST /api/files/folder  — create a folder
// Body: { folderPath: "utils/helpers" }
// ================================
router.post("/folder", (req, res) => {
  try {
    const p = safePath(req.body.folderPath);
    fs.mkdirSync(p, { recursive: true });
    res.json({ message: "Folder created" });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ================================
// POST /api/files/save  — save file content
// Body: { filePath: "...", content: "..." }
// ================================
router.post("/save", (req, res) => {
  try {
    const p = safePath(req.body.filePath);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, req.body.content ?? "");
    res.json({ message: "Saved" });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ================================
// POST /api/files/rename  — rename or move file/folder
// Body: { oldPath: "a.js", newPath: "src/b.js" }
// ================================
router.post("/rename", (req, res) => {
  try {
    const oldP = safePath(req.body.oldPath);
    const newP = safePath(req.body.newPath);

    if (!fs.existsSync(oldP)) {
      return res.status(404).json({ error: "Source not found" });
    }
    if (oldP === newP) {
      return res.json({ message: "Unchanged" });
    }
    if (fs.existsSync(newP)) {
      return res.status(400).json({ error: "Target already exists" });
    }

    fs.mkdirSync(path.dirname(newP), { recursive: true });
    fs.renameSync(oldP, newP);
    res.json({ message: "Renamed" });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ================================
// DELETE /api/files/?path=...  — delete file or folder
// ================================
router.delete("/", (req, res) => {
  try {
    const itemPath = decodeURIComponent(req.query.path || "").trim();
    const p = safePath(itemPath);

    if (!fs.existsSync(p)) {
      return res.status(404).json({ error: "Not found" });
    }

    const stat = fs.statSync(p);
    if (stat.isDirectory()) {
      fs.rmSync(p, { recursive: true, force: true });
    } else {
      fs.unlinkSync(p);
    }

    res.json({ message: "Deleted" });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
