import express from "express";
import { exec } from "child_process";
import path from "path";

const router = express.Router();
const BASE_DIR = path.resolve("app");

router.post("/", (req, res) => {
  const { filename } = req.body;

  if (!filename) {
    return res.status(400).json({ error: "Filename required" });
  }

  const filePath = path.join(BASE_DIR, filename);

  if (!filePath.startsWith(BASE_DIR)) {
    return res.status(403).json({ error: "Invalid path" });
  }

  const ext = path.extname(filename).toLowerCase();
  const dockerRunners = {
    ".js": `docker run --rm -v "${BASE_DIR}":/app -w /app node:20 node "${filename}"`,
    ".mjs": `docker run --rm -v "${BASE_DIR}":/app -w /app node:20 node "${filename}"`,
    ".py": `docker run --rm -v "${BASE_DIR}":/app -w /app python:3.12 python "${filename}"`,
    ".sh": `docker run --rm -v "${BASE_DIR}":/app -w /app bash:5 bash "${filename}"`,
    ".go": `docker run --rm -v "${BASE_DIR}":/app -w /app golang:1.22 go run "${filename}"`,
    ".rb": `docker run --rm -v "${BASE_DIR}":/app -w /app ruby:3.3 ruby "${filename}"`,
    ".php": `docker run --rm -v "${BASE_DIR}":/app -w /app php:8.3-cli php "${filename}"`,
    ".lua": `docker run --rm -v "${BASE_DIR}":/app -w /app nickblah/lua:5.4 lua "${filename}"`,
    ".pl": `docker run --rm -v "${BASE_DIR}":/app -w /app perl:5.38 perl "${filename}"`,
  };

  const cmd = dockerRunners[ext];
  if (!cmd) {
    return res.status(400).json({ error: `Unsupported file type: ${ext}` });
  }

  exec(cmd, (err, stdout, stderr) => {
    if (err) {
      return res.json({ output: stderr || err.message });
    }
    res.json({ output: stdout });
  });
});

export default router;
