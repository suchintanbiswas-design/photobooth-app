require('dotenv').config();
const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fetch = require('node-fetch');

const app = express();
const PORT = process.env.PORT || 3000;

// --------------- Middleware ---------------
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// Multer: memory storage only — no disk persistence
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 6 * 1024 * 1024 }, // 6 MB (Azure Face API limit)
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/gif', 'image/bmp'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Invalid file type. Only JPEG, PNG, GIF, and BMP are allowed.'));
  }
});

// --------------- Azure Helpers ---------------

let BlobServiceClient;
try {
  ({ BlobServiceClient } = require('@azure/storage-blob'));
} catch (e) {
  console.warn('⚠️  @azure/storage-blob not installed. Blob storage features disabled.');
}

async function uploadToBlob(buffer, mimetype) {
  if (!BlobServiceClient || !process.env.AZURE_STORAGE_CONNECTION_STRING) return null;

  try {
    const blobService = BlobServiceClient.fromConnectionString(
      process.env.AZURE_STORAGE_CONNECTION_STRING
    );
    const containerName = process.env.AZURE_STORAGE_CONTAINER_NAME || 'photobooth-uploads';
    const containerClient = blobService.getContainerClient(containerName);
    
    // This may fail if the storage account restricts public access
    await containerClient.createIfNotExists({ access: 'blob' });

    const blobName = `photo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
    const blockBlob = containerClient.getBlockBlobClient(blobName);
    await blockBlob.uploadData(buffer, {
      blobHTTPHeaders: { blobContentType: mimetype }
    });
    return { url: blockBlob.url, client: blockBlob };
  } catch (err) {
    console.warn('⚠️ Blob upload failed (likely public access restricted). Falling back to binary mode.', err.message);
    return null; // Fall back to direct binary upload
  }
}

async function deleteBlob(blobClient) {
  if (!blobClient) return;
  try {
    await blobClient.delete();
    console.log('🗑️  Blob deleted after processing');
  } catch (err) {
    console.error('Failed to delete blob:', err.message);
  }
}

async function callAzureFaceAPI(imageBufferOrUrl, isUrl) {
  const endpoint = process.env.AZURE_FACE_ENDPOINT;
  const key = process.env.AZURE_FACE_KEY;

  const attributes = [
    'headPose', 'glasses', 'occlusion',
    'mask', 'blur', 'exposure',
    'qualityForRecognition'
  ].join(',');

  const apiUrl = `${endpoint}/face/v1.0/detect`
    + `?returnFaceId=false`
    + `&returnFaceLandmarks=true`
    + `&returnFaceAttributes=${attributes}`
    + `&detectionModel=detection_03`
    + `&recognitionModel=recognition_04`;

  const headers = { 'Ocp-Apim-Subscription-Key': key };

  if (isUrl) {
    headers['Content-Type'] = 'application/json';
  } else {
    headers['Content-Type'] = 'application/octet-stream';
  }

  const response = await fetch(apiUrl, {
    method: 'POST',
    headers,
    body: isUrl ? JSON.stringify({ url: imageBufferOrUrl }) : imageBufferOrUrl
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error(`Azure Face API ${response.status}:`, errorText);
    throw new Error(`Azure Face API error ${response.status}: ${errorText}`);
  }

  return response.json();
}

// --------------- Routes ---------------

// Health check — also tells the frontend whether Azure is configured
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    azure: {
      faceApi: (process.env.AZURE_FACE_ENDPOINT && process.env.AZURE_FACE_KEY)
        ? 'configured' : 'not_configured',
      blobStorage: process.env.AZURE_STORAGE_CONNECTION_STRING
        ? 'configured' : 'not_configured'
    }
  });
});

// Main analysis endpoint
app.post('/api/analyze', upload.single('photo'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No image file provided.' });
  }

  // Check Azure configuration
  if (!process.env.AZURE_FACE_ENDPOINT || !process.env.AZURE_FACE_KEY) {
    return res.json({
      source: 'none',
      message: 'Azure Face API not configured — using client-side analysis only.',
      faces: []
    });
  }

  let blob = null;

  try {
    // 1. Upload image to Azure Blob Storage (if configured)
    blob = await uploadToBlob(req.file.buffer, req.file.mimetype);

    // 2. Call Azure Face API
    let faceData;
    if (blob) {
      // URL mode — image lives in Blob Storage
      faceData = await callAzureFaceAPI(blob.url, true);
    } else {
      // Binary mode — send image bytes directly
      faceData = await callAzureFaceAPI(req.file.buffer, false);
    }

    // 3. Delete blob immediately (privacy: no persistent storage)
    if (blob) await deleteBlob(blob.client);

    // 4. Return results
    res.json({
      source: 'azure',
      faceCount: faceData.length,
      faces: faceData
    });

  } catch (err) {
    // Clean up blob on error
    if (blob) await deleteBlob(blob.client);

    console.error('Analysis error:', err.message);
    res.status(500).json({
      error: 'Analysis failed',
      message: err.message
    });
  }
});

// --------------- Error Handling ---------------

app.use((err, req, res, next) => {
  console.error('Server error:', err.message);
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File too large — maximum 6 MB.' });
    }
    return res.status(400).json({ error: err.message });
  }
  res.status(500).json({ error: err.message || 'Internal server error' });
});

// --------------- Start ---------------

app.listen(PORT, () => {
  console.log(`\n🎭  Photo Booth App running at http://localhost:${PORT}`);
  console.log(`📋  Health check: http://localhost:${PORT}/api/health\n`);

  if (!process.env.AZURE_FACE_ENDPOINT || !process.env.AZURE_FACE_KEY) {
    console.log('⚠️   Azure Face API not configured.');
    console.log('    Set AZURE_FACE_ENDPOINT and AZURE_FACE_KEY in .env');
    console.log('    App will run in client-side only mode (face-api.js)\n');
  }
  if (!process.env.AZURE_STORAGE_CONNECTION_STRING) {
    console.log('ℹ️   Azure Blob Storage not configured.');
    console.log('    Images will be sent directly to Face API as binary.\n');
  }
});

// Export the Express API for Vercel
module.exports = app;
