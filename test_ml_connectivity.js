const axios = require('axios');

async function testMLService() {
    try {
        // Test connectivity to ML service
        const response = await axios.get('http://localhost:8000/docs');
        console.log('ML Service is reachable:', response.status);

        // Test the send-bulk-emails endpoint directly
        const emailResponse = await axios.post('http://localhost:8000/send-bulk-emails', {
            emails: ['test@example.com'],
            subject: 'Test',
            body: 'Test message'
        });

        console.log('Direct email endpoint test:', emailResponse.data);
    } catch (error) {
        console.error('ML Service test failed:', error.message);
    }
}

testMLService();