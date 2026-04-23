require("dotenv").config({ path: ".env.local" });
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const pdfParse = require("pdf-parse");
const { createWorker } = require("tesseract.js");
const connectDB = require("./config/db");

const app = express();
const upload = multer({
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB
  },
});

// Connect to MongoDB
connectDB();

app.use(cors());
app.use(express.json());

async function runTesseract(buffer) {
  const worker = await createWorker({
    logger: (message) => {
      if (process.env.NODE_ENV !== 'production') {
        console.log('[Express OCR]', message?.status, message?.progress);
      }
    },
  });

  await worker.load();
  await worker.loadLanguage(process.env.TESSERACT_LANGUAGE || 'eng');
  await worker.initialize(process.env.TESSERACT_LANGUAGE || 'eng');
  await worker.setParameters({
    tessedit_pageseg_mode: '3',
    tessedit_ocr_engine_mode: '1',
  });

  try {
    // Create a timeout promise (30 seconds)
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('OCR processing timeout')), 30000);
    });

    const ocrPromise = worker.recognize(buffer);
    const { data } = await Promise.race([ocrPromise, timeoutPromise]);
    return data.text || '';
  } finally {
    await worker.terminate();
  }
}

async function extractText(buffer, fileName, contentType) {
  const extension = fileName.split('.').pop()?.toLowerCase() || '';
  const isPdf = contentType === 'application/pdf' || extension === 'pdf';
  const isImage = ['jpg', 'jpeg', 'png', 'bmp', 'tif', 'tiff', 'webp'].includes(extension) || String(contentType || '').startsWith('image/');
  let text = '';

  if (isPdf) {
    try {
      const data = await pdfParse(buffer);
      text = String(data.text || '').trim();
    } catch (error) {
      console.error('Express PDF parse failed:', error);
    }
  }

  if (!text || text.length < 50 || isImage) {
    try {
      text = (await runTesseract(buffer)).trim();
    } catch (error) {
      console.error('Express OCR failed:', error);
      if (!text) {
        throw error;
      }
    }
  }

  return text;
}

// Test route
app.get("/", (req, res) => {
  res.send("API Running...");
});

app.post('/upload-document', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'File upload is required.' });
    }

    const fileName = req.file.originalname || 'document';
    const contentType = req.file.mimetype;
    const language = req.body.language || 'Unknown';
    const buffer = req.file.buffer;

    const extractedText = await extractText(buffer, fileName, contentType);
    if (!extractedText) {
      return res.status(422).json({ error: 'Unable to extract text from the uploaded file.' });
    }

    return res.json({
      documentId: String(Date.now()),
      fileName,
      fileType: fileName.split('.').pop()?.toLowerCase() || 'txt',
      extractedText,
      status: 'processed',
    });
  } catch (error) {
    console.error('Express upload-document failed:', error);
    return res.status(500).json({ error: 'Upload document failed.', details: String(error) });
  }
});

// Multer error handler for upload limits
app.use((err, req, res, next) => {
  if (err && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      error: 'File too large. Maximum allowed size is 50MB.',
    });
  }
  next(err);
});

// Start server
const PORT = 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});