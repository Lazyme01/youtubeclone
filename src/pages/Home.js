import React, { useState, useEffect, useCallback } from 'react';
import { getVideos } from '../services/api';
import VideoCard from '../components/VideoCard';
import './Home.css';

const Home = () => {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);

  /* ---------------- FETCH VIDEOS ---------------- */
  const fetchVideos = useCallback(async () => {
    try {
      const res = await getVideos();
      setVideos(res.data);
    } catch (error) {
      console.error('Error fetching videos:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  /* ---------------- EFFECT ---------------- */
  useEffect(() => {
    fetchVideos();
  }, [fetchVideos]);

  /* ---------------- UI STATES ---------------- */
  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Loading videos...</p>
      </div>
    );
  }

  /* ---------------- JSX ---------------- */
  return (
    <div className="home">
      <div className="video-grid">
        {videos.length > 0 ? (
          videos.map(video => (
            <VideoCard key={video._id} video={video} />
          ))
        ) : (
          <div className="empty-state">
            <h2>No videos available</h2>
            <p>Be the first to upload a video!</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Home;
