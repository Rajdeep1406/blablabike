import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Ride from '@/lib/models/Ride';
import Booking from '@/lib/models/Booking';
import Notification from '@/lib/models/Notification';
import { verifyToken } from '@/lib/jwt';
import mongoose from 'mongoose';

/**
 * @swagger
 * /api/rides/{id}/status:
 *   patch:
 *     summary: Ride ka trip status update karo
 *     description: |
 *       Sirf rider apni ride ka tripStatus change kar sakta hai.
 *       started → completed → cancelled valid transitions hain.
 *       Ek saath 2 ride start nahi ho sakti.
 *     tags: [Rides]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Ride ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [tripStatus]
 *             properties:
 *               tripStatus:
 *                 type: string
 *                 enum: [pending, started, completed, cancelled]
 *                 example: started
 *     responses:
 *       200:
 *         description: Trip status updated
 *       400:
 *         description: Invalid status ya double ride error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - sirf rider ke liye
 *       404:
 *         description: Ride not found
 *       500:
 *         description: Internal server error
 */
export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const rideId = params.id;
    const { tripStatus } = await req.json();

    if (!['pending', 'started', 'completed', 'cancelled'].includes(tripStatus)) {
      return NextResponse.json({ error: 'Invalid trip status' }, { status: 400 });
    }

    const token = req.headers.get('cookie')?.split('token=')[1]?.split(';')[0];
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const decoded: any = verifyToken(token);
    if (!decoded || decoded.role !== 'rider') {
      return NextResponse.json({ error: 'Forbidden: Only riders can update trip status' }, { status: 403 });
    }

    await connectDB();

    const ride = await Ride.findById(rideId);
    if (!ride) return NextResponse.json({ error: 'Ride not found' }, { status: 404 });

    if (ride.riderId.toString() !== decoded.userId) {
      return NextResponse.json({ error: 'Forbidden: This is not your ride' }, { status: 403 });
    }

    if (tripStatus === 'started') {
      // 🚨 Check if Rider already has an active started ride
      const riderObjId = new mongoose.Types.ObjectId(decoded.userId);
      const activeStartedRide = await Ride.findOne({ 
        riderId: riderObjId, 
        tripStatus: 'started',
        _id: { $ne: new mongoose.Types.ObjectId(rideId) } 
      });
      if (activeStartedRide) {
        return NextResponse.json({ error: 'You already have an active ride started. You cannot start multiple rides at once.' }, { status: 400 });
      }

      const rideFullDate = new Date(ride.date);
      let hours = 0;
      let minutes = 0;
      const matches = ride.time.match(/(\d+):(\d+)\s*(AM|PM)?/i);
      if (matches) {
        hours = parseInt(matches[1], 10);
        minutes = parseInt(matches[2], 10);
        const modifier = matches[3];
        if (modifier && modifier.toUpperCase() === 'PM' && hours !== 12) hours += 12;
        if (modifier && modifier.toUpperCase() === 'AM' && hours === 12) hours = 0;
      }
      rideFullDate.setHours(hours, minutes, 0, 0);

      const bufferTime = 2 * 60 * 60 * 1000; // Allow 2 hours buffer for starting
      const cutoff = new Date(rideFullDate.getTime() + bufferTime); 
      if (new Date() > cutoff) {
        return NextResponse.json({ error: 'Cannot start trip: Departure time passed by more than 2 hours' }, { status: 400 });
      }
    }

    if (tripStatus === 'cancelled') {
        ride.status = 'cancelled';
        await ride.save();
        
        // Notify and cancel all bookings for this ride
        const confirmedBookings = await Booking.find({ rideId, status: { $in: ['confirmed', 'pending_reschedule', 'pending'] } });
        await Booking.updateMany({ rideId }, { status: 'cancelled', cancelReason: 'Ride was cancelled by Rider' });

        for (const booking of confirmedBookings) {
            await Notification.create({
                userId: booking.passengerId,
                type: 'ride_cancelled',
                message: `❌ Rider has cancelled the ride. (${ride.origin} → ${ride.destination})`,
                read: false,
                bookingId: booking._id
            });
        }
        return NextResponse.json({ message: 'Ride cancelled successfully', ride }, { status: 200 });
    }

    ride.tripStatus = tripStatus;
    if (tripStatus === 'completed') {
      ride.status = 'completed';
    }
    await ride.save();

    // If trip status changes, notify all confirmed passengers
    const confirmedBookings = await Booking.find({ rideId, status: 'confirmed' });
    const message = tripStatus === 'started' 
      ? `🚀 Your ride has started! (${ride.origin} → ${ride.destination})`
      : tripStatus === 'completed'
        ? `✅ Your ride is completed. (${ride.origin} → ${ride.destination})`
        : '';

    if (message) {
      for (const booking of confirmedBookings) {
        await Notification.create({
          userId: booking.passengerId,
          message,
          bookingId: booking._id
        });
      }
    }

    // If completed, update all confirmed bookings to completed too
    if (tripStatus === 'completed') {
      await Booking.updateMany(
        { rideId, status: 'confirmed' },
        { status: 'completed' }
      );
    }

    return NextResponse.json({ message: `Trip status updated to ${tripStatus}`, ride }, { status: 200 });
  } catch (error) {
    console.error('Error updating trip status:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
