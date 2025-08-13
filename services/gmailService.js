const { google } = require('googleapis');
const { getDB } = require('../config/database');
const aiService = require('./aiService');

class GmailService {
    constructor() {
        this.oauth2Client = new google.auth.OAuth2(
            process.env.GOOGLE_CLIENT_ID,
            process.env.GOOGLE_CLIENT_SECRET,
            process.env.GOOGLE_REDIRECT_URI
        );
    }

    async getAuthUrl() {
        const scopes = [
            'https://www.googleapis.com/auth/gmail.readonly',
            'https://www.googleapis.com/auth/gmail.send',
            'https://www.googleapis.com/auth/gmail.modify',
            'https://www.googleapis.com/auth/userinfo.email'
        ];

        return this.oauth2Client.generateAuthUrl({
            access_type: 'offline',
            scope: scopes,
            prompt: 'consent'
        });
    }

    async handleCallback(code) {
        try {
            console.log('🔑 Processing OAuth callback with code:', code ? 'Present' : 'Missing');
            
            if (!code) {
                throw new Error('Authorization code not provided');
            }

            // Exchange authorization code for tokens
            console.log('🔄 Exchanging code for tokens...');
            const { tokens } = await this.oauth2Client.getToken(code);
            
            if (!tokens) {
                console.error('❌ No tokens received from Google after exchange.');
                throw new Error('Token exchange failed. No tokens received.');
            }

            console.log('✅ Token exchange successful. Received tokens:', {
                access_token: tokens.access_token ? 'Exists' : 'Missing',
                refresh_token: tokens.refresh_token ? 'Exists' : 'Missing',
                scope: tokens.scope
            });

            this.oauth2Client.setCredentials(tokens);

            // Get user info
            console.log('👤 Fetching user profile...');
            const gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });
            const profile = await gmail.users.getProfile({ userId: 'me' });
            console.log('✅ User profile fetched:', profile.data.emailAddress);

            // Store tokens in database
            await this.storeUserTokens(profile.data.emailAddress, tokens);
            console.log('💾 Tokens stored in database');

            return {
                email: profile.data.emailAddress,
                tokens: tokens
            };
        } catch (error) {
            console.error('❌ OAuth callback error:', error);
            throw new Error(`Authentication failed: ${error.message}`);
        }
    }

    async storeUserTokens(email, tokens) {
        const db = await getDB();
        await db.collection('users').replaceOne(
            { email },
            { 
                email, 
                tokens, 
                enabled: true, // Default enabled when connecting
                lastChecked: new Date(),
                createdAt: new Date()
            },
            { upsert: true }
        );
    }

    async getUserTokens(email) {
        const db = await getDB();
        const user = await db.collection('users').findOne({ email });
        return user ? user.tokens : null;
    }

    async processNewEmails() {
        const db = await getDB();
        const users = await db.collection('users').find({}).toArray();

        for (const user of users) {
            try {
                // Check if auto-responder is enabled for this user
                if (!user.enabled) {
                    console.log(`📵 Auto-responder disabled for ${user.email} - skipping`);
                    continue;
                }
                
                console.log(`✅ Auto-responder enabled for ${user.email} - processing emails`);
                await this.processUserEmails(user);
            } catch (error) {
                console.error(`Error processing emails for ${user.email}:`, error);
            }
        }
    }

    async processUserEmails(user) {
        this.oauth2Client.setCredentials(user.tokens);
        const gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });

        // Get today's date in YYYY/MM/DD format for Gmail query
        const today = new Date();
        const todayStr = today.getFullYear() + '/' + 
                        String(today.getMonth() + 1).padStart(2, '0') + '/' + 
                        String(today.getDate()).padStart(2, '0');
        
        // Get unread emails from today only
        const query = `is:unread -from:me after:${todayStr}`;
        console.log(`🔍 Searching emails for ${user.email} with query: ${query}`);
        
        const response = await gmail.users.messages.list({
            userId: 'me',
            q: query,
            maxResults: 10
        });

        if (!response.data.messages) {
            console.log(`📭 No new emails from today for ${user.email}`);
            return;
        }

        console.log(`📬 Found ${response.data.messages.length} emails from today for ${user.email}`);
        
        for (const message of response.data.messages) {
            try {
                await this.processEmail(gmail, message.id, user.email);
            } catch (error) {
                console.error(`Error processing email ${message.id}:`, error);
            }
        }
    }

    async processEmail(gmail, messageId, userEmail) {
        const db = await getDB();

        // Check if already processed
        const processed = await db.collection('processedEmails').findOne({ messageId });
        if (processed) {
            return;
        }

        // Get email details
        const email = await gmail.users.messages.get({
            userId: 'me',
            id: messageId,
            format: 'full'
        });

        const headers = email.data.payload.headers;
        const subject = headers.find(h => h.name === 'Subject')?.value || '';
        const from = headers.find(h => h.name === 'From')?.value || '';
        const to = headers.find(h => h.name === 'To')?.value || '';

        // Get email body
        const body = this.extractEmailBody(email.data.payload);

        // Check for template match
        const template = await this.findMatchingTemplate(subject, body);

        if (template) {
            // Send auto-reply
            await this.sendAutoReply(gmail, from, subject, template, userEmail);
            console.log(`Auto-reply sent for email: ${subject}`);
        } else {
            // Forward to support team
            await this.forwardToSupport(gmail, {
                from,
                to,
                subject,
                body,
                messageId
            }, userEmail);
            console.log(`Email forwarded to support: ${subject}`);
        }

        // Mark as processed
        await db.collection('processedEmails').insertOne({
            messageId,
            userEmail,
            from,
            subject,
            processedAt: new Date(),
            action: template ? 'auto-replied' : 'forwarded-to-support'
        });

        // Mark email as read
        await gmail.users.messages.modify({
            userId: 'me',
            id: messageId,
            resource: {
                removeLabelIds: ['UNREAD']
            }
        });
    }

    extractEmailBody(payload) {
        let body = '';

        if (payload.body && payload.body.data) {
            body = Buffer.from(payload.body.data, 'base64').toString('utf-8');
        } else if (payload.parts) {
            for (const part of payload.parts) {
                if (part.mimeType === 'text/plain' && part.body.data) {
                    body += Buffer.from(part.body.data, 'base64').toString('utf-8');
                }
            }
        }

        return body;
    }

    async findMatchingTemplate(subject, body) {
        const db = await getDB();
        const templates = await db.collection('templates').find({ active: true }).toArray();

        const emailText = `${subject} ${body}`.toLowerCase();

        for (const template of templates) {
            const keywords = template.keywords || [];
            const hasMatch = keywords.some(keyword => 
                emailText.includes(keyword.toLowerCase())
            );

            if (hasMatch) {
                return template;
            }
        }

        return null;
    }

    async sendAutoReply(gmail, to, originalSubject, template, userEmail) {
        try {
            // Use AI to enhance the response if enabled
            let responseBody = template.response;
            if (template.useAI) {
                responseBody = await aiService.enhanceResponse(template.response);
            }

            const subject = `Re: ${originalSubject}`;
            const message = this.createEmailMessage(to, subject, responseBody, userEmail);

            await gmail.users.messages.send({
                userId: 'me',
                resource: {
                    raw: message
                }
            });

            // Log the sent reply
            const db = await getDB();
            await db.collection('sentReplies').insertOne({
                to,
                subject,
                body: responseBody,
                templateId: template._id,
                sentAt: new Date(),
                userEmail
            });

        } catch (error) {
            console.error('Error sending auto-reply:', error);
            throw error;
        }
    }

    async forwardToSupport(gmail, emailData, userEmail) {
        try {
            const supportEmail = process.env.SUPPORT_EMAIL;
            if (!supportEmail) {
                console.log('No support email configured');
                return;
            }

            const subject = `[NEEDS HUMAN RESPONSE] ${emailData.subject}`;
            const body = `
This email requires human attention:

Original From: ${emailData.from}
Original To: ${emailData.to}
Original Subject: ${emailData.subject}

Original Message:
${emailData.body}

---
Auto-forwarded by Gmail Auto Responder
User: ${userEmail}
Timestamp: ${new Date().toISOString()}
`;

            const message = this.createEmailMessage(supportEmail, subject, body, userEmail);

            await gmail.users.messages.send({
                userId: 'me',
                resource: {
                    raw: message
                }
            });

            // Log the forwarded email
            const db = await getDB();
            await db.collection('forwardedEmails').insertOne({
                originalFrom: emailData.from,
                forwardedTo: supportEmail,
                subject,
                forwardedAt: new Date(),
                userEmail,
                originalMessageId: emailData.messageId
            });

        } catch (error) {
            console.error('Error forwarding to support:', error);
            throw error;
        }
    }

    createEmailMessage(to, subject, body, from) {
        const message = [
            `From: ${from}`,
            `To: ${to}`,
            `Subject: ${subject}`,
            '',
            body
        ].join('\n');

        return Buffer.from(message).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }
}

module.exports = new GmailService();
