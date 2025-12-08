const mongoose = require('mongoose');
require('dotenv').config();

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/mindmend');

const User = require('./server/models/User');

async function findUserById() {
    try {
        // Find the user with the ID we're using
        const user = await User.findById('693553904f57eb89d3da8355');

        if (user) {
            console.log('Found user:', user.email, user._id, user.role);
        } else {
            console.log('No user found with that ID');

            // Let's find any patient user
            const patientUser = await User.findOne({ role: 'patient' });
            if (patientUser) {
                console.log('Found a patient user:', patientUser.email, patientUser._id, patientUser.role);
            } else {
                console.log('No patient user found');
            }
        }
    } catch (error) {
        console.error('Error:', error.message);
    } finally {
        mongoose.connection.close();
    }
}

findUserById();