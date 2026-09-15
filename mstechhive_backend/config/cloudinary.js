import { v2 as cloudinary } from 'cloudinary';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import multer from 'multer';

// Clean env values from accidental quotes or trailing whitespace
const cleanEnv = (val) => val ? String(val).trim().replace(/^["']|["']$/g, '') : undefined;

const cloudinaryUrl = cleanEnv(process.env.CLOUDINARY_URL);
const cloudName = cleanEnv(process.env.CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_NAME);
const apiKey = cleanEnv(process.env.CLOUDINARY_API_KEY);
const apiSecret = cleanEnv(process.env.CLOUDINARY_API_SECRET);

// Configure Cloudinary (prioritize CLOUDINARY_URL if provided, else use discrete credentials)
if (cloudinaryUrl) {
  cloudinary.config({
    cloudinary_url: cloudinaryUrl,
    secure: true
  });
} else {
  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true
  });
}

// Verify Cloudinary is configured
const config = cloudinary.config();
console.log('Cloudinary configuration:', {
  cloud_name: config.cloud_name || 'not set',
  api_key: config.api_key ? 'set' : 'not set',
  api_secret: config.api_secret ? 'set' : 'not set',
  hasUrl: !!process.env.CLOUDINARY_URL,
  configured: !!(config.cloud_name || config.api_key || process.env.CLOUDINARY_URL),
});

// Configure storage for images (projects use different folder)
const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: async (req, file) => {
    // Determine folder based on route or file field name
    const folder = req.path?.includes('project') || file.fieldname === 'image' 
      ? 'mstechhive/projects' 
      : 'mstechhive/employees';
    
    return {
      folder: folder,
      resource_type: 'auto',
      allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif'],
    };
  },
});

// Use memory storage for documents (we'll upload to Cloudinary manually)
const memoryStorage = multer.memoryStorage();

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB for images
  },
  fileFilter: (req, file, cb) => {
    console.log('Image file filter - mimetype:', file.mimetype);
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'), false);
    }
  },
});

const uploadDocument = multer({
  storage: memoryStorage, // Use memory storage instead of CloudinaryStorage
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB for documents
  },
  fileFilter: (req, file, cb) => {
    console.log('Document file filter - mimetype:', file.mimetype, 'originalname:', file.originalname);
    const ext = file.originalname.split('.').pop()?.toLowerCase() || '';
    if (file.mimetype.startsWith('image/') || file.mimetype === 'application/pdf' || ext === 'pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only image and PDF files are allowed.'), false);
    }
  },
});

export { cloudinary, upload, uploadDocument };
