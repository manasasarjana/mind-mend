const axios = require('axios');

// Test script to verify notification system
async function testNotifications() {
    try {
        console.log('Testing notification system...');

        // 1. Get all users
        console.log('\\n1. Fetching all users...');
        const usersResponse = await axios.get('http://localhost:5000/api/debug/users');
        console.log('Users found:', usersResponse.data.length);
        console.log('Sample users:', usersResponse.data.slice(0, 3));

        // 2. Get all notifications
        console.log('\\n2. Fetching all notifications...');
        const notificationsResponse = await axios.get('http://localhost:5000/api/debug/notifications');
        console.log('Total notifications:', notificationsResponse.data.length);

        // Group notifications by type
        const notificationsByType = {};
        notificationsResponse.data.forEach(notification => {
            if (!notificationsByType[notification.type]) {
                notificationsByType[notification.type] = 0;
            }
            notificationsByType[notification.type]++;
        });

        console.log('Notifications by type:', notificationsByType);

        // Look for bulk email notifications specifically
        const bulkEmailNotifications = notificationsResponse.data.filter(n => n.type === 'bulk_email');
        console.log(`Found ${bulkEmailNotifications.length} bulk email notifications`);

        if (bulkEmailNotifications.length > 0) {
            console.log('Sample bulk email notifications:');
            bulkEmailNotifications.slice(0, 3).forEach(notification => {
                console.log(`- Title: "${notification.title}", Message: "${notification.message}", User: ${notification.userId}, Read: ${notification.read}`);
            });
        }

        // Show sample notifications
        console.log('\nSample notifications:');
        notificationsResponse.data.slice(0, 5).forEach(notification => {
            console.log(`- Type: ${notification.type}, Title: "${notification.title}", User: ${notification.userId}, Read: ${notification.read}`);
            console.log(`  Full notification:`, JSON.stringify(notification, null, 2));
        });

        // 3. Test notifications for first user
        if (usersResponse.data.length > 0) {
            const firstUser = usersResponse.data[0];
            console.log(`\\n3. Fetching notifications for user ${firstUser._id}...`);
            const userNotificationsResponse = await axios.get(`http://localhost:5000/api/debug/notifications/user/${firstUser._id}`);
            console.log(`User ${firstUser._id} has ${userNotificationsResponse.data.length} notifications`);

            // Show unread notifications for this user
            const unreadNotifications = userNotificationsResponse.data.filter(n => !n.read);
            console.log(`User ${firstUser._id} has ${unreadNotifications.length} unread notifications`);

            if (unreadNotifications.length > 0) {
                console.log('Sample unread notifications:');
                unreadNotifications.slice(0, 3).forEach(notification => {
                    console.log(`- Type: ${notification.type}, Title: "${notification.title}", Message: "${notification.message}"`);
                });
            }
        }

        console.log('\\nTest completed successfully!');
    } catch (error) {
        console.error('Test failed:', error.message);
        if (error.response) {
            console.error('Response data:', error.response.data);
            console.error('Response status:', error.response.status);
        }
    }
}

testNotifications();