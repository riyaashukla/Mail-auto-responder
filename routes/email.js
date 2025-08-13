const express = require('express');
const { getDB } = require('../config/database');
const { ObjectId } = require('mongodb');
const router = express.Router();

// Get all email templates
router.get('/templates', async (req, res) => {
    try {
        const db = await getDB();
        const templates = await db.collection('templates').find({}).toArray();
        res.json(templates);
    } catch (error) {
        console.error('Error fetching templates:', error);
        res.status(500).json({ error: 'Failed to fetch templates' });
    }
});

// Create new email template
router.post('/templates', async (req, res) => {
    try {
        const { name, keywords, response, useAI = false, active = true } = req.body;

        if (!name || !keywords || !response) {
            return res.status(400).json({ error: 'Name, keywords, and response are required' });
        }

        const template = {
            name,
            keywords: Array.isArray(keywords) ? keywords : keywords.split(',').map(k => k.trim()),
            response,
            useAI: Boolean(useAI),
            active: Boolean(active),
            createdAt: new Date(),
            updatedAt: new Date()
        };

        const db = await getDB();
        const result = await db.collection('templates').insertOne(template);

        res.status(201).json({
            ...template,
            _id: result.insertedId
        });
    } catch (error) {
        console.error('Error creating template:', error);
        res.status(500).json({ error: 'Failed to create template' });
    }
});

// Update email template
router.put('/templates/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { name, keywords, response, useAI, active } = req.body;

        if (!ObjectId.isValid(id)) {
            return res.status(400).json({ error: 'Invalid template ID' });
        }

        const updateData = {
            updatedAt: new Date()
        };

        if (name) updateData.name = name;
        if (keywords) updateData.keywords = Array.isArray(keywords) ? keywords : keywords.split(',').map(k => k.trim());
        if (response) updateData.response = response;
        if (typeof useAI === 'boolean') updateData.useAI = useAI;
        if (typeof active === 'boolean') updateData.active = active;

        const db = await getDB();
        const result = await db.collection('templates').updateOne(
            { _id: new ObjectId(id) },
            { $set: updateData }
        );

        if (result.matchedCount === 0) {
            return res.status(404).json({ error: 'Template not found' });
        }

        res.json({ message: 'Template updated successfully' });
    } catch (error) {
        console.error('Error updating template:', error);
        res.status(500).json({ error: 'Failed to update template' });
    }
});

// Delete email template
router.delete('/templates/:id', async (req, res) => {
    try {
        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
            return res.status(400).json({ error: 'Invalid template ID' });
        }

        const db = await getDB();
        const result = await db.collection('templates').deleteOne({ _id: new ObjectId(id) });

        if (result.deletedCount === 0) {
            return res.status(404).json({ error: 'Template not found' });
        }

        res.json({ message: 'Template deleted successfully' });
    } catch (error) {
        console.error('Error deleting template:', error);
        res.status(500).json({ error: 'Failed to delete template' });
    }
});

// Get email statistics
router.get('/stats', async (req, res) => {
    try {
        const db = await getDB();
        
        const [
            totalProcessed,
            autoReplied,
            forwardedToSupport,
            recentActivity
        ] = await Promise.all([
            db.collection('processedEmails').countDocuments(),
            db.collection('processedEmails').countDocuments({ action: 'auto-replied' }),
            db.collection('processedEmails').countDocuments({ action: 'forwarded-to-support' }),
            db.collection('processedEmails')
                .find({})
                .sort({ processedAt: -1 })
                .limit(10)
                .toArray()
        ]);

        res.json({
            totalProcessed,
            autoReplied,
            forwardedToSupport,
            recentActivity
        });
    } catch (error) {
        console.error('Error fetching stats:', error);
        res.status(500).json({ error: 'Failed to fetch statistics' });
    }
});

// Get recent sent replies
router.get('/sent-replies', async (req, res) => {
    try {
        const db = await getDB();
        const limit = parseInt(req.query.limit) || 20;
        
        const replies = await db.collection('sentReplies')
            .find({})
            .sort({ sentAt: -1 })
            .limit(limit)
            .toArray();

        res.json(replies);
    } catch (error) {
        console.error('Error fetching sent replies:', error);
        res.status(500).json({ error: 'Failed to fetch sent replies' });
    }
});

// Get forwarded emails
router.get('/forwarded', async (req, res) => {
    try {
        const db = await getDB();
        const limit = parseInt(req.query.limit) || 20;
        
        const forwarded = await db.collection('forwardedEmails')
            .find({})
            .sort({ forwardedAt: -1 })
            .limit(limit)
            .toArray();

        res.json(forwarded);
    } catch (error) {
        console.error('Error fetching forwarded emails:', error);
        res.status(500).json({ error: 'Failed to fetch forwarded emails' });
    }
});

// Get all connected users with their status
router.get('/users', async (req, res) => {
    try {
        const db = await getDB();
        const users = await db.collection('users')
            .find({}, { projection: { email: 1, enabled: 1, createdAt: 1, lastChecked: 1 } })
            .toArray();

        res.json(users);
    } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({ error: 'Failed to fetch users' });
    }
});

// Toggle auto-responder for a user
router.post('/toggle/:email', async (req, res) => {
    try {
        const { email } = req.params;
        const { enabled } = req.body;

        if (typeof enabled !== 'boolean') {
            return res.status(400).json({ error: 'enabled field must be true or false' });
        }

        const db = await getDB();
        const result = await db.collection('users').updateOne(
            { email },
            { 
                $set: { 
                    enabled,
                    updatedAt: new Date()
                }
            }
        );

        if (result.matchedCount === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json({ 
            message: `Auto-responder ${enabled ? 'enabled' : 'disabled'} for ${email}`,
            email,
            enabled
        });
    } catch (error) {
        console.error('Error toggling user status:', error);
        res.status(500).json({ error: 'Failed to toggle user status' });
    }
});

module.exports = router;
