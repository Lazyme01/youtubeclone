import React from 'react';
import { Link } from 'react-router-dom';
import './VideoCard.css';

const VideoCard = ({ video }) => {
  const formatViews = (views) => {
    if (views >= 1000000) return `${(views / 1000000).toFixed(1)}M`;
    if (views >= 1000) return `${(views / 1000).toFixed(1)}K`;
    return views;
  };

  const formatDate = (date) => {
    const now = new Date();
    const videoDate = new Date(date);
    const diff = now - videoDate;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days < 1) return 'Today';
    if (days < 7) return `${days} day${days > 1 ? 's' : ''} ago`;
    if (days < 30) return `${Math.floor(days / 7)} week${Math.floor(days / 7) > 1 ? 's' : ''} ago`;
    if (days < 365) return `${Math.floor(days / 30)} month${Math.floor(days / 30) > 1 ? 's' : ''} ago`;
    return `${Math.floor(days / 365)} year${Math.floor(days / 365) > 1 ? 's' : ''} ago`;
  };

  return (
    <Link to={`/video/${video._id}`} className="video-card">
      <div className="video-thumbnail">
        {video.thumbnailUrl ? (
          <img src={video.thumbnailUrl} alt={video.title} />
        ) : (
          <div className="thumbnail-placeholder">No Thumbnail</div>
        )}
      </div>
      <div className="video-info">
        <div className="video-channel-avatar">
          {video.owner?.avatar ? (
            <img src={video.owner.avatar} alt={video.owner.username} />
          ) : (
            <span>{video.owner?.username?.[0]?.toUpperCase() || 'U'}</span>
          )}
        </div>
        <div className="video-details">
          <h3 className="video-title">{video.title}</h3>
          <p className="video-channel">{video.owner?.username || 'Unknown'}</p>
          <p className="video-meta">
            {formatViews(video.views)} views • {formatDate(video.createdAt)}
          </p>
        </div>
      </div>
    </Link>
  );
};

export default VideoCard;

