import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { register, verifyOtp } from '../services/api';
import './Auth.css';

const Register = () => {
  const [formData, setFormData] = useState({ 
    username: '', 
    email: '', 
    password: '',
    confirmPassword: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState('form'); // 'form' | 'otp'
  const [otp, setOtp] = useState('');
  const [pendingEmail, setPendingEmail] = useState('');
  const { login: authLogin } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);

    try {
      const { confirmPassword, ...registerData } = formData;
      const res = await register(registerData);
      // Backend now sends only a message + email, no token.
      setPendingEmail(res.data.email);
      setStep('otp');
      setError('');
    } catch (error) {
      console.error('Registration error:', error);
      if (error.response) {
        setError(error.response.data?.message || `Error: ${error.response.status} ${error.response.statusText}`);
      } else if (error.request) {
        setError('Cannot connect to server. Make sure the backend is running on http://localhost:4000');
      } else {
        setError(error.message || 'Registration failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');

    if (!otp.trim()) {
      setError('Please enter the verification code');
      return;
    }

    setLoading(true);

    try {
      const res = await verifyOtp({ email: pendingEmail || formData.email, code: otp.trim() });
      authLogin(res.data.token, res.data.user);
      navigate('/');
    } catch (error) {
      console.error('OTP verification error:', error);
      if (error.response) {
        setError(error.response.data?.message || `Error: ${error.response.status} ${error.response.statusText}`);
      } else if (error.request) {
        setError('Cannot connect to server. Make sure the backend is running on http://localhost:4000');
      } else {
        setError(error.message || 'Verification failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        {step === 'form' ? (
          <>
            <h1>Sign Up</h1>
            <form onSubmit={handleSubmit}>
              {error && <div className="error-message">{error}</div>}
              <div className="form-group">
                <label>Username</label>
                <input
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  required
                  className="input"
                />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  className="input"
                />
              </div>
              <div className="form-group">
                <label>Password</label>
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  className="input"
                />
              </div>
              <div className="form-group">
                <label>Confirm Password</label>
                <input
                  type="password"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  required
                  className="input"
                />
              </div>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Creating account...' : 'Sign Up'}
              </button>
            </form>
            <p className="auth-footer">
              Already have an account? <Link to="/login">Sign in</Link>
            </p>
          </>
        ) : (
          <>
            <h1>Verify Email</h1>
            <p style={{ color: '#aaaaaa', marginBottom: '16px' }}>
              We sent a 6-digit verification code to <strong>{pendingEmail || formData.email}</strong>.
              Enter it below to activate your account.
            </p>
            <form onSubmit={handleVerifyOtp}>
              {error && <div className="error-message">{error}</div>}
              <div className="form-group">
                <label>Verification Code</label>
                <input
                  type="text"
                  name="otp"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  required
                  className="input"
                  placeholder="Enter 6-digit code"
                />
              </div>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Verifying...' : 'Verify & Continue'}
              </button>
            </form>
            <p className="auth-footer">
              Already verified? <Link to="/login">Sign in</Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
};

export default Register;

