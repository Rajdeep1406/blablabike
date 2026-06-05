import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Booking from '@/lib/models/Booking';
import { verifyToken } from '@/lib/jwt';

/**
 * @swagger
 * /api/bookings/{id}/feedback:
 *   patch:
 *     summary: Ride ka feedback do
 *     description: Passenger ya Rider completed ride ke baad rating aur comment submit karte hain.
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
 *             required: [rating]
 *             properties:
 *               rating:
 *                 type: number
 *                 minimum: 1
 *                 maximum: 5
 *                 example: 4
 *               comment:
 *                 type: string
 *                 example: Bahut achha safar raha!
 *     responses:
 *       200:
 *         description: Feedback submitted
 *       400:
 *         description: Invalid rating ya already submitted
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Booking not found
 *       500:
 *         description: Internal server error
 */
// PATCH: Passenger or Rider submits feedback for a completed ride
export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const bookingId = params.id;
    const { rating, comment } = await req.json();

    if (!rating || rating < 1 || rating > 5) {
      return NextResponse.json({ error: 'Valid rating between 1 and 5 is required' }, { status: 400 });
    }

    const token = req.headers.get('cookie')?.split('token=')[1]?.split(';')[0];
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const decoded: any = verifyToken(token);
    if (!decoded) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    await connectDB();

    const booking = await Booking.findById(bookingId).populate('rideId');
    if (!booking) return NextResponse.json({ error: 'Booking not found' }, { status: 404 });

    const ride = booking.rideId as any;

    if (booking.status !== 'completed') {
      return NextResponse.json({ error: 'Feedback can only be submitted for completed rides' }, { status: 400 });
    }

    if (decoded.role === 'passenger') {
      if (booking.passengerId.toString() !== decoded.userId) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
      if (booking.feedback && booking.feedback.rating) {
        return NextResponse.json({ error: 'Feedback already submitted for this ride' }, { status: 400 });
      }
      booking.feedback = { rating, comment: comment || '' };
    } else if (decoded.role === 'rider') {
      if (ride.riderId.toString() !== decoded.userId) {
        return NextResponse.json({ error: 'Forbidden: You are not the owner of this ride' }, { status: 403 });
      }
      if (booking.riderFeedback && booking.riderFeedback.rating) {
        return NextResponse.json({ error: 'Feedback already submitted for this passenger' }, { status: 400 });
      }
      booking.riderFeedback = { rating, comment: comment || '' };
    } else {
      return NextResponse.json({ error: 'Invalid role for feedback' }, { status: 400 });
    }

    await booking.save();

    return NextResponse.json({ message: 'Feedback submitted successfully', booking }, { status: 200 });
  } catch (error) {
    console.error('Error submitting feedback:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
