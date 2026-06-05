import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Ride from '@/lib/models/Ride';
import Booking from '@/lib/models/Booking';
import { verifyToken } from '@/lib/jwt';
import { haversineDistance, calculateMaxPrice } from '@/lib/utils';

/**
 * @swagger
 * /api/rides:
 *   get:
 *     summary: Rides search karo ya apni rides dekho
 *     description: |
 *       Public search ke liye origin/destination/date pass karo.
 *       Rider apni rides dekhne ke liye `myRides=true` pass kare (auth required).
 *     tags: [Rides]
 *     parameters:
 *       - in: query
 *         name: origin
 *         schema:
 *           type: string
 *         example: Delhi
 *       - in: query
 *         name: destination
 *         schema:
 *           type: string
 *         example: Gurugram
 *       - in: query
 *         name: date
 *         schema:
 *           type: string
 *           format: date
 *         example: "2026-03-28"
 *       - in: query
 *         name: myRides
 *         schema:
 *           type: string
 *           enum: ["true"]
 *         description: Rider ke liye apni rides fetch karne ke liye
 *     responses:
 *       200:
 *         description: Rides list
 *       401:
 *         description: Unauthorized (sirf myRides=true ke liye)
 *       403:
 *         description: Forbidden (myRides sirf riders ke liye)
 *       500:
 *         description: Internal server error
 */
 // Removed local haversineDistance - now using from utils

// GET: Search rides OR fetch my rides (rider)
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const myRides = searchParams.get('myRides');

    await connectDB();

    // Rider apne published rides dekhna chahta hai
    if (myRides === 'true') {
      const token = req.headers.get('cookie')?.split('token=')[1]?.split(';')[0];
      if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      const decoded: any = verifyToken(token);
      if (!decoded || decoded.role !== 'rider') {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
      const rides = await Ride.find({ riderId: decoded.userId }).sort({ date: -1 }).lean();
      return NextResponse.json({ rides }, { status: 200 });
    }

    // Normal public search
    const origin = searchParams.get('origin');
    const destination = searchParams.get('destination');
    const date = searchParams.get('date');
    const oLat = parseFloat(searchParams.get('oLat') || '');
    const oLng = parseFloat(searchParams.get('oLng') || '');
    const dLat = parseFloat(searchParams.get('dLat') || '');
    const dLng = parseFloat(searchParams.get('dLng') || '');

    const query: any = { status: 'active', availableSeats: { $gt: 0 } };

    // If we have precise coordinates, we don't necessarily want strict origin/dest text matching
    if (origin && !oLat) query.origin = { $regex: origin, $options: 'i' };
    if (destination && !dLat) query.destination = { $regex: destination, $options: 'i' };
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (date) {
      const searchDate = new Date(date);
      const nextDate = new Date(searchDate);
      nextDate.setDate(searchDate.getDate() + 1);
      query.date = { $gte: searchDate, $lt: nextDate };
    } else {
      query.date = { $gte: today };
    }

    let rides = await Ride.find(query)
      .populate('riderId', 'name phone bikeDetails')
      .sort({ date: 1, time: 1 })
      .lean();

    // Path Matching Filter (If coords are provided)
    if (oLat && oLng && dLat && dLng) {
      rides = (rides as any[]).map(ride => {
        if (!ride.routeCoords || ride.routeCoords.length === 0) {
          const distToOrigin = haversineDistance(oLat, oLng, ride.originCoords.lat, ride.originCoords.lng);
          const distToDest = haversineDistance(dLat, dLng, ride.destinationCoords.lat, ride.destinationCoords.lng);
          const isMatch = distToOrigin < 3 && distToDest < 3;
          return isMatch ? { ...ride, isPartialMatch: false } : null;
        }

        let pickupIdx = -1;
        let dropoffIdx = -1;
        const THRESHOLD = 3; // Reduced from 5 to 3 for better accuracy

        // Find the BEST pickup point (closest)
        let minPulseDist = THRESHOLD;
        for (let i = 0; i < ride.routeCoords.length; i++) {
          const coord = ride.routeCoords[i];
          const dOrigin = haversineDistance(oLat, oLng, coord[1], coord[0]);
          if (dOrigin < minPulseDist) {
            minPulseDist = dOrigin;
            pickupIdx = i;
          }
        }

        if (pickupIdx === -1) return null;

        // Find the BEST dropoff point AFTER pickup
        let minDropDist = THRESHOLD;
        for (let j = pickupIdx + 1; j < ride.routeCoords.length; j++) {
          const coord = ride.routeCoords[j];
          const dDest = haversineDistance(dLat, dLng, coord[1], coord[0]);
          if (dDest < minDropDist) {
            minDropDist = dDest;
            dropoffIdx = j;
          }
        }

        // Validate: Dropoff must be found and must be significantly after pickup
        // Also ensure dropoff is not practically the same point (min distance along route)
        if (dropoffIdx === -1 || (dropoffIdx - pickupIdx) < 2) return null;

        // Check if the ride's destination is actually AFTER the pickup along the route
        // This is inherently handled by dropoffIdx > pickupIdx, but let's be safe.

        const isPartialMatch = pickupIdx > (ride.routeCoords.length * 0.05) || dropoffIdx < (ride.routeCoords.length * 0.95);
        return { ...ride, isPartialMatch };
      }).filter(r => r !== null);
    } else {
      rides = rides.map(r => ({ ...r, isPartialMatch: false }));
    }

    // Filter out past rides
    const now = new Date();
    rides = rides.filter(ride => {
      const rd = new Date(ride.date);
      const timeMatch = ride.time.match(/(\d+):(\d+)\s*(AM|PM)?/i);
      if (timeMatch) {
         let hours = parseInt(timeMatch[1], 10);
         const minutes = parseInt(timeMatch[2], 10);
         const period = timeMatch[3];
         if (period) {
            if (period.toUpperCase() === 'PM' && hours !== 12) hours += 12;
            if (period.toUpperCase() === 'AM' && hours === 12) hours = 0;
         }
         rd.setHours(hours, minutes, 0, 0);
         return rd >= now;
      }
      return true;
    });

    // Check if user has already booked any of these rides
    const token = req.headers.get('cookie')?.split('token=')[1]?.split(';')[0];
    if (token) {
      try {
        const decoded: any = verifyToken(token);
        if (decoded && decoded.role === 'passenger') {
          const userBookings = await Booking.find({ 
            passengerId: decoded.userId,
            rideId: { $in: rides.map(r => r._id) },
            status: { $in: ['pending', 'confirmed'] } 
          });
          
          const bookedRideIds = new Set(userBookings.map(b => b.rideId.toString()));
          
          rides = rides.map(ride => {
            return {
              ...ride,
              isBooked: bookedRideIds.has(ride._id.toString())
            };
          });
        }
      } catch (err) {
        console.error('Token verification failed in search:', err);
      }
    }

    return NextResponse.json({ rides }, { status: 200 });
  } catch (error) {
    console.error('Error fetching rides:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}


/**
 * @swagger
 * /api/rides:
 *   post:
 *     summary: Naya ride publish karo
 *     description: Sirf riders hi ride publish kar sakte hain. Past time pe ride nahi ban sakti.
 *     tags: [Rides]
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [origin, destination, date, time, price]
 *             properties:
 *               origin:
 *                 type: string
 *                 example: Connaught Place, Delhi
 *               destination:
 *                 type: string
 *                 example: Cyber City, Gurugram
 *               date:
 *                 type: string
 *                 format: date
 *                 example: "2026-03-28"
 *               time:
 *                 type: string
 *                 example: "09:00 AM"
 *               price:
 *                 type: number
 *                 example: 150
 *               availableSeats:
 *                 type: number
 *                 example: 1
 *               originCoords:
 *                 type: object
 *                 properties:
 *                   lat: { type: number }
 *                   lng: { type: number }
 *               destinationCoords:
 *                 type: object
 *                 properties:
 *                   lat: { type: number }
 *                   lng: { type: number }
 *     responses:
 *       201:
 *         description: Ride published successfully
 *       400:
 *         description: Missing fields, past ride, ya duplicate ride
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - sirf riders ke liye
 *       500:
 *         description: Internal server error
 */
// POST: Create a ride
export async function POST(req: Request) {
  try {
    const token = req.headers.get('cookie')?.split('token=')[1]?.split(';')[0];
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const decoded: any = verifyToken(token);
    if (!decoded || decoded.role !== 'rider') {
      return NextResponse.json({ error: 'Forbidden: Only riders can publish rides' }, { status: 403 });
    }

    const { origin, destination, originCoords, destinationCoords, date, time, price, availableSeats } = await req.json();

    if (!origin || !destination || !date || !time || !price) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const now = new Date();
    const rideFullDate = new Date(date);
    
    // Parse time string (e.g., '10:00 AM' or '22:00') into current date object
    const timeMatch = time.match(/(\d+):(\d+)\s*(AM|PM)?/i);
    if (timeMatch) {
      let hours = parseInt(timeMatch[1], 10);
      const minutes = parseInt(timeMatch[2], 10);
      const period = timeMatch[3];
      if (period) {
        if (period.toUpperCase() === 'PM' && hours !== 12) hours += 12;
        if (period.toUpperCase() === 'AM' && hours === 12) hours = 0;
      }
      rideFullDate.setHours(hours, minutes, 0, 0);
    }

    if (rideFullDate < now) {
      return NextResponse.json({ error: 'Cannot publish a ride in the past' }, { status: 400 });
    }

    await connectDB();

    // Check if the rider already has an active ride at the same date and time
    const existingRide = await Ride.findOne({
      riderId: decoded.userId,
      date: new Date(date),
      time,
      status: 'active'
    });

    if (existingRide) {
      return NextResponse.json({ error: 'You have already published an active ride at this date and time' }, { status: 400 });
    }

    // Fetch route from OSRM to get intermediate points
    let routePolyline = '';
    let routeCoords: [number, number][] = [];
    let savedDistance = 0;
    let routeAreas: string[] = [];

    if (originCoords && destinationCoords) {
      try {
        const coords = `${originCoords.lng},${originCoords.lat};${destinationCoords.lng},${destinationCoords.lat}`;
        // Parallel fetch for geometry and polyline
        const [osrmRes, polyRes] = await Promise.all([
          fetch(`http://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson`),
          fetch(`http://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=polyline`)
        ]);

        const [osrmData, polyData] = await Promise.all([osrmRes.json(), polyRes.json()]);
        
        if (osrmData.routes && osrmData.routes.length > 0) {
          const route = osrmData.routes[0];
          routeCoords = route.geometry.coordinates; // [[lng, lat]]
          savedDistance = route.distance;
          routePolyline = polyData.routes?.[0]?.geometry || '';
          
          // Enforce ₹5/km price rule
          const distanceKm = route.distance / 1000;
          const maxAllowedPrice = calculateMaxPrice(distanceKm);
          if (price > maxAllowedPrice) {
            return NextResponse.json({ error: `Price cannot exceed ₹${maxAllowedPrice} (₹5/km limit)` }, { status: 400 });
          }

          // Sampling mid-points to extract area names - Parallelized
          if (routeCoords.length > 2) {
            const sampleIndices = [
              Math.floor(routeCoords.length * 0.2),
              Math.floor(routeCoords.length * 0.4),
              Math.floor(routeCoords.length * 0.6),
              Math.floor(routeCoords.length * 0.8)
            ];

            const samplePromises = sampleIndices.map(async (idx) => {
               try {
                 const res = await fetch(`https://photon.komoot.io/reverse?lat=${routeCoords[idx][1]}&lon=${routeCoords[idx][0]}`);
                 if (res.ok) {
                   const data = await res.json();
                   if (data.features?.length > 0) {
                     const p = data.features[0].properties;
                     return p.city || p.district || p.state || p.county;
                   }
                 }
               } catch (e) { console.error("Reverse geo error", e); }
               return null;
            });

            const areas = await Promise.all(samplePromises);
            areas.forEach(a => {
              if (a && !routeAreas.includes(a)) routeAreas.push(a);
            });
          }
        }
      } catch (err) {
        console.error('OSRM Fetch Error:', err);
      }
    }

    const newRide = await Ride.create({
      riderId: decoded.userId,
      origin,
      destination,
      originCoords,
      destinationCoords,
      date: new Date(date),
      time,
      price,
      availableSeats: availableSeats || 1, // Default 1 for bikes
      routePolyline,
      routeCoords,
      distance: savedDistance,
      routeAreas
    });

    return NextResponse.json({ message: 'Ride published successfully', ride: newRide }, { status: 201 });
  } catch (error) {
    console.error('Error creating ride:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
