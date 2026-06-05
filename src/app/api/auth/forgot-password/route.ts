import { NextResponse } from 'next/server';
import crypto from 'crypto';
import connectDB from '@/lib/db';
import User from '@/lib/models/User';
import { sendResetPasswordEmail } from '@/lib/mail';

/**
 * @swagger
 * /api/auth/forgot-password:
 *   post:
 *     summary: Password reset link generate karo
 *     description: Email dene pe reset token generate hota hai (dev mode mein response mein milta hai).
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email:
 *                 type: string
 *                 example: rahul@example.com
 *     responses:
 *       200:
 *         description: Reset link generated (dev mein simulateEmail field mein milega)
 *       400:
 *         description: Email required
 *       500:
 *         description: Internal server error
 */
export async function POST(req: Request) {
  try {
    const { email } = await req.json();

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    await connectDB();
    const user = await User.findOne({ email });

    if (!user) {
      // Return 200 even if user not found for security reasons
      return NextResponse.json({ message: 'Password reset link simulated and sent if email exists' });
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetPasswordToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');

    // Token expires in 15 minutes
    const resetPasswordExpires = Date.now() + 15 * 60 * 1000;

    user.resetPasswordToken = resetPasswordToken;
    user.resetPasswordExpires = resetPasswordExpires;
    await user.save();

    // Use our new mail utility to send the actual email from blablabike.official@gmail.com
    const emailSent = await sendResetPasswordEmail(email, resetToken);

    if (!emailSent) {
      return NextResponse.json({ 
        message: 'Password reset token generated, but email sending failed. Check your configuration.',
        simulateEmail: `http://localhost:3000/reset-password/${resetToken}`
      }, { status: 200 });
    }

    return NextResponse.json({ 
      message: 'A secure password reset link has been sent to your email.',
    });

  } catch (error) {
    console.error('Forgot password error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
