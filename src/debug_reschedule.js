const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();

// Define Schemas manually for standalone scripts absolute flaws
const RideSchema = new mongoose.Schema({
    riderId: mongoose.Schema.Types.ObjectId,
    time: String,
    date: Date,
    isRescheduledPending: Boolean,
    rescheduledTo: { date: Date, time: String }
});

const BookingSchema = new mongoose.Schema({
    rideId: mongoose.Schema.Types.ObjectId,
    status: String
});

const Ride = mongoose.models.Ride || mongoose.model('Ride', RideSchema);
const Booking = mongoose.models.Booking || mongoose.model('Booking', BookingSchema);

async function debug() {
    try {
        await mongoose.connect('mongodb://127.0.0.1:27017/blablabike'); // Standard local mongo setup or replace with env!
        console.log('Connected to DB');

        const ride = await Ride.findOne({ status: 'active' });
        if (!ride) {
            console.log('No active ride found');
            return;
        }

        console.log('Testing ride:', ride._id);
        const time = "11:00 AM"; // test time

        const confirmedBookings = await Booking.find({ rideId: ride._id, status: 'confirmed' });
        console.log('Confirmed bookings count:', confirmedBookings.length);

        if (confirmedBookings.length === 0) {
            ride.time = time;
            await ride.save();
            console.log('Rescheduled directly successfully');
        } else {
            ride.isRescheduledPending = true;
            ride.rescheduledTo = { date: ride.date, time };
            await ride.save();

            await Booking.updateMany(
                { _id: { $in: confirmedBookings.map(b => b._id) } },
                { status: 'pending_reschedule' }
            );
            console.log('Approval flow triggered successfully');
        }

        process.exit(0);

    } catch (err) {
        console.error('Debug crashed:', err);
        process.exit(1);
    }
}

debug();
