import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Otp from '@/lib/models/Otp';

export async function POST(req: Request) {
  try {
    const { email, otp } = await req.json();

    if (!email || !otp) {
      return NextResponse.json({ error: 'Email and OTP are required' }, { status: 400 });
    }

    await connectDB();

    const record = await Otp.findOne({ email: email.toLowerCase().trim(), otp });

    if (!record) {
      return NextResponse.json({ error: 'Invalid or expired OTP. Please request a new one.' }, { status: 400 });
    }

    // Delete OTP after successful verification (single-use)
    await Otp.deleteOne({ _id: record._id });

    return NextResponse.json({ message: 'OTP verified successfully' }, { status: 200 });
  } catch (error: any) {
    console.error('Verify OTP error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
