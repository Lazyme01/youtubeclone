const express = require('express');
const Video = require('../models/Video');
const User = require('../models/User');
const auth = require('../middleware/auth');
const { uploadVideo, uploadThumbnail, uploadToCloudinary, cloudinary } = require('../config/cloudinary');
const router = express.Router();

// Get all videos
router.get('/', async (req, res) => {
  try {
    const videos = await Video.find()
      .populate('owner', 'username avatar')
      .sort({ createdAt: -1 });
    res.json(videos);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get video by ID
router.get('/:id', async (req, res) => {
  try {
    const video = await Video.findById(req.params.id)
      .populate({
        path: 'owner',
        select: 'username avatar subscribers',
        populate: {
          path: 'subscribers',
          select: '_id'
        }
      });
    
    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }

    // Increment views
    video.views += 1;
    await video.save();

    res.json(video);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create video with file upload
router.post('/', auth, uploadVideo.single('video'), async (req, res) => {
  try {
    const { title, description, tags, category } = req.body;
    
    if (!req.file) {
      return res.status(400).json({ message: 'Video file is required' });
    }

    // Upload video to Cloudinary
    const videoResult = await uploadToCloudinary(
      req.file.buffer,
      'ytclone/videos',
      'video'
    );

    const videoUrl = videoResult.secure_url;
    let thumbnailUrl = '';

    // If thumbnail is provided in body, use it; otherwise Cloudinary auto-generates one
    if (req.body.thumbnailUrl) {
      thumbnailUrl = req.body.thumbnailUrl;
    } else if (videoResult.public_id) {
      // Use Cloudinary's auto-generated thumbnail
      thumbnailUrl = cloudinary.url(videoResult.public_id, {
        resource_type: 'video',
        format: 'jpg',
        transformation: [
          { width: 1280, height: 720, crop: 'limit' },
          { quality: 'auto' }
        ]
      });
    }
    
    const video = new Video({
      title,
      description,
      videoUrl,
      videoPublicId: videoResult.public_id || '',
      thumbnailUrl,
      tags: tags ? (Array.isArray(tags) ? tags : tags.split(',').map(t => t.trim())) : [],
      category: category || 'General',
      owner: req.user._id
    });

    await video.save();
    await video.populate('owner', 'username avatar');
    
    res.status(201).json(video);
  } catch (error) {
    console.error('Video upload error:', error);
    res.status(500).json({ message: error.message || 'Error uploading video' });
  }
});

// Upload thumbnail separately
router.post('/:id/thumbnail', auth, uploadThumbnail.single('thumbnail'), async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    
    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }

    if (video.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'Thumbnail file is required' });
    }

    // Upload thumbnail to Cloudinary
    const thumbnailResult = await uploadToCloudinary(
      req.file.buffer,
      'ytclone/thumbnails',
      'image'
    );

    // If there was a previous thumbnail stored, delete it from Cloudinary
    if (video.thumbnailPublicId) {
      try {
        await cloudinary.uploader.destroy(video.thumbnailPublicId, { resource_type: 'image' });
      } catch (err) {
        console.error('Error deleting old thumbnail from Cloudinary:', err.message || err);
      }
    }

    video.thumbnailUrl = thumbnailResult.secure_url;
    video.thumbnailPublicId = thumbnailResult.public_id || video.thumbnailPublicId;
    await video.save();
    
    res.json({ thumbnailUrl: video.thumbnailUrl });
  } catch (error) {
    console.error('Thumbnail upload error:', error);
    res.status(500).json({ message: error.message || 'Error uploading thumbnail' });
  }
});

// Update video
router.put('/:id', auth, async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    
    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }

    if (video.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    Object.assign(video, req.body);
    await video.save();
    
    res.json(video);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete video
router.delete('/:id', auth, async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    
    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }

    if (video.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    // Delete video file from Cloudinary if we have its public ID
    if (video.videoPublicId) {
      try {
        await cloudinary.uploader.destroy(video.videoPublicId, { resource_type: 'video' });
      } catch (err) {
        console.error('Error deleting video from Cloudinary:', err.message || err);
      }
    }

    // Delete thumbnail from Cloudinary if we have its public ID
    if (video.thumbnailPublicId) {
      try {
        await cloudinary.uploader.destroy(video.thumbnailPublicId, { resource_type: 'image' });
      } catch (err) {
        console.error('Error deleting thumbnail from Cloudinary:', err.message || err);
      }
    }

    await video.deleteOne();
    res.json({ message: 'Video deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Like video
router.post('/:id/like', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const video = await Video.findById(req.params.id);

    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }

    const likedIndex = user.likedVideos.indexOf(video._id);
    const dislikedIndex = user.dislikedVideos.indexOf(video._id);

    if (likedIndex > -1) {
      // Unlike
      user.likedVideos.splice(likedIndex, 1);
      video.likes = Math.max(0, video.likes - 1);
    } else {
      // Like
      user.likedVideos.push(video._id);
      video.likes += 1;
      
      // Remove from disliked if present
      if (dislikedIndex > -1) {
        user.dislikedVideos.splice(dislikedIndex, 1);
        video.dislikes = Math.max(0, video.dislikes - 1);
      }
    }

    await user.save();
    await video.save();

    res.json({ likes: video.likes, dislikes: video.dislikes });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Dislike video
router.post('/:id/dislike', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const video = await Video.findById(req.params.id);

    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }

    const dislikedIndex = user.dislikedVideos.indexOf(video._id);
    const likedIndex = user.likedVideos.indexOf(video._id);

    if (dislikedIndex > -1) {
      // Remove dislike
      user.dislikedVideos.splice(dislikedIndex, 1);
      video.dislikes = Math.max(0, video.dislikes - 1);
    } else {
      // Dislike
      user.dislikedVideos.push(video._id);
      video.dislikes += 1;
      
      // Remove from liked if present
      if (likedIndex > -1) {
        user.likedVideos.splice(likedIndex, 1);
        video.likes = Math.max(0, video.likes - 1);
      }
    }

    await user.save();
    await video.save();

    res.json({ likes: video.likes, dislikes: video.dislikes });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Add to watch history
router.post('/:id/history', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const videoId = req.params.id;

    // Remove existing entry if any
    user.watchHistory = user.watchHistory.filter(
      item => item.video.toString() !== videoId
    );

    // Add to beginning
    user.watchHistory.unshift({
      video: videoId,
      watchedAt: new Date()
    });

    // Keep only last 100
    if (user.watchHistory.length > 100) {
      user.watchHistory = user.watchHistory.slice(0, 100);
    }

    await user.save();
    res.json({ message: 'Added to watch history' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;

