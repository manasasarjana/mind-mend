const express = require('express');
const router = express.Router();
const User = require('../models/User');
const auth = require('../middleware/auth');
const nodemailer = require('nodemailer'); // Add nodemailer for email notifications

// GET STATS (With Name & Mindful Minutes)
router.get('/stats', auth, async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password');
        res.json({
            name: user.name,
            streak: user.gamification.streak,
            points: user.gamification.points,
            mindfulMinutes: user.gamification.mindfulMinutes || 0,
            lastActive: user.gamification.lastActive
        });
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// LOG TIME
router.post('/log-time', auth, async (req, res) => {
    try {
        const { minutes } = req.body;
        const user = await User.findById(req.user.id);
        user.gamification.mindfulMinutes = (user.gamification.mindfulMinutes || 0) + minutes;
        user.gamification.points += Math.floor(minutes); 
        await user.save();
        res.json(user.gamification);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// Utility function to send email
async function sendEmail(to, subject, text) {
    const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: process.env.EMAIL_USER, // Set up environment variables for email
            pass: process.env.EMAIL_PASS
        }
    });

    await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to,
        subject,
        text
    });
}

// DAILY ACTION (Streak Update)
router.post('/action', auth, async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        const now = new Date();
        const lastActive = user.gamification.lastActive ? new Date(user.gamification.lastActive) : new Date(0);
        const diffDays = Math.ceil(Math.abs(now - lastActive) / (1000 * 60 * 60 * 24)); 

        let message = "Keep it up!";
        if (diffDays <= 1) {
             if (now.getDate() !== lastActive.getDate()) {
                 user.gamification.streak += 1;
                 user.gamification.points += 10;
                 message = "Streak Increased!";

                 // Send email notification for streak increase
                 await sendEmail(user.email, 'Streak Update', `Congratulations! Your streak is now ${user.gamification.streak}. Keep going!`);
             }
        } else {
            user.gamification.streak = 0; // Reset streak
            message = "Streak Reset!";

            // Send email notification for streak reset
            await sendEmail(user.email, 'Streak Reset', 'Your streak has been reset. Start again to build it up!');
        }

        user.gamification.lastActive = now;
        await user.save();
        res.json({ message, gamification: user.gamification });
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

module.exports = router;