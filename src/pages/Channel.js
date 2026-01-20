import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getUser, getUserVideos, subscribe, deleteVideo } from '../services/api';
import { FiTrash2, FiSettings, FiPlus } from 'react-icons/fi';
import VideoCard from '../components/VideoCard';
import './Channel.css';

const Channel = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const [channel, setChannel] = useState(null);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const isOwner = currentUser && (currentUser._id || currentUser.id) === id;

  useEffect(() => {
    fetchChannel();
    fetchVideos();
  }, [id, currentUser]);

  const fetchChannel = async () => {
    try {
      const res = await getUser(id);
      setChannel(res.data);
      if (currentUser) {
        // Check if current user is in the channel's subscribers list
        const userId = currentUser._id || currentUser.id;
        const subscribers = res.data.subscribers || [];
        setIsSubscribed(
          subscribers.some(
            sub => {
              const subId = sub._id ? sub._id.toString() : sub.toString();
              return subId === userId.toString();
            }
          )
        );
      }
    } catch (error) {
      console.error('Error fetching channel:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchVideos = async () => {
    try {
      const res = await getUserVideos(id);
      setVideos(res.data);
    } catch (error) {
      console.error('Error fetching videos:', error);
    }
  };

  const handleSubscribe = async () => {
    if (!currentUser) {
      navigate('/login');
      return;
    }
    try {
      const res = await subscribe(id);
      // Update subscription state immediately from response for instant UI feedback
      setIsSubscribed(res.data.subscribed);
      // Refetch channel to get updated subscriber count and ensure consistency
      await fetchChannel();
    } catch (error) {
      console.error('Error subscribing:', error);
      alert('Error updating subscription. Please try again.');
    }
  };

  const handleDeleteVideo = async (videoId) => {
    if (!window.confirm('Are you sure you want to delete this video? This action cannot be undone.')) {
      return;
    }

    try {
      await deleteVideo(videoId);
      fetchVideos();
    } catch (error) {
      console.error('Error deleting video:', error);
      alert('Error deleting video');
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  if (!channel) {
    return <div className="error-container">Channel not found</div>;
  }

  return (
    <div className="channel">
      <div className="channel-header">
        <div className="channel-avatar-large">
          {channel.avatar ? (
            <img src={channel.avatar} alt={channel.username} />
          ) : (
            <span>{channel.username?.[0]?.toUpperCase() || 'U'}</span>
          )}
        </div>
        <div className="channel-info">
          <h1>{channel.username}</h1>
          <p className="channel-subscribers">
            {channel.subscribers?.length || 0} subscribers
          </p>
        </div>
        <div className="channel-actions">
          {isOwner ? (
            <>
              <Link to="/upload" className="btn btn-primary">
                <FiPlus /> Upload Video
              </Link>
              <Link to={`/channel/${id}/settings`} className="btn btn-secondary">
                <FiSettings /> Settings
              </Link>
            </>
          ) : currentUser && (
            <button
              onClick={handleSubscribe}
              className={`btn ${isSubscribed ? 'btn-secondary' : 'btn-primary'}`}
            >
              {isSubscribed ? 'Subscribed' : 'Subscribe'}
            </button>
          )}
        </div>
      </div>

      <div className="channel-tabs">
        <button className="tab active">Videos</button>
      </div>

      <div className="channel-content">
        {videos.length > 0 ? (
          <div className="video-grid">
            {videos.map((video) => (
              <div key={video._id} className="video-card-wrapper">
                <VideoCard video={video} />
                {isOwner && (
                  <button
                    onClick={() => handleDeleteVideo(video._id)}
                    className="video-delete-btn"
                    title="Delete video"
                  >
                    <FiTrash2 />
                  </button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h2>No videos yet</h2>
            <p>This channel hasn't uploaded any videos.</p>
            {isOwner && (
              <Link to="/upload" className="btn btn-primary" style={{ marginTop: '16px' }}>
                <FiPlus /> Upload Your First Video
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Channel;

