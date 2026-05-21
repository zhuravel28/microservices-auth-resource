import express from "express";
import axios from "axios";
import sqlite3 from "sqlite3";
import { open } from "sqlite";

const app = express();
const PORT = 3002;

app.use(express.json());

const AUTH_SERVICE_URL = "http://auth-service:3001";

const db = await open({
  filename: "./resources.db",
  driver: sqlite3.Database
});

await db.exec(`
  CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER,
    title TEXT,
    content TEXT
  )
`);

async function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({ message: "Authorization header is missing" });
    }

    const response = await axios.post(
      `${AUTH_SERVICE_URL}/auth/validate`,
      {},
      {
        headers: {
          Authorization: authHeader
        }
      }
    );

    req.user = response.data.user;
    next();
  } catch (error) {
    res.status(401).json({ message: "Unauthorized" });
  }
}

app.get("/health", (req, res) => {
  res.json({ service: "resource-service", status: "OK" });
});

app.get("/api/notes", authMiddleware, async (req, res) => {
  const notes = await db.all(
    "SELECT * FROM notes WHERE userId = ?",
    [req.user.userId]
  );

  res.json(notes);
});

app.post("/api/notes", authMiddleware, async (req, res) => {
  const { title, content } = req.body;

  const result = await db.run(
    "INSERT INTO notes (userId, title, content) VALUES (?, ?, ?)",
    [req.user.userId, title, content]
  );

  res.status(201).json({
    id: result.lastID,
    userId: req.user.userId,
    title,
    content
  });
});

app.get("/api/notes/:id", authMiddleware, async (req, res) => {
  const note = await db.get(
    "SELECT * FROM notes WHERE id = ? AND userId = ?",
    [req.params.id, req.user.userId]
  );

  if (!note) {
    return res.status(404).json({ message: "Note not found" });
  }

  res.json(note);
});

app.put("/api/notes/:id", authMiddleware, async (req, res) => {
  const { title, content } = req.body;

  await db.run(
    "UPDATE notes SET title = ?, content = ? WHERE id = ? AND userId = ?",
    [title, content, req.params.id, req.user.userId]
  );

  res.json({ message: "Note updated" });
});

app.delete("/api/notes/:id", authMiddleware, async (req, res) => {
  await db.run(
    "DELETE FROM notes WHERE id = ? AND userId = ?",
    [req.params.id, req.user.userId]
  );

  res.json({ message: "Note deleted" });
});

app.listen(PORT, () => {
  console.log(`Resource Service running on port ${PORT}`);
});