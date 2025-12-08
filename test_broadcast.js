const axios = require('axios');

// Test the broadcast endpoint
async function testBroadcast() {
    try {
        const response = await axios.post('http://localhost:5000/api/admin/broadcast', {
            subject: 'Test Broadcast',
            body: 'This is a test broadcast message'
        }, {
            headers: {
                'x-auth-token': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyIjp7ImlkIjoiNjkzNTUzOTA0ZjU3ZWI4OWQzZGE4MzU0Iiwicm9sZSI6ImFkbWluIn0sImlhdCI6MTc2NTExNTM1MSwiZXhwIjoxNzY1MTE4OTUxfQ.ZQzNdbmTMgwLw-AHoPEACVwTHklLYIzPmG9-lWdWywk'
            }
        });

        console.log('Broadcast response:', response.data);
    } catch (error) {
        console.error('Broadcast error:', error.response ? .data || error.message);
    }
}

testBroadcast();