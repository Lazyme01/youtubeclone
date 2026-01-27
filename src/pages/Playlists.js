import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  getPlaylists,
  createPlaylist,
  deletePlaylist
} from '../services/api';
import { FiPlus, FiTrash2 } from 'react-icons/fi';
import './Playlists.css';

const Playlists = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [playlists, setPlaylists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');

  /* ---------------- FETCH PLAYLISTS ---------------- */
  const fetchPlaylists = useCallback(async () => {
    try {
      const res = await getPlaylists();
      setPlaylists(res.data);
    } catch (error) {
      console.error('Error fetching playlists:', error);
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
    fetchPlaylists();
  }, [user, navigate, fetchPlaylists]);

  /* ---------------- CREATE PLAYLIST ---------------- */
  const handleCreatePlaylist = async (e) => {
    e.preventDefault();
    if (!newPlaylistName.trim()) return;

    try {
      await createPlaylist({ name: newPlaylistName });
      setNewPlaylistName('');
      setShowCreateForm(false);
      fetchPlaylists();
    } catch (error) {
      console.error('Error creating playlist:', error);
      alert('Error creating playlist');
    }
  };

  /* ---------------- DELETE PLAYLIST ---------------- */
  const handleDeletePlaylist = async (playlistId) => {
    if (!window.confirm('Are you sure you want to delete this playlist?')) return;

    try {
      await deletePlaylist(playlistId);
      fetchPlaylists();
    } catch (error) {
      console.error('Error deleting playlist:', error);
      alert('Error deleting playlist');
    }
  };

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
    <div className="playlists-page">
      <div className="page-header">
        <h1>Playlists</h1>
        <button
          onClick={() => setShowCreateForm(!showCreateForm)}
          className="btn btn-primary"
        >
          <FiPlus /> Create Playlist
        </button>
      </div>

      {showCreateForm && (
        <form onSubmit={handleCreatePlaylist} className="create-playlist-form">
          <input
            type="text"
            placeholder="Playlist name"
            value={newPlaylistName}
            onChange={(e) => setNewPlaylistName(e.target.value)}
            autoFocus
          />
          <div className="form-actions">
            <button type="submit" className="btn btn-primary">Create</button>
            <button
              type="button"
              onClick={() => {
                setShowCreateForm(false);
                setNewPlaylistName('');
              }}
              className="btn btn-secondary"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {playlists.length > 0 ? (
        <div className="playlists-grid">
          {playlists.map(playlist => (
            <div key={playlist._id} className="playlist-card">
              <Link
                to={`/playlist/${playlist._id}`}
                className="playlist-link"
              >
                <div className="playlist-thumbnail">
                  {playlist.videos?.length > 0 &&
                  playlist.videos[0]?.video?.thumbnailUrl ? (
                    <img
                      src={playlist.videos[0].video.thumbnailUrl}
                      alt={playlist.name}
                    />
                  ) : (
                    <div className="thumbnail-placeholder">
                      {playlist.videos?.length ? 'No Thumbnail' : 'Empty Playlist'}
                    </div>
                  )}
                </div>

                <div className="playlist-info">
                  <h3>{playlist.name}</h3>
                  <p>{playlist.videos?.length || 0} videos</p>
                </div>
              </Link>

              <button
                onClick={() => handleDeletePlaylist(playlist._id)}
                className="delete-btn"
                title="Delete playlist"
              >
                <FiTrash2 />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <h2>No playlists yet</h2>
          <p>Create a playlist to organize your favorite videos.</p>
        </div>
      )}
    </div>
  );
};

export default Playlists;
