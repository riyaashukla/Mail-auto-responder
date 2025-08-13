require('dotenv').config();
const { connectDB, getDB } = require('../config/database');

const defaultTemplates = [
    {
        name: "Pricing Inquiry",
        keywords: ["pricing", "cost", "price", "quote", "how much", "rates", "fees", "charges"],
        response: `Thank you for your interest in our services!

We'd be happy to provide you with pricing information. Our rates vary depending on your specific needs and requirements.

To give you an accurate quote, could you please provide:
- Project scope or requirements
- Timeline expectations  
- Any specific features you need

One of our team members will get back to you within 24 hours with detailed pricing information.

Best regards,
The Team`,
        useAI: true,
        active: true
    },
    {
        name: "Support Request",
        keywords: ["help", "support", "problem", "issue", "bug", "error", "not working", "broken"],
        response: `Thank you for contacting our support team!

We've received your request and our technical team will review it shortly. 

For faster resolution, please make sure to include:
- Detailed description of the issue
- Steps to reproduce the problem
- Any error messages you're seeing
- Your account information (if applicable)

Our average response time is 4-6 hours during business hours.

Best regards,
Support Team`,
        useAI: true,
        active: true
    },
    {
        name: "General Inquiry",
        keywords: ["information", "details", "learn more", "tell me", "about", "services", "company"],
        response: `Thank you for reaching out to us!

We appreciate your interest in our company and services. We'd be happy to provide you with more information.

You can find detailed information about our services on our website, or feel free to reply to this email with specific questions you'd like us to address.

We'll make sure to get back to you with comprehensive information within 24 hours.

Best regards,
The Team`,
        useAI: true,
        active: true
    },
    {
        name: "Partnership/Collaboration",
        keywords: ["partnership", "collaborate", "business opportunity", "work together", "joint venture", "alliance"],
        response: `Thank you for your interest in exploring a potential partnership with us!

We're always open to discussing meaningful collaboration opportunities that can benefit both parties.

To better understand your proposal, could you please share:
- Details about your company/organization
- The type of partnership you're envisioning
- Potential mutual benefits
- Your timeline for this collaboration

We'll review your information and schedule a call to discuss further if there's a good fit.

Best regards,
Business Development Team`,
        useAI: true,
        active: true
    },
    {
        name: "Demo Request",
        keywords: ["demo", "demonstration", "show me", "trial", "test", "preview", "walkthrough"],
        response: `Thank you for your interest in seeing our product in action!

We'd be delighted to show you how our solution can benefit your organization.

To schedule a personalized demo:
- Please let us know your preferred time/date
- Share a bit about your current challenges
- Let us know who else should join the demo

Our product specialists will prepare a tailored demonstration focusing on your specific use case.

Looking forward to showing you what we can do!

Best regards,
Sales Team`,
        useAI: true,
        active: true
    }
];

async function seedTemplates() {
    try {
        console.log('Connecting to database...');
        await connectDB();
        
        const db = await getDB();
        const templatesCollection = db.collection('templates');
        
        // Clear existing templates (optional)
        await templatesCollection.deleteMany({});
        console.log('Cleared existing templates');
        
        // Insert default templates
        for (const template of defaultTemplates) {
            template.createdAt = new Date();
            template.updatedAt = new Date();
            
            const result = await templatesCollection.insertOne(template);
            console.log(`Created template: ${template.name} (ID: ${result.insertedId})`);
        }
        
        console.log(`Successfully created ${defaultTemplates.length} default templates`);
        process.exit(0);
        
    } catch (error) {
        console.error('Error seeding templates:', error);
        process.exit(1);
    }
}

// Run if called directly
if (require.main === module) {
    seedTemplates();
}

module.exports = { seedTemplates, defaultTemplates };
