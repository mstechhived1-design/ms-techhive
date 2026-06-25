import asyncHandler from '../middleware/asyncHandler.js';
import Message from '../models/Message.js';
import { v2 as cloudinary } from 'cloudinary';

// @desc    Send a message
// @route   POST /api/messages
// @access  Private
export const sendMessage = asyncHandler(async (req, res, next) => {
  const { recipientId, content, taskId } = req.body;

  if (!content && (!req.files || req.files.length === 0) && !req.file) {
    return res.status(400).json({ success: false, error: 'Message content or file is required' });
  }

  let fileUrls = [];
  
  // Handle multiple files
  const filesToProcess = req.files ? req.files : (req.file ? [req.file] : []);

  for (const file of filesToProcess) {
    if (file.buffer) {
      const b64 = Buffer.from(file.buffer).toString('base64');
      const dataURI = 'data:' + file.mimetype + ';base64,' + b64;
      const cRes = await cloudinary.uploader.upload(dataURI, {
        resource_type: 'auto',
        folder: 'mstechhive/chat_attachments'
      });
      fileUrls.push(cRes.secure_url);
    } else if (file.path) {
      fileUrls.push(file.path);
    }
  }

  const message = await Message.create({
    sender: req.employee._id,
    recipient: recipientId,
    taskId: taskId || null,
    content: content || '',
    fileUrls
  });

  const populatedMessage = await Message.findById(message._id)
    .populate('sender', 'firstName lastName profileImage')
    .populate('recipient', 'firstName lastName profileImage');

  if (req.io) {
    req.io.to(`user_${recipientId}`).emit('newMessage', populatedMessage);
    // Emit to sender as well so other sessions sync
    req.io.to(`user_${req.employee._id}`).emit('newMessage', populatedMessage);
  }

  res.status(201).json({ success: true, data: populatedMessage });
});

// @desc    Get conversation history with a user
// @route   GET /api/messages/:userId
// @access  Private
export const getConversation = asyncHandler(async (req, res, next) => {
  const otherUserId = req.params.userId;
  const currentUserId = req.employee._id;

  const messages = await Message.find({
    $or: [
      { sender: currentUserId, recipient: otherUserId },
      { sender: otherUserId, recipient: currentUserId }
    ],
    deletedFor: { $ne: currentUserId }
  })
  .populate('sender', 'firstName lastName profileImage')
  .populate('recipient', 'firstName lastName profileImage')
  .sort({ createdAt: 1 });

  res.status(200).json({ success: true, count: messages.length, data: messages });
});

// @desc    Edit a message
// @route   PUT /api/messages/:id
// @access  Private
export const editMessage = asyncHandler(async (req, res, next) => {
  const messageId = req.params.id;
  const { content } = req.body;

  const message = await Message.findById(messageId);

  if (!message) {
    return res.status(404).json({ success: false, error: 'Message not found' });
  }

  // Ensure user is the sender
  if (message.sender.toString() !== req.employee._id.toString()) {
    return res.status(403).json({ success: false, error: 'Not authorized to edit this message' });
  }

  // Check time limit (15 mins)
  const TIME_LIMIT = 15 * 60 * 1000;
  if (new Date() - new Date(message.createdAt) > TIME_LIMIT) {
    return res.status(400).json({ success: false, error: 'Time limit for editing has expired' });
  }

  if (message.isDeleted) {
    return res.status(400).json({ success: false, error: 'Cannot edit a deleted message' });
  }

  if (!message.originalContent) {
    message.originalContent = message.content;
  }
  
  message.content = content;
  message.isEdited = true;
  await message.save();

  const populatedMessage = await Message.findById(message._id)
    .populate('sender', 'firstName lastName profileImage')
    .populate('recipient', 'firstName lastName profileImage');

  if (req.io) {
    req.io.to(`user_${message.recipient}`).emit('messageEdited', populatedMessage);
    req.io.to(`user_${message.sender}`).emit('messageEdited', populatedMessage);
  }

  res.status(200).json({ success: true, data: populatedMessage });
});

// @desc    Delete a message
// @route   DELETE /api/messages/:id
// @access  Private
export const deleteMessage = asyncHandler(async (req, res, next) => {
  const messageId = req.params.id;
  const { deleteForEveryone } = req.body; // boolean

  const message = await Message.findById(messageId);

  if (!message) {
    return res.status(404).json({ success: false, error: 'Message not found' });
  }

  // Delete for everyone
  if (deleteForEveryone) {
    if (message.sender.toString() !== req.employee._id.toString()) {
      return res.status(403).json({ success: false, error: 'Not authorized to delete for everyone' });
    }
    
    // Check time limit (15 mins)
    const TIME_LIMIT = 15 * 60 * 1000;
    if (new Date() - new Date(message.createdAt) > TIME_LIMIT) {
      return res.status(400).json({ success: false, error: 'Time limit for deleting for everyone has expired' });
    }

    message.isDeleted = true;
    message.content = '';
    message.fileUrls = [];
    message.originalContent = '';
    await message.save();

    if (req.io) {
      req.io.to(`user_${message.recipient}`).emit('messageDeleted', { id: message._id, isDeleted: true });
      req.io.to(`user_${message.sender}`).emit('messageDeleted', { id: message._id, isDeleted: true });
    }

    return res.status(200).json({ success: true, data: message });
  } else {
    // Delete for me
    if (!message.deletedFor.includes(req.employee._id)) {
      message.deletedFor.push(req.employee._id);
      await message.save();
    }
    return res.status(200).json({ success: true, message: 'Message deleted for you' });
  }
});

// @desc    React to a message
// @route   POST /api/messages/:id/react
// @access  Private
export const reactMessage = asyncHandler(async (req, res, next) => {
  const messageId = req.params.id;
  const { emoji } = req.body; // 👍, ❤️, 😂, 😮, 😢, 👏

  const message = await Message.findById(messageId);

  if (!message) {
    return res.status(404).json({ success: false, error: 'Message not found' });
  }

  const existingReactionIndex = message.reactions.findIndex(
    (r) => r.user.toString() === req.employee._id.toString()
  );

  if (existingReactionIndex > -1) {
    if (message.reactions[existingReactionIndex].emoji === emoji) {
      // Toggle off if same emoji
      message.reactions.splice(existingReactionIndex, 1);
    } else {
      // Update emoji
      message.reactions[existingReactionIndex].emoji = emoji;
    }
  } else {
    // Add new reaction
    message.reactions.push({ emoji, user: req.employee._id });
  }

  await message.save();

  const populatedMessage = await Message.findById(message._id)
    .populate('sender', 'firstName lastName profileImage')
    .populate('recipient', 'firstName lastName profileImage');

  if (req.io) {
    req.io.to(`user_${message.recipient}`).emit('messageReacted', populatedMessage);
    req.io.to(`user_${message.sender}`).emit('messageReacted', populatedMessage);
  }

  res.status(200).json({ success: true, data: populatedMessage });
});

