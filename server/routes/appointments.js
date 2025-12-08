const express = require('express');
const router = express.Router();
const Appointment = require('../models/Appointment');
const User = require('../models/User');
const Notification = require('../models/Notification'); // Add Notification model
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');
const nodemailer = require('nodemailer'); // Add nodemailer for email notifications

// Book appointment
router.post('/book', auth, async(req, res) => {
    try {
        const { doctorId, dateTime, notes } = req.body;

        // Validate doctor exists and has doctor role
        const doctor = await User.findById(doctorId);
        if (!doctor || doctor.role !== 'doctor') {
            return res.status(400).json({ msg: 'Invalid doctor' });
        }

        // Validate dateTime
        if (!dateTime) {
            return res.status(400).json({ msg: 'Date and time are required' });
        }

        // Create appointment
        const appointment = new Appointment({
            userId: req.user.id,
            doctorId,
            dateTime: new Date(dateTime),
            notes
        });

        await appointment.save();

        // Create notification for the doctor
        try {
            await Notification.create({
                userId: doctorId,
                type: 'appointment',
                title: 'New Appointment Request',
                message: `You have a new appointment request from ${req.user.name || 'a user'} for ${new Date(dateTime).toLocaleString()}`,
                relatedId: appointment._id,
                relatedModel: 'Appointment'
            });
            console.log(`Created appointment notification for doctor ${doctorId}`);
        } catch (notificationErr) {
            console.error('Failed to create appointment notification:', notificationErr);
        }

        // Populate user and doctor info
        try {
            await Appointment.populate(appointment, [
                { path: 'userId', select: 'name email' },
                { path: 'doctorId', select: 'name email' }
            ]);
            res.json(appointment);
        } catch (populateErr) {
            console.error('Population error:', populateErr);
            res.status(500).send('Server Error');
        }
    } catch (err) {
        console.error('Appointment Booking Error:', err.message);
        // More detailed error response
        if (err.name === 'ValidationError') {
            return res.status(400).json({ msg: 'Invalid data provided', error: err.message });
        }
        if (err.name === 'CastError') {
            return res.status(400).json({ msg: 'Invalid ID format', error: err.message });
        }
        res.status(500).json({ msg: 'Failed to book appointment', error: err.message });
    }
});

// Get user's appointments
router.get('/my-appointments', auth, async(req, res) => {
    try {
        const appointments = await Appointment.find({ userId: req.user.id })
            .sort({ dateTime: 1 });

        // Populate doctor info
        try {
            await Appointment.populate(appointments, [
                { path: 'doctorId', select: 'name' }
            ]);
            res.json(appointments);
        } catch (populateErr) {
            console.error('Population error:', populateErr);
            res.status(500).send('Server Error');
        }
    } catch (err) {
        console.error('Get Appointments Error:', err.message);
        res.status(500).json({ msg: 'Failed to fetch appointments', error: err.message });
    }
});

// Get doctor's schedule
router.get('/my-schedule', auth, roleCheck(['doctor']), async(req, res) => {
    try {
        const appointments = await Appointment.find({ doctorId: req.user.id })
            .sort({ dateTime: 1 });

        // Populate user info
        try {
            await Appointment.populate(appointments, [
                { path: 'userId', select: 'name' }
            ]);
            res.json(appointments);
        } catch (populateErr) {
            console.error('Population error:', populateErr);
            res.status(500).send('Server Error');
        }
    } catch (err) {
        console.error('Get Schedule Error:', err.message);
        res.status(500).json({ msg: 'Failed to fetch schedule', error: err.message });
    }
});

// Update appointment status
router.put('/:id/status', auth, async(req, res) => {
    try {
        const { status } = req.body;
        const appointment = await Appointment.findById(req.params.id);

        // Check if user is authorized to update this appointment
        if (req.user.role === 'doctor' && appointment.doctorId.toString() !== req.user.id) {
            return res.status(403).json({ msg: 'Not authorized to update this appointment' });
        }

        if (req.user.role === 'user' && appointment.userId.toString() !== req.user.id) {
            return res.status(403).json({ msg: 'Not authorized to update this appointment' });
        }

        // Only allow valid status transitions
        const validStatuses = ['pending', 'accepted', 'completed', 'cancelled'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ msg: 'Invalid status' });
        }

        const oldStatus = appointment.status;
        appointment.status = status;
        appointment.updatedAt = Date.now();
        await appointment.save();

        // Create notification for the user about status change
        let notificationTitle = '';
        let notificationMessage = '';

        if (status === 'accepted') {
            notificationTitle = 'Appointment Accepted';
            notificationMessage = `Your appointment with Dr. ${appointment.doctorId.name || 'your doctor'} has been accepted.`;
        } else if (status === 'completed') {
            notificationTitle = 'Appointment Completed';
            notificationMessage = `Your appointment with Dr. ${appointment.doctorId.name || 'your doctor'} has been marked as completed.`;
        } else if (status === 'cancelled') {
            notificationTitle = 'Appointment Cancelled';
            notificationMessage = `Your appointment with Dr. ${appointment.doctorId.name || 'your doctor'} has been cancelled.`;
        }

        if (notificationTitle) {
            try {
                await Notification.create({
                    userId: appointment.userId,
                    type: 'appointment',
                    title: notificationTitle,
                    message: notificationMessage,
                    relatedId: appointment._id,
                    relatedModel: 'Appointment'
                });
                console.log(`Created appointment status update notification for user ${appointment.userId}`);
            } catch (notificationErr) {
                console.error('Failed to create appointment status update notification:', notificationErr);
            }
        }

        // Populate user and doctor info
        try {
            await Appointment.populate(appointment, [
                { path: 'userId', select: 'name email' },
                { path: 'doctorId', select: 'name email' }
            ]);
            res.json(appointment);
        } catch (populateErr) {
            console.error('Population error:', populateErr);
            res.status(500).send('Server Error');
        }
    } catch (err) {
        console.error('Update Appointment Error:', err.message);
        if (err.name === 'CastError') {
            return res.status(400).json({ msg: 'Invalid appointment ID', error: err.message });
        }
        res.status(500).json({ msg: 'Failed to update appointment', error: err.message });
    }
});

// Cancel appointment (user only)
router.delete('/:id', auth, async(req, res) => {
    try {
        const appointment = await Appointment.findById(req.params.id);

        // Only users can cancel their own appointments
        if (req.user.role !== 'user' || appointment.userId.toString() !== req.user.id) {
            return res.status(403).json({ msg: 'Not authorized to cancel this appointment' });
        }

        // Only pending appointments can be cancelled
        if (appointment.status !== 'pending') {
            return res.status(400).json({ msg: 'Only pending appointments can be cancelled' });
        }

        appointment.status = 'cancelled';
        appointment.updatedAt = Date.now();
        await appointment.save();

        // Create notification for the doctor about cancellation
        try {
            await Notification.create({
                userId: appointment.doctorId,
                type: 'appointment',
                title: 'Appointment Cancelled',
                message: `An appointment request from ${appointment.userId.name || 'a user'} has been cancelled.`,
                relatedId: appointment._id,
                relatedModel: 'Appointment'
            });
            console.log(`Created appointment cancellation notification for doctor ${appointment.doctorId}`);
        } catch (notificationErr) {
            console.error('Failed to create appointment cancellation notification:', notificationErr);
        }

        res.json({ msg: 'Appointment cancelled successfully' });
    } catch (err) {
        console.error('Cancel Appointment Error:', err.message);
        if (err.name === 'CastError') {
            return res.status(400).json({ msg: 'Invalid appointment ID', error: err.message });
        }
        res.status(500).json({ msg: 'Failed to cancel appointment', error: err.message });
    }
});

// Get user's notifications
router.get('/notifications', auth, async(req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const skip = (page - 1) * limit;

        const notifications = await Notification.find({ userId: req.user.id })
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        const total = await Notification.countDocuments({ userId: req.user.id });

        res.json({
            notifications,
            totalPages: Math.ceil(total / limit),
            currentPage: page,
            total
        });
    } catch (err) {
        console.error('Get Notifications Error:', err.message);
        res.status(500).json({ msg: 'Failed to fetch notifications', error: err.message });
    }
});

// Mark notification as read
router.put('/notifications/:id/read', auth, async(req, res) => {
    try {
        const notification = await Notification.findById(req.params.id);

        // Check if user is authorized to update this notification
        if (notification.userId.toString() !== req.user.id) {
            return res.status(403).json({ msg: 'Not authorized to update this notification' });
        }

        notification.read = true;
        await notification.save();

        res.json({ msg: 'Notification marked as read' });
    } catch (err) {
        console.error('Mark Notification Read Error:', err.message);
        if (err.name === 'CastError') {
            return res.status(400).json({ msg: 'Invalid notification ID', error: err.message });
        }
        res.status(500).json({ msg: 'Failed to mark notification as read', error: err.message });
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

// Route for admin to send email to a specific user
router.post('/send-email', auth, async (req, res) => {
    try {
        const { userId, subject, message } = req.body;
        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({ msg: 'User not found' });
        }

        await sendEmail(user.email, subject, message);
        res.json({ msg: 'Email sent successfully' });
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

module.exports = router;