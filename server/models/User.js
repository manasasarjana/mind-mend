const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { 
    type: String, 
    enum: ['user', 'doctor', 'admin', 'assistant', 'researcher'], 
    default: 'user' 
  },
  gamification: {
    points: { type: Number, default: 0 },
    streak: { type: Number, default: 5 }, // Updated default streak value
    days: { type: Number, default: 7 }, // Added default days value
    lastActive: { type: Date, default: Date.now }
  }
});

module.exports = mongoose.model('User', UserSchema);