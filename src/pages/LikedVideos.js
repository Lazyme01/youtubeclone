import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getLikedVideos } from '../services/api';
import VideoCard from '../components/VideoCard';
import './History.css';

const LikedVideos = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);

  /* ---------------- FETCH LIKED VIDEOS ---------------- */
  const fetchLikedVideos = useCallback(async () => {
    try {
      const res = await getLikedVideos();
      setVideos(res.data);
    } catch (error) {
      console.error('Error fetching liked videos:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  /* ---------------- AUTH GUARD ---------------- */
  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    fetchLikedVideos();
  }, [user, navigate, fetchLikedVideos]);

  /* ---------------- UI STATES ---------------- */
  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  /* ---------------- JSX ---------------- */
  return (
    <div className="history-page">
      <div className="page-header">
        <h1>Liked Videos</h1>
      </div>

      {videos.length > 0 ? (
        <div className="video-grid">
          {videos.map(video => (
            <VideoCard key={video._id} video={video} />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <h2>No liked videos</h2>
          <p>Videos you like will appear here.</p>
        </div>
      )}
    </div>
  );
};

export default LikedVideos;
