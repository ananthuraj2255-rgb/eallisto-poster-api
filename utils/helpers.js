// src/utils/helpers.js
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const logoMap = {
  "Eallisto Informatics": { file: "eallisto_informatics.png", class: "logo-eallisto-informatics" },
  "Eallisto Projects":    { file: "eallisto_projects.png",    class: "logo-eallisto-projects" },
  "Eallisto Energies":    { file: "eallisto_energies.png",    class: "logo-eallisto-energies" },
};

// helper: try a list of candidate paths and return first existing full path
function findFirstExistingPath(candidates = []) {
  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) return p;
    } catch (e) { /* ignore */ }
  }
  return null;
}

export function getLogoForCompany(company) {
  const item = logoMap[company] || logoMap["Eallisto Projects"];
  const candidates = [];

  // candidate filenames (try exact, lowercase, hyphen variants)
  const names = [
    item.file,
    item.file.toLowerCase(),
    item.file.replace(/_/g, "-"),
    item.file.replace(/_/g, "-").toLowerCase()
  ];

  // likely folders relative to this file
  const folders = [
    path.resolve(__dirname, "../src/assets"), // if assets placed under src/assets
    path.resolve(__dirname, "../assets"),     // if assets placed under project/assets
    path.resolve(__dirname, "./assets"),      // if running from src/utils/assets
    path.resolve(__dirname, "..", "src", "assets")
  ];

  // build search candidate full paths
  for (const f of folders) {
    for (const name of names) {
      candidates.push(path.join(f, name));
    }
  }

  // also try absolute file name just in case
  candidates.push(path.resolve(__dirname, "..", "assets", item.file));
  candidates.push(path.resolve(__dirname, "..", "src", "assets", item.file));

  // find first that exists
  const found = findFirstExistingPath(candidates);

  let base64 = "";
  if (found) {
    try {
      const buf = fs.readFileSync(found);
      base64 = `data:image/png;base64,${buf.toString("base64")}`;
      console.log(`🖼️ Embedded logo for: ${company} (from: ${found})`);
    } catch (err) {
      console.warn(`⚠️ Failed to read logo file: ${found} — ${err.message}`);
    }
  } else {
    console.warn("⚠️ Logo not found. Paths tried:");
    for (const p of candidates.slice(0, 12)) console.warn("   ", p);
    // fallback: try default file inside src/assets
    const fallback = path.resolve(__dirname, "../src/assets/eallisto_default.png");
    if (fs.existsSync(fallback)) {
      const buf = fs.readFileSync(fallback);
      base64 = `data:image/png;base64,${buf.toString("base64")}`;
      console.log(`🖼️ Using fallback logo: ${fallback}`);
    } else {
      console.error("❌ No fallback logo found at", fallback);
    }
  }

  return { logoPath: base64, logoClass: item.class };
}

export function formatDate() {
  const date = new Date();
  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}
