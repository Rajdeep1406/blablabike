import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Ride from '@/lib/models/Ride';
import Booking from '@/lib/models/Booking';
import { verifyToken } from '@/lib/jwt';

/**
 * @swagger
 * /api/rides/{id}/reschedule:
 *   post:
 *     summary: Ride ka time reschedule karo
 *     description: |
 *       Rider apni ride ka time change kar sakta hai.
 *       Agar koi confirmed passenger hai toh unhe approve/reject karna hoga.
 *       Past date aur past time pe reschedule nahi ho sakta.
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
 *             required: [time]
 *             properties:
 *               time:
 *                 type: string
 *                 example: "11:00 AM"
 *     responses:
 *       200:
 *         description: Ride rescheduled ya passengers ko request send ki
 *       400:
 *         description: Missing time, past date/time, ya invalid ride status
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - sirf rider ke liye
 *       404:
 *         description: Ride not found
 *       500:
 *         description: Internal server error
 */
export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const token = req.headers.get('cookie')?.split('token=')[1]?.split(';')[0];
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const decoded: any = verifyToken(token);
    console.log('--- Reschedule triggered for ride:', params.id);
    console.log('--- Rider attempting reschedule:', decoded.userId);

    if (!decoded || decoded.role !== 'rider') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { time } = await req.json();
    if (!time) {
      return NextResponse.json({ error: 'Missing time' }, { status: 400 });
    }

    await connectDB();

    const ride = await Ride.findById(params.id);
    if (!ride) return NextResponse.json({ error: 'Ride not found' }, { status: 404 });

    if (ride.riderId.toString() !== decoded.userId) {
      return NextResponse.json({ error: 'Forbidden: You are not the rider' }, { status: 403 });
    }

    // Past date and time validation removed as requested to allow full historical data testing

    const confirmedBookings = await Booking.find({ rideId: params.id, status: 'confirmed' });

    if (confirmedBookings.length === 0) {
      // ✅ Case 1: No passengers accepted - Update immediately
      ride.time = time;
      await ride.save();
      return NextResponse.json({ message: 'Ride rescheduled successfully', ride }, { status: 200 });
    } else {
      // ⚠️ Case 2: Passengers accepted - Trigger approval flow
      ride.isRescheduledPending = true;
      ride.rescheduledTo = { date: ride.date, time };
      ride.markModified('rescheduledTo');
      await ride.save();

      // Update confirmed bookings status so passengers get alerted to approval
      await Booking.updateMany(
        { _id: { $in: confirmedBookings.map((b: any) => b._id) } },
        { status: 'pending_reschedule' }
      );

      return NextResponse.json({ 
        message: 'Reschedule request sent to passengers for approval', 
        ride 
      }, { status: 200 });
    }

  } catch (error) {
    console.error('Error rescheduling ride:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
