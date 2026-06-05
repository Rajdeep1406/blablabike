import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Booking from '@/lib/models/Booking';
import Ride from '@/lib/models/Ride';
import Notification from '@/lib/models/Notification';
import { verifyToken } from '@/lib/jwt';

/**
 * @swagger
 * /api/bookings:
 *   post:
 *     summary: Ride book karne ka request karo
 *     description: Passenger kisi ride ke liye booking request bhejta hai. Agar pehle cancel/reject hua ho toh re-request bhi karta hai.
 *     tags: [Bookings]
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [rideId]
 *             properties:
 *               rideId:
 *                 type: string
 *                 example: 64abc123def456
 *     responses:
 *       200:
 *         description: Booking re-requested successfully
 *       201:
 *         description: Booking requested successfully
 *       400:
 *         description: Missing rideId, no seats, ya already booked
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - sirf passengers ke liye
 *       404:
 *         description: Ride not found
 *       500:
 *         description: Internal server error
 */
// POST: Passenger requests a booking
export async function POST(req: Request) {
  try {
    const token = req.headers.get('cookie')?.split('token=')[1]?.split(';')[0];
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const decoded: any = verifyToken(token);
    if (!decoded || decoded.role !== 'passenger') {
      return NextResponse.json({ error: 'Forbidden: Only passengers can book rides' }, { status: 403 });
    }

    const { rideId, proposal } = await req.json();
    if (!rideId) return NextResponse.json({ error: 'Missing rideId' }, { status: 400 });

    await connectDB();

    const ride = await Ride.findById(rideId).populate('riderId');
    if (!ride) return NextResponse.json({ error: 'Ride not found' }, { status: 404 });
    if (ride.availableSeats < 1) return NextResponse.json({ error: 'No seats available' }, { status: 400 });

    const existingBooking = await Booking.findOne({ rideId, passengerId: decoded.userId });
    if (existingBooking) {
      if (['cancelled', 'rejected'].includes(existingBooking.status)) {
        existingBooking.status = 'pending';
        existingBooking.cancelReason = undefined; // Clear old reason
        await existingBooking.save();

        // Notify Rider
        const isPartial = proposal && proposal.origin;
        const msg = isPartial 
          ? `🔔 Nayi Price Proposal! ${decoded.name} ne ${proposal.origin} se ${proposal.destination} tak ke liye ₹${proposal.price} propose kiya hai.`
          : `🔔 Naya booking request! ${decoded.name} ne phir se ride join karne ka request bheja hai.`;

        try {
          await Notification.create({
            userId: ride.riderId._id,
            message: msg,
            bookingId: existingBooking._id,
          });
        } catch (notifErr) {
          console.error('Notification error:', notifErr);
        }

        return NextResponse.json({ message: 'Booking requested again successfully', booking: existingBooking }, { status: 200 });
      }
      return NextResponse.json({ error: 'You have already requested to book this ride' }, { status: 400 });
    }

    const newBooking = await Booking.create({
      rideId,
      passengerId: decoded.userId,
      status: 'pending',
      proposal: proposal || undefined
    });

    // Notify Rider
    const isPartial = proposal && proposal.origin;
    const msg = isPartial 
      ? `🔔 Nayi Price Proposal! ${decoded.name} ne ${proposal.origin} se ${proposal.destination} tak ke liye ₹${proposal.price} propose kiya hai.`
      : `🔔 Naya booking request! ${decoded.name} aapki ride join karna chahte hain.`;

    try {
      await Notification.create({
        userId: ride.riderId._id,
        message: msg,
        bookingId: newBooking._id,
      });
    } catch (notifErr) {
      console.error('Notification error:', notifErr);
    }

    return NextResponse.json({ message: 'Booking requested successfully', booking: newBooking }, { status: 201 });
  } catch (error) {
    console.error('Error creating booking:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @swagger
 * /api/bookings:
 *   get:
 *     summary: Apni bookings dekho
 *     description: |
 *       Passenger: Apni saari bookings dekhe.
 *       Rider: Apni rides ke liye aaye booking requests dekhe.
 *     tags: [Bookings]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Bookings list
 *       401:
 *         description: Unauthorized
 *       400:
 *         description: Invalid role
 *       500:
 *         description: Internal server error
 */
// GET: View bookings (Passengers see their bookings, Riders see requests for their rides)
export async function GET(req: Request) {
  try {
    const token = req.headers.get('cookie')?.split('token=')[1]?.split(';')[0];
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const decoded: any = verifyToken(token);
    if (!decoded) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    await connectDB();

    if (decoded.role === 'passenger') {
      const bookings = await Booking.find({ passengerId: decoded.userId })
        .populate({
          path: 'rideId',
          populate: { path: 'riderId', select: 'name phone bikeDetails' }
        })
        .sort({ createdAt: -1 })
        .lean();
      return NextResponse.json({ bookings }, { status: 200 });
    } else if (decoded.role === 'rider') {
      // Find all rides created by this rider
      const myRides = await Ride.find({ riderId: decoded.userId }).select('_id');
      const rideIds = myRides.map(ride => ride._id);

      const requestedBookings = await Booking.find({ rideId: { $in: rideIds } })
        .populate('rideId', 'origin destination date time status price isRescheduledPending rescheduledTo originCoords destinationCoords')
        .populate('passengerId', 'name phone email')
        .sort({ createdAt: -1 })
        .lean();
      return NextResponse.json({ bookings: requestedBookings }, { status: 200 });
    }

    return NextResponse.json({ error: 'Invalid role' }, { status: 400 });
  } catch (error) {
    console.error('Error fetching bookings:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
