const axios = require('axios');
const jwt = require('jsonwebtoken');
require('dotenv').config();

async function comprehensiveTest() {
    try {
        console.log('Starting comprehensive test of both features...\n');

        // 1. Test broadcast functionality
        console.log('1. Testing broadcast functionality...');
        const broadcastResponse = await axios.post('http://localhost:5000/api/admin/broadcast', {
            subject: 'Comprehensive Test Broadcast',
            body: 'This is a test broadcast from the comprehensive test suite.'
        }, {
            headers: {
                'x-auth-token': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyIjp7ImlkIjoiNjkzNTUzOTA0ZjU3ZWI4OWQzZGE4MzU0Iiwicm9sZSI6ImFkbWluIn0sImlhdCI6MTc2NTExNTM1MSwiZXhwIjoxNzY1MTE4OTUxfQ.ZQzNdbmTMgwLw-AHoPEACVwTHklLYIzPmG9-lWdWywk'
            }
        });

        console.log('Broadcast response:', broadcastResponse.data);
        console.log('✅ Broadcast functionality is working!\n');

        // 2. Test report generation functionality
        console.log('2. Testing report generation functionality...');

        // Generate a valid patient token
        const patientPayload = {
            user: {
                id: '693553904f57eb89d3da8355', // Sample patient ID
                role: 'patient'
            }
        };

        const patientToken = jwt.sign(patientPayload, process.env.JWT_SECRET || 'secret', { expiresIn: '1h' });

        const reportResponse = await axios.post('http://localhost:5000/api/reports/generate', {}, {
            headers: {
                'x-auth-token': patientToken
            }
        });

        console.log('Report generation response:', reportResponse.data);
        console.log('✅ Report generation functionality is working!\n');

        // 3. Test report status checking (if we got a task ID)
        if (reportResponse.data && reportResponse.data.task_id) {
            console.log('3. Testing report status checking...');

            // Wait a moment for the report to be processed
            await new Promise(resolve => setTimeout(resolve, 3000));

            const statusResponse = await axios.get(`http://localhost:5000/api/reports/result/${reportResponse.data.task_id}`, {
                headers: {
                    'x-auth-token': patientToken
                }
            });

            console.log('Report status response:', statusResponse.data);
            console.log('✅ Report status checking is working!\n');
        }

        console.log('🎉 All tests passed! Both features are working correctly.');
    } catch (error) {
        console.error('❌ Test failed:', error.response ? .data || error.message);
    }
}

comprehensiveTest();