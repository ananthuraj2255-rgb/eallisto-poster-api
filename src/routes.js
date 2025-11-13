import express from "express";
import fs from "fs-extra";   
import { renderPoster } from "./renderer.js";

const router = express.Router();

router.post("/generate", async (req, res) => {
  const { company, headline, description, imageUrl, theme } = req.body;

  if (!company || !headline || !description || !imageUrl) {
    return res.status(400).json({
      status: "error",
      message: "Missing required fields."
    });
  }

  console.log("📦 POST request received from:", company);

  try {
    // Timeout fallback (30s)
    const timeout = new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Render timed out after 30 seconds")), 30000)
    );

    // const result = await Promise.race([
    //   renderPoster({ company, headline, description, imageUrl, theme }),
    //   timeout
    // ]);

    // console.log("✅ Poster rendered successfully!");
    // res.status(200).json({
    //   status: "success",
    //   message: "Poster generated successfully",
    //   ...result
    // });
const result = await Promise.race([
  renderPoster({ company, headline, description, imageUrl, theme }),
  timeout
]);

console.log("✅ Poster rendered successfully!");

// result.filePath must be returned from renderPoster()
const imageBuffer = await fs.readFile(result.filePath);

res.setHeader("Content-Type", "image/png");
res.setHeader("Content-Disposition", "inline; filename=poster.png");

return res.send(imageBuffer);

    
  } catch (error) {
    console.error("❌ Poster generation failed:", error);
    res.status(500).json({
      status: "error",
      message: "Poster generation failed",
      error: error.message
    });
  }
});

export default router;
