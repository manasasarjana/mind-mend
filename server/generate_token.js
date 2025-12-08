const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
require('dotenv').config();

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/mindmend');

const User = require('./models/User');

async function generateAdminToken() {
    try {
        // Find an admin user
        const adminUser = await User.findOne({ role: 'admin' });

        if (adminUser) {
            console.log('Found admin user:', adminUser.email, adminUser._id);

            // Generate a valid token
            const payload = {
                user: {
                    id: adminUser._id,
                    role: adminUser.role
                }
            };

            const token = jwt.sign(payload, process.env.JWT_SECRET || 'secret', { expiresIn: '1h' });
            console.log('Generated token:', token);
        } else {
            console.log('No admin user found');
        }
    } catch (error) {
        console.error('Error:', error.message);
    } finally {
        mongoose.connection.close();
    }
}

generateAdminToken();