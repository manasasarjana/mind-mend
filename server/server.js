require('dotenv').config({ path: __dirname + '/.env' });
console.log('Environment variables loaded:');
console.log('MONGO_URI:', process.env.MONGO_URI);
console.log('JWT_SECRET:', process.env.JWT_SECRET);

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const axios = require('axios');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

// MODELS
const User = require('./models/User');
const Mood = require('./models/Mood');
const Journal = require('./models/Journal');
const Message = require('./models/Message');
const Notification = require('./models/Notification'); // Add Notification model

// MIDDLEWARE
const auth = require('./middleware/auth');
const roleCheck = require('./middleware/roleCheck');

const app = express();
app.use(express.json());
app.use(cors());

// --------------------------------------
// CONNECT MONGO
// --------------------------------------
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("MongoDB Connected"))
    .catch(err => {
        console.log("MongoDB Connection Error:", err);
        console.log("Starting server without database connection...");
    });

// --------------------------------------
// STREAK HELPER
// --------------------------------------
const updateStreak = async(userId) => {
    try {
        const user = await User.findById(userId);
        if (!user) return null;

        const now = new Date();
        const last = user.gamification.lastActive ? new Date(user.gamification.lastActive) : new Date(0);
        
        // Calculate the difference in days using UTC dates for accuracy
        const utc1 = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
        const utc2 = Date.UTC(last.getFullYear(), last.getMonth(), last.getDate());
        const diffDays = Math.floor(Math.abs(utc1 - utc2) / (1000 * 60 * 60 * 24));

        if (diffDays === 1) {
            user.gamification.streak += 1;
            user.gamification.points += 10;
        } else if (diffDays > 1) {
            user.gamification.streak = 1;
        }
        // If diffDays is 0, it's the same day - no change to streak

        user.gamification.lastActive = now;
        await user.save();
        return user.gamification;
    } catch (err) {
        console.error("Streak Error:", err);
    }
};

// --------------------------------------
// AUTH ROUTES
// --------------------------------------
app.post('/api/auth/register', async(req, res) => {
    const { name, email, password, role } = req.body;
    try {
        // Check if database is connected
        if (mongoose.connection.readyState !== 1) {
            // Mock registration without database
            console.log("Database not connected, using mock registration");
            const validRole = ['user', 'doctor', 'admin'].includes(role) ? role : 'user';
            const token = jwt.sign({ user: { id: 'mock_user_id', role: validRole } }, process.env.JWT_SECRET, { expiresIn: '1d' });
            return res.json({ token, role: validRole });
        }

        let user = await User.findOne({ email });
        if (user) return res.status(400).json({ msg: 'User already exists' });

        const validRole = ['user', 'doctor', 'admin'].includes(role) ? role : 'user';

        const salt = await bcrypt.genSalt(10);
        const hashed = await bcrypt.hash(password, salt);

        user = new User({
            name,
            email,
            password: hashed,
            role: validRole,
            gamification: { streak: 1, points: 10, lastActive: new Date(), mindfulMinutes: 0 }
        });

        await user.save();

        const payload = { user: { id: user.id, role: user.role } };
        const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1d' });

        res.json({ token, role: user.role });
    } catch (err) {
        res.status(500).send("Server Error");
    }
});

app.post('/api/auth/login', async(req, res) => {
    const { email, password } = req.body;
    try {
        // Check if database is connected
        if (mongoose.connection.readyState !== 1) {
            // Mock login without database
            console.log("Database not connected, using mock login");
            const token = jwt.sign({ user: { id: 'mock_user_id', role: 'user' } }, process.env.JWT_SECRET, { expiresIn: '1d' });
            return res.json({ token, role: 'user' });
        }

        const user = await User.findOne({ email });
        if (!user) return res.status(400).json({ msg: "Invalid Credentials" });

        // Reject admin and doctor credentials on main login
        if (user.role === 'admin') return res.status(400).json({ msg: "Admins must use the admin login portal" });
        if (user.role === 'doctor') return res.status(400).json({ msg: "Doctors must use the doctor login portal" });

        const match = await bcrypt.compare(password, user.password);
        if (!match) return res.status(400).json({ msg: "Invalid Credentials" });

        const payload = { user: { id: user.id, role: user.role } };
        const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1d' });

        res.json({ token, role: user.role });
    } catch (err) {
        res.status(500).send("Server Error");
    }
});

// --------------------------------------
// ROLE-SPECIFIC LOGIN ROUTES
// --------------------------------------
app.post('/api/auth/admin-login', async(req, res) => {
    const { email, password } = req.body;
    try {
        let user = await User.findOne({ email, role: 'admin' });
        if (!user) return res.status(400).json({ msg: 'Invalid Admin Credentials' });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ msg: 'Invalid Admin Credentials' });

        const payload = { user: { id: user.id, role: user.role } };
        jwt.sign(payload, process.env.JWT_SECRET || 'secret', { expiresIn: 36000 }, (err, token) => {
            res.json({ token, role: user.role });
        });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

app.post('/api/auth/doctor-login', async(req, res) => {
    const { email, password } = req.body;
    try {
        let user = await User.findOne({ email, role: 'doctor' });
        if (!user) return res.status(400).json({ msg: 'Invalid Doctor Credentials' });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ msg: 'Invalid Doctor Credentials' });

        const payload = { user: { id: user.id, role: user.role } };
        jwt.sign(payload, process.env.JWT_SECRET || 'secret', { expiresIn: 36000 }, (err, token) => {
            res.json({ token, role: user.role });
        });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// --------------------------------------
// MOODS
// --------------------------------------
app.post('/api/moods', auth, async(req, res) => {
    try {
        // Check if database is connected
        if (mongoose.connection.readyState !== 1) {
            // Mock mood saving without database
            console.log("Database not connected, using mock mood saving");
            return res.json({ msg: "Mood Saved", stats: { streak: 6, points: 160 } });
        }

        const mood = new Mood({ user: req.user.id, mood: req.body.mood });
        await mood.save();

        const stats = await updateStreak(req.user.id);

        res.json({ msg: "Mood Saved", stats });
    } catch (err) {
        res.status(500).send("Server Error");
    }
});

app.get('/api/moods', auth, async(req, res) => {
    try {
        // Check if database is connected
        if (mongoose.connection.readyState !== 1) {
            // Mock moods retrieval without database
            console.log("Database not connected, using mock moods");
            return res.json([
                { mood: "Happy", date: new Date() },
                { mood: "Calm", date: new Date(Date.now() - 86400000) },
                { mood: "Energetic", date: new Date(Date.now() - 172800000) }
            ]);
        }

        const moods = await Mood.find({ user: req.user.id }).sort({ date: -1 }).limit(7);
        res.json(moods.reverse());
    } catch (err) {
        res.status(500).send("Server Error");
    }
});

// --------------------------------------
// JOURNAL WITH ML
// --------------------------------------
app.post('/api/journal', auth, async(req, res) => {
    try {
        let analysis = { sentiment_score: 0, affirmation: "Keep writing!" };

        try {
            const ml = await axios.post("http://localhost:8000/analyze-journal", { text: req.body.text });
            analysis = ml.data;
        } catch {
            console.log("ML Service Offline");
        }

        // Check if database is connected
        if (mongoose.connection.readyState !== 1) {
            // Mock journal entry without database
            console.log("Database not connected, using mock journal entry");
            const mockEntry = {
                _id: 'mock_journal_id',
                user: req.user.id,
                text: req.body.text,
                sentimentScore: analysis.sentiment_score,
                affirmation: analysis.affirmation,
                date: new Date()
            };
            return res.json(mockEntry);
        }

        const entry = new Journal({
            user: req.user.id,
            text: req.body.text,
            sentimentScore: analysis.sentiment_score,
            affirmation: analysis.affirmation
        });

        await entry.save();
        await updateStreak(req.user.id);

        res.json(entry);
    } catch (err) {
        res.status(500).send("Server Error");
    }
});

// --------------------------------------
// USER DASHBOARD DATA
// --------------------------------------
app.get('/api/user/stats', auth, async(req, res) => {
    try {
        // Check if database is connected
        if (mongoose.connection.readyState !== 1) {
            // Mock user stats without database
            console.log("Database not connected, using mock user stats");
            return res.json({
                name: "Mock User",
                streak: 5,
                points: 150,
                mindfulMinutes: 30,
                journalCount: 12,
                latestMood: "Happy"
            });
        }

        const user = await User.findById(req.user.id).select("gamification name");
        const journalCount = await Journal.countDocuments({ user: req.user.id });
        const latestMood = await Mood.findOne({ user: req.user.id }).sort({ date: -1 });

        res.json({
            name: user.name,
            streak: user.gamification.streak,
            points: user.gamification.points,
            mindfulMinutes: user.gamification.mindfulMinutes || 0,
            journalCount,
            latestMood: latestMood ? latestMood.mood : "N/A"
        });
    } catch (err) {
        res.status(500).send("Server Error");
    }
});

app.get('/api/user/latest-broadcast', auth, async(req, res) => {
    try {
        // Check if database is connected
        if (mongoose.connection.readyState !== 1) {
            // Mock broadcast without database
            console.log("Database not connected, using mock broadcast");
            return res.json({
                _id: 'static_broadcast',
                subject: 'Welcome to MindMend',
                body: 'We are excited to have you on our platform. Remember to take care of your mental wellness every day.'
            });
        }

        // For now, we'll return a static message
        // In a real implementation, this would fetch the latest admin broadcast from the database
        res.json({
            _id: 'static_broadcast',
            subject: 'Welcome to MindMend',
            body: 'We are excited to have you on our platform. Remember to take care of your mental wellness every day.'
        });
    } catch (err) {
        res.status(500).send("Server Error");
    }
});

// --------------------------------------
// ADMIN ROUTES
// --------------------------------------
app.get('/api/admin/users', auth, roleCheck(['admin']), async(req, res) => {
    const users = await User.find().select("-password");
    res.json(users);
});

app.get('/api/admin/stats', auth, roleCheck(['admin']), async(req, res) => {
    const totalUsers = await User.countDocuments();
    const activeDoctors = await User.countDocuments({ role: 'doctor' });
    const journals = await Journal.countDocuments();

    res.json({
        totalUsers,
        activeDoctors,
        totalJournals: journals,
        systemHealth: "OK"
    });
});

// DEBUG: Get all users
app.get('/api/debug/users', async(req, res) => {
    try {
        const users = await User.find().select('_id email name role');
        res.json(users);
    } catch (err) {
        console.error('Debug users error:', err);
        res.status(500).json({ msg: 'Failed to fetch users', error: err.message });
    }
});

// DEBUG: Get notifications for a specific user
app.get('/api/debug/notifications/user/:userId', async(req, res) => {
    try {
        const { userId } = req.params;
        const notifications = await Notification.find({ userId }).sort({ createdAt: -1 });
        res.json(notifications);
    } catch (err) {
        console.error('Debug user notifications error:', err);
        res.status(500).json({ msg: 'Failed to fetch user notifications', error: err.message });
    }
});

// DEBUG: Get all notifications
app.get('/api/debug/notifications', async(req, res) => {
    try {
        const notifications = await Notification.find().sort({ createdAt: -1 }).limit(100);
        res.json(notifications);
    } catch (err) {
        console.error('Debug notifications error:', err);
        res.status(500).json({ msg: 'Failed to fetch notifications', error: err.message });
    }
});

// BROADCAST EMAILS
app.post('/api/admin/broadcast', auth, roleCheck(['admin']), async(req, res) => {
    try {
        const { subject, body } = req.body;
        console.log('Broadcast request received:', { subject, body });

        const users = await User.find().select("email _id");
        console.log(`Found ${users.length} users for broadcast`);

        const response = await axios.post("http://localhost:8000/send-bulk-emails", {
            emails: users.map(u => u.email),
            subject,
            body
        });
        console.log('Bulk email service response:', response.data);

        // Create notifications for all users about the broadcast
        const notificationPromises = users.map(user =>
            Notification.create({
                userId: user._id,
                type: 'bulk_email',
                title: 'New Announcement',
                message: `You have a new announcement: ${subject}`,
                relatedModel: null, // No specific related model for broadcast notifications
                relatedId: null
            }).catch(err => {
                console.error(`Failed to create notification for user ${user._id}:`, err);
                return null;
            })
        );

        // Execute all notification creations in parallel
        const results = await Promise.all(notificationPromises);
        const successfulNotifications = results.filter(result => result !== null);
        console.log(`Successfully created ${successfulNotifications.length} notifications out of ${users.length} users`);

        res.json({...response.data, message: `${response.data.message} and notifications sent to all users.` });
    } catch (err) {
        console.error("Broadcast Error:", err);
        res.status(500).json({ msg: "Broadcast Failed", error: err.message });
    }
});

// INDIVIDUAL EMAIL
app.post('/api/admin/email/:userId', auth, roleCheck(['admin']), async(req, res) => {
    try {
        const { userId } = req.params;
        const { subject, body } = req.body;
        console.log('Individual email request received:', { userId, subject, body });

        // Find the user by ID
        const user = await User.findById(userId).select("email name");
        if (!user) {
            return res.status(404).json({ msg: "User not found" });
        }

        // Send email directly to the ML service
        const response = await axios.post("http://localhost:8000/send-bulk-emails", {
            emails: [user.email],
            subject,
            body
        });
        console.log('Individual email service response:', response.data);

        // Create notification for the user
        try {
            await Notification.create({
                userId: user._id,
                type: 'bulk_email',
                title: 'Message from Admin',
                message: `You have received a message from admin: ${subject}`,
                relatedModel: null,
                relatedId: null
            });
            console.log(`Successfully created notification for user ${user._id}`);
        } catch (notificationErr) {
            console.error(`Failed to create notification for user ${user._id}:`, notificationErr);
        }

        res.json({
            ...response.data,
            message: `Email sent successfully to ${user.name} (${user.email}).`
        });
    } catch (err) {
        console.error("Individual Email Error:", err);
        res.status(500).json({
            msg: "Failed to send email",
            error: err.message
        });
    }
});
// --------------------------------------
// DOCTOR ROUTES
// --------------------------------------
app.get('/api/doctor/patients', auth, roleCheck(['doctor', 'admin']), async(req, res) => {
    const patients = await User.find({ role: "user" });

    const output = await Promise.all(
        patients.map(async p => {
            const journal = await Journal.findOne({ user: p._id }).sort({ date: -1 });
            const mood = await Mood.findOne({ user: p._id }).sort({ date: -1 });

            return {
                _id: p._id,
                name: p.name,
                email: p.email,
                lastMood: mood ? mood.mood : "N/A",
                sentiment: journal ? journal.sentimentScore : 0,
                status: journal && journal.sentimentScore < -0.5 ? "High Risk" : "Stable"
            };
        })
    );

    res.json(output);
});

// Get all doctors (for appointment booking)
app.get('/api/doctors', auth, async(req, res) => {
    try {
        const doctors = await User.find({ role: 'doctor' }).select('name email');
        res.json(doctors);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Get patient file (for doctor dashboard)
app.get('/api/doctor/patient/:id/file', auth, roleCheck(['doctor', 'admin']), async(req, res) => {
    try {
        const patientId = req.params.id;

        // Verify the patient exists and has user role
        const patient = await User.findById(patientId).select('-password');
        if (!patient || patient.role !== 'user') {
            return res.status(404).json({ msg: 'Patient not found' });
        }

        // Get patient's journal entries
        const journals = await Journal.find({ user: patientId }).sort({ date: -1 });

        // Get patient's mood entries
        const moods = await Mood.find({ user: patientId }).sort({ date: -1 });

        // For now, we'll create mock reports
        // In a real implementation, these would be fetched from a reports collection
        const reports = [{
            date: new Date(),
            summary: 'This is a sample report summary for the patient.',
            wellnessScore: 85
        }];

        res.json({
            patientDetails: patient,
            journals,
            moods,
            reports
        });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// --------------------------------------
// CHAT ROUTE
// --------------------------------------
app.post('/api/chat', auth, async(req, res) => {
    try {
        const response = await axios.post("http://localhost:8000/chat-response", {
            message: req.body.message
        });

        res.json(response.data);
    } catch {
        res.status(500).send("Chat ML Error");
    }
});

// --------------------------------------
// REPORT GENERATION ROUTES
// --------------------------------------
app.post('/api/reports/generate', auth, async(req, res) => {
    try {
        // Fetch user's journal entries for the past week
        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

        const journalEntries = await Journal.find({
            user: req.user.id,
            date: { $gte: oneWeekAgo }
        }).sort({ date: -1 });

        // Extract text from journal entries
        const journalTexts = journalEntries.map(entry => entry.text);

        // Trigger the ML service to generate the report
        const mlResponse = await axios.post('http://localhost:8000/trigger-report', {
            user_id: req.user.id,
            journal_entries: journalTexts
        });

        res.json({ task_id: mlResponse.data.task_id, message: 'Report generation started' });
    } catch (err) {
        console.error('Report Generation Error:', err.message);
        res.status(500).send('Report Generation Failed');
    }
});

app.get('/api/reports/result/:taskId', auth, async(req, res) => {
    try {
        const { taskId } = req.params;

        // Query the ML service for the report status
        const mlResponse = await axios.get(`http://localhost:8000/report-status/${taskId}`);

        res.json(mlResponse.data);
    } catch (err) {
        console.error('Report Result Error:', err.message);
        res.status(500).send('Failed to fetch report result');
    }
});

// --------------------------------------
// GAMIFICATION ROUTES
// --------------------------------------
app.use('/api/gamification', require('./routes/gamification'));

// --------------------------------------
// APPOINTMENT ROUTES
// --------------------------------------
app.use('/api/appointments', require('./routes/appointments'));

// --------------------------------------
// START SERVER
// --------------------------------------
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on PORT ${PORT}`));