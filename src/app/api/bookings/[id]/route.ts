import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Booking from '@/lib/models/Booking';
import Ride from '@/lib/models/Ride';
import Notification from '@/lib/models/Notification';
import { verifyToken } from '@/lib/jwt';

/**
 * @swagger
 * /api/bookings/{id}:
 *   patch:
 *     summary: Booking ka status update karo
 *     description: |
 *       Rider: confirmed, rejected, completed kar sakta hai.
 *       Passenger: cancelled kar sakta hai.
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
 *             required: [status]
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [confirmed, rejected, cancelled, completed]
 *                 example: confirmed
 *               cancelReason:
 *                 type: string
 *                 example: Plans change ho gaye
 *     responses:
 *       200:
 *         description: Booking status updated
 *       400:
 *         description: Invalid status
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Booking not found
 *       500:
 *         description: Internal server error
 */
// PATCH: Rider accepts or rejects a booking, or Passenger cancels their booking
export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const bookingId = params.id;
    const { status, cancelReason } = await req.json(); // 'confirmed', 'rejected', 'cancelled', or 'completed'
    
    if (!['confirmed', 'rejected', 'cancelled', 'completed'].includes(status)) {
      return NextResponse.json({ error: 'Invalid status update' }, { status: 400 });
    }

    const token = req.headers.get('cookie')?.split('token=')[1]?.split(';')[0];
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const decoded: any = verifyToken(token);
    if (!decoded) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    await connectDB();

    const booking = await Booking.findById(bookingId).populate('rideId');
    if (!booking) return NextResponse.json({ error: 'Booking not found' }, { status: 404 });

    const ride = booking.rideId as any;
    const routeLabel = `${ride.origin} → ${ride.destination}`;

    // Permissions check
    if (status === 'cancelled') {
      if (booking.passengerId.toString() !== decoded.userId) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
    } else {
      // Confirmed, Rejected, or Completed -> only Rider can do this
      if (decoded.role !== 'rider' || ride.riderId.toString() !== decoded.userId) {
        return NextResponse.json({ error: 'Forbidden: Only the ride owner can do this' }, { status: 403 });
      }
    }

    if (status === 'confirmed') {
      const updatedRide = await Ride.findOneAndUpdate(
        { _id: ride._id, availableSeats: { $gt: 0 } },
        { $inc: { availableSeats: -1 } },
        { new: true }
      );

      if (!updatedRide) {
        return NextResponse.json({ error: 'No seats available on this ride' }, { status: 400 });
      }
    } else if (booking.status === 'confirmed' && (status === 'cancelled' || status === 'rejected')) {
      await Ride.findByIdAndUpdate(ride._id, { $inc: { availableSeats: 1 } });
    }

    booking.status = status;
    if (cancelReason && (status === 'cancelled' || status === 'rejected')) {
      booking.cancelReason = cancelReason;
    }
    await booking.save();

    // --- Create Notification after status change ---
    try {
      let notifyUserId: string | null = null;
      let message = '';

      if (status === 'confirmed') {
        notifyUserId = booking.passengerId.toString();
        message = `🎉 Aapki booking confirm ho gayi! (${routeLabel})`;
      } else if (status === 'rejected') {
        notifyUserId = booking.passengerId.toString();
        message = `❌ Aapki booking reject ho gayi. (${routeLabel})`;
      } else if (status === 'cancelled') {
        notifyUserId = ride.riderId.toString();
        message = `⚠️ Ek passenger ne booking cancel kar di. (${routeLabel})`;
      } else if (status === 'completed') {
        notifyUserId = booking.passengerId.toString();
        message = `✅ Ride complete ho gayi! Feedback zaroor do. (${routeLabel})`;
      }

      if (notifyUserId) {
        await Notification.create({
          userId: notifyUserId,
          message,
          bookingId: booking._id,
        });
      }
    } catch (notifErr) {
      // Notification failure shouldn't break the main response
      console.error('Notification creation error:', notifErr);
    }

    return NextResponse.json({ message: `Booking ${status} successfully`, booking }, { status: 200 });
  } catch (error) {
    console.error('Error updating booking:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
