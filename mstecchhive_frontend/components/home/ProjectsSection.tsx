'use client';

import React, { useEffect, useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { projectService, type Project } from '@/lib/services';
import { Sparkles, ExternalLink, Github, ArrowRight, Code, Zap } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';

export function ProjectsSection() {
  const { t } = useLanguage();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [featuredProjects, setFeaturedProjects] = useState<Project[]>([]);

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        setLoading(true);
        const response = await projectService.getProjects({ featured: true, status: 'active' });
        if (response && response.data) {
          const allProjects = Array.isArray(response.data) ? response.data : [];
          setProjects(allProjects);
          // Get featured projects (up to 6)
          setFeaturedProjects(allProjects.slice(0, 6));
        } else {
          // No projects found - set empty arrays
          setProjects([]);
          setFeaturedProjects([]);
        }
      } catch (error: any) {
        // Only log non-404 errors (404 means no projects, which is fine)
        if (error?.statusCode !== 404) {
          console.error('Error fetching projects:', error);
        }
        // Set empty arrays on any error
        setProjects([]);
        setFeaturedProjects([]);
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, []);

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      'Innovation': 'from-purple-500/20 to-pink-500/20 border-purple-500/30',
      'Software': 'from-blue-500/20 to-cyan-500/20 border-blue-500/30',
      'Automation': 'from-green-500/20 to-emerald-500/20 border-green-500/30',
      'AI/ML': 'from-orange-500/20 to-red-500/20 border-orange-500/30',
      'Web Development': 'from-indigo-500/20 to-purple-500/20 border-indigo-500/30',
      'Mobile App': 'from-teal-500/20 to-blue-500/20 border-teal-500/30',
      'Other': 'from-gray-500/20 to-slate-500/20 border-gray-500/30',
    };
    return colors[category] || colors['Other'];
  };

  if (loading) {
    return (
    <section className="w-full py-8 sm:py-24 md:py-32 px-2 sm:px-6 md:px-12 bg-background relative overflow-hidden">
        <div className="max-w-7xl mx-auto text-center">
          <div className="text-muted-foreground">Loading projects...</div>
        </div>
      </section>
    );
  }

  if (featuredProjects.length === 0) {
    return null;
  }

  return (
    <section className="w-full py-8 sm:py-24 md:py-32 px-2 sm:px-6 md:px-12 bg-background relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute top-1/4 left-0 w-96 h-96 bg-primary/5 blur-[120px] rounded-full -z-10 pointer-events-none" />
      <div className="absolute bottom-1/4 right-0 w-96 h-96 bg-blue-500/5 blur-[120px] rounded-full -z-10 pointer-events-none" />

      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="text-center mb-8 sm:mb-16"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 backdrop-blur-md mb-6">
            <Sparkles className="w-4 h-4 text-primary" />
            <span className="text-xs font-bold text-primary uppercase tracking-widest">
              Our Innovations
            </span>
          </div>
          <h2 className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-black tracking-tighter text-foreground mb-6">
            Projects & Innovations
      </h2>
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Showcasing our cutting-edge solutions and innovative projects that transform businesses
          </p>
        </motion.div>

        {/* Projects Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
          {featuredProjects.map((project, index) => (
            <motion.div
              key={project._id}
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              className="group relative bg-card border border-border rounded-2xl overflow-hidden hover:border-primary/40 transition-all duration-300 hover:shadow-2xl hover:shadow-primary/10"
            >
              {/* Image Container */}
              <div className="relative aspect-video overflow-hidden bg-zinc-900">
                <Image
                  src={project.image}
                  alt={project.title}
                  fill
                  className="object-cover transition-transform duration-700 group-hover:scale-110"
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                />
                <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-transparent opacity-60 group-hover:opacity-80 transition-opacity duration-300" />
                
                {/* Category Badge */}
                <div className={`absolute top-4 left-4 px-3 py-1.5 rounded-full text-xs font-bold backdrop-blur-md border ${getCategoryColor(project.category)}`}>
                  {project.category}
                </div>

                {/* Featured Badge */}
                {project.featured && (
                  <div className="absolute top-4 right-4 px-3 py-1.5 rounded-full bg-primary/20 border border-primary/40 backdrop-blur-md">
                    <Zap className="w-3 h-3 text-primary" />
                  </div>
                )}
              </div>

              {/* Content */}
              <div className="p-4 sm:p-6">
                <h3 className="text-xl font-black tracking-tighter text-foreground mb-2 group-hover:text-primary transition-colors">
                  {project.title}
                </h3>
                <p className="text-sm text-muted-foreground mb-4 line-clamp-2 leading-relaxed">
                  {project.description}
                </p>

                {/* Technologies */}
                {project.technologies && project.technologies.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-4">
                    {project.technologies.slice(0, 3).map((tech, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-1 text-xs font-medium bg-muted/50 rounded-md text-muted-foreground"
                      >
                        {tech}
                      </span>
                    ))}
                    {project.technologies.length > 3 && (
                      <span className="px-2 py-1 text-xs font-medium bg-muted/50 rounded-md text-muted-foreground">
                        +{project.technologies.length - 3}
                      </span>
                    )}
                  </div>
                )}

                {/* Links */}
                <div className="flex items-center gap-3 pt-4 border-t border-border">
                  {project.link && (
                    <a
                      href={project.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-sm font-medium text-primary hover:text-primary/80 transition-colors"
                    >
                      <ExternalLink size={16} />
                      View Project
                    </a>
                  )}
                  {project.githubLink && (
                    <a
                      href={project.githubLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <Github size={16} />
                      Code
                    </a>
                  )}
                </div>
              </div>

              {/* Hover Effect Overlay */}
              <div className="absolute inset-0 bg-primary/0 group-hover:bg-primary/5 transition-colors duration-300 pointer-events-none" />
            </motion.div>
            ))}
         </div>

        {/* View All Link */}
        {projects.length > 6 && (
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="text-center mt-8 sm:mt-12"
          >
            <Link
              href="/projects"
              className="inline-flex items-center gap-2 px-8 py-4 bg-foreground text-background rounded-full font-bold text-sm uppercase tracking-widest hover:scale-105 transition-all duration-300 shadow-xl hover:shadow-primary/20"
            >
              View All Projects
              <ArrowRight size={18} />
            </Link>
          </motion.div>
        )}
      </div>
    </section>
  );
}
