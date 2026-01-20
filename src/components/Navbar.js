import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FiMenu, FiSearch, FiUser, FiClock, FiHeart, FiList, FiLogOut, FiUpload } from 'react-icons/fi';
import './Navbar.css';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [showMenu, setShowMenu] = useState(false);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <div className="navbar-left">
          <button className="menu-btn" onClick={() => setShowMenu(!showMenu)}>
            <FiMenu />
          </button>
          <Link to="/" className="navbar-logo">
            <span className="logo-text">Streamify</span>
          </Link>
        </div>

        <form className="navbar-search" onSubmit={handleSearch}>
          <input
            type="text"
            placeholder="Search videos and channels..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
          <button type="submit" className="search-btn" title="Search">
            <FiSearch />
          </button>
        </form>

        <div className="navbar-right">
          {user ? (
            <>
              <Link to="/upload" className="nav-icon-btn" title="Upload Video">
                <FiUpload />
              </Link>
              <Link to="/history" className="nav-icon-btn" title="History">
                <FiClock />
              </Link>
              <Link to="/liked" className="nav-icon-btn" title="Liked Videos">
                <FiHeart />
              </Link>
              <Link to="/playlists" className="nav-icon-btn" title="Playlists">
                <FiList />
              </Link>
              <div className="user-menu">
                <Link to={`/channel/${user._id || user.id}`} className="user-avatar">
                  {user.avatar ? (
                    <img src={user.avatar} alt={user.username} />
                  ) : (
                    <span>{user.username?.[0]?.toUpperCase() || 'U'}</span>
                  )}
                </Link>
                <div className="dropdown-menu">
                  <Link to={`/channel/${user._id || user.id}`} className="dropdown-item">
                    <FiUser /> My Channel
                  </Link>
                  <Link to="/history" className="dropdown-item">
                    <FiClock /> Watch History
                  </Link>
                  <Link to="/liked" className="dropdown-item">
                    <FiHeart /> Liked Videos
                  </Link>
                  <Link to="/playlists" className="dropdown-item">
                    <FiList /> Playlists
                  </Link>
                  <button onClick={handleLogout} className="dropdown-item">
                    <FiLogOut /> Logout
                  </button>
                </div>
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline">Sign In</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;

