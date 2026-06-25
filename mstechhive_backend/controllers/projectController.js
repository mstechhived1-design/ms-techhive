import asyncHandler from '../middleware/asyncHandler.js';
import Project from '../models/Project.js';

// @desc    Get all projects
// @route   GET /api/projects
// @access  Public
export const getProjects = asyncHandler(async (req, res) => {
  const { status, featured, category } = req.query;
  
  let query = {};
  
  // Filter by status (default to active for public)
  if (status) {
    query.status = status;
  } else {
    query.status = 'active';
  }
  
  // Filter by featured
  if (featured === 'true') {
    query.featured = true;
  }
  
  // Filter by category
  if (category) {
    query.category = category;
  }
  
  const projects = await Project.find(query)
    .populate('createdBy', 'name email')
    .sort({ order: 1, createdAt: -1 });
  
  res.status(200).json({
    success: true,
    count: projects.length,
    data: projects,
  });
});

// @desc    Get single project
// @route   GET /api/projects/:id
// @access  Public
export const getProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id)
    .populate('createdBy', 'name email');
  
  if (!project) {
    return res.status(404).json({
      success: false,
      error: 'Project not found',
    });
  }
  
  res.status(200).json({
    success: true,
    data: project,
  });
});

// @desc    Create new project
// @route   POST /api/projects
// @access  Private/Admin
export const createProject = asyncHandler(async (req, res) => {
  const projectData = {
    ...req.body,
    createdBy: req.user.id,
  };
  
  const project = await Project.create(projectData);
  
  res.status(201).json({
    success: true,
    data: project,
  });
});

// @desc    Update project
// @route   PUT /api/projects/:id
// @access  Private/Admin
export const updateProject = asyncHandler(async (req, res) => {
  let project = await Project.findById(req.params.id);
  
  if (!project) {
    return res.status(404).json({
      success: false,
      error: 'Project not found',
    });
  }
  
  project = await Project.findByIdAndUpdate(
    req.params.id,
    req.body,
    {
      new: true,
      runValidators: true,
    }
  );
  
  res.status(200).json({
    success: true,
    data: project,
  });
});

// @desc    Delete project
// @route   DELETE /api/projects/:id
// @access  Private/Admin
export const deleteProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  
  if (!project) {
    return res.status(404).json({
      success: false,
      error: 'Project not found',
    });
  }
  
  await project.deleteOne();
  
  res.status(200).json({
    success: true,
    data: {},
  });
});

