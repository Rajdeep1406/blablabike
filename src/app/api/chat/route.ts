import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Message from '@/lib/models/Message';
import Booking from '@/lib/models/Booking';
import Ride from '@/lib/models/Ride';
import { verifyToken } from '@/lib/jwt';

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const token = req.headers.get('cookie')?.split('token=')[1]?.split(';')[0];
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const decoded: any = verifyToken(token);
    if (!decoded) return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    const userId = decoded.userId;

    const bookingId = req.nextUrl.searchParams.get('bookingId');
    if (!bookingId) return NextResponse.json({ error: 'Missing booking ID' }, { status: 400 });

    const booking = await Booking.findById(bookingId).populate('rideId');
    if (!booking) return NextResponse.json({ error: 'Booking not found' }, { status: 404 });

    const riderId = (booking.rideId as any)?.riderId;
    const isParticipant = String(riderId) === userId || String(booking.passengerId) === userId;
    if (!isParticipant) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const messages = await Message.find({ bookingId })
      .sort({ createdAt: 1 })
      .limit(100);

    return NextResponse.json({ messages });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const token = req.headers.get('cookie')?.split('token=')[1]?.split(';')[0];
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const decoded: any = verifyToken(token);
    if (!decoded) return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    const userId = decoded.userId;

    const { bookingId, receiverId, content } = await req.json();
    if (!bookingId || !receiverId || !content) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
    }

    const newMessage = await Message.create({
      senderId: userId,
      receiverId,
      bookingId,
      content,
      isRead: false
    });

    return NextResponse.json({ message: newMessage });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
