import { Server } from 'socket.io';
import { NextApiResponse } from 'next';
import { NextRequest } from 'next/server';

export const config = {
  api: {
    bodyParser: false,
  },
};

const ioHandler = (req: any, res: any) => {
  if (!res.socket.server.io) {
    console.log('*First use, starting socket.io');
    const io = new Server(res.socket.server);
    res.socket.server.io = io;

    io.on('connection', (socket) => {
      socket.on('join-room', (roomId) => {
        socket.join(roomId);
        console.log(`User joined room: ${roomId}`);
      });

      socket.on('send-message', (data) => {
        // data: { roomId, message }
        socket.to(data.roomId).emit('receive-message', data.message);
      });
    });
  }
  res.end();
};

export default ioHandler;
