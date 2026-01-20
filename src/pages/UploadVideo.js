import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { createVideo } from '../services/api';
import './UploadVideo.css';

const UploadVideo = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    tags: '',
    category: 'General'
  });
  const [videoFile, setVideoFile] = useState(null);
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [videoPreview, setVideoPreview] = useState(null);
  const [thumbnailPreview, setThumbnailPreview] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  React.useEffect(() => {
    if (!user) {
      navigate('/login');
    }
  }, [user, navigate]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleVideoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Check file size (500MB limit)
      if (file.size > 500 * 1024 * 1024) {
        setError('Video file size must be less than 500MB');
        return;
      }
      setVideoFile(file);
      // Create preview URL
      const previewUrl = URL.createObjectURL(file);
      setVideoPreview(previewUrl);
    }
  };

  const handleThumbnailChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Check file size (5MB limit)
      if (file.size > 5 * 1024 * 1024) {
        setError('Thumbnail file size must be less than 5MB');
        return;
      }
      setThumbnailFile(file);
      // Create preview URL
      const previewUrl = URL.createObjectURL(file);
      setThumbnailPreview(previewUrl);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!user) {
      setError('You must be logged in to upload videos');
      navigate('/login');
      return;
    }

    if (!videoFile) {
      setError('Please select a video file');
      return;
    }

    if (!formData.title.trim()) {
      setError('Title is required');
      return;
    }

    // Check if token exists
    const token = localStorage.getItem('token');
    if (!token) {
      setError('Session expired. Please login again.');
      navigate('/login');
      return;
    }

    setLoading(true);
    setUploadProgress(0);

    try {
      // Create FormData for file upload
      const uploadData = new FormData();
      uploadData.append('video', videoFile);
      uploadData.append('title', formData.title);
      uploadData.append('description', formData.description || '');
      uploadData.append('category', formData.category);
      
      if (formData.tags) {
        uploadData.append('tags', formData.tags);
      }

      // Upload video first
      const videoRes = await createVideo(uploadData, (progressEvent) => {
        const percentCompleted = Math.round(
          (progressEvent.loaded * 100) / progressEvent.total
        );
        setUploadProgress(percentCompleted);
      });

      const videoId = videoRes.data._id;

      // Upload thumbnail if provided
      if (thumbnailFile) {
        const thumbnailData = new FormData();
        thumbnailData.append('thumbnail', thumbnailFile);
        
        // Upload thumbnail
        const response = await fetch(`http://localhost:4000/api/videos/${videoId}/thumbnail`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          },
          body: thumbnailData
        });

        if (!response.ok) {
          console.warn('Thumbnail upload failed, but video was uploaded successfully');
        }
      }

      // Clean up preview URLs
      if (videoPreview) URL.revokeObjectURL(videoPreview);
      if (thumbnailPreview) URL.revokeObjectURL(thumbnailPreview);

      navigate(`/video/${videoId}`);
    } catch (error) {
      console.error('Upload error:', error);
      if (error.response) {
        setError(error.response.data?.message || 'Error uploading video');
      } else if (error.request) {
        setError('Cannot connect to server. Make sure the backend is running.');
      } else {
        setError(error.message || 'Error uploading video. Please try again.');
      }
    } finally {
      setLoading(false);
      setUploadProgress(0);
    }
  };

  return (
    <div className="upload-video-page">
      <div className="upload-container">
        <h1>Upload Video</h1>
        {error && <div className="error-message">{error}</div>}
        
        <form onSubmit={handleSubmit} className="upload-form">
          <div className="form-group">
            <label>Video File *</label>
            <div className="file-upload-area">
              <input
                type="file"
                accept="video/*"
                onChange={handleVideoChange}
                className="file-input"
                id="video-upload"
                required
              />
              <label htmlFor="video-upload" className="file-upload-label">
                {videoFile ? videoFile.name : 'Choose Video File (Max 500MB)'}
              </label>
              {videoPreview && (
                <div className="video-preview">
                  <video src={videoPreview} controls className="preview-video" />
                </div>
              )}
            </div>
            <small className="form-hint">Supported formats: MP4, MOV, AVI, WMV, FLV, WEBM</small>
          </div>

          <div className="form-group">
            <label>Thumbnail Image (Optional)</label>
            <div className="file-upload-area">
              <input
                type="file"
                accept="image/*"
                onChange={handleThumbnailChange}
                className="file-input"
                id="thumbnail-upload"
              />
              <label htmlFor="thumbnail-upload" className="file-upload-label">
                {thumbnailFile ? thumbnailFile.name : 'Choose Thumbnail (Max 5MB)'}
              </label>
              {thumbnailPreview && (
                <div className="thumbnail-preview">
                  <img src={thumbnailPreview} alt="Thumbnail preview" className="preview-image" />
                </div>
              )}
            </div>
            <small className="form-hint">Recommended: 1280x720px. Supported: JPG, PNG, GIF, WEBP</small>
          </div>

          <div className="form-group">
            <label>Title *</label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              required
              className="input"
              placeholder="Enter video title"
              maxLength={100}
            />
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              className="input textarea"
              rows="5"
              placeholder="Tell viewers about your video"
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Category</label>
              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="input"
              >
                <option value="General">General</option>
                <option value="Music">Music</option>
                <option value="Gaming">Gaming</option>
                <option value="Education">Education</option>
                <option value="Entertainment">Entertainment</option>
                <option value="Sports">Sports</option>
                <option value="Tech">Tech</option>
                <option value="Travel">Travel</option>
                <option value="Food">Food</option>
              </select>
            </div>

            <div className="form-group">
              <label>Tags</label>
              <input
                type="text"
                name="tags"
                value={formData.tags}
                onChange={handleChange}
                className="input"
                placeholder="tag1, tag2, tag3"
              />
              <small className="form-hint">Separate tags with commas</small>
            </div>
          </div>

          {loading && (
            <div className="upload-progress">
              <div className="progress-bar">
                <div 
                  className="progress-fill" 
                  style={{ width: `${uploadProgress}%` }}
                ></div>
              </div>
              <p>Uploading... {uploadProgress}%</p>
            </div>
          )}

          <div className="form-actions">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="btn btn-secondary"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading || !videoFile}
            >
              {loading ? 'Uploading...' : 'Upload Video'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UploadVideo;
