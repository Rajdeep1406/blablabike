"use client";

import { useState, useEffect, Suspense, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { MapPin, Calendar, Search as SearchIcon, ChevronRight, User, PlusCircle, X, Loader2, ArrowLeftRight, ArrowUpDown } from 'lucide-react';
import { haversineDistance } from '@/lib/utils';
import AddressAutocomplete from '@/components/AddressAutocomplete';

function SearchContent() {
  const searchParams = useSearchParams();
  const [rides, setRides] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [hasFallback, setHasFallback] = useState(false);

  const [origin, setOrigin] = useState(searchParams.get('origin') || '');
  const [destination, setDestination] = useState(searchParams.get('destination') || '');
  const [date, setDate] = useState(searchParams.get('date') || '');
  const [oLat, setOLat] = useState<number | null>(null);
  const [oLng, setOLng] = useState<number | null>(null);
  const [dLat, setDLat] = useState<number | null>(null);
  const [dLng, setDLng] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState('price_asc'); // Default: cheapest

  const [negotiationRideId, setNegotiationRideId] = useState<string | null>(null);
  const [negotiationRide, setNegotiationRide] = useState<any>(null);
  const [proposedPrice, setProposedPrice] = useState<number>(0);
  const [negotiationLoading, setNegotiationLoading] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [userLoading, setUserLoading] = useState(true);

  const formatTimeTo12h = (timeStr: string): string => {
    if (!timeStr) return '';
    try {
      const parts = timeStr.match(/^(\d{1,2}):(\d{2})$/);
      if (!parts) return timeStr;
      let hours = parseInt(parts[1], 10);
      const minutes = parts[2];
      const period = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12 || 12;
      return `${hours}:${minutes} ${period}`;
    } catch {
      return timeStr;
    }
  };

  const handleSwap = () => {
    const tempOrigin = origin;
    const tempOLat = oLat;
    const tempOLng = oLng;

    setOrigin(destination);
    setOLat(dLat);
    setOLng(dLng);

    setDestination(tempOrigin);
    setDLat(tempOLat);
    setDLng(tempOLng);
  };

  const fetchRides = async () => {
    setLoading(true);
    setError('');
    try {
      const query = new URLSearchParams();
      if (origin) query.set('origin', origin);
      if (destination) query.set('destination', destination);
      if (date) query.set('date', date);
      if (oLat) query.set('oLat', oLat.toString());
      if (oLng) query.set('oLng', oLng.toString());
      if (dLat) query.set('dLat', dLat.toString());
      if (dLng) query.set('dLng', dLng.toString());

      const res = await fetch(`/api/rides?${query.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to search rides');

      if (data.rides.length === 0 && (origin || destination || date)) {
        const fallParams = new URLSearchParams();
        if (date) fallParams.set('date', date);
        const fallRes = await fetch(`/api/rides?${fallParams.toString()}`);
        if (fallRes.ok) {
          const fallData = await fallRes.json();
          setRides(fallData.rides);
          setHasFallback(true);
        } else {
          setRides([]);
        }
      } else {
        setRides(data.rides);
        setHasFallback(false);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchRidesWithOrigin = async (customOrigin: string) => {
    setLoading(true);
    setError('');
    try {
      const query = new URLSearchParams();
      query.set('origin', customOrigin);
      if (destination) query.set('destination', destination);
      if (date) query.set('date', date);

      const res = await fetch(`/api/rides?${query.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to search rides');

      if (data.rides.length === 0 && (customOrigin || destination || date)) {
        const fallParams = new URLSearchParams();
        if (date) fallParams.set('date', date);
        const fallRes = await fetch(`/api/rides?${fallParams.toString()}`);
        if (fallRes.ok) {
          const fallData = await fallRes.json();
          setRides(fallData.rides);
          setHasFallback(true);
        } else {
          setRides([]);
        }
      } else {
        setRides(data.rides);
        setHasFallback(false);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initSearch = async () => {
      // 1. Fetch Auth User Info
      try {
        const userRes = await fetch('/api/auth/me');
        if (userRes.ok) {
          const userData = await userRes.json();
          setUser(userData.user);
        }
      } catch (err) {
        console.error('Auth check error:', err);
      } finally {
        setUserLoading(false);
      }

      // 2. Initial Search
      if (!searchParams.get('origin') && navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(async (position) => {
          try {
            const { latitude, longitude } = position.coords;
            const res = await fetch(`https://photon.komoot.io/reverse?lat=${latitude}&lon=${longitude}`);
            const data = await res.json();
            if (data.features && data.features.length > 0) {
              const p = data.features[0].properties;
              const parts = [p.name, p.city, p.state, p.country].filter(Boolean);
              const label = parts.join(', ');
              setOrigin(label);
              await fetchRidesWithOrigin(label);
            } else {
              fetchRides();
            }
          } catch (err) {
            console.error('Location detection failed:', err);
            fetchRides();
          }
        }, (err) => {
          console.error('Geolocation error:', err);
          fetchRides();
        }, { timeout: 3000, maximumAge: 300000 }); // 3s strict timeout to prevent infinite hanging
      } else {
        fetchRides();
      }
    };
    initSearch();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchRides();
  };

  const handleBook = async (ride: any) => {
    // Open the negotiation/proposal modal for ALL rides to allow custom price/route
    setNegotiationRideId(ride._id);
    setNegotiationRide(ride);
    
    // Fallback: If booking WITHOUT a search (origin/destination are empty), 
    // pick up the rider's published locations.
    if (!origin && !destination) {
      setOrigin(ride.origin);
      setDestination(ride.destination);
      if (ride.originCoords) {
        setOLat(ride.originCoords.lat);
        setOLng(ride.originCoords.lng);
      }
      if (ride.destinationCoords) {
        setDLat(ride.destinationCoords.lat);
        setDLng(ride.destinationCoords.lng);
      }
    }
    
    // Default proposed price
    // If exact match (or now filled from fallback) -> use rider's price
    const isExactMatch = (origin === ride.origin && destination === ride.destination) || (!origin && !destination);
    setProposedPrice(isExactMatch ? ride.price : Math.round(ride.price * 0.7));
  };

  const submitNegotiation = async () => {
    if (!negotiationRideId) return;
    setNegotiationLoading(true);
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          rideId: negotiationRideId,
          proposal: {
            origin,
            destination,
            price: proposedPrice,
            originCoords: { lat: oLat, lng: oLng },
            destinationCoords: { lat: dLat, lng: dLng }
          }
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Request failed');
      } else {
        alert('Price and Route proposal sent to Rider!');
        setNegotiationRideId(null);
      }
    } catch (err) {
      alert('Error sending proposal');
    } finally {
      setNegotiationLoading(false);
    }
  };

  const sortedRides = useMemo(() => {
    return [...rides].sort((a, b) => {
      if (sortBy === 'price_asc') {
        return a.price - b.price;
      }
      if (sortBy === 'time_asc') {
        // Simple time comparison for format like '10:00 AM'
        const timeA = new Date(`2000/01/01 ${a.time}`).getTime();
        const timeB = new Date(`2000/01/01 ${b.time}`).getTime();
        return timeA - timeB;
      }
      return 0;
    });
  }, [rides, sortBy]);

  return (
    <>
      {/* Search Header */}
      <div className="relative pt-16 pb-28 px-4 sm:px-6 lg:px-8 hero-gradient overflow-hidden">
        {/* Soft overlay gradient wrapper to blend map edges nicely seamlessly */}
        <div className="absolute inset-0 bg-black/10"></div>
        
        <div className="max-w-4xl mx-auto text-center relative z-10">
          <h1 className="text-3xl md:text-5xl font-extrabold text-white mb-4 drop-shadow-sm tracking-tight">
            Where do you want to go?
          </h1>
          <p className="text-white/80 text-lg font-medium max-w-md mx-auto">Find budget-friendly shared rides with verified users.</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-16 mb-20 relative z-10">
        <form onSubmit={handleSearch} className="bg-white dark:bg-gray-800 rounded-3xl shadow-xl p-4 flex flex-col md:flex-row items-center gap-4 border border-gray-200 dark:border-gray-700">
          <div className="flex flex-col md:flex-row flex-grow items-center gap-4">
            <AddressAutocomplete
              placeholder="Origin"
              value={origin}
              onChange={(val, coords) => {
                setOrigin(val);
                setOLat(coords?.lat || null);
                setOLng(coords?.lng || null);
              }}
              className="flex-grow rounded-2xl border-none ring-0 focus:ring-2 focus:ring-[#00AFF5] shadow-inner text-gray-900 font-bold"
            />
            
            <button 
              type="button" 
              onClick={handleSwap} 
              className="hidden md:flex p-2.5 rounded-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-sm text-[#00AFF5] hover:bg-[#00AFF5] hover:text-white transition-all shrink-0 transform hover:rotate-180 duration-500"
              title="Swap locations"
            >
              <ArrowLeftRight size={18} />
            </button>

            <div className="md:hidden flex justify-center -my-2">
              <button 
                type="button" 
                onClick={handleSwap} 
                className="p-2 rounded-full bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 shadow-sm text-gray-400"
              >
                <ArrowUpDown size={16} />
              </button>
            </div>

            <AddressAutocomplete
              placeholder="Destination"
              value={destination}
              onChange={(val, coords) => {
                setDestination(val);
                setDLat(coords?.lat || null);
                setDLng(coords?.lng || null);
              }}
              className="flex-grow rounded-2xl border-none ring-0 focus:ring-2 focus:ring-[#00AFF5] shadow-inner text-gray-900 font-bold"
            />
          </div>

          <div className="flex-1 w-full relative">
            <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
              <Calendar className="text-gray-400" size={20} />
            </div>
            <input
              type="date"
              className="w-full pl-12 pr-4 py-4 rounded-xl border border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-[#00AFF5] text-lg font-medium transition-all text-gray-700 dark:text-gray-300"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          <button type="submit" className="w-full md:w-auto px-8 py-4 rounded-xl bg-[#00AFF5] text-white font-bold text-lg hover:bg-[#0096D6] hover:shadow-lg transition-all flex items-center justify-center gap-2 group">
            <SearchIcon className="group-hover:scale-110 transition-transform" />
            <span>Search</span>
          </button>
        </form>

        {/* Sorting Dropdown */}
        {!loading && rides.length > 0 && (
          <div className="mt-8 flex justify-end items-center gap-3">
            <span className="text-sm font-bold text-gray-500 uppercase tracking-wider">Sort By:</span>
            <select 
              className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-2 text-sm font-bold text-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00AFF5] cursor-pointer"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="price_asc">💰 Cheapest First</option>
              <option value="time_asc">🕒 Earliest First</option>
            </select>
          </div>
        )}

        <div className="mt-8 max-w-4xl mx-auto space-y-6">
          {hasFallback && (
            <div className="p-4 bg-blue-50/80 dark:bg-blue-900/10 text-[#00AFF5] dark:text-blue-400 rounded-2xl border border-blue-100 dark:border-blue-900/30 text-center font-bold text-sm tracking-wide shadow-sm">
               No exact ride found for the selected items. Showing all upcoming rides instead.
            </div>
          )}
          {loading && (
            <div className="grid grid-cols-1 gap-6 animate-pulse">
              {[1, 2, 3].map((_, i) => (
                <div key={i} className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 space-y-5">
                  <div className="flex items-center gap-4">
                    <div className="h-4 w-24 bg-gray-100 dark:bg-gray-800 rounded-md"></div>
                    <div className="h-6 w-16 bg-gray-200 dark:bg-gray-700 rounded-xl"></div>
                  </div>
                  
                  <div className="relative pl-6 space-y-4">
                    <div className="absolute left-1.5 top-2 bottom-2 w-0.5 bg-gray-100 dark:bg-gray-800"></div>
                    <div className="relative flex flex-col gap-1">
                      <div className="absolute -left-7 top-1 w-3 h-3 rounded-full border-2 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 z-10"></div>
                      <div className="h-5 w-1/3 bg-gray-200 dark:bg-gray-700 rounded-md"></div>
                    </div>
                    <div className="relative flex flex-col gap-1">
                      <div className="absolute -left-7 top-1 w-3 h-3 rounded-full border-2 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 z-10"></div>
                      <div className="h-5 w-1/4 bg-gray-100 dark:bg-gray-800 rounded-md"></div>
                    </div>
                  </div>

                  <div className="flex justify-between items-center pt-4 border-t border-gray-50 dark:border-gray-700">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-700 flex-shrink-0"></div>
                      <div className="h-4 w-20 bg-gray-100 dark:bg-gray-800 rounded-md"></div>
                    </div>
                    <div className="h-7 w-16 bg-gray-200/60 dark:bg-gray-700/60 rounded-xl"></div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {error && (
            <div className="p-4 bg-red-50 text-red-600 rounded-2xl text-center font-medium">
              {error}
            </div>
          )}

          {!loading && !error && rides.length === 0 && (
            <div className="text-center py-20 bg-white dark:bg-gray-800 rounded-3xl shadow-xl border border-gray-100 dark:border-gray-700 max-w-lg mx-auto mt-12 p-10 relative z-10">
              <div className="w-16 h-16 bg-blue-50 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-5 text-[#00AFF5] shadow-inner">
                <SearchIcon size={28} className="animate-pulse" />
              </div>
              
              <h3 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight mb-2">No Rides Found</h3>
              <p className="text-gray-500 dark:text-gray-400 text-md font-semibold mb-8 max-w-xs mx-auto leading-relaxed">
                We couldn't find any offered seats for this path. Be the first to start a ride!
              </p>
              
              {!userLoading && user?.role !== 'passenger' && (
                <Link 
                  href="/publish" 
                  className="inline-flex items-center gap-2 justify-center px-8 py-3.5 bg-[#00AFF5] text-white font-black rounded-xl hover:bg-[#0096D6] transition-all shadow-lg shadow-blue-200 dark:shadow-none hover:shadow-xl hover:-translate-y-0.5 duration-200"
                >
                  <span>Publish a Ride Instead</span>
                  <PlusCircle size={20} />
                </Link>
              )}
            </div>
          )}

          {!loading && sortedRides.map((ride) => (
            <div 
              key={ride._id} 
              className={`bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border transition-all duration-300 group ${
                ride.isBooked 
                  ? 'border-red-500 shadow-md bg-red-50/30 dark:bg-red-900/10' 
                  : 'border-gray-100 dark:border-gray-710 hover:shadow-xl hover:border-[#00AFF5]/30 hover:-translate-y-1.5 dark:border-gray-700 hover:shadow-[#00AFF5]/5'
              }`}
            >
              <div className="flex flex-col md:flex-row justify-between w-full">
                <div className="flex-1">
                  <div className="flex items-center gap-4 text-sm font-semibold text-gray-500 mb-4">
                    <span className="flex items-center gap-1.5"><Calendar size={16} /> {new Date(ride.date).toLocaleDateString()}</span>
                    <span>•</span>
                    <span className="text-gray-900 dark:text-white font-bold text-xl">{formatTimeTo12h(ride.time)}</span>
                    {ride.isBooked && (
                      <span className="ml-2 px-3 py-1 bg-red-500 text-white text-[10px] uppercase font-black rounded-full tracking-wider animate-pulse">
                        Requested
                      </span>
                    )}
                  </div>
                  
                  <div className="relative pl-6 space-y-6">
                    <div className="absolute left-1.5 top-2 bottom-2 w-0.5 bg-gray-200 dark:bg-gray-700"></div>
                    {ride.isPartialMatch ? (
                      <div className="pb-6 mb-2 border-b border-gray-100 dark:border-gray-700/50">
                        <div className="flex flex-col gap-2">
                           <p className="text-[13px] font-black text-gray-400 uppercase tracking-widest bg-gray-50 dark:bg-gray-700/50 px-2.5 py-1.5 rounded-lg w-fit flex items-center gap-2">
                             <div className="w-1.5 h-1.5 rounded-full bg-[#00AFF5] animate-pulse"></div>
                             Full Trip: {ride.origin} → {ride.destination}
                           </p>
                           {ride.routeAreas && ride.routeAreas.length > 0 && (
                             <div className="flex flex-wrap gap-1.5 items-center pl-1">
                               <span className="text-[9px] font-black text-[#00AFF5] uppercase mr-1">Passing Through:</span>
                               {ride.routeAreas.map((area: string, idx: number) => (
                                 <span key={idx} className="text-[10px] font-bold text-gray-500 bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded-md">
                                   {area}{idx < ride.routeAreas.length - 1 ? "" : ""}
                                 </span>
                               ))}
                             </div>
                           )}
                        </div>
                      </div>
                    ) : null}

                    <div className="relative">
                      <div className="absolute -left-7 top-1 w-3 h-3 rounded-full border-2 border-[#00AFF5] bg-white dark:bg-gray-800 z-10"></div>
                      <h4 className="text-xl font-bold text-gray-900 dark:text-white leading-none">
                        {(ride.isPartialMatch && origin) ? origin : ride.origin}
                      </h4>
                    </div>
                    <div className="relative">
                      <div className="absolute -left-7 top-1 w-3 h-3 rounded-full border-2 border-[#00AFF5] bg-[#00AFF5] z-10"></div>
                      <h4 className="text-xl font-bold text-gray-900 dark:text-white leading-none">
                        {(ride.isPartialMatch && destination) ? destination : ride.destination}
                      </h4>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col justify-between items-end mt-6 md:mt-0 pl-0 md:pl-6 md:border-l border-gray-100 dark:border-gray-700">
                  <div className="text-right">
                    {((origin && origin !== ride.origin) || (destination && destination !== ride.destination)) && oLat && oLng && dLat && dLng ? (
                      <div className="flex flex-col items-end">
                        <span className="px-3 py-1 bg-[#00AFF5]/10 text-[#00AFF5] text-xs font-black uppercase rounded-lg border border-[#00AFF5]/20 tracking-wider">
                          Negotiable
                        </span>
                        <p className="text-[10px] text-gray-400 font-bold uppercase mt-1 tracking-tighter">Part of longer trip</p>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center bg-white dark:bg-gray-800 border-2 border-gray-100 dark:border-gray-700 rounded-2xl px-5 py-2.5 shadow-sm">
                        <span className="text-3xl font-black text-gray-900 dark:text-white leading-none mb-1">₹{ride.price}</span>
                        {ride.distance > 0 && (
                          <p className="text-[10px] text-gray-400 font-black uppercase tracking-wider">
                            ₹{(ride.price / (ride.distance / 1000)).toFixed(1)} / KM
                          </p>
                        )}
                      </div>
                    )}
                    <p className="text-sm text-gray-500 font-medium mt-2">{ride.availableSeats} seat(s) left</p>
                  </div>
                  <button 
                    onClick={() => !ride.isBooked && handleBook(ride)}
                    disabled={ride.isBooked}
                    className={`mt-6 md:mt-0 px-6 py-2.5 rounded-full font-bold transition-all flex items-center gap-2 ${
                      ride.isBooked 
                        ? 'bg-red-100 text-red-600 cursor-not-allowed border border-red-200' 
                        : 'bg-gray-100 hover:bg-[#00AFF5] hover:text-white text-gray-900'
                    }`}
                  >
                    <span>{ride.isBooked ? 'Requested' : 'Request to book'}</span>
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-gray-100 dark:border-gray-700 flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-gray-500 shrink-0">
                  <User size={20} />
                </div>
                <div className="overflow-hidden">
                  <h5 className="font-bold text-gray-900 dark:text-white text-md truncate">{ride.riderId?.name}</h5>
                  <p className="text-sm text-gray-500">
                    {ride.riderId?.bikeDetails?.model ? `Rides a ${ride.riderId.bikeDetails.model}` : 'Bike details unavailable'}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Negotiation & Partial Trip Modal */}
      {negotiationRideId && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-white dark:bg-gray-800 w-full max-w-md rounded-[2.5rem] p-8 shadow-2xl border border-gray-100 dark:border-gray-700 relative animate-in zoom-in-95 duration-300">
            
            
            <button 
              onClick={() => setNegotiationRideId(null)}
              className="absolute top-6 right-6 p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors z-10"
            >
              <X size={20} className="text-gray-400" />
            </button>

            <div className="mb-8 pr-10">
              <h2 className="text-2xl font-black text-gray-900 dark:text-white mb-2 tracking-tight">
                {origin === negotiationRide?.origin && destination === negotiationRide?.destination 
                  ? 'Confirm Your Price' 
                  : 'Partial Trip Details'}
              </h2>
              <p className="text-gray-500 dark:text-gray-400 font-medium text-sm">
                {origin === negotiationRide?.origin && destination === negotiationRide?.destination
                  ? 'You can enter your proposed price and send a request for this ride.'
                  : 'Please verify your exact pickup and drop-off points before entering your proposed price.'}
              </p>
            </div>

            <div className="space-y-6">
              <div className="space-y-4">
                {/* Only show address inputs if it's NOT an exact match */}
                {(origin !== negotiationRide?.origin || destination !== negotiationRide?.destination) ? (
                  <>
                    <div className="relative">
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1 mb-2">Pickup Point</p>
                      <AddressAutocomplete
                        placeholder="Enter pickup point"
                        value={origin}
                        onChange={(val, coords) => {
                          setOrigin(val);
                          if (coords) {
                             setOLat(coords.lat);
                             setOLng(coords.lng);
                          }
                        }}
                        className="rounded-2xl"
                      />
                    </div>
                    <div className="relative">
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1 mb-2">Drop-off Point</p>
                      <AddressAutocomplete
                        placeholder="Enter drop-off point"
                        value={destination}
                        onChange={(val, coords) => {
                          setDestination(val);
                          if (coords) {
                             setDLat(coords.lat);
                             setDLng(coords.lng);
                          }
                        }}
                        className="rounded-2xl"
                      />
                    </div>
                  </>
                ) : (
                   <div className="p-4 bg-gray-50 dark:bg-gray-900/50 rounded-2xl border border-gray-100 dark:border-gray-700">
                      <div className="flex items-center gap-2 mb-2">
                        <MapPin size={14} className="text-[#00AFF5]" />
                        <span className="text-sm font-bold text-gray-700 dark:text-gray-300 truncate">{origin} → {destination}</span>
                      </div>
                      <p className="text-[10px] uppercase font-black text-gray-400 tracking-widest">Full Trip Booking</p>
                   </div>
                )}
              </div>

              <div className="flex flex-col items-center justify-center space-y-4">
                <label className="text-xs font-black text-gray-400 uppercase tracking-[0.2em] text-center">Your Proposed Price</label>
                
                <div className="relative group">
                  <div className="flex items-center justify-center gap-2 bg-gray-50 dark:bg-gray-900 px-8 py-5 rounded-3xl border-2 border-gray-100 dark:border-gray-700 focus-within:border-[#00AFF5] transition-all shadow-inner">
                    <span className="text-3xl font-black text-[#00AFF5]">₹</span>
                    <input 
                      type="number"
                      min="10"
                      max="2000"
                      value={proposedPrice}
                      onChange={(e) => setProposedPrice(Number(e.target.value))}
                      className="bg-transparent border-none p-0 w-32 text-4xl font-black focus:outline-none focus:ring-0 text-gray-900 dark:text-white text-center [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      placeholder="0"
                    />
                  </div>
                  <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                      Recommended: <span className="text-[#00AFF5]">₹{Math.round(proposedPrice || 0)}</span>
                    </p>
                  </div>
                </div>
              </div>

              <button
                onClick={submitNegotiation}
                disabled={negotiationLoading}
                className="w-full py-4 rounded-2xl bg-[#00AFF5] text-white font-black text-lg hover:bg-[#0096D6] shadow-xl shadow-blue-200 dark:shadow-none hover:shadow-2xl transition-all flex items-center justify-center gap-2 group"
              >
                {negotiationLoading ? <Loader2 className="animate-spin" /> : <span>Send Request to Rider</span>}
                <ChevronRight size={20} className="group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default function SearchRide() {
  return (
    <div className="min-h-[calc(100vh-80px)] bg-gray-50 dark:bg-gray-900">
      <Suspense fallback={<div className="p-12 text-center">Loading search component...</div>}>
        <SearchContent />
      </Suspense>
    </div>
  );
}
