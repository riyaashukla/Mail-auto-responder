const express = require('express');
const gmailService = require('../services/gmailService');
const router = express.Router();

// Initiate Google OAuth
router.get('/google', async (req, res) => {
    try {
        const authUrl = await gmailService.getAuthUrl();
        res.redirect(authUrl);
    } catch (error) {
        console.error('Error generating auth URL:', error);
        res.status(500).json({ error: 'Failed to initiate authentication' });
    }
});

// Handle OAuth callback
router.get('/callback', async (req, res) => {
    try {
        console.log('📥 OAuth callback received');
        console.log('Query parameters:', req.query);
        
        const { code, error, error_description } = req.query;
        
        // Check for OAuth errors
        if (error) {
            console.error('OAuth error:', error, error_description);
            return res.redirect('/dashboard?auth=error&message=' + encodeURIComponent(
                error_description || error
            ));
        }
        
        if (!code) {
            console.error('No authorization code provided');
            return res.redirect('/dashboard?auth=error&message=' + encodeURIComponent(
                'No authorization code received from Google'
            ));
        }

        console.log('🔄 Processing authorization code...');
        const result = await gmailService.handleCallback(code);
        
        console.log('✅ OAuth success for:', result.email);
        // Redirect to dashboard with success message
        res.redirect(`/dashboard?auth=success&email=${encodeURIComponent(result.email)}`);
    } catch (error) {
        console.error('❌ Auth callback error:', error);
        res.redirect('/dashboard?auth=error&message=' + encodeURIComponent(error.message));
    }
});

// Check authentication status
router.get('/status', async (req, res) => {
    try {
        const { email } = req.query;
        
        if (!email) {
            return res.json({ authenticated: false });
        }

        const tokens = await gmailService.getUserTokens(email);
        
        res.json({
            authenticated: !!tokens,
            email: tokens ? email : null
        });
    } catch (error) {
        console.error('Error checking auth status:', error);
        res.status(500).json({ error: 'Failed to check authentication status' });
    }
});

module.exports = router;
