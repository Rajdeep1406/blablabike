"use client";

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { MapPin, Calendar, Clock, DollarSign, Users, ArrowRight, CheckCircle } from 'lucide-react';
import AddressAutocomplete from '@/components/AddressAutocomplete';

export default function PublishRide() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    origin: '',
    destination: '',
    originCoords: null as { lat: number; lng: number } | null,
    destinationCoords: null as { lat: number; lng: number } | null,
    date: '',
    time: '',
    price: '',
    availableSeats: '1',
  });
  const [distance, setDistance] = useState<number | null>(null);
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [showSuccess, setShowSuccess] = useState(false);

  // Restrict access
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch('/api/auth/me');
        if (!res.ok) {
          router.push('/login');
          return;
        }
        const data = await res.json();
        if (data.user.role !== 'rider') {
          router.push('/');
        } else {
          setAuthLoading(false);
          // Auto-detect location for "Leaving from" after auth check
          if (navigator.geolocation && !formData.origin) {
            navigator.geolocation.getCurrentPosition(async (position) => {
              try {
                const { latitude, longitude } = position.coords;
                const res = await fetch(`https://photon.komoot.io/reverse?lat=${latitude}&lon=${longitude}`);
                const data = await res.json();
                if (data.features && data.features.length > 0) {
                  const p = data.features[0].properties;
                  const parts = [p.name, p.city, p.state].filter(Boolean);
                  const coords = {
                    lat: data.features[0].geometry.coordinates[1],
                    lng: data.features[0].geometry.coordinates[0]
                  };
                  setFormData(prev => ({ ...prev, origin: parts.join(', '), originCoords: coords }));
                }
              } catch (err) {
                console.error('Location detection failed:', err);
              }
            }, (error) => {
              console.error('Geolocation failed', error);
            }, { timeout: 5000, maximumAge: 300000 });
          }
        }
      } catch (err) {
        router.push('/');
      }
    };
    checkAuth();
  }, [router]);

  // Simple Client-side Cache for OSRM to reduce latency
  const distanceCache = useRef<{ [key: string]: { dist: number, max: number } }>({});

  // Handle Distance Calculation (₹5/km rule)
  useEffect(() => {
    let timer: NodeJS.Timeout;
    const fetchDistance = async () => {
      if (formData.originCoords && formData.destinationCoords) {
        const { lat: oLat, lng: oLng } = formData.originCoords;
        const { lat: dLat, lng: dLng } = formData.destinationCoords;
        const cacheKey = `${oLat},${oLng}-${dLat},${dLng}`;

        if (distanceCache.current[cacheKey]) {
          const cached = distanceCache.current[cacheKey];
          setDistance(cached.dist);
          setMaxPrice(cached.max);
          return;
        }

        try {
          const res = await fetch(`http://router.project-osrm.org/route/v1/driving/${oLng},${oLat};${dLng},${dLat}?overview=false`);
          const data = await res.json();
          if (data.routes && data.routes.length > 0) {
            const distInMeters = data.routes[0].distance;
            const distInKm = distInMeters / 1000;
            const calculatedMaxPrice = Math.ceil(distInKm * 5); // ₹5/km ceiling
            
            // Update Cache
            distanceCache.current[cacheKey] = { dist: distInMeters, max: calculatedMaxPrice };
            
            setDistance(distInMeters);
            setMaxPrice(calculatedMaxPrice);
          }
        } catch (err) {
          console.error("Distance calculation failed", err);
        }
      } else {
        setDistance(null);
        setMaxPrice(null);
      }
    };
    
    // Debounce to prevent too many OSRM calls while user is typing/picking
    timer = setTimeout(fetchDistance, 300);
    return () => clearTimeout(timer);
  }, [formData.originCoords, formData.destinationCoords]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (maxPrice && Number(formData.price) > maxPrice) {
      setError(`Price cannot exceed ₹${maxPrice} (₹5/km limit)`);
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/rides', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, price: Number(formData.price), availableSeats: Number(formData.availableSeats) }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to publish ride');

      setShowSuccess(true);
      setTimeout(() => {
        router.push('/dashboard');
      }, 2000);
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#00AFF5]"></div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-80px)] bg-slate-50 dark:bg-slate-950 py-12 px-4 sm:px-6 lg:px-8 flex flex-col items-center relative overflow-hidden transition-colors duration-500">
      {/* Animated Scenic Travel Background */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none select-none">
        {/* Subtle Grid Pattern overlay */}
        <div className="absolute inset-0 dot-grid opacity-30 dark:opacity-20"></div>

        {/* Ambient Glows */}
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-[#00AFF5]/15 dark:bg-[#00AFF5]/8 rounded-full blur-[120px] animate-pulse-slow"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-violet-500/10 dark:bg-violet-500/5 rounded-full blur-[120px] animate-pulse-slow animation-delay-2000"></div>
        <div className="absolute top-[35%] left-[30%] w-96 h-96 bg-emerald-500/8 dark:bg-emerald-500/4 rounded-full blur-3xl animate-float"></div>

        {/* Detailed Winding Road Backdrop */}
        <svg
          className="absolute bottom-0 left-0 w-full h-[380px] text-slate-200/50 dark:text-slate-800/30"
          preserveAspectRatio="none"
          viewBox="0 0 1440 300"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Main Road Solid Path */}
          <path
            d="M-50 160 C 350 40, 550 260, 950 120 C 1200 30, 1350 210, 1500 160"
            stroke="currentColor"
            strokeWidth="12"
            strokeLinecap="round"
          />
          {/* Glowing Animated Dash Path */}
          <path
            d="M-50 160 C 350 40, 550 260, 950 120 C 1200 30, 1350 210, 1500 160"
            stroke="url(#roadGrad)"
            strokeWidth="3.5"
            strokeDasharray="14 14"
            className="animate-dash"
            strokeLinecap="round"
          />
          <defs>
            <linearGradient id="roadGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#00AFF5" />
              <stop offset="50%" stopColor="#8B5CF6" />
              <stop offset="100%" stopColor="#00AFF5" />
            </linearGradient>
          </defs>
        </svg>

        {/* Floating Clouds */}
        <div className="absolute top-[12%] left-[8%] opacity-25 dark:opacity-10 animate-float scale-90">
          <svg className="w-20 h-12 fill-current text-slate-400" viewBox="0 0 100 60">
            <path d="M20 40 a20 20 0 0 1 20 -20 a25 25 0 0 1 45 -5 a15 15 0 0 1 5 30 a10 10 0 0 1 -10 10 h-50 a10 10 0 0 1 -10 -15 z" />
          </svg>
        </div>
        <div className="absolute top-[28%] right-[10%] opacity-35 dark:opacity-15 animate-float animation-delay-2000 scale-110">
          <svg className="w-24 h-14 fill-current text-slate-400" viewBox="0 0 100 60">
            <path d="M20 40 a20 20 0 0 1 20 -20 a25 25 0 0 1 45 -5 a15 15 0 0 1 5 30 a10 10 0 0 1 -10 10 h-50 a10 10 0 0 1 -10 -15 z" />
          </svg>
        </div>

        {/* Dynamic Landscape Elements */}
        {/* Floating Milestone Card (Left) */}
        <div className="absolute top-[50%] left-[6%] bg-white/80 dark:bg-slate-900/60 backdrop-blur-md p-3 rounded-2xl shadow-lg border border-slate-100/50 dark:border-slate-800/40 flex items-center gap-3 animate-float hidden lg:flex">
          <div className="w-8 h-8 rounded-xl bg-violet-100 dark:bg-violet-900/30 text-violet-500 flex items-center justify-center font-bold text-xs shrink-0">
            ₹
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider leading-none">Best Pricing</p>
            <p className="text-xs font-extrabold text-slate-700 dark:text-slate-300">₹5 / km Limit</p>
          </div>
        </div>

        {/* Floating Safe Ride Card (Right) */}
        <div className="absolute top-[35%] right-[6%] bg-white/80 dark:bg-slate-900/60 backdrop-blur-md p-3 rounded-2xl shadow-lg border border-slate-100/50 dark:border-slate-800/40 flex items-center gap-3 animate-float animation-delay-4000 hidden lg:flex">
          <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 text-emerald-500 flex items-center justify-center shrink-0">
            <CheckCircle size={16} />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider leading-none">Verified</p>
            <p className="text-xs font-extrabold text-slate-700 dark:text-slate-300">Safe Rides</p>
          </div>
        </div>

        {/* Animated Rider/Bike Driving on Winding Road */}
        <div className="absolute bottom-[170px] left-0 w-full animate-bike-drive z-10 flex items-center pointer-events-none select-none">
          <div className="relative transform -translate-y-1/2 flex flex-col items-center">
            {/* Pulsing indicator ring */}
            <div className="absolute -inset-4 bg-[#00AFF5]/20 dark:bg-[#00AFF5]/10 rounded-full blur-md animate-pulse"></div>
            <div className="absolute -inset-2 bg-violet-500/20 rounded-full animate-ping"></div>

            {/* Traveler / Bike Card */}
            <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-3.5 py-2.5 rounded-2xl shadow-[0_10px_25px_-5px_rgba(0,0,0,0.1)] border border-slate-150 dark:border-slate-800 flex items-center gap-3">
              <div className="bg-[#00AFF5]/10 dark:bg-[#00AFF5]/20 p-2 rounded-xl text-[#00AFF5]">
                {/* Bike Icon */}
                <svg className="w-6 h-6 fill-none stroke-current" strokeWidth="2" viewBox="0 0 24 24">
                  <circle cx="5.5" cy="17.5" r="2.5" />
                  <circle cx="18.5" cy="17.5" r="2.5" />
                  <path d="M15 17.5L14 11.5L9.5 13.5L8.5 7.5H12L15 11.5H18" />
                  <path d="M12 7.5L14 3.5" />
                </svg>
              </div>
              <div className="flex flex-col pr-1">
                <span className="text-[9px] font-black text-violet-500 dark:text-violet-400 uppercase tracking-widest leading-none">Rider Active</span>
                <span className="text-[12px] font-extrabold text-slate-800 dark:text-slate-200 leading-tight">BlaBlaBike Active</span>
              </div>
            </div>
          </div>
        </div>

        {/* Scenic Mountain Outlines */}
        <svg
          className="absolute bottom-0 right-0 w-1/3 h-[180px] text-slate-200/30 dark:text-slate-900/20 opacity-70"
          viewBox="0 0 500 200"
          fill="currentColor"
          preserveAspectRatio="none"
        >
          <path d="M0 200 L150 80 L300 150 L450 50 L500 200 Z" />
        </svg>
        <svg
          className="absolute bottom-0 left-0 w-1/4 h-[120px] text-slate-200/20 dark:text-slate-900/10 opacity-50"
          viewBox="0 0 400 150"
          fill="currentColor"
          preserveAspectRatio="none"
        >
          <path d="M0 150 L100 60 L220 110 L320 40 L400 150 Z" />
        </svg>
      </div>

      {/* Success Notification Dialog */}
      {showSuccess && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl shadow-2xl flex flex-col items-center text-center max-w-sm w-full mx-4 border border-slate-100 dark:border-slate-800 scale-in-center duration-500">
            <div className="w-20 h-20 bg-emerald-100 dark:bg-emerald-950/40 text-emerald-500 rounded-full flex items-center justify-center mb-6">
              <CheckCircle size={40} className="animate-bounce" />
            </div>
            <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-2">Ride Published!</h3>
            <p className="text-slate-500 dark:text-slate-400 font-medium">Your ride has been successfully published. Redirecting to your dashboard...</p>
          </div>
        </div>
      )}

      {/* Publish Form Area */}
      <div className="max-w-2xl w-full relative z-10">
        <div className="text-center mb-10">
          <span className="px-3 py-1.5 rounded-full text-xs font-black bg-[#00AFF5]/10 text-[#00AFF5] dark:bg-[#00AFF5]/20 dark:text-[#00AFF5] uppercase tracking-widest inline-block mb-3 animate-pulse">
            EASY CARPOOLING
          </span>
          <h1 className="text-4xl lg:text-5xl font-black text-slate-900 dark:text-white tracking-tight">
            Publish a <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#00AFF5] to-violet-500">ride</span>
          </h1>
          <p className="mt-3 text-lg text-slate-600 dark:text-slate-400 font-medium">
            Share your travel costs and meet great people.
          </p>
        </div>

        <div className="glassmorphism dark:bg-slate-900/40 rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.06)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.3)] border border-white/60 dark:border-slate-800/40 overflow-hidden backdrop-blur-xl transition-all duration-300 hover:shadow-2xl">
          <form onSubmit={handleSubmit} className="p-8 space-y-8">
            {error && (
              <div className="p-4 bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 rounded-2xl border border-rose-100 dark:border-rose-900/30 text-sm font-semibold">
                {error}
              </div>
            )}

            <div className="space-y-6">
              <AddressAutocomplete
                required
                placeholder="Leaving from"
                value={formData.origin}
                onChange={(val, coords) => setFormData({ ...formData, origin: val, originCoords: coords || null })}
              />

              <AddressAutocomplete
                required
                placeholder="Going to"
                value={formData.destination}
                onChange={(val, coords) => setFormData({ ...formData, destination: val, destinationCoords: coords || null })}
              />

              {maxPrice !== null && (
                <div className="p-4 bg-[#00AFF5]/5 dark:bg-[#00AFF5]/10 rounded-2xl border border-[#00AFF5]/15 dark:border-[#00AFF5]/20 text-sm flex items-center gap-3 transition-all duration-300">
                  <div className="w-10 h-10 rounded-full bg-[#00AFF5]/10 dark:bg-[#00AFF5]/20 flex items-center justify-center text-[#00AFF5] shrink-0">
                    <DollarSign size={20} />
                  </div>
                  <div>
                    <p className="font-extrabold text-slate-800 dark:text-slate-200">Smart Pricing Applied</p>
                    <p className="text-slate-500 dark:text-slate-400 font-medium">
                      Estimated distance: <span className="font-extrabold text-[#00AFF5]">{(distance! / 1000).toFixed(1)} km</span>. 
                      Max price allowed: <span className="font-extrabold text-[#00AFF5]">₹{maxPrice}</span> (₹5/km)
                    </p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-6">
                <div className="relative">
                  <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none z-10">
                    <Calendar className="text-slate-400" size={20} />
                  </div>
                  <input
                    required
                    type="date"
                    className="w-full pl-11 pr-2 py-4 rounded-xl border border-slate-200 focus:outline-none focus:border-[#00AFF5] focus:ring-1 focus:ring-[#00AFF5] text-sm md:text-base font-medium transition-all dark:bg-slate-900/60 dark:border-slate-800 dark:text-white dark:[color-scheme:dark]"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  />
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none z-10">
                    <Clock className="text-slate-400" size={20} />
                  </div>
                  <input
                    required
                    type="time"
                    className="w-full pl-11 pr-2 py-4 rounded-xl border border-slate-200 focus:outline-none focus:border-[#00AFF5] focus:ring-1 focus:ring-[#00AFF5] text-sm md:text-base font-medium transition-all dark:bg-slate-900/60 dark:border-slate-800 dark:text-white dark:[color-scheme:dark]"
                    value={formData.time}
                    onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div className="relative">
                  <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none z-10">
                    <DollarSign className="text-slate-400" size={20} />
                  </div>
                  <input
                    required
                    type="number"
                    min="1"
                    max={maxPrice || undefined}
                    inputMode="numeric"
                    placeholder="Price per seat"
                    className="w-full pl-11 pr-4 py-4 rounded-xl border border-slate-200 focus:outline-none focus:border-[#00AFF5] focus:ring-1 focus:ring-[#00AFF5] text-lg font-bold transition-all dark:bg-slate-900/60 dark:border-slate-800 dark:text-white"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  />
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none z-10">
                    <Users className="text-slate-400" size={20} />
                  </div>
                  <input
                    required
                    type="number"
                    min="1"
                    max="2"
                    inputMode="numeric"
                    placeholder="Seats (1 or 2)"
                    className="w-full pl-11 pr-4 py-4 rounded-xl border border-slate-200 focus:outline-none focus:border-[#00AFF5] focus:ring-1 focus:ring-[#00AFF5] text-lg font-bold transition-all dark:bg-slate-900/60 dark:border-slate-800 dark:text-white"
                    value={formData.availableSeats}
                    onChange={(e) => setFormData({ ...formData, availableSeats: e.target.value })}
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 rounded-xl bg-gradient-to-r from-[#00AFF5] to-[#0096D6] hover:from-[#0096D6] hover:to-[#0082b8] text-white font-black text-lg hover:shadow-[0_10px_25px_-5px_rgba(0,175,245,0.4)] transition-all flex items-center justify-center gap-2 group disabled:opacity-75 disabled:cursor-not-allowed"
            >
              <span>{loading ? 'Publishing...' : 'Publish ride'}</span>
              {!loading && <ArrowRight className="group-hover:translate-x-1.5 transition-transform" size={20} />}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
