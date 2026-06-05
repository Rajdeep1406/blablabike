"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { MapPin, Calendar, Search, ArrowRight, ShieldCheck, Zap, Coins, ArrowLeftRight } from 'lucide-react';
import AddressAutocomplete from '@/components/AddressAutocomplete';
import dynamic from 'next/dynamic';

const LiveMap = dynamic(() => import('@/components/LiveMap'), { ssr: false });

export default function Home() {
  const router = useRouter();
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [date, setDate] = useState('');
  const [originCoords, setOriginCoords] = useState<{lat: number; lng: number} | null>(null);
  const [destinationCoords, setDestinationCoords] = useState<{lat: number; lng: number} | null>(null);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
        }
      } catch (err) {}
    };
    fetchUser();
  }, []);

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (origin) params.set('origin', origin);
    if (destination) params.set('destination', destination);
    if (date) params.set('date', date);
    router.push(`/search?${params.toString()}`);
  };

  const handleSwap = () => {
    const tempOrigin = origin;
    setOrigin(destination);
    setDestination(tempOrigin);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 font-sans relative select-none">

      {/* Hero Section - very high z-index to ensure dropdown is on top of ALL other sections */}
      {/* Hero Section */}
      <section className="relative w-full hero-gradient min-h-screen flex items-center justify-center -mt-20 pt-24 md:pt-0 z-10">
        
        {/* Live Map Background Backdrop — Highly Premium Look */}
        <div className="absolute inset-0 z-0 opacity-40 select-none pointer-events-none overflow-hidden" style={{ transform: 'translateZ(0)', willChange: 'transform' }}>
          <LiveMap
            riderLocation={null}
            passengerLocation={null}
            originCoords={{ lat: 19.0760, lng: 72.8777 }} // Mumbai
            destinationCoords={{ lat: 19.1176, lng: 72.8661 }} // Andheri
            origin="Mumbai"
            destination="Andheri"
            showHUD={false}
          />
          {/* Soft overlay gradient wrapper to blend map edges nicely seamlessly */}
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/5 to-white dark:via-gray-950/20 dark:to-gray-950"></div>
        </div>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-20 flex flex-col items-center text-center -mt-16 md:-mt-24 select-none">
          
          {/* Welcome Tagline */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#00AFF5]/10 text-[#00AFF5] dark:text-[#00AFF5] font-bold text-sm mb-6 border border-[#00AFF5]/20 animate-pulse bg-white/10 backdrop-blur-sm select-none cursor-default">
             🚀 Trusted by 10k+ Bikers
          </div>

          <h1 className="text-5xl md:text-8xl font-black tracking-tight text-gray-900 dark:text-white mb-6 drop-shadow-md leading-[1.25] md:leading-[1.2] select-none cursor-default pointer-events-none">
            Your ride. Your <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#00AFF5] to-violet-500">Choice.</span>
          </h1>
          <p className="text-lg md:text-xl text-gray-600 dark:text-gray-200 mb-10 max-w-2xl font-semibold drop-shadow-sm select-none cursor-default pointer-events-none">
            Join thousands of bike riders sharing their journeys. Save money, travel faster, and meet great people across cities.
          </p>

          {/* Search Box Overlay with Dynamic transparent layers */}
          <div className="w-full max-w-[1200px] glassmorphism rounded-3xl p-3 md:p-3.5 shadow-2xl flex flex-col md:flex-row gap-2 items-center border border-white/20 relative z-30">
            <div className="flex-[3] w-full min-w-0">
              <AddressAutocomplete
                placeholder="Leaving from"
                value={origin || ''}
                onChange={(val, coords) => {
                  setOrigin(val);
                  if (coords) setOriginCoords(coords);
                }}
                className="w-full"
              />
            </div>
            
            <button 
              type="button" 
              onClick={handleSwap}
              className="p-2 rounded-full bg-white/10 dark:bg-gray-800/50 border border-white/20 dark:border-gray-700 text-[#00AFF5] hover:bg-[#00AFF5] hover:text-white transition-all transform hover:rotate-180 duration-500 shrink-0 shadow-lg backdrop-blur-md"
              title="Swap Locations"
            >
              <ArrowLeftRight size={18} />
            </button>
            
            <div className="flex-[3] w-full min-w-0">
              <AddressAutocomplete
                placeholder="Going to"
                value={destination || ''}
                onChange={(val, coords) => {
                  setDestination(val);
                  if (coords) setDestinationCoords(coords);
                }}
                className="w-full"
              />
            </div>

            <div className="w-full md:w-[210px] relative shrink-0">
              <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                <Calendar className="text-gray-400" size={18} />
              </div>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full pl-9 pr-2 py-4 rounded-xl border border-gray-200 focus:outline-none focus:border-[#00AFF5] focus:ring-1 focus:ring-[#00AFF5] text-sm transition-all dark:bg-gray-900 dark:border-gray-700 dark:text-white font-medium dark:[color-scheme:dark]"
              />
            </div>

            <button 
              onClick={handleSearch}
              className="w-full md:w-auto px-10 py-4 rounded-xl bg-[#00AFF5] text-white font-bold text-lg hover:bg-[#0096D6] hover:shadow-lg shadow-[#00AFF5]/20 hover:shadow-[#00AFF5]/40 transition-all flex items-center justify-center gap-2 group shrink-0"
            >
              <Search size={20} className="group-hover:scale-110 transition-transform" />
              <span>Search</span>
            </button>
          </div>

          {!user && (
            <div className="mt-8 flex items-center gap-4 text-sm font-medium text-gray-200">
              <span>Or publish as a rider?</span>
              <Link href="/publish" className="flex items-center gap-1 text-[#00AFF5] hover:underline hover:scale-105 transition-transform font-bold">
                Publish a ride <ArrowRight size={16} />
              </Link>
            </div>
          )}

        </div>
      </section>

      {/* Feature Section */}
      <section className="py-24 bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800 relative z-10 cursor-default">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center mb-16 select-none pointer-events-none">
             <h2 className="text-3xl md:text-5xl font-black text-gray-900 dark:text-white">Why Ride with US?</h2>
             <p className="text-gray-500 mt-3 font-medium">Smartest ways to travel safely & affordably.</p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8 text-center">
            
            <div className="flex flex-col items-center p-8 space-y-4 rounded-3xl bg-gray-50 dark:bg-gray-800 grid-glow hover:-translate-y-2 transition-all duration-300 border border-gray-100 dark:border-gray-700">
              <div className="w-16 h-16 rounded-2xl bg-[#00AFF5]/10 text-[#00AFF5] flex items-center justify-center text-3xl mb-2">
                <Coins size={32} />
              </div>
              <h3 className="text-2xl font-black text-gray-900 dark:text-white pointer-events-none">Save Maximum Costs</h3>
              <p className="text-gray-500 dark:text-gray-400 font-semibold pointer-events-none">No matter where you're going, find the perfect ride from our wide range of bikes going your way, cheap & reliably.</p>
            </div>

            <div className="flex flex-col items-center p-8 space-y-4 rounded-3xl bg-gray-50 dark:bg-gray-800 grid-glow hover:-translate-y-2 transition-all duration-300 border border-gray-100 dark:border-gray-700">
              <div className="w-16 h-16 rounded-2xl bg-violet-100 dark:bg-violet-900/30 text-violet-500 flex items-center justify-center text-3xl mb-2">
                 <ShieldCheck size={32} />
              </div>
              <h3 className="text-2xl font-black text-gray-900 dark:text-white pointer-events-none">Verified Secure Profiles</h3>
              <p className="text-gray-500 dark:text-gray-400 font-semibold pointer-events-none">We take time to verify each member. We inspect ID checks, detailed reviews and history for accurate safe travel protocols.</p>
            </div>

            <div className="flex flex-col items-center p-8 space-y-4 rounded-3xl bg-gray-50 dark:bg-gray-800 grid-glow hover:-translate-y-2 transition-all duration-300 border border-gray-100 dark:border-gray-700">
              <div className="w-16 h-16 rounded-2xl bg-green-100 dark:bg-green-900/30 text-green-500 flex items-center justify-center text-3xl mb-2">
                <Zap size={32} />
              </div>
              <h3 className="text-2xl font-black text-gray-900 dark:text-white pointer-events-none">Instant Tap & Go</h3>
              <p className="text-gray-500 dark:text-gray-400 font-semibold pointer-events-none">Booking a ride is easier than ever with interactive glass sliders! Single tap request is sent accurately within clicks.</p>
            </div>

            <div className="flex flex-col items-center p-8 space-y-4 rounded-3xl bg-gray-50 dark:bg-gray-800 grid-glow hover:-translate-y-2 transition-all duration-300 border border-gray-100 dark:border-gray-700">
              <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-900/30 text-amber-500 flex items-center justify-center text-3xl mb-2 flex-shrink-0">
                <MapPin size={32} />
              </div>
              <h3 className="text-2xl font-black text-gray-900 dark:text-white pointer-events-none">Real-Time Tracking</h3>
              <p className="text-gray-500 dark:text-gray-400 font-semibold pointer-events-none">Real-time tracking with integrated GPS enables users to view driver location and the estimated arrival time on the map.</p>
            </div>

          </div>
        </div>
      </section>
    </div>
  );
}
