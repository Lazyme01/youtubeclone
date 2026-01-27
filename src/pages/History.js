import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getWatchHistory } from '../services/api';
import VideoCard from '../components/VideoCard';
import './History.css';

const History = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  /* ---------------- FETCH HISTORY ---------------- */
  const fetchHistory = useCallback(async () => {
    try {
      const res = await getWatchHistory();
      const videos = res.data
        .map(item => item.video)
        .filter(Boolean);
      setHistory(videos);
    } catch (error) {
      console.error('Error fetching history:', error);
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
    fetchHistory();
  }, [user, navigate, fetchHistory]);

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
        <h1>Watch History</h1>
      </div>

      {history.length > 0 ? (
        <div className="video-grid">
          {history.map(video => (
            <VideoCard key={video._id} video={video} />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <h2>No watch history</h2>
          <p>Videos you watch will appear here.</p>
        </div>
      )}
    </div>
  );
};

export default History;
