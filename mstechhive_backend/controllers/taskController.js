import asyncHandler from '../middleware/asyncHandler.js';
import Task from '../models/Task.js';

// @desc    Create a new task
// @route   POST /api/tasks
// @access  Private (Admin)
export const createTask = asyncHandler(async (req, res, next) => {
  const { title, description, assignedTo, dueDate } = req.body;

  if (!title || !description || !assignedTo) {
    return res.status(400).json({ success: false, error: 'Please provide title, description and assignedTo' });
  }

  const task = await Task.create({
    title,
    description,
    assignedTo,
    assignedBy: req.employee._id,
    dueDate
  });

  // If WebSocket is available, emit event to the assignee
  if (req.io) {
    req.io.to(`user_${assignedTo}`).emit('newTask', task);
  }

  res.status(201).json({ success: true, data: task });
});

// @desc    Get all tasks
// @route   GET /api/tasks
// @access  Private
export const getTasks = asyncHandler(async (req, res, next) => {
  let query = {};
  
  if (req.employee.role !== 'admin') {
    query.assignedTo = req.employee._id;
  }

  const tasks = await Task.find(query)
    .populate('assignedTo', 'firstName lastName')
    .populate('assignedBy', 'firstName lastName')
    .sort({ createdAt: -1 });

  res.status(200).json({ success: true, count: tasks.length, data: tasks });
});

// @desc    Update task status
// @route   PUT /api/tasks/:id
// @access  Private
export const updateTaskStatus = asyncHandler(async (req, res, next) => {
  const { status, title, description, dueDate, assignedTo } = req.body;
  const task = await Task.findById(req.params.id);

  if (!task) {
    return res.status(404).json({ success: false, error: 'Task not found' });
  }

  // Ensure only assignee or admin can update
  if (task.assignedTo.toString() !== req.employee._id.toString() && req.employee.role !== 'admin') {
    return res.status(403).json({ success: false, error: 'Not authorized to update this task' });
  }

  // Admin can update all fields; employees can only update status
  if (req.employee.role === 'admin') {
    if (title !== undefined) task.title = title;
    if (description !== undefined) task.description = description;
    if (dueDate !== undefined) task.dueDate = dueDate;
    if (assignedTo !== undefined) task.assignedTo = assignedTo;
  }

  if (status !== undefined) task.status = status;

  await task.save();
  await task.populate('assignedTo', 'firstName lastName email');

  // Notify the assigner that status changed
  if (req.io) {
    req.io.to(`user_${task.assignedBy}`).emit('taskUpdated', task);
  }

  res.status(200).json({ success: true, data: task });
});


// @desc    Delete task
// @route   DELETE /api/tasks/:id
// @access  Private (Admin)
export const deleteTask = asyncHandler(async (req, res, next) => {
  const task = await Task.findById(req.params.id);

  if (!task) {
    return res.status(404).json({ success: false, error: 'Task not found' });
  }

  await task.deleteOne();

  res.status(200).json({ success: true, data: {} });
});
