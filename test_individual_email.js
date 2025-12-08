const axios = require('axios');

// Test the individual email endpoint
async function testIndividualEmail() {
    try {
        // You'll need to replace this with a valid admin token
        const adminToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyIjp7ImlkIjoiNjkzNTUzOTA0ZjU3ZWI4OWQzZGE4MzU0Iiwicm9sZSI6ImFkbWluIn0sImlhdCI6MTc2NTExNTM1MSwiZXhwIjoxNzY1MTE4OTUxfQ.ZQzNdbmTMgwLw-AHoPEACVwTHklLYIzPmG9-lWdWywk';

        // You'll need to replace this with a valid user ID
        const userId = 'USER_ID_HERE';

        const response = await axios.post(`http://localhost:5000/api/admin/email/${userId}`, {
            subject: 'Test Individual Email',
            body: 'This is a test individual email message'
        }, {
            headers: {
                'x-auth-token': adminToken
            }
        });

        console.log('Individual email response:', response.data);
    } catch (error) {
        console.error('Individual email error:', error.response ? .data || error.message);
    }
}

testIndividualEmail();