import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import LocationShare from '@/lib/models/LocationShare';
import Booking from '@/lib/models/Booking';
import { verifyToken } from '@/lib/jwt';

/**
 * @swagger
 * /api/location:
 *   post:
 *     summary: Apni current location update karo
 *     description: Rider ya Passenger apna lat/lng share karta hai ek confirmed booking ke liye.
 *     tags: [Location]
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [bookingId, lat, lng]
 *             properties:
 *               bookingId:
 *                 type: string
 *                 example: 64abc123def456
 *               lat:
 *                 type: number
 *                 example: 28.6139
 *               lng:
 *                 type: number
 *                 example: 77.2090
 *     responses:
 *       200:
 *         description: Location updated
 *       400:
 *         description: Missing fields
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Booking not found ya not confirmed
 *       500:
 *         description: Internal server error
 */
// POST: Update current user's location for a booking
export async function POST(req: Request) {
  try {
    const token = req.headers.get('cookie')?.split('token=')[1]?.split(';')[0];
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const decoded: any = verifyToken(token);
    if (!decoded) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { bookingId, lat, lng } = await req.json();
    if (!bookingId || lat == null || lng == null) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
    }

    await connectDB();

    const booking = await Booking.findById(bookingId).populate('rideId');
    if (!booking || booking.status !== 'confirmed') {
      return NextResponse.json({ error: 'Booking not found or not confirmed' }, { status: 404 });
    }

    const ride = booking.rideId as any;
    const isRider = ride.riderId.toString() === decoded.userId;
    const isPassenger = booking.passengerId.toString() === decoded.userId;

    if (!isRider && !isPassenger) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const updateFields = isRider
      ? { riderLat: lat, riderLng: lng }
      : { passengerLat: lat, passengerLng: lng };

    const location = await LocationShare.findOneAndUpdate(
      { bookingId },
      {
        ...updateFields,
        riderId: ride.riderId,
        passengerId: booking.passengerId,
      },
      { upsert: true, new: true }
    );

    return NextResponse.json({ location }, { status: 200 });
  } catch (error) {
    console.error('Location POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @swagger
 * /api/location:
 *   get:
 *     summary: Booking ke liye locations fetch karo
 *     description: Rider aur Passenger dono ki locations ek ya multiple bookingIds ke liye milti hain.
 *     tags: [Location]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: bookingId
 *         required: true
 *         schema:
 *           type: string
 *         description: Single bookingId ya comma-separated multiple IDs
 *         example: 64abc123def456
 *     responses:
 *       200:
 *         description: Location data
 *       400:
 *         description: Missing bookingId
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */
// GET: Fetch both locations for a booking
export async function GET(req: Request) {
  try {
    const token = req.headers.get('cookie')?.split('token=')[1]?.split(';')[0];
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const decoded: any = verifyToken(token);
    if (!decoded) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const bookingId = searchParams.get('bookingId');
    if (!bookingId) return NextResponse.json({ error: 'Missing bookingId' }, { status: 400 });

    await connectDB();

    if (bookingId.includes(',')) {
      const ids = bookingId.split(',');
      const locations = await LocationShare.find({ bookingId: { $in: ids } });
      
      // Convert to map for easy frontend mapping
      const locationMap = locations.reduce((acc: any, loc: any) => {
        acc[loc.bookingId.toString()] = loc;
        return acc;
      }, {});
      
      return NextResponse.json({ locations: locationMap }, { status: 200 });
    }

    const location = await LocationShare.findOne({ bookingId });
    return NextResponse.json({ location }, { status: 200 });
  } catch (error) {
    console.error('Location GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
