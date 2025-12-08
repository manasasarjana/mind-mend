const axios = require('axios');

async function testAuth() {
    try {
        // Test with the admin token we know works
        const response = await axios.post('http://localhost:5000/api/admin/broadcast', {
            subject: 'Test',
            body: 'Test'
        }, {
            headers: {
                'x-auth-token': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyIjp7ImlkIjoiNjkzNTUzOTA0ZjU3ZWI4OWQzZGE4MzU0Iiwicm9sZSI6ImFkbWluIn0sImlhdCI6MTc2NTExNTM1MSwiZXhwIjoxNzY1MTE4OTUxfQ.ZQzNdbmTMgwLw-AHoPEACVwTHklLYIzPmG9-lWdWywk'
            }
        });

        console.log('Auth test response:', response.data);
    } catch (error) {
        console.error('Auth test error:', error.response ? .data || error.message);
    }
}

testAuth();