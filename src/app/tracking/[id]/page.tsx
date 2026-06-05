"use client";

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { MapPin, Navigation, ShieldCheck } from 'lucide-react';

const LiveMap = dynamic(() => import('@/components/LiveMap'), { ssr: false });

export default function PublicTracking({ params }: { params: { id: string } }) {
  const [booking, setBooking] = useState<any>(null);
  const [locations, setLocations] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchTrakingData = async () => {
      try {
        // Fetch Booking Details (Public Access for this specific page)
        const res = await fetch(`/api/tracking/${params.id}`);
        if (!res.ok) {
          throw new Error('Tracking link may have expired or is invalid.');
        }
        const data = await res.json();
        setBooking(data.booking);
        setLocations(data.location);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchTrakingData();
    const interval = setInterval(fetchTrakingData, 10000); // Update every 10s
    return () => clearInterval(interval);
  }, [params.id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col items-center justify-center p-4">
        <div className="w-16 h-16 border-4 border-[#00AFF5]/20 border-t-[#00AFF5] rounded-full animate-spin"></div>
        <p className="mt-4 text-gray-500 font-bold animate-pulse">Loading Live Tracking...</p>
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-20 h-20 bg-red-50 text-red-500 rounded-full flex items-center justify-center mb-4">
          <ShieldCheck size={40} />
        </div>
        <h1 className="text-2xl font-black text-gray-900 dark:text-white mb-2">Tracking Unavailable</h1>
        <p className="text-gray-500 max-w-xs">{error || 'This ride is either finished or the link is no longer valid.'}</p>
        <a href="/" className="mt-6 text-[#00AFF5] font-bold hover:underline">Go to Home</a>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col">
      {/* Header Info */}
      <div className="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 p-4 shadow-sm z-10">
        <div className="max-w-xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 bg-[#00AFF5] text-white rounded-full flex items-center justify-center font-bold">
               {booking.rideId?.riderId?.name?.charAt(0)}
             </div>
             <div>
               <h2 className="text-sm font-black text-gray-900 dark:text-white uppercase tracking-tight">
                 {booking.rideId?.riderId?.name}'s Live Journey
               </h2>
               <p className="text-[10px] font-bold text-green-500 flex items-center gap-1">
                 <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-ping"></span>
                 RIDE IN PROGRESS
               </p>
             </div>
          </div>
          <div className="text-right">
             <span className="text-[10px] font-black text-gray-400 uppercase">Passenger</span>
             <p className="text-sm font-bold text-gray-700 dark:text-gray-300">{booking.passengerId?.name}</p>
          </div>
        </div>
      </div>

      {/* Map Content */}
      <div className="flex-1 relative">
        <LiveMap 
          riderLocation={locations?.riderLat ? { lat: locations.riderLat, lng: locations.riderLng } : null}
          passengerLocation={locations?.passengerLat ? { lat: locations.passengerLat, lng: locations.passengerLng } : null}
          origin={booking.proposal?.origin || booking.rideId?.origin}
          destination={booking.proposal?.destination || booking.rideId?.destination}
          originCoords={booking.proposal?.originCoords || booking.rideId?.originCoords}
          destinationCoords={booking.proposal?.destinationCoords || booking.rideId?.destinationCoords}
        />
      </div>

      {/* Footer Details */}
      <div className="bg-white dark:bg-gray-900 p-6 shadow-2xl rounded-t-[32px] border-t border-gray-100 dark:border-gray-800 -mt-8 z-20">
        <div className="max-w-xl mx-auto space-y-4">
           <div className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700">
              <div className="space-y-4 flex-1">
                <div className="flex items-start gap-2">
                  <MapPin size={16} className="text-[#00AFF5] mt-0.5 shrink-0" />
                  <span className="text-xs font-bold text-gray-600 dark:text-gray-300">
                    {booking.proposal?.origin || booking.rideId?.origin}
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <Navigation size={16} className="text-red-500 mt-0.5 shrink-0" />
                  <span className="text-xs font-bold text-gray-600 dark:text-gray-300">
                    {booking.proposal?.destination || booking.rideId?.destination}
                  </span>
                </div>
              </div>
              <div className="w-px h-12 bg-gray-200 dark:bg-gray-700"></div>
              <div className="text-center px-2">
                <p className="text-[10px] font-black text-gray-400 uppercase mb-1">Status</p>
                <span className="px-2 py-1 bg-[#EEF2FF] text-[#4F46E5] rounded-md text-[10px] font-black uppercase">
                  On Road
                </span>
              </div>
           </div>
           
           <p className="text-[10px] text-center text-gray-400 font-bold uppercase tracking-widest pt-2">
             Security Protected by BlaBlaBike
           </p>
        </div>
      </div>
    </div>
  );
}
