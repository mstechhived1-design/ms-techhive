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
    // Convert buffer to base64 data URI for Cloudinary
    const base64Data = req.file.buffer.toString('base64');
    const dataUri = `data:${req.file.mimetype};base64,${base64Data}`;
    
    console.log('Uploading to Cloudinary...');
    console.log('File size:', req.file.size, 'bytes');
    console.log('MIME type:', req.file.mimetype);
    
    // Upload to Cloudinary using data URI
    const uploadResult = await cloudinary.uploader.upload(dataUri, {
      resource_type: 'auto',
      folder: 'mstechhive/documents',
      public_id: `doc_${Date.now()}_${req.file.originalname.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9]/g, '_')}`,
      overwrite: false,
    });

    console.log('Cloudinary upload success:', {
      secure_url: uploadResult.secure_url,
      url: uploadResult.url,
      public_id: uploadResult.public_id,
      resource_type: uploadResult.resource_type,
    });

    res.status(200).json({
      success: true,
      data: {
        url: uploadResult.secure_url || uploadResult.url,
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
