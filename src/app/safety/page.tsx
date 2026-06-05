import Link from 'next/link';
import { Shield, CheckCircle, Smartphone, AlertCircle } from 'lucide-react';

export default function SafetyPage() {
  const guidelines = [
    { icon: <Shield size={32} className="text-[#00AFF5]" />, title: 'Always Wear a Helmet', description: 'Riders and passengers are strictly advised to wear a helmet during every ride, for maximum road safety.' },
    { icon: <CheckCircle size={32} className="text-green-500" />, title: 'Profile Verification', description: 'Connect only with users items who have fully verified profiles using government ID card checks.' },
    { icon: <Smartphone size={32} className="text-purple-500" />, title: 'Share Your Ride Trip', description: 'Always share your live trip or static position view coordinates with your close friends/family for peace of mind.' },
    { icon: <AlertCircle size={32} className="text-orange-500" />, title: 'Report suspicious behavior', description: 'Do not hesitate to immediately contact support to report any suspicious or unsafe riders or passengers.' },
  ];

  return (
    <div className="bg-gray-50 dark:bg-gray-950 font-sans min-h-screen">
      {/* Hero Section */}
      <section className="bg-gray-900 text-white text-center py-20">
        <div className="max-w-4xl mx-auto px-4">
          <h1 className="text-4xl font-extrabold mb-4 tracking-tight"><span className="text-[#00AFF5]">Safety</span> Guidelines</h1>
          <p className="text-gray-400 font-medium">Your security is our top priority. Ride with confidence using BlaBlaBike.</p>
        </div>
      </section>

      {/* Grid for cards and content guidelines section frames */}
      <section className="max-w-5xl mx-auto px-4 py-16">
        <h2 className="text-2xl font-bold font-sans text-gray-900 dark:text-gray-100 border-b pb-4 mb-8">Ride Securely with these Tips</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {guidelines.map((guide, idx) => (
            <div key={idx} className="bg-white dark:bg-gray-900 p-8 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 hover:shadow-md transition-shadow flex gap-6 items-start">
              <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-2xl flex-shrink-0">
                {guide.icon}
              </div>
              <div>
                 <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{guide.title}</h3>
                 <p className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed">{guide.description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
