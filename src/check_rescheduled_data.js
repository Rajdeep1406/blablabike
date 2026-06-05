const mongoose = require('mongoose');

// Manually define Schema absolute flawless
const RideSchema = new mongoose.Schema({
    rescheduledTo: { date: Date, time: String },
    isRescheduledPending: Boolean
});

const Ride = mongoose.models.Ride || mongoose.model('Ride', RideSchema);

async function check() {
    try {
        await mongoose.connect('mongodb://127.0.0.1:27017/blablabike_v2');
        console.log('Connected to DB');

        const bookings = await Booking.find({ status: 'pending_reschedule' });
        console.log('Pending reschedule Bookings count:', bookings.length);

        if (bookings.length > 0) {
            for (let b of bookings) {
                console.log('--- Booking:', b._id);
                console.log('--- RideId:', b.rideId);
                const ride = await Ride.findById(b.rideId);
                if (ride) {
                    console.log('--- Ride isRescheduledPending:', ride.isRescheduledPending);
                    console.log('--- Ride rescheduledTo:', JSON.stringify(ride.rescheduledTo));
                }
            }
        } else {
            console.log('No pending reschedule bookings found.');
        }

        process.exit(0);

    } catch (err) {
        console.error('Debug crashed:', err);
        process.exit(1);
    }
}

check();
