import mongoose from 'mongoose';

const ProjectSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please add a project title'],
    trim: true,
    maxlength: [100, 'Title cannot be more than 100 characters'],
  },
  description: {
    type: String,
    required: [true, 'Please add a project description'],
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
    required: [true, 'Please add a project image'],
  },
  category: {
    type: String,
    required: [true, 'Please add a category'],
    enum: ['Innovation', 'Software', 'Automation', 'AI/ML', 'Web Development', 'Mobile App', 'Other'],
    default: 'Innovation',
  },
  technologies: [{
    type: String,
    trim: true,
  }],
  featured: {
    type: Boolean,
    default: false,
  },
  status: {
    type: String,
    enum: ['active', 'archived', 'draft'],
    default: 'active',
  },
  link: {
    type: String,
    trim: true,
  },
  githubLink: {
    type: String,
    trim: true,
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
ProjectSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

export default mongoose.model('Project', ProjectSchema);

