import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { searchAll } from '../services/api';
import VideoCard from '../components/VideoCard';
import './SearchResults.css';

const SearchResults = () => {
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || '';

  const [results, setResults] = useState({ videos: [], channels: [] });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');

  /* ---------------- FETCH SEARCH RESULTS ---------------- */
  const fetchSearchResults = useCallback(async () => {
    if (!query) return;

    setLoading(true);
    try {
      const res = await searchAll(query);
      setResults(res.data);
    } catch (error) {
      console.error('Error searching:', error);
    } finally {
      setLoading(false);
    }
  }, [query]);

  /* ---------------- EFFECT ---------------- */
  useEffect(() => {
    if (query) {
      fetchSearchResults();
    } else {
      setResults({ videos: [], channels: [] });
      setLoading(false);
    }
  }, [query, fetchSearchResults]);

  /* ---------------- UI STATES ---------------- */
  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Searching...</p>
      </div>
    );
  }

  if (!query) {
    return (
      <div className="search-results-page">
        <div className="empty-search">
          <h2>Enter a search query</h2>
          <p>Search for videos or channels</p>
        </div>
      </div>
    );
  }

  const { videos, channels } = results;
  const hasResults = videos.length > 0 || channels.length > 0;

  /* ---------------- JSX ---------------- */
  return (
    <div className="search-results-page">
      <div className="search-header">
        <h1>Search Results for "{query}"</h1>
        <div className="result-counts">
          {videos.length > 0 && <span>{videos.length} videos</span>}
          {channels.length > 0 && <span>{channels.length} channels</span>}
        </div>
      </div>

      {!hasResults ? (
        <div className="no-results">
          <h2>No results found</h2>
          <p>Try different keywords or check your spelling</p>
        </div>
      ) : (
        <>
          <div className="search-tabs">
            <button
              className={`tab ${activeTab === 'all' ? 'active' : ''}`}
              onClick={() => setActiveTab('all')}
            >
              All ({videos.length + channels.length})
            </button>
            <button
              className={`tab ${activeTab === 'videos' ? 'active' : ''}`}
              onClick={() => setActiveTab('videos')}
            >
              Videos ({videos.length})
            </button>
            <button
              className={`tab ${activeTab === 'channels' ? 'active' : ''}`}
              onClick={() => setActiveTab('channels')}
            >
              Channels ({channels.length})
            </button>
          </div>

          <div className="search-content">
            {(activeTab === 'all' || activeTab === 'videos') && videos.length > 0 && (
              <div className="results-section">
                {activeTab === 'all' && <h2>Videos</h2>}
                <div className="video-grid">
                  {videos.map(video => (
                    <VideoCard key={video._id} video={video} />
                  ))}
                </div>
              </div>
            )}

            {(activeTab === 'all' || activeTab === 'channels') && channels.length > 0 && (
              <div className="results-section">
                {activeTab === 'all' && <h2>Channels</h2>}
                <div className="channels-grid">
                  {channels.map(channel => (
                    <Link
                      key={channel._id}
                      to={`/channel/${channel._id}`}
                      className="channel-card"
                    >
                      <div className="channel-avatar-large">
                        {channel.avatar ? (
                          <img src={channel.avatar} alt={channel.username} />
                        ) : (
                          <span>{channel.username?.[0]?.toUpperCase() || 'U'}</span>
                        )}
                      </div>
                      <div className="channel-info">
                        <h3>{channel.username}</h3>
                        <p>{channel.subscribers?.length || 0} subscribers</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default SearchResults;
