// src/server.js
import express from "express";
import path from "path";
import fs from "fs-extra";
import { fileURLToPath } from "url";
import routes from "./routes.js";

const app = express();
app.use(express.json({ limit: "10mb" }));

// Helper paths
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Static folders
app.use("/assets", express.static(path.join(__dirname, "assets")));
app.use("/output", express.static(path.join(__dirname, "../output")));

// Register API routes
app.use("/", routes);

// Default route (for health check)
app.get("/", (req, res) => {
  res.json({ status: "Eallisto Poster API is live 🚀" });
});

// Start the server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`✅ Server running on http://localhost:${PORT}`));
