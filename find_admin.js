const mongoose = require('mongoose');
require('dotenv').config();

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/mindmend');

const User = require('./server/models/User');

async function findAdminUser() {
    try {
        // Find an admin user
        const adminUser = await User.findOne({ role: 'admin' });

        if (adminUser) {
            console.log('Found admin user:', adminUser.email, adminUser._id);
        } else {
            console.log('No admin user found');

            // Let's create one for testing
            const newUser = new User({
                name: 'Test Admin',
                email: 'admin@test.com',
                password: 'password123',
                role: 'admin'
            });

            await newUser.save();
            console.log('Created test admin user:', newUser.email, newUser._id);
        }
    } catch (error) {
        console.error('Error:', error.message);
    } finally {
        mongoose.connection.close();
    }
}

findAdminUser();