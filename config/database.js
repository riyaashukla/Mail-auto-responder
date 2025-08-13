const { MongoClient } = require('mongodb');

let db = null;
let client = null;

async function connectDB() {
    try {
        if (db) {
            return db;
        }

        client = new MongoClient(process.env.MONGODB_URI);
        await client.connect();
        
        db = client.db('gmail-auto-responder');
        console.log('Connected to MongoDB Atlas');
        
        // Create indexes for better performance
        await createIndexes();
        
        return db;
    } catch (error) {
        console.error('MongoDB connection error:', error);
        process.exit(1);
    }
}

async function createIndexes() {
    try {
        const db = await getDB();
        
        // Index on email templates for faster lookup
        await db.collection('templates').createIndex({ "keywords": 1 });
        
        // Index on processed emails to avoid duplicates
        await db.collection('processedEmails').createIndex({ "messageId": 1 }, { unique: true });
        
        // Index on user tokens
        await db.collection('users').createIndex({ "email": 1 }, { unique: true });
        
        console.log('Database indexes created');
    } catch (error) {
        console.error('Error creating indexes:', error);
    }
}

async function getDB() {
    if (!db) {
        await connectDB();
    }
    return db;
}

async function closeDB() {
    if (client) {
        await client.close();
        db = null;
        client = null;
    }
}

module.exports = {
    connectDB,
    getDB,
    closeDB
};
