import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  getVideos,
  getVideo, 
  likeVideo, 
  dislikeVideo, 
  addToHistory,
  subscribe,
  getComments,
  createComment,
  deleteComment,
  getPlaylists,
  createPlaylist,
  addVideoToPlaylist,
  deleteVideo
} from '../services/api';
import { FiThumbsUp, FiThumbsDown, FiShare2, FiPlus, FiTrash2, FiEdit } from 'react-icons/fi';
import VideoCard from '../components/VideoCard';
import './VideoDetail.css';

const VideoDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [video, setVideo] = useState(null);
  const [comments, setComments] = useState([]);
  const [playlists, setPlaylists] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [showPlaylistMenu, setShowPlaylistMenu] = useState(false);
  const [loading, setLoading] = useState(true);
  const [relatedVideos, setRelatedVideos] = useState([]);
  const [isSubscribed, setIsSubscribed] = useState(false);

  useEffect(() => {
    fetchVideo();
    fetchComments();
    if (user) {
      fetchPlaylists();
      addToHistory(id).catch(console.error);
    }
  }, [id]);

  useEffect(() => {
    // Update subscription status when user or video changes
    if (user && video && video.owner) {
      const userId = user._id || user.id;
      const subscribers = video.owner.subscribers || [];
      const subscribed = subscribers.some(
        sub => {
          const subId = sub._id ? sub._id.toString() : sub.toString();
          return subId === userId.toString();
        }
      );
      setIsSubscribed(subscribed);
    } else if (!user) {
      setIsSubscribed(false);
    }
  }, [user, video]);

  const fetchVideo = async () => {
    try {
      const res = await getVideo(id);
      setVideo(res.data);
      fetchRelatedVideos(res.data.owner._id);
      
      // Check if user is subscribed to this channel
      if (user && res.data.owner) {
        const userId = user._id || user.id;
        const subscribers = res.data.owner.subscribers || [];
        const subscribed = subscribers.some(
          sub => {
            const subId = sub._id ? sub._id.toString() : sub.toString();
            return subId === userId.toString();
          }
        );
        setIsSubscribed(subscribed);
      }
    } catch (error) {
      console.error('Error fetching video:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchRelatedVideos = async (ownerId) => {
    try {
      const res = await getVideos();
      const related = res.data.filter(v => v.owner._id === ownerId && v._id !== id).slice(0, 10);
      setRelatedVideos(related);
    } catch (error) {
      console.error('Error fetching related videos:', error);
    }
  };

  const fetchComments = async () => {
    try {
      const res = await getComments(id);
      setComments(res.data);
    } catch (error) {
      console.error('Error fetching comments:', error);
    }
  };

  const fetchPlaylists = async () => {
    try {
      const res = await getPlaylists();
      setPlaylists(res.data);
    } catch (error) {
      console.error('Error fetching playlists:', error);
    }
  };

  const handleLike = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      await likeVideo(id);
      fetchVideo();
    } catch (error) {
      console.error('Error liking video:', error);
    }
  };

  const handleDislike = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      await dislikeVideo(id);
      fetchVideo();
    } catch (error) {
      console.error('Error disliking video:', error);
    }
  };

  const handleSubscribe = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      const res = await subscribe(video.owner._id);
      // Update subscription state immediately from response for instant UI feedback
      setIsSubscribed(res.data.subscribed);
      // Refetch video to get updated subscriber count and ensure consistency
      await fetchVideo();
    } catch (error) {
      console.error('Error subscribing:', error);
      alert('Error updating subscription. Please try again.');
    }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    if (!commentText.trim()) return;

    try {
      await createComment({ content: commentText, videoId: id });
      setCommentText('');
      fetchComments();
    } catch (error) {
      console.error('Error creating comment:', error);
    }
  };

  const handleCreatePlaylistAndAdd = async () => {
    if (!user) {
      navigate('/login');
      return;
    }

    const name = window.prompt('Enter a name for the new playlist:');
    if (!name || !name.trim()) {
      return;
    }

    try {
      const res = await createPlaylist({ name: name.trim() });
      const newPlaylist = res.data;
      await addVideoToPlaylist(newPlaylist._id, id);
      setShowPlaylistMenu(false);
      alert('Video added to new playlist!');
      // Refresh playlists so the new one appears in the list next time
      fetchPlaylists();
    } catch (error) {
      console.error('Error creating playlist:', error);
      alert('Error creating playlist');
    }
  };

  const handleShare = async () => {
    if (!video) return;
    const url = `${window.location.origin}/video/${id}`;
    const shareData = {
      title: video.title,
      text: video.description || video.title,
      url
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(url);
        alert('Video link copied to clipboard!');
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = url;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        alert('Video link copied to clipboard!');
      }
    } catch (error) {
      console.error('Error sharing video:', error);
    }
  };

  const handleAddToPlaylist = async (playlistId) => {
    try {
      await addVideoToPlaylist(playlistId, id);
      setShowPlaylistMenu(false);
      alert('Video added to playlist!');
    } catch (error) {
      console.error('Error adding to playlist:', error);
      alert('Error adding video to playlist');
    }
  };

  const handleDeleteVideo = async () => {
    if (!window.confirm('Are you sure you want to delete this video? This action cannot be undone.')) {
      return;
    }

    try {
      await deleteVideo(id);
      navigate('/');
    } catch (error) {
      console.error('Error deleting video:', error);
      alert('Error deleting video');
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm('Are you sure you want to delete this comment?')) {
      return;
    }

    try {
      await deleteComment(commentId);
      fetchComments();
    } catch (error) {
      console.error('Error deleting comment:', error);
      alert('Error deleting comment');
    }
  };

  const formatViews = (views) => {
    if (views >= 1000000) return `${(views / 1000000).toFixed(1)}M`;
    if (views >= 1000) return `${(views / 1000).toFixed(1)}K`;
    return views;
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  if (!video) {
    return <div className="error-container">Video not found</div>;
  }

  return (
    <div className="video-detail">
      <div className="video-detail-container">
        <div className="video-main">
          <div className="video-player">
            {video.videoUrl ? (
              <video controls src={video.videoUrl} className="video-element">
                Your browser does not support the video tag.
              </video>
            ) : (
              <div className="video-placeholder">No video available</div>
            )}
          </div>

            <div className="video-info-section">
            <div className="video-title-header">
              <h1 className="video-title">{video.title}</h1>
              {user && (user._id || user.id) === video.owner._id && (
                <div className="video-owner-actions">
                  <button
                    onClick={() => navigate(`/video/${id}/edit`)}
                    className="btn-icon"
                    title="Edit video"
                  >
                    <FiEdit />
                  </button>
                  <button
                    onClick={handleDeleteVideo}
                    className="btn-icon delete-btn"
                    title="Delete video"
                  >
                    <FiTrash2 />
                  </button>
                </div>
              )}
            </div>
            <div className="video-actions">
              <div className="video-stats">
                <span>{formatViews(video.views)} views</span>
                <span>•</span>
                <span>{new Date(video.createdAt).toLocaleDateString()}</span>
              </div>
              <div className="action-buttons">
                <button onClick={handleLike} className="action-btn">
                  <FiThumbsUp /> {formatViews(video.likes)}
                </button>
                <button onClick={handleDislike} className="action-btn">
                  <FiThumbsDown /> {formatViews(video.dislikes)}
                </button>
                <button onClick={handleShare} className="action-btn">
                  <FiShare2 /> Share
                </button>
                {user && (
                  <div className="playlist-menu-wrapper">
                    <button 
                      onClick={() => setShowPlaylistMenu(!showPlaylistMenu)} 
                      className="action-btn"
                    >
                      <FiPlus /> Save
                    </button>
                    {showPlaylistMenu && (
                      <div className="playlist-menu">
                        <button
                          className="playlist-menu-item"
                          onClick={handleCreatePlaylistAndAdd}
                        >
                          + Create new playlist
                        </button>
                        {playlists.length > 0 ? (
                          playlists.map(playlist => (
                            <button
                              key={playlist._id}
                              onClick={() => handleAddToPlaylist(playlist._id)}
                              className="playlist-menu-item"
                            >
                              {playlist.name}
                            </button>
                          ))
                        ) : (
                          <div className="playlist-menu-item">No playlists yet</div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="channel-info">
              <Link to={`/channel/${video.owner._id}`} className="channel-header">
                <div className="channel-avatar">
                  {video.owner.avatar ? (
                    <img src={video.owner.avatar} alt={video.owner.username} />
                  ) : (
                    <span>{video.owner.username?.[0]?.toUpperCase() || 'U'}</span>
                  )}
                </div>
                <div className="channel-details">
                  <h3>{video.owner.username}</h3>
                  <p>{video.owner.subscribers?.length || 0} subscribers</p>
                </div>
              </Link>
              {user && (user._id || user.id) !== video.owner._id && (
                <button
                  onClick={handleSubscribe}
                  className={`btn ${isSubscribed ? 'btn-secondary' : 'btn-primary'}`}
                >
                  {isSubscribed ? 'Subscribed' : 'Subscribe'}
                </button>
              )}
            </div>

            <div className="video-description">
              <p>{video.description || 'No description available.'}</p>
            </div>
          </div>

          <div className="comments-section">
            <h2>{comments.length} Comments</h2>
            {user ? (
              <form onSubmit={handleComment} className="comment-form">
                <textarea
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Add a comment..."
                  className="comment-input"
                  rows="3"
                />
                <button type="submit" className="btn btn-primary">Comment</button>
              </form>
            ) : (
              <p className="login-prompt">
                <Link to="/login">Sign in</Link> to comment
              </p>
            )}

            <div className="comments-list">
              {comments.map(comment => (
                <div key={comment._id} className="comment">
                  <div className="comment-avatar">
                    {comment.owner?.avatar ? (
                      <img src={comment.owner.avatar} alt={comment.owner.username} />
                    ) : (
                      <span>{comment.owner?.username?.[0]?.toUpperCase() || 'U'}</span>
                    )}
                  </div>
                  <div className="comment-content">
                    <div className="comment-header">
                      <span className="comment-author">{comment.owner?.username || 'Unknown'}</span>
                      <span className="comment-date">
                        {new Date(comment.createdAt).toLocaleDateString()}
                      </span>
                      {user && (user._id || user.id) === comment.owner?._id && (
                        <button
                          onClick={() => handleDeleteComment(comment._id)}
                          className="comment-delete-btn"
                          title="Delete comment"
                        >
                          <FiTrash2 />
                        </button>
                      )}
                    </div>
                    <p className="comment-text">{comment.content}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="video-sidebar">
          <h3>Related Videos</h3>
          <div className="related-videos">
            {relatedVideos.map(v => (
              <VideoCard key={v._id} video={v} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoDetail;

