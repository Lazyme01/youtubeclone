const express = require('express');
const Video = require('../models/Video');
const User = require('../models/User');
const router = express.Router();

// Search videos by title
router.get('/videos', async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q || q.trim() === '') {
      return res.json([]);
    }

    const searchQuery = q.trim();
    
    // Search in title and description (case-insensitive)
    const videos = await Video.find({
      $or: [
        { title: { $regex: searchQuery, $options: 'i' } },
        { description: { $regex: searchQuery, $options: 'i' } },
        { tags: { $in: [new RegExp(searchQuery, 'i')] } }
      ]
    })
      .populate('owner', 'username avatar')
      .sort({ createdAt: -1 })
      .limit(50);

    res.json(videos);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Search channels/users by username
router.get('/channels', async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q || q.trim() === '') {
      return res.json([]);
    }

    const searchQuery = q.trim();
    
    // Search by username (case-insensitive)
    const channels = await User.find({
      username: { $regex: searchQuery, $options: 'i' }
    })
      .select('-password -email')
      .limit(20);

    res.json(channels);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Combined search (videos and channels)
router.get('/', async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q || q.trim() === '') {
      return res.json({
        videos: [],
        channels: []
      });
    }

    const searchQuery = q.trim();
    
    // Search videos
    const videos = await Video.find({
      $or: [
        { title: { $regex: searchQuery, $options: 'i' } },
        { description: { $regex: searchQuery, $options: 'i' } },
        { tags: { $in: [new RegExp(searchQuery, 'i')] } }
      ]
    })
      .populate('owner', 'username avatar')
      .sort({ createdAt: -1 })
      .limit(20);

    // Search channels
    const channels = await User.find({
      username: { $regex: searchQuery, $options: 'i' }
    })
      .select('-password -email')
      .limit(10);

    res.json({
      videos,
      channels
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;

