import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Notification from '@/lib/models/Notification';
import { verifyToken } from '@/lib/jwt';

/**
 * @swagger
 * /api/notifications/{id}:
 *   patch:
 *     summary: Ek notification read mark karo
 *     description: Specific notification ID ko read=true kar deta hai.
 *     tags: [Notifications]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Notification ID
 *     responses:
 *       200:
 *         description: Notification marked as read
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Notification not found
 *       500:
 *         description: Internal server error
 */
// PATCH: Mark a notification as read
export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const token = req.headers.get('cookie')?.split('token=')[1]?.split(';')[0];
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const decoded: any = verifyToken(token);
    if (!decoded) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    await connectDB();

    const notification = await Notification.findOneAndUpdate(
      { _id: params.id, userId: decoded.userId },
      { isRead: true },
      { new: true }
    );

    if (!notification) return NextResponse.json({ error: 'Notification not found' }, { status: 404 });

    return NextResponse.json({ notification }, { status: 200 });
  } catch (error) {
    console.error('Error updating notification:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @swagger
 * /api/notifications/{id}:
 *   delete:
 *     summary: Saari notifications read mark karo (by user)
 *     description: Current user ki saari unread notifications ko read=true kar deta hai.
 *     tags: [Notifications]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: User ya Notification ID (unused, bulk operation hai)
 *     responses:
 *       200:
 *         description: All marked as read
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */
// PATCH all: Mark all notifications as read for logged-in user
export async function DELETE(req: Request) {
  try {
    const token = req.headers.get('cookie')?.split('token=')[1]?.split(';')[0];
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
