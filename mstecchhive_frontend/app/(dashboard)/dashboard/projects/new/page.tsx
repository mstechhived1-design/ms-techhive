'use client';

import React, { useState } from 'react';
import { projectService, uploadService } from '@/lib/services';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Save, Upload, X, Plus } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';

export default function NewProjectPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    longDescription: '',
    image: '',
    category: 'Innovation' as const,
    technologies: [''],
    featured: false,
    status: 'active' as const,
    link: '',
    githubLink: '',
    order: 0,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingImage(true);
      const response = await uploadService.uploadImage(file);
      if (response && response.data && response.data.url) {
        setFormData({ ...formData, image: response.data.url });
        setErrors({ ...errors, image: '' });
      }
    } catch (error: any) {
      console.error('Error uploading image:', error);
      setErrors({ ...errors, image: 'Failed to upload image' });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    const newErrors: Record<string, string> = {};
    if (!formData.title.trim()) newErrors.title = 'Title is required';
    if (!formData.description.trim()) newErrors.description = 'Description is required';
    if (!formData.image) newErrors.image = 'Image is required';
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);

    try {
      const data = {
        ...formData,
        technologies: formData.technologies.filter((t) => t.trim() !== ''),
        order: Number(formData.order) || 0,
      };

      await projectService.createProject(data);
      router.push('/dashboard/projects');
    } catch (error: any) {
      console.error('Error creating project:', error);
      alert(error.response?.data?.error || 'Failed to create project');
    } finally {
      setLoading(false);
    }
  };

  const addTechnology = () => {
    setFormData({
      ...formData,
      technologies: [...formData.technologies, ''],
    });
  };

  const updateTechnology = (index: number, value: string) => {
    const newTechs = [...formData.technologies];
    newTechs[index] = value;
    setFormData({ ...formData, technologies: newTechs });
  };

  const removeTechnology = (index: number) => {
    setFormData({
      ...formData,
      technologies: formData.technologies.filter((_, i) => i !== index),
    });
  };

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/projects"
        className="inline-flex items-center gap-2 text-muted-foreground hover:text-yellow-500 mb-4 transition-colors text-sm font-semibold"
      >
        <ArrowLeft size={16} />
        Back to Projects
      </Link>

      <div>
        <h1 className="text-3xl font-bold text-yellow-500 mb-2">
          Create New Project
        </h1>
        <p className="text-muted-foreground text-sm">
          Add a new project or innovation to showcase
        </p>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Title */}
          <div>
            <label className="block text-sm font-bold text-foreground mb-3 uppercase tracking-wider">
              Project Title *
            </label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => {
                setFormData({ ...formData, title: e.target.value });
                if (errors.title) setErrors({ ...errors, title: '' });
              }}
              placeholder="e.g., AI-Powered Automation System"
              className={`w-full px-5 py-4 bg-background border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary transition-all ${
                errors.title ? 'border-red-500' : 'border-border focus:border-primary'
              }`}
            />
            {errors.title && <p className="text-sm text-red-500 mt-1">{errors.title}</p>}
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-bold text-foreground mb-3 uppercase tracking-wider">
              Short Description *
            </label>
            <textarea
              required
              rows={3}
              value={formData.description}
              onChange={(e) => {
                setFormData({ ...formData, description: e.target.value });
                if (errors.description) setErrors({ ...errors, description: '' });
              }}
              placeholder="Brief description of the project (max 500 characters)"
              maxLength={500}
              className={`w-full px-5 py-4 bg-background border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary transition-all resize-none ${
                errors.description ? 'border-red-500' : 'border-border focus:border-primary'
              }`}
            />
            <p className="text-xs text-muted-foreground mt-1">
              {formData.description.length}/500 characters
            </p>
            {errors.description && <p className="text-sm text-red-500 mt-1">{errors.description}</p>}
          </div>

          {/* Long Description */}
          <div>
            <label className="block text-sm font-bold text-foreground mb-3 uppercase tracking-wider">
              Detailed Description
            </label>
            <textarea
              rows={6}
              value={formData.longDescription}
              onChange={(e) => setFormData({ ...formData, longDescription: e.target.value })}
              placeholder="Detailed description of the project (max 2000 characters)"
              maxLength={2000}
              className="w-full px-5 py-4 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all resize-none"
            />
            <p className="text-xs text-muted-foreground mt-1">
              {formData.longDescription.length}/2000 characters
            </p>
          </div>

          {/* Image Upload */}
          <div>
            <label className="block text-sm font-bold text-foreground mb-3 uppercase tracking-wider">
              Project Image *
            </label>
            {formData.image ? (
              <div className="relative">
                <div className="relative aspect-video rounded-xl overflow-hidden border-2 border-border mb-4">
                  <Image
                    src={formData.image}
                    alt="Project preview"
                    fill
                    className="object-cover"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, image: '' })}
                  className="px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-lg font-medium transition-colors flex items-center gap-2"
                >
                  <X size={16} />
                  Remove Image
                </button>
              </div>
            ) : (
              <div className="border-2 border-dashed border-border rounded-xl p-12 text-center hover:border-primary/50 transition-colors">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                  id="image-upload"
                />
                <label htmlFor="image-upload" className="cursor-pointer">
                  <div className="flex flex-col items-center gap-4">
                    <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center">
                      {uploadingImage ? (
                        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <Upload size={32} className="text-primary" />
                      )}
                    </div>
                    <div>
                      <p className="text-foreground font-medium mb-2">
                        {uploadingImage ? 'Uploading...' : 'Click to upload project image'}
                      </p>
                      <p className="text-sm text-muted-foreground">PNG, JPG, WEBP up to 10MB</p>
                    </div>
                  </div>
                </label>
              </div>
            )}
            {errors.image && <p className="text-sm text-red-500 mt-1">{errors.image}</p>}
          </div>

          {/* Category and Status */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-bold text-foreground mb-3 uppercase tracking-wider">
                Category *
              </label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                className="w-full px-5 py-4 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
              >
                <option value="Innovation">Innovation</option>
                <option value="Software">Software</option>
                <option value="Automation">Automation</option>
                <option value="AI/ML">AI/ML</option>
                <option value="Web Development">Web Development</option>
                <option value="Mobile App">Mobile App</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold text-foreground mb-3 uppercase tracking-wider">
                Status *
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                className="w-full px-5 py-4 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
              >
                <option value="active">Active</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>

          {/* Technologies */}
          <div>
            <label className="block text-sm font-bold text-foreground mb-3 uppercase tracking-wider">
              Technologies Used
            </label>
            <div className="space-y-3">
              {formData.technologies.map((tech, index) => (
                <div key={index} className="flex items-center gap-3">
                  <input
                    type="text"
                    value={tech}
                    onChange={(e) => updateTechnology(index, e.target.value)}
                    placeholder="e.g., React, Node.js, MongoDB"
                    className="flex-1 px-5 py-4 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
                  />
                  {formData.technologies.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeTechnology(index)}
                      className="p-4 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-xl transition-colors"
                    >
                      <X size={20} />
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={addTechnology}
                className="w-full px-5 py-4 bg-muted hover:bg-muted/80 text-foreground rounded-xl font-medium transition-colors flex items-center justify-center gap-2"
              >
                <Plus size={20} />
                Add Technology
              </button>
            </div>
          </div>

          {/* Links */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-bold text-foreground mb-3 uppercase tracking-wider">
                Project Link
              </label>
              <input
                type="url"
                value={formData.link}
                onChange={(e) => setFormData({ ...formData, link: e.target.value })}
                placeholder="https://project-demo.com"
                className="w-full px-5 py-4 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-foreground mb-3 uppercase tracking-wider">
                GitHub Link
              </label>
              <input
                type="url"
                value={formData.githubLink}
                onChange={(e) => setFormData({ ...formData, githubLink: e.target.value })}
                placeholder="https://github.com/username/repo"
                className="w-full px-5 py-4 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
              />
            </div>
          </div>

          {/* Featured and Order */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="featured"
                checked={formData.featured}
                onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
                className="w-5 h-5 rounded border-2 border-border text-primary focus:ring-2 focus:ring-primary"
              />
              <label htmlFor="featured" className="text-sm font-medium text-foreground">
                Mark as Featured Project
              </label>
            </div>

            <div>
              <label className="block text-sm font-bold text-foreground mb-3 uppercase tracking-wider">
                Display Order
              </label>
              <input
                type="number"
                value={formData.order}
                onChange={(e) => setFormData({ ...formData, order: Number(e.target.value) || 0 })}
                placeholder="0"
                className="w-full px-5 py-4 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
              />
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex items-center gap-4 pt-6 border-t border-border">
            <Link
              href="/dashboard/projects"
              className="px-6 py-3 bg-muted hover:bg-muted/80 text-foreground rounded-xl font-bold transition-colors"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-6 py-3 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl font-bold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Save size={20} />
                  Create Project
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}


// cache bust
