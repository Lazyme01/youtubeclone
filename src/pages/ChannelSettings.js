import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getUser, deleteChannel, updateUser, uploadAvatar } from '../services/api';
import './ChannelSettings.css';

const ChannelSettings = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user: currentUser, logout } = useAuth();
  const [channel, setChannel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    username: '',
    email: ''
  });
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    if (!currentUser || (currentUser._id || currentUser.id) !== id) {
      navigate('/');
      return;
    }
    fetchChannel();
  }, [id, currentUser, navigate]);

  // Auto-hide success popup after a few seconds
  useEffect(() => {
    if (!successMessage) return;
    const timer = setTimeout(() => setSuccessMessage(''), 3000);
    return () => clearTimeout(timer);
  }, [successMessage]);

  const fetchChannel = async () => {
    try {
      const res = await getUser(id);
      setChannel(res.data);
      setFormData({
        username: res.data.username || '',
        email: res.data.email || ''
      });
      setAvatarPreview(res.data.avatar || '');
    } catch (error) {
      console.error('Error fetching channel:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleAvatarFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    // 5MB limit
    if (file.size > 5 * 1024 * 1024) {
      alert('Avatar must be smaller than 5MB');
      return;
    }
    setAvatarFile(file);
    const previewUrl = URL.createObjectURL(file);
    setAvatarPreview(previewUrl);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      let avatarUrl = channel?.avatar || '';

      // If a new avatar file is selected, upload it first to Cloudinary
      if (avatarFile) {
        const res = await uploadAvatar(avatarFile);
        avatarUrl = res.data.avatar;
      }

      await updateUser(id, {
        username: formData.username,
        email: formData.email,
        avatar: avatarUrl
      });
      setSuccessMessage('Profile updated successfully!');
      fetchChannel();
    } catch (error) {
      console.error('Error updating channel:', error);
      alert('Error updating channel');
    }
  };

  const handleDeleteChannel = async () => {
    if (deleteConfirmText !== 'DELETE') {
      alert('Please type DELETE to confirm');
      return;
    }

    try {
      await deleteChannel(id);
      alert('Channel deleted successfully');
      logout();
      navigate('/');
    } catch (error) {
      console.error('Error deleting channel:', error);
      alert('Error deleting channel');
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <div className="channel-settings-page">
      <div className="settings-container">
        <h1>Channel Settings</h1>

        {successMessage && (
          <div className="update-toast">
            {successMessage}
          </div>
        )}

        <div className="settings-section">
          <h2>Channel Information</h2>
          <form onSubmit={handleUpdate} className="settings-form">
            <div className="form-group">
              <label>Username</label>
              <input
                type="text"
                name="username"
                value={formData.username}
                onChange={handleChange}
                className="input"
                required
              />
            </div>

            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="input"
                required
              />
            </div>

            <div className="form-group">
              <label>Avatar</label>
              <div className="avatar-preview">
                {avatarPreview ? (
                  <img
                    src={avatarPreview}
                    alt="Avatar preview"
                    className="avatar-preview-image"
                  />
                ) : (
                  <div className="avatar-preview-image" />
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarFileChange}
                  className="avatar-file-input"
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary">
              Update Channel
            </button>
          </form>
        </div>

        <div className="settings-section danger-zone">
          <h2>Danger Zone</h2>
          <p className="danger-warning">
            Deleting your channel will permanently remove all your videos, comments, and playlists. This action cannot be undone.
          </p>
          
          {!showDeleteConfirm ? (
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="btn btn-danger"
            >
              Delete Channel
            </button>
          ) : (
            <div className="delete-confirm">
              <p>Type <strong>DELETE</strong> to confirm:</p>
              <input
                type="text"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                className="input"
                placeholder="DELETE"
              />
              <div className="delete-actions">
                <button
                  onClick={() => {
                    setShowDeleteConfirm(false);
                    setDeleteConfirmText('');
                  }}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteChannel}
                  className="btn btn-danger"
                  disabled={deleteConfirmText !== 'DELETE'}
                >
                  Delete Forever
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ChannelSettings;

