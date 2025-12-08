const mongoose = require('mongoose');
require('dotenv').config({ path: __dirname + '/server/.env' });

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("MongoDB Connected"))
    .catch(err => {
        console.log("MongoDB Connection Error:", err);
        process.exit(1);
    });

// Import the Notification model
const Notification = require('./server/models/Notification');

// Create a test bulk email notification
async function createTestNotification() {
    try {
        console.log('Creating test bulk email notification...');

        // First, let's get a user to send the notification to
        const User = require('./server/models/User');
        const users = await User.find({ role: 'user' }).limit(1);

        if (users.length === 0) {
            console.log('No users found in the database');
            process.exit(1);
        }

        const user = users[0];
        console.log(`Creating notification for user: ${user.name} (${user.email})`);

        // Create a bulk email notification
        const notification = new Notification({
            userId: user._id,
            type: 'bulk_email',
            title: 'Test Broadcast Notification',
            message: 'This is a test broadcast notification created manually for testing purposes.',
            relatedModel: null,
            relatedId: null
        });

        await notification.save();
        console.log('Test notification created successfully!');
        console.log('Notification ID:', notification._id);

        // Verify the notification was created
        const savedNotification = await Notification.findById(notification._id);
        console.log('Saved notification:', savedNotification);

        process.exit(0);
    } catch (error) {
        console.error('Failed to create test notification:', error);
        process.exit(1);
    }
}

// Run the test
createTestNotification();