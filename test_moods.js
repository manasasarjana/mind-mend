const axios = require('axios');

async function testMoodsEndpoint() {
    try {
        // Test with the admin token we know works
        const response = await axios.get('http://localhost:5000/api/moods', {
            headers: {
                'x-auth-token': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyIjp7ImlkIjoiNjkzNTUzOTA0ZjU3ZWI4OWQzZGE4MzU0Iiwicm9sZSI6ImFkbWluIn0sImlhdCI6MTc2NTExNTM1MSwiZXhwIjoxNzY1MTE4OTUxfQ.ZQzNdbmTMgwLw-AHoPEACVwTHklLYIzPmG9-lWdWywk'
            }
        });

        console.log('Moods endpoint response:', response.data);
    } catch (error) {
        console.error('Moods endpoint error:', error.response ? .data || error.message);
    }
}

testMoodsEndpoint();