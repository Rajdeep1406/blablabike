import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Booking from '@/lib/models/Booking';
import Ride from '@/lib/models/Ride';
import { verifyToken } from '@/lib/jwt';

/**
 * @swagger
 * /api/bookings/{id}/approve-reschedule:
 *   post:
 *     summary: Reschedule request approve ya reject karo
 *     description: |
 *       Passenger rider ke reschedule request ko approve (true) ya reject (false) kar sakta hai.
 *       Reject karne pe booking cancel ho jaati hai.
 *     tags: [Bookings]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Booking ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [approve]
 *             properties:
 *               approve:
 *                 type: boolean
 *                 example: true
 *     responses:
 *       200:
 *         description: Reschedule approved ya booking cancelled
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - sirf passenger ke liye
 *       404:
 *         description: Booking ya ride not found
 *       500:
 *         description: Internal server error
 */
export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const token = req.headers.get('cookie')?.split('token=')[1]?.split(';')[0];
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const decoded: any = verifyToken(token);
    if (!decoded || decoded.role !== 'passenger') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { approve } = await req.json(); // approve: true or false

    await connectDB();

    const booking = await Booking.findById(params.id);
    if (!booking) return NextResponse.json({ error: 'Booking not found' }, { status: 404 });

    if (booking.passengerId.toString() !== decoded.userId) {
      return NextResponse.json({ error: 'Forbidden: You are not the passenger' }, { status: 403 });
    }

    const ride = await Ride.findById(booking.rideId);
    if (!ride) return NextResponse.json({ error: 'Ride not found' }, { status: 404 });

    if (approve) {
      // ✅ Accept Reschedule
      booking.status = 'confirmed';
      await booking.save();

      // Check if ALL pending reschedules for this ride are confirmed now!
      const stillPending = await Booking.find({ rideId: ride._id, status: 'pending_reschedule' });

      if (stillPending.length === 0 && ride.rescheduledTo) {
        // 🔥 All passengers approved! Apply new time on actual Ride model
        ride.date = ride.rescheduledTo.date;
        ride.time = ride.rescheduledTo.time;
        ride.isRescheduledPending = false;
        ride.rescheduledTo = undefined;
        await ride.save();
      }

      return NextResponse.json({ message: 'Reschedule approved successfully', booking }, { status: 200 });
    } else {
      // ❌ Reject Reschedule - Cancel booking instead!
      booking.status = 'cancelled';
      ride.availableSeats += 1; // Return seat to pool
      await booking.save();
      await ride.save();

      // Check again if anyone is left in pending_reschedule
      const stillPending = await Booking.find({ rideId: ride._id, status: 'pending_reschedule' });

      if (stillPending.length === 0 && ride.rescheduledTo) {
        ride.date = ride.rescheduledTo.date;
        ride.time = ride.rescheduledTo.time;
        ride.isRescheduledPending = false;
        ride.rescheduledTo = undefined;
        await ride.save();
      }

      return NextResponse.json({ message: 'Booking cancelled due to reschedule rejection', booking }, { status: 200 });
    }

  } catch (error) {
    console.error('Error approving reschedule:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
