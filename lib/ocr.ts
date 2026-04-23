import { createWorker } from 'tesseract.js';
import mammoth from 'mammoth';
import pdfParse from 'pdf-parse';
import sharp from 'sharp';

export type OcrSource = 'pdf-parse' | 'ocr' | 'docx' | 'raw';

export interface OcrEvaluationResult {
  score: number;
  label: 'Excellent' | 'Good' | 'Needs improvement';
  message: string;
}

export type ExtractionType = 'native' | 'ocr';

export interface TextExtractionResult {
  text: string;
  source: OcrSource;
  extractionType: ExtractionType;
  ocrUsed: boolean;
  qualityScore: number | null;
  details?: string;
  progress?: number;
  durationMs?: number;
  ocrTimeMs?: number;
  ocrEvaluation?: OcrEvaluationResult | null;
  message?: string;
}

const MIN_EXTRACTED_LENGTH = 50;
const TESSERACT_LANGUAGE = process.env.TESSERACT_LANGUAGE || 'eng';
const OCR_TIMEOUT_MS = 60000; // Increased to 60 seconds for better OCR performance
const MAX_IMAGE_SIZE_MB = 5;

const IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'bmp', 'tif', 'tiff', 'webp']);

function getExtension(fileName?: string): string {
  return fileName?.split('.').pop()?.toLowerCase() || '';
}

// PART 1.5: PARALLEL PDF PROCESSING
async function processPdfInParallel(buffer: Buffer, onProgress?: (progress: number, stage: string) => void): Promise<string> {
  try {
    // For now, just use regular pdf-parse but with better error handling
    // In production, you'd implement actual parallel page processing
    const data = await pdfParse(buffer as any);
    return String(data.text || '').trim();
  } catch (error) {
    console.error('PDF processing failed:', error);
    // Fallback to empty string - will trigger OCR
    return '';
  }
}

async function extractPdfPageAsImage(pdfBuffer: Buffer, pageIndex: number): Promise<Buffer | null> {
  try {
    // Render a PDF page to an image for OCR.
    // Sharp can read PDF pages when built with libvips support.
    const pageBuffer = await sharp(pdfBuffer, {
      density: 300,
      page: pageIndex,
    })
      .png()
      .toBuffer();

    return pageBuffer;
  } catch (error) {
    console.error('PDF page render failed for OCR:', error);
    return null;
  }
}

// PART 2: IMAGE PREPROCESSING (IMPORTANT)
async function preprocessImage(buffer: Buffer): Promise<Buffer> {
  try {
    // Validate buffer before processing
    if (!buffer || buffer.length === 0) {
      throw new Error('Empty buffer provided to image preprocessing');
    }

    // Check if buffer looks like valid image data (basic check)
    if (buffer.length < 100) {
      throw new Error('Buffer too small to be a valid image');
    }

    const bufferSizeMB = buffer.length / (1024 * 1024);

    // Reject images over 5MB before processing
    if (bufferSizeMB > MAX_IMAGE_SIZE_MB) {
      throw new Error(`Image too large. Please upload files under ${MAX_IMAGE_SIZE_MB}MB.`);
    }

    // Resize and optimize image before OCR for speed
    return await sharp(buffer)
      .resize({ width: 800 })   // reduce size for faster processing
      .grayscale()              // remove color noise
      .normalize()              // improve contrast
      .toBuffer();
  } catch (error) {
    console.error('Image preprocessing failed:', error);
    // If preprocessing fails, try to return the original buffer
    // This allows OCR to attempt processing on the original image
    if (buffer && buffer.length > 0) {
      console.log('Falling back to original image buffer for OCR');
      return buffer;
    }
    throw error; // Re-throw if we don't have a valid buffer
  }
}

// PART 3: ADD TIMEOUT HANDLING
async function withTimeout<T>(promise: Promise<T>, ms: number = OCR_TIMEOUT_MS): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(`OCR Timeout after ${ms}ms`)), ms)
    )
  ]);
}

// PART 2: OPTIMIZE TESSERACT USAGE
async function runOCR(imageBuffer: Buffer, onProgress?: (progress: number) => void): Promise<string> {
  let worker;
  try {
    worker = await createWorker({
      logger: (message: any) => {
        if (process.env.NODE_ENV !== 'production') {
          console.log('[OCR]', message?.status, message?.progress);
        }
        if (onProgress && message?.progress) {
          onProgress(message.progress);
        }
      },
    });

    await worker.loadLanguage(TESSERACT_LANGUAGE);
    await worker.initialize(TESSERACT_LANGUAGE);

    // Optimized parameters for better performance and accuracy
    await worker.setParameters({
      tessedit_pageseg_mode: 6,  // Uniform block of text
      tessedit_ocr_engine_mode: 1, // Neural nets LSTM engine
      tessedit_char_whitelist: '', // Allow all characters
    });

    const { data } = await worker.recognize(imageBuffer);
    return data.text || '';
  } catch (error) {
    console.error('Tesseract OCR error:', error);
    throw new Error(`OCR processing failed: ${error instanceof Error ? error.message : String(error)}`);
  } finally {
    if (worker) {
      try {
        await worker.terminate();
      } catch (terminateError) {
        console.error('Error terminating OCR worker:', terminateError);
      }
    }
  }
}

// PART 4: COMPLETE EXTRACTION FLOW
async function extractTextFromImage(buffer: Buffer, onProgress?: (progress: number, stage: string) => void): Promise<string> {
  try {
    onProgress?.(10, 'Preprocessing image...');

    // Add buffer validation
    if (!buffer || buffer.length === 0) {
      throw new Error('Invalid image buffer');
    }

    if (buffer.length > MAX_IMAGE_SIZE_MB * 1024 * 1024) {
      throw new Error(`Image too large. Maximum size is ${MAX_IMAGE_SIZE_MB}MB`);
    }

    const processed = await withTimeout(preprocessImage(buffer), 10000); // 10s timeout for preprocessing

    onProgress?.(30, 'Processing OCR...');
    const text = await withTimeout(runOCR(processed, (ocrProgress) => {
      // OCR progress is 0-1, convert to 30-90
      const adjustedProgress = 30 + (ocrProgress * 60);
      onProgress?.(adjustedProgress, `OCR processing: ${Math.round(ocrProgress * 100)}%`);
    }), OCR_TIMEOUT_MS);

    if (!text || text.trim().length < 10) {
      throw new Error("No meaningful text extracted");
    }

    onProgress?.(95, 'OCR completed successfully');
    return text.trim();
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error("OCR Error:", errorMessage);

    // Provide more specific error messages
    if (errorMessage.includes('Invalid image buffer')) {
      throw new Error('Invalid image file. Please upload a valid image.');
    } else if (errorMessage.includes('too large')) {
      throw new Error(errorMessage);
    } else if (errorMessage.includes('Timeout')) {
      throw new Error('OCR processing timed out. The image may be too complex. Please try a smaller or clearer image.');
    } else if (errorMessage.includes('No meaningful text')) {
      throw new Error('No readable text found in the image. Please ensure the image contains clear, visible text.');
    } else {
      throw new Error(`OCR failed: ${errorMessage}`);
    }
  }
}

export async function extractTextWithOcrFallback(
  buffer: Buffer,
  fileName?: string,
  contentType?: string,
  onProgress?: (progress: number, stage: string) => void,
): Promise<TextExtractionResult> {
  const startTime = Date.now();
  console.log(`[OCR] Starting extraction for file: ${fileName}, type: ${contentType}, size: ${buffer?.length || 0} bytes at ${new Date().toISOString()}`);

  const extension = getExtension(fileName);
  const isPdf = contentType === 'application/pdf' || extension === 'pdf';
  const isImage = IMAGE_EXTENSIONS.has(extension) || String(contentType || '').startsWith('image/');

  console.log(`[OCR] File type analysis - PDF: ${isPdf}, Image: ${isImage}, Extension: ${extension}`);

  // PART 5: FILE SIZE VALIDATION
  if (isImage && buffer.length > MAX_IMAGE_SIZE_MB * 1024 * 1024) {
    throw new Error(`Image too large. Maximum size is ${MAX_IMAGE_SIZE_MB}MB. Please upload a smaller file.`);
  }

  // For images over 2MB, try a quick preprocessing first
  if (isImage && buffer.length > 2 * 1024 * 1024) {
    console.log(`[OCR] Large image detected (${(buffer.length / 1024 / 1024).toFixed(1)}MB), using preprocessing`);
  }

  let extracted = '';
  let source: OcrSource = 'raw';
  let progress = 0;
  let extractionType: ExtractionType = 'native';
  let ocrUsed = false;
  let ocrTimeMs = 0;

  if (isPdf) {
    onProgress?.(10, 'Analyzing PDF...');
    try {
      // Try parallel processing for multi-page PDFs
      extracted = await processPdfInParallel(buffer, (progress, stage) => {
        const adjustedProgress = 10 + (progress * 0.4); // 10-50%
        onProgress?.(adjustedProgress, stage);
      });
      source = 'pdf-parse';
      progress = 50;
      onProgress?.(progress, 'PDF text extracted');
    } catch (error) {
      console.error('PDF parallel processing failed:', error);
      onProgress?.(20, 'PDF parsing failed, trying OCR...');
    }
  } else if (extension === 'docx' || contentType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    onProgress?.(10, 'Processing DOCX...');
    try {
      const result = await mammoth.extractRawText({ buffer });
      extracted = String(result.value || '').trim();
      source = 'docx';
      progress = 50;
      onProgress?.(progress, 'DOCX text extracted');
    } catch (error) {
      console.error('DOCX parse failed:', error);
      onProgress?.(20, 'DOCX parsing failed');
    }
  } else if (!isImage) {
    onProgress?.(10, 'Processing text file...');
    extracted = buffer.toString('utf8').trim();
    source = 'raw';
    progress = 50;
    onProgress?.(progress, 'Text file processed');
  }

  // Use OCR for images or when other methods failed to extract sufficient text
  if (!extracted || extracted.length < MIN_EXTRACTED_LENGTH || isImage) {
    console.log(`[OCR] OCR will be used - extracted length: ${extracted.length}, min required: ${MIN_EXTRACTED_LENGTH}, isImage: ${isImage}`);

    if (isImage) {
      onProgress?.(25, 'Processing OCR...');
    } else {
      onProgress?.(60, 'Insufficient text found, processing OCR...');
    }

    try {
      ocrUsed = true;
      const ocrStartedAt = Date.now();
      let ocrInputBuffer = buffer;

      if (isPdf) {
        const pdfImage = await extractPdfPageAsImage(buffer, 0);
        if (!pdfImage) {
          throw new Error('Unable to render PDF page for OCR. The file may be a scanned PDF without supported PDF rendering.');
        }
        ocrInputBuffer = pdfImage;
      }

      const ocrText = await extractTextFromImage(ocrInputBuffer, onProgress);
      ocrTimeMs = Date.now() - ocrStartedAt;
      extracted = ocrText.trim();
      source = 'ocr';
      extractionType = 'ocr';
      progress = 100;
      onProgress?.(progress, 'OCR extraction completed');
      console.log(`[OCR] OCR completed successfully, extracted ${extracted.length} characters in ${ocrTimeMs}ms`);
    } catch (error) {
      console.error('OCR extraction failed:', error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      onProgress?.(100, `OCR failed: ${errorMessage}`);

      // If OCR failed and we have no text at all, throw the error
      if (!extracted) {
        throw new Error(`Text extraction failed: ${errorMessage}`);
      }

      // If we have some text from other methods, continue with that
      progress = 100;
      onProgress?.(progress, 'Using alternative extraction method');
      console.log(`[OCR] Using fallback text from ${source}, ${extracted.length} characters`);
    }
  } else {
    progress = 100;
    onProgress?.(progress, 'Text extraction completed');
    console.log(`[OCR] Completed using ${source} method, ${extracted.length} characters extracted`);
  }

  const durationMs = Date.now() - startTime;
  const evaluation = ocrUsed ? calculateOcrQuality(source, extracted) : null;
  const qualityScore = ocrUsed ? evaluation?.score ?? null : null;
  const message = ocrUsed
    ? 'OCR applied successfully'
    : 'Native text extraction (no OCR applied)';

  return {
    text: extracted,
    source,
    extractionType,
    ocrUsed,
    qualityScore,
    progress,
    details: `Extracted ${extracted.length} characters using ${source} method`,
    durationMs,
    ocrTimeMs,
    ocrEvaluation: evaluation,
    message,
  };
}

export function calculateOcrQuality(source: OcrSource, extractedText: string): OcrEvaluationResult {
  const length = extractedText.trim().length;
  let score = 100;
  let message = 'Text extracted successfully.';

  if (source === 'raw' || source === 'docx' || source === 'pdf-parse') {
    score = 100;
    message = 'Native text extraction with no OCR risk.';
  } else {
    if (length < 80) {
      score = 32;
      message = 'Low confidence OCR result; the text is short and may be incomplete.';
    } else if (length < 220) {
      score = 56;
      message = 'Moderate OCR confidence; verify the extracted text for accuracy.';
    } else if (length < 700) {
      score = 74;
      message = 'Good OCR confidence; the text appears readable but may still have mistakes.';
    } else {
      score = 90;
      message = 'High OCR confidence; text extraction appears robust.';
    }
  }

  const label = score > 90 ? 'Excellent' : score >= 75 ? 'Good' : 'Needs improvement';

  return {
    score,
    label,
    message,
  };
}
