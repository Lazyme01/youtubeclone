const express = require('express');
const User = require('../models/User');
const Video = require('../models/Video');
const auth = require('../middleware/auth');
const { uploadThumbnail, uploadToCloudinary, cloudinary } = require('../config/cloudinary');
const router = express.Router();

// Get current user
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select('-password')
      .populate('subscribedChannels', 'username avatar');
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get user by ID
router.get('/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password')
      .populate('subscribedChannels', 'username avatar');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Ensure subscribers array is populated (even if empty)
    if (!user.subscribers) {
      user.subscribers = [];
    }

    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get user's videos
router.get('/:id/videos', async (req, res) => {
  try {
    const videos = await Video.find({ owner: req.params.id })
      .populate('owner', 'username avatar')
      .sort({ createdAt: -1 });
    res.json(videos);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get watch history
router.get('/me/history', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate({
        path: 'watchHistory.video',
        populate: { path: 'owner', select: 'username avatar' }
      });

    res.json(user.watchHistory);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get liked videos
router.get('/me/liked', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate({
        path: 'likedVideos',
        populate: { path: 'owner', select: 'username avatar' }
      });

    res.json(user.likedVideos);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Subscribe to channel
router.post('/:id/subscribe', auth, async (req, res) => {
  try {
    const channelId = req.params.id;
    const userId = req.user._id;

    if (channelId === userId.toString()) {
      return res.status(400).json({ message: 'Cannot subscribe to yourself' });
    }

    const user = await User.findById(userId);
    const channel = await User.findById(channelId);

    if (!channel) {
      return res.status(404).json({ message: 'Channel not found' });
    }

    // Check if user is already subscribed (handle both ObjectId and string comparison)
    const isSubscribed = user.subscribedChannels.some(
      id => id.toString() === channelId.toString()
    );

    if (isSubscribed) {
      // Unsubscribe
      user.subscribedChannels = user.subscribedChannels.filter(
        id => id.toString() !== channelId.toString()
      );
      channel.subscribers = channel.subscribers.filter(
        id => id.toString() !== userId.toString()
      );
    } else {
      // Subscribe - check if already in subscribers to avoid duplicates
      if (!channel.subscribers.some(id => id.toString() === userId.toString())) {
        channel.subscribers.push(userId);
      }
      if (!user.subscribedChannels.some(id => id.toString() === channelId.toString())) {
        user.subscribedChannels.push(channelId);
      }
    }

    await user.save();
    await channel.save();

    // Refresh channel to get updated subscriber count
    const updatedChannel = await User.findById(channelId).select('subscribers');

    res.json({ 
      subscribed: !isSubscribed,
      subscribers: updatedChannel.subscribers.length 
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update user/channel
router.put('/:id', auth, async (req, res) => {
  try {
    const userId = req.params.id;
    
    if (userId !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const { username, email, avatar } = req.body;
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if username or email already exists (if changed)
    if (username && username !== user.username) {
      const existingUser = await User.findOne({ username });
      if (existingUser) {
        return res.status(400).json({ message: 'Username already taken' });
      }
      user.username = username;
    }

    if (email && email !== user.email) {
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({ message: 'Email already taken' });
      }
      user.email = email;
    }

    if (avatar !== undefined) {
      user.avatar = avatar;
    }

    await user.save();
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Upload / update avatar image
router.post('/me/avatar', auth, uploadThumbnail.single('avatar'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Avatar file is required' });
    }

    // Upload to Cloudinary in a dedicated avatars folder
    const result = await uploadToCloudinary(req.file.buffer, 'ytclone/avatars', 'image');

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // If user already has an avatar in Cloudinary, delete the old one
    if (user.avatarPublicId) {
      try {
        await cloudinary.uploader.destroy(user.avatarPublicId, { resource_type: 'image' });
      } catch (err) {
        console.error('Error deleting old avatar from Cloudinary:', err.message || err);
      }
    }

    user.avatar = result.secure_url;
    user.avatarPublicId = result.public_id || user.avatarPublicId;
    await user.save();

    res.json({ avatar: user.avatar });
  } catch (error) {
    console.error('Avatar upload error:', error);
    res.status(500).json({ message: error.message || 'Error uploading avatar' });
  }
});

// Delete user/channel
router.delete('/:id', auth, async (req, res) => {
  try {
    const userId = req.params.id;
    
    if (userId !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Delete all user's videos
    await Video.deleteMany({ owner: userId });

    // Remove user from all subscribers' subscribedChannels
    await User.updateMany(
      { subscribedChannels: userId },
      { $pull: { subscribedChannels: userId } }
    );

    // Remove user from all channels' subscribers
    await User.updateMany(
      { subscribers: userId },
      { $pull: { subscribers: userId } }
    );

    // Delete the user
    await user.deleteOne();

    res.json({ message: 'Channel deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;

