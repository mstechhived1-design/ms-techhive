import mongoose from 'mongoose';

const templateSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    code: { type: String, required: true, unique: true },
    primaryColor: { type: String, default: '#1e3a8a' },
    secondaryColor: { type: String, default: '#f0fdf4' },
    fontFamily: { type: String, default: 'Inter' },
    headerLayout: { type: String, default: 'centered' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const Template = mongoose.model('Template', templateSchema);
export default Template;
