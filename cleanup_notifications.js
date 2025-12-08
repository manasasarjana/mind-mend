const mongoose = require('mongoose');
require('dotenv').config({ path: __dirname + '/server/.env' });

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("MongoDB Connected"))
    .catch(err => {
        console.log("MongoDB Connection Error:", err);
        process.exit(1);
    });

// Define the correct Notification model
const NotificationSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    type: {
        type: String,
        enum: ['appointment', 'bulk_email', 'report_ready', 'system'],
        required: true
    },
    title: {
        type: String,
        required: true
    },
    message: {
        type: String,
        required: true
    },
    read: {
        type: Boolean,
        default: false
    },
    relatedId: {
        type: mongoose.Schema.Types.ObjectId,
        refPath: 'relatedModel'
    },
    relatedModel: {
        type: String,
        enum: ['Appointment', 'User', 'Report']
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const Notification = mongoose.model('Notification', NotificationSchema);

// Clean up old notifications with incorrect structure
async function cleanupNotifications() {
    try {
        console.log('Cleaning up notifications...');

        // Delete notifications with incorrect structure (those with recipient/sender fields)
        const result = await Notification.deleteMany({
            $or: [
                { recipient: { $exists: true } },
                { sender: { $exists: true } }
            ]
        });

        console.log(`Deleted ${result.deletedCount} notifications with incorrect structure`);

        // Count remaining notifications
        const count = await Notification.countDocuments();
        console.log(`Remaining notifications: ${count}`);

        // Show sample of remaining notifications
        const samples = await Notification.find().sort({ createdAt: -1 }).limit(5);
        console.log('Sample remaining notifications:');
        samples.forEach(notification => {
            console.log(`- Type: ${notification.type}, Title: "${notification.title}", User: ${notification.userId}`);
        });

        console.log('Cleanup completed successfully!');
        process.exit(0);
    } catch (error) {
        console.error('Cleanup failed:', error);
        process.exit(1);
    }
}

// Run the cleanup
cleanupNotifications();