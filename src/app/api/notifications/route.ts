import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Notification from '@/lib/models/Notification';
import { verifyToken } from '@/lib/jwt';

function getToken(req: Request) {
  return req.headers.get('cookie')?.split('token=')[1]?.split(';')[0];
}

/**
 * @swagger
 * /api/notifications:
 *   get:
 *     summary: Apni notifications dekho
 *     description: Last 20 notifications milti hain, latest pehle.
 *     tags: [Notifications]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Notifications list
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */
// GET: Fetch all notifications for logged-in user
export async function GET(req: Request) {
  try {
    const token = getToken(req);
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const decoded: any = verifyToken(token);
    if (!decoded) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    await connectDB();

    const notifications = await Notification.find({ userId: decoded.userId })
      .sort({ createdAt: -1 })
      .limit(20);

    return NextResponse.json({ notifications }, { status: 200 });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @swagger
 * /api/notifications:
 *   delete:
 *     summary: Saari notifications read mark karo
 *     description: Logged-in user ki saari unread notifications ko read mark kar deta hai.
 *     tags: [Notifications]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: All marked as read
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */
// DELETE: Mark all notifications as read for logged-in user
export async function DELETE(req: Request) {
  try {
    const token = getToken(req);
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const decoded: any = verifyToken(token);
    if (!decoded) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    await connectDB();
    await Notification.updateMany({ userId: decoded.userId, isRead: false }, { isRead: true });

    return NextResponse.json({ message: 'All marked as read' }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
