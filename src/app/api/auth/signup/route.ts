import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import connectDB from '@/lib/db';
import User from '@/lib/models/User';
import { signToken } from '@/lib/jwt';

/**
 * @swagger
 * /api/auth/signup:
 *   post:
 *     summary: Naya user register karo
 *     description: Passenger ya Rider account banao. Rider ke liye bikeDetails dena zaroori hai.
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password, phone]
 *             properties:
 *               name:
 *                 type: string
 *                 example: Rahul Sharma
 *               email:
 *                 type: string
 *                 example: rahul@example.com
 *               password:
 *                 type: string
 *                 example: mypassword123
 *               phone:
 *                 type: string
 *                 example: "9876543210"
 *               role:
 *                 type: string
 *                 enum: [passenger, rider]
 *                 example: passenger
 *               bikeDetails:
 *                 type: object
 *                 description: Sirf rider ke liye
 *                 properties:
 *                   licensePlate:
 *                     type: string
 *                     example: DL01AB1234
 *                   model:
 *                     type: string
 *                     example: Royal Enfield
 *     responses:
 *       201:
 *         description: User created, token cookie set
 *       400:
 *         description: Missing fields ya duplicate email/phone/plate
 *       500:
 *         description: Internal server error
 */
export async function POST(req: Request) {
  try {
    const { name, email, password, phone, role, bikeDetails } = await req.json();

    if (!name || !email || !password || !phone) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    await connectDB();

    const emailClean = email.toLowerCase().trim();

    const existingUser = await User.findOne({ email: emailClean });
    if (existingUser) {
      return NextResponse.json({ error: 'Email is already registered' }, { status: 400 });
    }

    const existingPhone = await User.findOne({ phone });
    if (existingPhone) {
      return NextResponse.json({ error: 'Phone number is already registered' }, { status: 400 });
    }


    // Rider ke liye: license plate unique check
    if (role === 'rider' && bikeDetails?.licensePlate) {
      const plateClean = bikeDetails.licensePlate.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
      const regexPattern = plateClean.split('').join('[^A-Za-z0-9]*');
      
      const plateExists = await User.findOne({ 
        'bikeDetails.licensePlate': { $regex: new RegExp(`^${regexPattern}$`, 'i') } 
      });

      if (plateExists) {
        return NextResponse.json(
          { error: `Vehicle number "${plateClean}" is already registered. Ek hi vehicle se ek account ban sakta hai.` },
          { status: 400 }
        );
      }
      bikeDetails.licensePlate = plateClean; // normalize before saving

    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email: emailClean,

      password: hashedPassword,
      phone,
      role: role || 'passenger',
      bikeDetails: role === 'rider' ? bikeDetails : undefined,
    });

    const token = signToken({ userId: user._id, role: user.role });

    const response = NextResponse.json({
      message: 'User created successfully',
      user: { id: user._id, name: user.name, email: user.email, role: user.role }
    }, { status: 201 });

    response.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: '/'
    });

    return response;
  } catch (error: any) {
    console.error('Signup error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
