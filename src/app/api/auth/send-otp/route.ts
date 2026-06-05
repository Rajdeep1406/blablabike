import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Otp from '@/lib/models/Otp';
import { sendOtpEmail } from '@/lib/mail';

// Disable Next.js caching so Math.random() generates a fresh OTP every request
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const { email } = await req.json();

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    await connectDB();

    // Generate a 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Delete any previous OTP for this email
    await Otp.deleteMany({ email: email.toLowerCase().trim() });

    // Save new OTP (expires in 5 min via TTL index)
    await Otp.create({ email: email.toLowerCase().trim(), otp });

    // Send OTP via email
    const sent = await sendOtpEmail(email, otp);
    if (!sent) {
      return NextResponse.json({ error: 'Failed to send OTP email. Please try again.' }, { status: 500 });
    }

    return NextResponse.json({ message: 'OTP sent successfully to your email' }, { status: 200 });
  } catch (error: any) {
    console.error('Send OTP error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
