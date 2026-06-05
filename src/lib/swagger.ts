import { createSwaggerSpec } from 'next-swagger-doc';

export const getApiDocs = () => {
  const spec = createSwaggerSpec({
    apiFolder: 'src/app/api',
    definition: {
      openapi: '3.0.0',
      info: {
        title: 'BlaBlaBike API',
        version: '1.0.0',
        description: 'BlaBlaBike ride-sharing application ki poori API documentation',
        contact: {
          name: 'BlaBlaBike Team',
        },
      },
      servers: [
        {
          url: 'http://localhost:3000',
          description: 'Local Development Server',
        },
      ],
      components: {
        securitySchemes: {
          cookieAuth: {
            type: 'apiKey',
            in: 'cookie',
            name: 'token',
            description: 'JWT token cookie se authentication hoti hai',
          },
        },
        schemas: {
          Error: {
            type: 'object',
            properties: {
              error: { type: 'string', example: 'Something went wrong' },
            },
          },
          User: {
            type: 'object',
            properties: {
              _id: { type: 'string', example: '64abc...' },
              name: { type: 'string', example: 'Rahul Sharma' },
              email: { type: 'string', example: 'rahul@example.com' },
              role: {
                type: 'string',
                enum: ['passenger', 'rider'],
                example: 'passenger',
              },
              phone: { type: 'string', example: '9876543210' },
            },
          },
          Ride: {
            type: 'object',
            properties: {
              _id: { type: 'string' },
              origin: { type: 'string', example: 'Connaught Place, Delhi' },
              destination: { type: 'string', example: 'Cyber City, Gurugram' },
              date: { type: 'string', format: 'date' },
              time: { type: 'string', example: '09:00 AM' },
              availableSeats: { type: 'number', example: 1 },
              price: { type: 'number', example: 150 },
              riderId: { type: 'string' },
            },
          },
          Booking: {
            type: 'object',
            properties: {
              _id: { type: 'string' },
              rideId: { type: 'string' },
              passengerId: { type: 'string' },
              status: {
                type: 'string',
                enum: ['pending', 'confirmed', 'rejected', 'cancelled', 'completed'],
                example: 'pending',
              },
            },
          },
        },
      },
      security: [{ cookieAuth: [] }],
      tags: [
        { name: 'Auth', description: 'Login, signup, logout endpoints' },
        { name: 'Rides', description: 'Ride create, search, status management' },
        { name: 'Bookings', description: 'Booking create, accept, reject, cancel' },
        { name: 'Notifications', description: 'User notifications' },
        { name: 'Location', description: 'Location sharing for active rides' },
        { name: 'Upload', description: 'File uploads' },
      ],
    },
  });
  return spec;
};
