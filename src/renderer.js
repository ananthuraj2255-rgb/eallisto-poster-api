import puppeteer from "puppeteer";
import path from "path";
import fs from "fs-extra";
import { fileURLToPath } from "url";
import { getLogoForCompany, formatDate } from "../utils/helpers.js";

// ✅ Proxy all external image URLs through Weserv to avoid Chromium decode errors
function getSafeImageUrl(url) {
  if (!url) return "";
  if (url.startsWith("data:")) return url; // already base64
  if (url.startsWith("http")) {
    return `https://images.weserv.nl/?url=${encodeURIComponent(
      url.replace(/^https?:\/\//, "")
    )}&w=1600&output=jpg`;
  }
  return url; // local path
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function renderPoster({ company, headline, description, imageUrl, theme = "dark" }) {
  console.log("🧩 Step 1: Starting Puppeteer render for", company);
  console.log("🎨 Injecting theme:", theme);

  const browser = await puppeteer.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"]
  });
  const page = await browser.newPage();

  console.log("🧩 Step 2: Loading template files...");
  const htmlTemplate = await fs.readFile(path.join(__dirname, "template.html"), "utf-8");
  const css = await fs.readFile(path.join(__dirname, "style.css"), "utf-8");

  const { logoPath, logoClass } = getLogoForCompany(company);
  const dateStr = formatDate();

  console.log("🧩 Step 3: Preparing HTML...");
  const safeImage = getSafeImageUrl(imageUrl);

  // ✅ Add inline CSS fix for Puppeteer (white Prime for light theme)
  const themeFixCSS = `
    <style>
      .wordmark.wordmark--light .w-b { color: #E53935 !important; }
      .wordmark.wordmark--light .w-prime,
      .wordmark.wordmark--light .w-eallisto { color: #ffffff !important; }
      .wordmark.wordmark--dark .w-prime,
      .wordmark.wordmark--dark .w-eallisto { color: #203354 !important; }
    </style>
  `;

  const filledHTML = htmlTemplate
    .replace("{{CSS}}", `<style>${css}</style>${themeFixCSS}`)
    .replace("{{IMAGE_URL}}", safeImage)
    .replace("{{WORDMARK_THEME}}", theme === "light" ? "wordmark--light" : "wordmark--dark")
    .replace("{{HEADLINE}}", headline)
    .replace("{{DESCRIPTION}}", description)
    .replace("{{DATE}}", dateStr)
    .replace("{{LOGO_PATH}}", logoPath)
    .replace("{{LOGO_CLASS}}", logoClass);

  await page.setViewport({ width: 720, height: 1280 });

  console.log("🧩 Step 4: Setting content...");
  await page.setContent(filledHTML, { waitUntil: "domcontentloaded" });

console.log("🧩 Step 5A: Applying runtime color correction...");
await page.evaluate((theme) => {
  const wordmark = document.querySelector('.wordmark');
  if (!wordmark) return;

  // Force “B” red
  const b = wordmark.querySelector('.w-b');
  if (b) b.style.color = "#E53935";

  // Apply theme class for consistency
  wordmark.classList.remove('light', 'dark');
  wordmark.classList.add(theme === 'dark' ? 'dark' : 'light');

  // ✅ Explicitly set colors for all parts to ensure “Prime” matches “Eallisto”
  const e = wordmark.querySelector('.w-eallisto');
  const bp = wordmark.querySelector('.w-bprime');

  const isDark = theme === 'dark';
  const normalColor = isDark ? '#203354' : '#FFFFFF';

  if (e) e.style.color = normalColor;
  if (bp) bp.style.color = normalColor;
}, theme);



  console.log("🧩 Step 5: Waiting for fonts and images...");
  try {
    await page.evaluateHandle("document.fonts.ready");
  } catch (err) {
    console.warn("⚠️ Fonts not fully loaded:", err.message);
  }

  await new Promise(resolve => setTimeout(resolve, 1000));

  console.log("🧩 Step 6: Taking screenshot...");
  const outputDir = path.join(__dirname, "../output");
  await fs.ensureDir(outputDir);
  const fileName = `poster_${Date.now()}.png`;
  const outputPath = path.join(outputDir, fileName);
  await page.screenshot({ path: outputPath, type: "png" });

  console.log("🧩 Step 7: Reading file to Base64...");
  const base64 = await fs.readFile(outputPath, { encoding: "base64" });

  await browser.close();
  console.log("✅ Step 8: Done!");

  // return {
  //   imageUrl: `/output/${fileName}`,
  //   base64: `data:image/png;base64,${base64}`
  // };
  return {
  filePath: outputPath
};

}
