require('dotenv').config();
const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fs = require('fs').promises;
const Replicate = require('replicate');
const { createCanvas, loadImage } = require('canvas');
const JSZip = require('jszip');
const axios = require('axios');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize Replicate
const replicate = new Replicate({
  auth: process.env.REPLICATE_API_TOKEN,
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = 'uploads';
    try {
      await fs.mkdir(uploadDir, { recursive: true });
    } catch (err) {
      console.error('Error creating upload directory:', err);
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Interior room types and styles
const ROOM_TYPES = [
  'modern European living room',
  'Scandinavian dining room',
  'contemporary European bedroom',
  'minimalist European home office'
];

const STYLE_DESCRIPTORS = [
  'warm lighting, cosy atmosphere, lived-in feel, comfortable furniture, books and plants, soft textures',
  'natural light, wooden floors, neutral tones, green plants, minimal but cosy, everyday items visible',
  'ambient lighting, tasteful decor, realistic details, subtle luxury, homey and inviting',
  'soft shadows, comfortable setting, personal touches, modern but warm, semi high-end furnishings'
];

/**
 * Generate a realistic European interior using AI
 */
async function generateInterior(roomType, styleDescriptor) {
  const prompt = `Professional interior photography of a ${roomType}, ${styleDescriptor}, one empty wall perfect for hanging artwork, realistic, 8k, architectural photography, no artwork on walls, clean wall space, photorealistic`;

  const negativePrompt = 'artwork on walls, paintings, frames, posters, cluttered walls, unrealistic, cartoon, illustration, 3d render';

  try {
    const output = await replicate.run(
      "stability-ai/sdxl:39ed52f2a78e934b3ba6e2a89f5b1c712de7dfea535525255b1aa35c5565e08b",
      {
        input: {
          prompt: prompt,
          negative_prompt: negativePrompt,
          width: 1024,
          height: 768,
          num_outputs: 1,
          scheduler: "DPMSolverMultistep",
          num_inference_steps: 30,
          guidance_scale: 7.5
        }
      }
    );

    return Array.isArray(output) ? output[0] : output;
  } catch (error) {
    console.error('Error generating interior:', error);
    throw error;
  }
}

/**
 * Download image from URL
 */
async function downloadImage(url) {
  const response = await axios.get(url, { responseType: 'arraybuffer' });
  return Buffer.from(response.data);
}

/**
 * Place artwork on interior wall
 * Preserves aspect ratio and original brightness
 */
async function placeArtworkOnWall(artworkPath, interiorImageBuffer) {
  // Load images
  const artwork = await loadImage(artworkPath);
  const interior = await loadImage(interiorImageBuffer);

  // Create canvas with interior dimensions
  const canvas = createCanvas(interior.width, interior.height);
  const ctx = canvas.getContext('2d');

  // Draw interior background
  ctx.drawImage(interior, 0, 0);

  // Calculate artwork placement
  // Position on the wall (center-ish, upper portion)
  const wallCenterX = interior.width * 0.5;
  const wallCenterY = interior.height * 0.35;

  // Scale artwork to look realistic on wall (not too big, not too small)
  const maxArtworkWidth = interior.width * 0.3;
  const maxArtworkHeight = interior.height * 0.4;

  // Preserve aspect ratio
  const artworkAspect = artwork.width / artwork.height;
  let scaledWidth, scaledHeight;

  if (artwork.width / maxArtworkWidth > artwork.height / maxArtworkHeight) {
    scaledWidth = maxArtworkWidth;
    scaledHeight = scaledWidth / artworkAspect;
  } else {
    scaledHeight = maxArtworkHeight;
    scaledWidth = scaledHeight * artworkAspect;
  }

  // Add slight perspective effect (artwork gets slightly smaller at top)
  const perspectiveRatio = 0.95;

  // Calculate position
  const x = wallCenterX - scaledWidth / 2;
  const y = wallCenterY - scaledHeight / 2;

  // Add subtle shadow behind artwork (perspex effect)
  ctx.shadowColor = 'rgba(0, 0, 0, 0.15)';
  ctx.shadowBlur = 20;
  ctx.shadowOffsetX = 8;
  ctx.shadowOffsetY = 8;

  // Draw artwork with preserved brightness and aspect ratio
  ctx.drawImage(artwork, x, y, scaledWidth, scaledHeight);

  // Reset shadow
  ctx.shadowColor = 'transparent';

  return canvas.toBuffer('image/jpeg', { quality: 0.95 });
}

/**
 * Generate 4 different interior variations with artwork
 */
app.post('/api/generate', upload.single('artwork'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No artwork file uploaded' });
    }

    const artworkPath = req.file.path;
    const results = [];

    // Generate 4 different room interiors
    for (let i = 0; i < 4; i++) {
      const roomType = ROOM_TYPES[i];
      const styleDescriptor = STYLE_DESCRIPTORS[i];

      console.log(`Generating interior ${i + 1}/4: ${roomType}`);

      // Generate interior
      const interiorUrl = await generateInterior(roomType, styleDescriptor);

      // Download the generated interior
      const interiorBuffer = await downloadImage(interiorUrl);

      // Place artwork on the interior
      const compositeBuffer = await placeArtworkOnWall(artworkPath, interiorBuffer);

      // Save the result
      const resultFileName = `result-${Date.now()}-${i}.jpg`;
      const resultPath = path.join('uploads', resultFileName);
      await fs.writeFile(resultPath, compositeBuffer);

      results.push({
        id: i,
        filename: resultFileName,
        url: `/uploads/${resultFileName}`,
        roomType: roomType
      });

      console.log(`Completed interior ${i + 1}/4`);
    }

    // Clean up uploaded artwork after a delay
    setTimeout(async () => {
      try {
        await fs.unlink(artworkPath);
      } catch (err) {
        console.error('Error deleting artwork:', err);
      }
    }, 60000); // Delete after 1 minute

    res.json({ success: true, results });

  } catch (error) {
    console.error('Generation error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * Download multiple images as ZIP
 */
app.post('/api/download-zip', express.json(), async (req, res) => {
  try {
    const { imageUrls } = req.body;

    if (!imageUrls || !Array.isArray(imageUrls)) {
      return res.status(400).json({ error: 'Invalid image URLs' });
    }

    const zip = new JSZip();

    // Add each image to the zip
    for (let i = 0; i < imageUrls.length; i++) {
      const url = imageUrls[i];
      const filename = path.basename(url);
      const filePath = path.join('uploads', filename);

      try {
        const fileData = await fs.readFile(filePath);
        zip.file(`interior-${i + 1}.jpg`, fileData);
      } catch (err) {
        console.error(`Error reading file ${filename}:`, err);
      }
    }

    // Generate zip
    const zipBuffer = await zip.generateAsync({ type: 'nodebuffer' });

    // Send zip file
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename=artwork-interiors.zip');
    res.send(zipBuffer);

  } catch (error) {
    console.error('ZIP creation error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Serve uploaded files
app.use('/uploads', express.static('uploads'));

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
