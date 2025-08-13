const axios = require('axios');

class AIService {
    constructor() {
        this.apiKey = process.env.GEMINI_API_KEY;
        this.baseUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent';
    }

    async enhanceResponse(originalResponse) {
        try {
            if (!this.apiKey) {
                console.log('Gemini API key not configured, using original response');
                return originalResponse;
            }

            const prompt = `Please enhance this professional email response to make it sound more natural and friendly while maintaining professionalism. Keep the core message the same but improve the tone and flow:

"${originalResponse}"

Enhanced response:`;

            const response = await axios.post(
                `${this.baseUrl}?key=${this.apiKey}`,
                {
                    contents: [{
                        parts: [{
                            text: prompt
                        }]
                    }]
                },
                {
                    headers: {
                        'Content-Type': 'application/json'
                    }
                }
            );

            if (response.data && response.data.candidates && response.data.candidates[0]) {
                const enhancedText = response.data.candidates[0].content.parts[0].text.trim();
                console.log('Response enhanced using AI');
                return enhancedText;
            }

            return originalResponse;

        } catch (error) {
            console.error('Error enhancing response with AI:', error.message);
            return originalResponse; // Fallback to original response
        }
    }

    async generateResponseFromKeywords(keywords, context = '') {
        try {
            if (!this.apiKey) {
                return null;
            }

            const prompt = `Generate a professional email auto-response based on these keywords: ${keywords.join(', ')}
            ${context ? `Context: ${context}` : ''}
            
            Please create a helpful, professional response that addresses the likely intent behind these keywords. Keep it concise and actionable.
            
            Response:`;

            const response = await axios.post(
                `${this.baseUrl}?key=${this.apiKey}`,
                {
                    contents: [{
                        parts: [{
                            text: prompt
                        }]
                    }]
                },
                {
                    headers: {
                        'Content-Type': 'application/json'
                    }
                }
            );

            if (response.data && response.data.candidates && response.data.candidates[0]) {
                return response.data.candidates[0].content.parts[0].text.trim();
            }

            return null;

        } catch (error) {
            console.error('Error generating AI response:', error.message);
            return null;
        }
    }

    async categorizeEmail(subject, body) {
        try {
            if (!this.apiKey) {
                return 'general';
            }

            const prompt = `Categorize this email into one of these categories: support, sales, billing, general, spam, complaint, inquiry, feedback

            Subject: ${subject}
            Body: ${body.substring(0, 500)}...

            Category:`;

            const response = await axios.post(
                `${this.baseUrl}?key=${this.apiKey}`,
                {
                    contents: [{
                        parts: [{
                            text: prompt
                        }]
                    }]
                },
                {
                    headers: {
                        'Content-Type': 'application/json'
                    }
                }
            );

            if (response.data && response.data.candidates && response.data.candidates[0]) {
                const category = response.data.candidates[0].content.parts[0].text.trim().toLowerCase();
                return category;
            }

            return 'general';

        } catch (error) {
            console.error('Error categorizing email:', error.message);
            return 'general';
        }
    }
}

module.exports = new AIService();
