import { Readable } from 'stream';
import axios from 'axios';
import asyncHandler from '../middleware/asyncHandler.js';
import { cloudinary } from '../config/cloudinary.js';

// @desc    Upload image to Cloudinary
// @route   POST /api/upload
// @access  Private (Admin)
export const uploadImage = asyncHandler(async (req, res, next) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      error: 'Please upload an image file',
    });
  }

  res.status(200).json({
    success: true,
    data: {
      url: req.file.path,
      publicId: req.file.filename,
    },
  });
});

// @desc    Upload document (PDF, DOC, etc.) to Cloudinary
// @route   POST /api/upload/document
// @access  Public (for job applications)
export const uploadDocument = asyncHandler(async (req, res, next) => {
  console.log('uploadDocument controller called');
  console.log('req.file:', req.file ? 'exists' : 'missing');
  
  if (!req.file) {
    console.log('No file in request');
    return res.status(400).json({
      success: false,
      error: 'Please upload a document file',
    });
  }

  console.log('File details:', {
    fieldname: req.file.fieldname,
    originalname: req.file.originalname,
    mimetype: req.file.mimetype,
    size: req.file.size,
    buffer: req.file.buffer ? `Buffer exists (${req.file.buffer.length} bytes)` : 'No buffer'
  });

  // Check Cloudinary config
  const cloudinaryConfig = cloudinary.config();
  const hasCloudinaryConfig = !!(cloudinaryConfig.cloud_name || process.env.CLOUDINARY_URL);
  
  console.log('Cloudinary config check:', {
    cloud_name: cloudinaryConfig.cloud_name || 'not set',
    hasUrl: !!process.env.CLOUDINARY_URL,
    hasConfig: hasCloudinaryConfig
  });

  if (!req.file.buffer) {
    return res.status(400).json({
      success: false,
      error: 'File buffer is missing',
    });
  }

  if (!hasCloudinaryConfig) {
    console.error('Cloudinary credentials not configured');
    return res.status(500).json({
      success: false,
      error: 'Cloudinary is not configured. Please check environment variables.',
    });
  }

  try {
    console.log('Uploading to Cloudinary...');
    console.log('File size:', req.file.size, 'bytes');
    console.log('MIME type:', req.file.mimetype);
    
    const originalName = req.file.originalname;
    const dotIndex = originalName.lastIndexOf('.');
    const ext = dotIndex !== -1 ? originalName.slice(dotIndex).toLowerCase() : '';
    const nameWithoutExt = dotIndex !== -1 ? originalName.slice(0, dotIndex) : originalName;
    const cleanName = nameWithoutExt.replace(/[^a-zA-Z0-9]/g, '_');

    // PDFs and images are uploaded as 'image' so they aren't blocked by Cloudinary's raw-delivery restriction.
    const isImageOrPdf = req.file.mimetype.startsWith('image/') || req.file.mimetype === 'application/pdf' || ext === '.pdf';
    const resourceType = isImageOrPdf ? 'image' : 'raw';

    // For raw files, we MUST append the extension to the public_id so Cloudinary serves it with the extension.
    const publicId = resourceType === 'raw'
      ? `doc_${Date.now()}_${cleanName}${ext}`
      : `doc_${Date.now()}_${cleanName}`;

    // Upload using stream to preserve raw bytes perfectly
    const uploadFromBuffer = () => {
      return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            resource_type: resourceType,
            folder: 'mstechhive/documents',
            public_id: publicId,
            overwrite: false,
          },
          (error, result) => {
            if (error) {
              reject(error);
            } else {
              resolve(result);
            }
          }
        );
        Readable.from(req.file.buffer).pipe(stream);
      });
    };

    const uploadResult = await uploadFromBuffer();

    console.log('Cloudinary upload success:', {
      secure_url: uploadResult.secure_url,
      public_id: uploadResult.public_id,
      resource_type: uploadResult.resource_type,
    });

    // Store the clean secure_url and publicId in DB.
    // The backend proxy (/api/upload/view-file) will handle authenticated streaming for PDFs.
    res.status(200).json({
      success: true,
      data: {
        url: uploadResult.secure_url,
        publicId: uploadResult.public_id,
      },
    });
  } catch (error) {
    console.error('Error uploading to Cloudinary:', error);
    console.error('Error details:', {
      message: error.message,
      http_code: error.http_code,
      name: error.name,
    });
    
    // Provide more specific error message
    let errorMessage = 'Failed to upload document to Cloudinary';
    if (error.http_code === 401) {
      errorMessage = 'Cloudinary authentication failed. Please check your API credentials.';
    } else if (error.http_code === 400) {
      errorMessage = `Cloudinary upload failed: ${error.message || 'Invalid request'}`;
    } else if (error.message) {
      errorMessage = `Cloudinary error: ${error.message}`;
    }
    
    res.status(500).json({
      success: false,
      error: errorMessage,
    });
  }
});

// @desc    View and stream document/image securely via proxy
// @route   GET /api/upload/view-file
// @access  Public
export const viewFile = asyncHandler(async (req, res, next) => {
  const { publicId, resourceType = 'image', ext } = req.query;

  if (!publicId) {
    return res.status(400).json({
      success: false,
      error: 'publicId parameter is required',
    });
  }

  const format = ext ? ext.replace('.', '') : '';
  const contentType = format === 'pdf' ? 'application/pdf' : 'application/octet-stream';

  try {
    // Use Cloudinary's admin API private_download_url which authenticates server-side
    // and returns a signed URL that can be fetched directly
    const downloadUrl = cloudinary.utils.private_download_url(publicId, format, {
      resource_type: resourceType,
      type: 'upload',
      expires_at: Math.floor(Date.now() / 1000) + 300, // expires in 5 min
    });

    console.log(`[viewFile] Proxying publicId="${publicId}" format="${format}" via: ${downloadUrl}`);

    const response = await axios({
      method: 'get',
      url: downloadUrl,
      responseType: 'stream',
      timeout: 15000,
    });

    const serverContentType = response.headers['content-type'] || contentType;
    res.setHeader('Content-Type', serverContentType);
    res.setHeader('Content-Disposition', `inline; filename="${publicId.split('/').pop()}${format ? '.' + format : ''}"`);
    res.setHeader('Cache-Control', 'no-cache');

    response.data.pipe(res);
  } catch (error) {
    console.error('[viewFile] private_download_url failed:', error.message);

    // Fallback: build a fresh signed delivery URL and fetch that
    try {
      // Construct the delivery URL manually as a signed URL
      const deliveryUrl = `https://res.cloudinary.com/${cloudinary.config().cloud_name}/image/upload/${encodeURIComponent(publicId)}${format ? '.' + format : ''}`;

      // Sign it properly
      const timestamp = Math.round(Date.now() / 1000);
      const signedDeliveryUrl = cloudinary.url(publicId, {
        resource_type: resourceType,
        secure: true,
        sign_url: true,
        type: 'upload',
        format: format || undefined,
        version: undefined,
      });

      console.log(`[viewFile] Fallback signed delivery URL: ${signedDeliveryUrl}`);

      const response = await axios({
        method: 'get',
        url: signedDeliveryUrl,
        responseType: 'stream',
        timeout: 15000,
      });

      const serverContentType = response.headers['content-type'] || contentType;
      res.setHeader('Content-Type', serverContentType);
      res.setHeader('Content-Disposition', 'inline');
      res.setHeader('Cache-Control', 'no-cache');
      response.data.pipe(res);
    } catch (fallbackError) {
      console.error('[viewFile] Fallback also failed:', fallbackError.message);
      return res.status(500).json({
        success: false,
        error: 'Could not retrieve file. Please try again.',
      });
    }
  }
});


