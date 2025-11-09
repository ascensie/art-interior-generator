# Artwork Interior Placement Generator

An AI-powered web application that automatically places your artwork in realistic, modern European interiors. Generate 4 unique room settings for each piece of art, with lived-in, cosy atmospheres.

## Features

- Upload artwork and generate 4 different interior placements
- Modern European interior styles (living room, dining room, bedroom, home office)
- Realistic, lived-in spaces with semi high-end furnishings
- Preserves original artwork aspect ratio and brightness
- No reflections on artwork (perspex printing simulation)
- Interactive lightbox for viewing images
- Bulk download all images as ZIP file
- Responsive, modern UI

## Interior Characteristics

The generated interiors feature:
- Warm, ambient lighting
- Cosy, lived-in atmosphere
- Scandinavian and contemporary European design
- Natural materials and textures
- Plants and personal touches
- Semi high-end but realistic furnishings
- Clean wall space perfect for artwork display

## Technology Stack

### Backend
- Node.js with Express
- Replicate API for AI image generation (SDXL)
- Canvas for image compositing
- Multer for file uploads
- JSZip for bulk downloads

### Frontend
- Vanilla JavaScript
- Modern CSS with flexbox/grid
- Drag-and-drop file upload
- Custom lightbox implementation

## Installation

### Prerequisites
- Node.js 16+ installed
- Replicate API account and token

### Setup Steps

1. Clone the repository:
```bash
git clone <repository-url>
cd art-interior-generator
```

2. Install dependencies:
```bash
npm install
```

3. Create environment file:
```bash
cp .env.example .env
```

4. Add your Replicate API token to `.env`:
```env
REPLICATE_API_TOKEN=your_token_here
PORT=3000
```

To get a Replicate API token:
- Sign up at https://replicate.com
- Go to your account settings
- Copy your API token

5. Start the server:
```bash
npm start
```

For development with auto-reload:
```bash
npm run dev
```

6. Open your browser and navigate to:
```
http://localhost:3000
```

## Usage

1. **Upload Artwork**: Click "Browse Files" or drag and drop your artwork image
2. **Generate**: Click "Generate Interiors" and wait 2-3 minutes
3. **View**: Click any generated image to open the lightbox
4. **Navigate**: Use arrow keys or navigation buttons in lightbox
5. **Download**: Click "Download All as ZIP" to save all 4 images

## Image Processing Details

### Artwork Placement
- Artwork is scaled to realistic wall size (max 30% width, 40% height)
- Original aspect ratio is preserved
- Original brightness is maintained
- Positioned center-upper on wall for natural viewing
- Subtle shadow added to simulate perspex depth

### Interior Generation
The app generates 4 distinct room types:
1. Modern European Living Room
2. Scandinavian Dining Room
3. Contemporary European Bedroom
4. Minimalist European Home Office

Each room features:
- Professional interior photography quality
- Clean wall space for artwork
- Realistic lighting and textures
- Lived-in, cosy atmosphere

## API Endpoints

### POST /api/generate
Generate 4 interior images with artwork placement.

**Request**: Multipart form data with 'artwork' file
**Response**:
```json
{
  "success": true,
  "results": [
    {
      "id": 0,
      "filename": "result-xxx-0.jpg",
      "url": "/uploads/result-xxx-0.jpg",
      "roomType": "modern European living room"
    }
  ]
}
```

### POST /api/download-zip
Download multiple images as a ZIP file.

**Request**:
```json
{
  "imageUrls": ["/uploads/result-1.jpg", "/uploads/result-2.jpg"]
}
```

**Response**: ZIP file download

## File Structure

```
art-interior-generator/
├── server.js              # Express server and API endpoints
├── package.json           # Dependencies and scripts
├── .env.example          # Environment variables template
├── .gitignore            # Git ignore rules
├── README.md             # This file
├── public/               # Frontend files
│   ├── index.html        # Main HTML page
│   ├── styles.css        # Styling
│   └── app.js            # Frontend JavaScript
└── uploads/              # Generated images (auto-created)
```

## Customization

### Modify Room Types
Edit the `ROOM_TYPES` array in `server.js`:
```javascript
const ROOM_TYPES = [
  'your custom room type',
  // add more...
];
```

### Adjust Style Descriptors
Modify `STYLE_DESCRIPTORS` in `server.js` to change interior aesthetics.

### Change Artwork Scaling
In `server.js`, modify these values in `placeArtworkOnWall()`:
```javascript
const maxArtworkWidth = interior.width * 0.3;  // 30% of wall width
const maxArtworkHeight = interior.height * 0.4; // 40% of wall height
```

## Troubleshooting

### Images not generating
- Check that your Replicate API token is valid
- Ensure you have API credits available
- Check server logs for detailed error messages

### Slow generation
- Generation typically takes 2-3 minutes for 4 images
- This is normal due to AI processing time
- Each interior is generated individually

### Upload fails
- Maximum file size is 10MB
- Ensure the file is a valid image format (JPG, PNG, etc.)

## Performance Notes

- Each artwork generates 4 unique interiors
- Generation time: ~2-3 minutes total
- File size: ~500KB-2MB per generated image
- ZIP download includes all 4 images

## License

MIT

## Support

For issues or questions, please open a GitHub issue.
