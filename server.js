require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const cron = require('node-cron');

const authRoutes = require('./routes/auth');
const emailRoutes = require('./routes/email');
const gmailService = require('./services/gmailService');
const { connectDB } = require('./config/database');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static('public'));

// Connect to MongoDB
connectDB();

// Routes
app.use('/auth', authRoutes);
app.use('/api/email', emailRoutes);

// Root route - serve static HTML
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Dashboard route
app.get('/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

// Templates route
app.get('/templates', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'templates.html'));
});

// Activity route
app.get('/activity', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'activity.html'));
});

// Cron job to check emails every 2 minutes
cron.schedule('*/2 * * * *', async () => {
    console.log('Checking for new emails...');
    try {
        await gmailService.processNewEmails();
    } catch (error) {
        console.error('Error in email processing cron job:', error);
    }
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Something went wrong!' });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'Route not found' });
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Gmail Auto Responder is active!`);
});

module.exports = app;
