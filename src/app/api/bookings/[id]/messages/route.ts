import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Message from '@/lib/models/Message';

export async function GET(req: Request, { params }: { params: { id: string } }) {
  try {
    await connectDB();
    const messages = await Message.find({ bookingId: params.id })
      .sort({ createdAt: 1 })
      .populate('senderId', 'name');
    return NextResponse.json({ success: true, messages });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to fetch messages' }, { status: 500 });
  }
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    await connectDB();
    const body = await req.json();
    const { senderId, receiverId, content } = body;
    
    if (!content || !senderId || !receiverId) {
      return NextResponse.json({ success: false, error: 'Content, senderId, and receiverId are required' }, { status: 400 });
    }

    const newMessage = await Message.create({
      bookingId: params.id,
      senderId,
      receiverId,
      content: content.trim(),
    });

    return NextResponse.json({ success: true, message: newMessage });
  } catch (error: any) {
    console.error('Chat API Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// Trigger hot reload
