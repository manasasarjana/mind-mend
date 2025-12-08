const axios = require('axios');
const jwt = require('jsonwebtoken');
require('dotenv').config();

async function testReportGeneration() {
    try {
        // Generate a valid user token
        const payload = {
            user: {
                id: '693553904f57eb89d3da8355', // Sample user ID
                role: 'patient'
            }
        };

        const token = jwt.sign(payload, process.env.JWT_SECRET || 'secret', { expiresIn: '1h' });

        // Test the report generation endpoint
        const response = await axios.post('http://localhost:5000/api/reports/generate', {}, {
            headers: {
                'x-auth-token': token
            }
        });

        console.log('Report generation response:', response.data);
    } catch (error) {
        console.error('Report generation error:', error.response ? .data || error.message);
    }
}

testReportGeneration();