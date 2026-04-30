const express = require('express');
const router = express.Router();
const passport = require('../config/passport');
const jwt = require('jsonwebtoken');

// Initiate GitHub OAuth
router.get('/github', passport.authenticate('github', {
  scope: ['user:email', 'repo', 'read:user'],
}));

// GitHub OAuth callback
router.get(
  '/github/callback',
  passport.authenticate('github', { session: false, failureRedirect: `${process.env.FRONTEND_URL}/login?error=auth_failed` }),
  (req, res) => {
    try {
      const token = jwt.sign(
        { userId: req.user.id, username: req.user.username },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
      );

      // Set HTTP-only cookie
      res.cookie('devpulse_token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      });

      res.redirect(`${process.env.FRONTEND_URL}/dashboard`);
    } catch (err) {
      console.error('Callback error:', err);
      res.redirect(`${process.env.FRONTEND_URL}/login?error=server_error`);
    }
  }
);

// Get current user
router.get('/me', require('../middleware/authMiddleware'), (req, res) => {
  const { id, username, avatar_url, email } = req.user;
  res.json({ id, username, avatar_url, email });
});

// Logout
router.post('/logout', (req, res) => {
  res.clearCookie('devpulse_token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  });
  res.json({ message: 'Logged out successfully' });
});

module.exports = router;