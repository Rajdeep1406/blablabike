import Link from 'next/link';
import { Bike, Users, Shield, Globe } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="bg-gray-50 dark:bg-gray-950 font-sans">
      {/* Hero Section */}
      <section className="hero-gradient py-24 px-4 sm:px-6 lg:px-8 text-center">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl sm:text-5xl font-extrabold text-gray-900 dark:text-white mb-6 tracking-tight">
            About <span className="text-[#00AFF5]">BlaBlaBike</span>
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-400 font-medium leading-relaxed max-w-2xl mx-auto">
            We are on a mission to revolutionize daily commuting by making bike-sharing affordable, fast, and accessible to everyone.
          </p>
        </div>
      </section>

      {/* Grid Content section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Card 1 */}
          <div className="bg-white dark:bg-gray-900 p-8 rounded-2xl shadow-md border border-gray-100 dark:border-gray-800 hover:shadow-lg transition-all animate-float">
            <div className="bg-blue-100 text-[#00AFF5] p-3 rounded-xl w-fit mb-4">
              <Users size={28} />
            </div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Connecting Riders</h3>
            <p className="text-gray-600 dark:text-gray-400 text-sm">
              We connect empty bike seats on your daily routes with passengers heading the same way. Share costs, meet new people, and commute speedier.
            </p>
          </div>

          {/* Card 2 */}
          <div className="bg-white dark:bg-gray-900 p-8 rounded-2xl shadow-md border border-gray-100 dark:border-gray-800 hover:shadow-lg transition-all animation-delay-2000 animate-float">
            <div className="bg-green-100 text-green-600 p-3 rounded-xl w-fit mb-4">
              <Shield size={28} />
            </div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Safety First</h3>
            <p className="text-gray-600 dark:text-gray-400 text-sm">
              With verified profiles, mandatory helmet tips, and riding safety guidelines, we prioritize your security on every single ride.
            </p>
          </div>

          {/* Card 3 */}
          <div className="bg-white dark:bg-gray-900 p-8 rounded-2xl shadow-md border border-gray-100 dark:border-gray-800 hover:shadow-lg transition-all animation-delay-4000 animate-float">
            <div className="bg-purple-100 text-purple-600 p-3 rounded-xl w-fit mb-4">
              <Globe size={28} />
            </div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Eco-Friendly</h3>
            <p className="text-gray-600 dark:text-gray-400 text-sm">
              Reducing empty seats on the road means less traffic congestion and a lesser carbon footprint for our cities. Scale correctly with BlaBlaBike.
            </p>
          </div>
        </div>

        <div className="mt-16 text-center">
          <Link href="/publish" className="px-8 py-3.5 rounded-full bg-[#00AFF5] text-white font-semibold hover:bg-[#0096D6] hover:shadow-lg hover:shadow-[#00AFF5]/30 transition-all hover:scale-105 active:scale-95">
             Start Sharing Rides Today
          </Link>
        </div>
      </section>
    </div>
  );
}
