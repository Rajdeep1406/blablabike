import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Booking from '@/lib/models/Booking';
import Location from '@/lib/models/Location';
import Ride from '@/lib/models/Ride';
import User from '@/lib/models/User';

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const bookingId = params.id;
    await connectDB();

    // 1. Fetch Booking and populate necessary details
    const booking = await Booking.findById(bookingId)
      .populate({
        path: 'rideId',
        populate: { path: 'riderId', select: 'name phone' }
      })
      .populate('passengerId', 'name');

    if (!booking) {
      return NextResponse.json({ error: 'Ride tracking session not found.' }, { status: 404 });
    }

    // 2. Safety Check: Only allow tracking if ride is started
    if (booking.rideId?.tripStatus !== 'started' && booking.status !== 'confirmed') {
        // We let them view it if it is confirmed just in case they shared before start
        // But if it is completed or cancelled, we hide it.
        if (booking.status === 'completed' || booking.status === 'cancelled') {
             return NextResponse.json({ error: 'This journey has already ended.' }, { status: 403 });
        }
    }

    // 3. Get Current Locations
    const location = await Location.findOne({ bookingId });

    return NextResponse.json({ 
      booking, 
      location: location || null
    }, { status: 200 });

  } catch (error) {
    console.error('Tracking API Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
