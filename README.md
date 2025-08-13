# Gmail Auto Responder

An intelligent Gmail auto-responder that automatically responds to emails based on keyword matching or forwards them to support when human attention is needed. Enhanced with Gemini AI for natural-sounding responses.

## Features

- 🤖 **AI-Enhanced Responses**: Uses Google Gemini AI to make auto-replies sound natural
- 🔍 **Smart Keyword Matching**: Automatically detects email intent using customizable keywords
- 📧 **Auto-Reply System**: Sends predefined responses instantly when matches are found
- 🔄 **Support Forwarding**: Forwards unmatched emails to support team with "Needs human response" tag
- 📊 **Analytics Dashboard**: Monitor email processing activity and statistics
- 🎛️ **Template Management**: Easy-to-use interface for managing response templates
- ⚡ **Real-time Processing**: Checks for new emails every 2 minutes
- 🌐 **Web Dashboard**: Clean, responsive interface for management

## Tech Stack

- **Backend**: Node.js, Express.js
- **Database**: MongoDB Atlas
- **Authentication**: Google OAuth 2.0
- **AI**: Google Gemini AI
- **Frontend**: EJS, Bootstrap 5
- **Email**: Gmail API
- **Deployment**: Vercel (frontend) + Render (backend)

## Setup Instructions

### 1. Clone Repository

```bash
git clone <repository-url>
cd gmail-auto-responder
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Environment Configuration

Copy `.env` file and update the credentials:

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# Google OAuth 2.0 Credentials
GOOGLE_CLIENT_ID=your-client-id
GOOGLE_CLIENT_SECRET=your-client-secret
GOOGLE_REDIRECT_URI=http://localhost:3000/auth/callback

# MongoDB Connection
MONGODB_URI=your-mongodb-connection-string

# Gemini AI API
GEMINI_API_KEY=your-gemini-api-key

# Email Configuration
SUPPORT_EMAIL=support@yourcompany.com

# Security
SESSION_SECRET=your-super-secret-key-change-this-in-production
```

### 4. Google Cloud Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Enable Gmail API
4. Create OAuth 2.0 credentials
5. Add authorized redirect URI: `http://localhost:3000/auth/callback`

### 5. MongoDB Setup

1. Create account at [MongoDB Atlas](https://cloud.mongodb.com/)
2. Create a new cluster
3. Get connection string
4. Update `MONGODB_URI` in `.env`

### 6. Gemini AI Setup

1. Go to [Google AI Studio](https://makersuite.google.com/)
2. Create API key
3. Update `GEMINI_API_KEY` in `.env`

### 7. Run Application

```bash
# Development mode
npm run dev

# Production mode
npm start
```

Visit `http://localhost:3000` to access the application.

## Usage

### 1. Connect Gmail Account

1. Visit the dashboard
2. Click "Connect Gmail Account"
3. Authorize the application

### 2. Create Templates

1. Go to Templates page
2. Click "Add Template"
3. Set name, keywords, and response
4. Enable AI enhancement if desired
5. Save template

### 3. Monitor Activity

- Dashboard shows real-time statistics
- Activity page shows detailed email processing logs
- Templates can be activated/deactivated as needed

## Auto-Reply Logic

```
New Email Received
        ↓
   Check Keywords
        ↓
    Match Found? 
   ↙         ↘
  Yes         No
   ↓           ↓
Send Auto-Reply  Forward to Support
   ↓           ↓
Mark as Read   Mark as Read
```

## API Endpoints

### Authentication
- `GET /auth/google` - Initiate OAuth
- `GET /auth/callback` - OAuth callback
- `GET /auth/status` - Check auth status

### Templates
- `GET /api/email/templates` - List templates
- `POST /api/email/templates` - Create template
- `PUT /api/email/templates/:id` - Update template
- `DELETE /api/email/templates/:id` - Delete template

### Analytics
- `GET /api/email/stats` - Email statistics
- `GET /api/email/sent-replies` - Sent replies log
- `GET /api/email/forwarded` - Forwarded emails log

## Database Collections

### templates
```json
{
  "_id": "ObjectId",
  "name": "String",
  "keywords": ["Array of strings"],
  "response": "String",
  "useAI": "Boolean",
  "active": "Boolean",
  "createdAt": "Date",
  "updatedAt": "Date"
}
```

### users
```json
{
  "_id": "ObjectId",
  "email": "String",
  "tokens": "Object (OAuth tokens)",
  "lastChecked": "Date",
  "createdAt": "Date"
}
```

### processedEmails
```json
{
  "_id": "ObjectId",
  "messageId": "String",
  "userEmail": "String",
  "from": "String",
  "subject": "String",
  "processedAt": "Date",
  "action": "String (auto-replied | forwarded-to-support)"
}
```

## Deployment

### Vercel (Frontend)
1. Connect GitHub repository
2. Set build command: `npm run build`
3. Deploy

### Render (Backend)
1. Connect GitHub repository
2. Set build command: `npm install`
3. Set start command: `npm start`
4. Add environment variables
5. Deploy

## Security Features

- OAuth 2.0 authentication
- Environment variable configuration
- Input validation
- Rate limiting (recommended to add)
- HTTPS enforcement (in production)

## Contributing

1. Fork the repository
2. Create feature branch
3. Make changes
4. Test thoroughly
5. Submit pull request

## License

MIT License - see LICENSE file for details.

## Support

For support, email support@yourcompany.com or create an issue on GitHub.

## Changelog

### v1.0.0
- Initial release
- Basic auto-reply functionality
- AI enhancement with Gemini
- Web dashboard
- Template management
- Support forwarding
