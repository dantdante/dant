const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 10000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "changeme";
const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "projects.json");

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, JSON.stringify({ projects: [] }, null, 2));
}

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

function readProjects() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, "utf8")).projects || [];
  } catch {
    return [];
  }
}

function writeProjects(projects) {
  fs.writeFileSync(DATA_FILE, JSON.stringify({ projects }, null, 2));
}

function checkAuth(req, res, next) {
  const token = req.headers.authorization?.replace("Bearer ", "");
  const expected = crypto
    .createHash("sha256")
    .update(ADMIN_PASSWORD)
    .digest("hex");
  if (token === expected) return next();
  res.status(401).json({ error: "unauthorized" });
}

app.get("/api/projects", (req, res) => {
  res.json({ projects: readProjects() });
});

app.get("/api/admin/verify", checkAuth, (req, res) => {
  res.json({ ok: true });
});

app.post("/api/projects", checkAuth, (req, res) => {
  const { title, description, link, tag } = req.body || {};
  if (!title || typeof title !== "string") {
    return res.status(400).json({ error: "title is required" });
  }
  const projects = readProjects();
  const project = {
    id: crypto.randomUUID(),
    title: title.trim(),
    description: (description || "").trim(),
    link: (link || "").trim(),
    tag: (tag || "").trim(),
    createdAt: new Date().toISOString(),
  };
  projects.unshift(project);
  writeProjects(projects);
  res.status(201).json({ project });
});

app.delete("/api/projects/:id", checkAuth, (req, res) => {
  const projects = readProjects().filter((p) => p.id !== req.params.id);
  writeProjects(projects);
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`dant running on port ${PORT}`);
});
