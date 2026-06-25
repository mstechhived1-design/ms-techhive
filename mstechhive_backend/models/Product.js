import mongoose from 'mongoose';

const ProductSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please add a product name'],
    trim: true,
    maxlength: [100, 'Name cannot be more than 100 characters'],
  },
  description: {
    type: String,
    required: [true, 'Please add a product description'],
    trim: true,
    maxlength: [500, 'Description cannot be more than 500 characters'],
  },
  longDescription: {
    type: String,
    trim: true,
    maxlength: [2000, 'Long description cannot be more than 2000 characters'],
  },
  image: {
    type: String,
    required: [true, 'Please add a product image'],
  },
  galleryImages: [{
    type: String,
    trim: true,
  }],
  price: {
    type: Number,
    min: [0, 'Price cannot be negative'],
  },
  currency: {
    type: String,
    default: 'USD',
    enum: ['USD', 'EUR', 'GBP', 'INR', 'AED'],
  },
  category: {
    type: String,
    required: [true, 'Please add a category'],
    enum: ['Featured Products', 'Health Softwares', 'Billing Software', 'Coming Soon'],
    default: 'Featured Products',
  },
  features: [{
    type: String,
    trim: true,
  }],
  tags: [{
    type: String,
    trim: true,
  }],
  purchaseLink: {
    type: String,
    trim: true,
  },
  demoLink: {
    type: String,
    trim: true,
  },
  documentationLink: {
    type: String,
    trim: true,
  },
  featured: {
    type: Boolean,
    default: false,
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'coming-soon'],
    default: 'active',
  },
  order: {
    type: Number,
    default: 0,
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// Update the updatedAt field before saving
ProductSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

export default mongoose.model('Product', ProductSchema);

