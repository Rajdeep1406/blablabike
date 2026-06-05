import Link from 'next/link';
import { Bike, Github, Twitter, Linkedin, Phone } from 'lucide-react';
import { Heart } from 'lucide-react'; // Keeping Heart for potential future use or just removing if really not needed. I'll remove it.


export default function Footer() {
  return (
    <footer className="bg-gray-950 text-gray-300 border-t border-gray-900 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-12 text-sm">
          {/* Logo Section */}
          <div className="flex flex-col space-y-4 col-span-1 sm:col-span-2 md:col-span-1">
            <Link href="/" className="flex items-center gap-2 group w-fit">
              <div className="bg-[#00AFF5] text-white p-2 rounded-xl group-hover:scale-110 transition-transform shadow-lg shadow-[#00AFF5]/30">
                <Bike size={24} strokeWidth={3} />
              </div>
              <span className="notranslate text-xl font-black text-white tracking-tight">
                BlaBla<span className="text-[#00AFF5]">Bike</span>
              </span>

            </Link>
            <p className="text-gray-400 font-medium leading-relaxed max-w-xs">
              Direct peer-to-peer ride sharing for bikes. Travel faster, save costs and help reduce traffic commute.
            </p>
          </div>

          {/* Column 1 */}
          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-5">Company</h4>
            <ul className="space-y-3.5">
              <li><Link href="/about" className="hover:text-[#00AFF5] transition-colors font-medium">About Us</Link></li>
              <li><Link href="/safety" className="hover:text-[#00AFF5] transition-colors font-medium">Safety Guidelines</Link></li>
            </ul>

          </div>

          {/* Column 2 */}
          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-5">Resources</h4>
            <ul className="space-y-3.5">
              <li><Link href="/help" className="hover:text-[#00AFF5] transition-colors font-medium">Help Center</Link></li>
              <li><Link href="#" className="hover:text-[#00AFF5] transition-colors font-medium">Community Standards</Link></li>
              <li><Link href="tel:100" className="hover:text-red-500 transition-colors font-medium flex items-center gap-1.5"><Phone size={14} className="text-red-500" /> Police: 100</Link></li>
              <li><Link href="tel:102" className="hover:text-red-500 transition-colors font-medium flex items-center gap-1.5"><Phone size={14} className="text-red-500" /> Ambulance: 102</Link></li>
              <li><Link href="tel:1091" className="hover:text-red-500 transition-colors font-medium flex items-center gap-1.5"><Phone size={14} className="text-red-500" /> Protection Hotline: 1091</Link></li>
            </ul>

          </div>

          {/* Column 3 - Socials & Contact */}
          <div className="flex flex-col space-y-4">
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-5">Connect & Support</h4>
            <div className="space-y-3 mb-5">
              <Link 
                href="mailto:blablabike.official@gmail.com" 
                className="flex items-center gap-2 group hover:text-[#00AFF5] transition-all"
              >
                <div className="w-8 h-8 rounded-lg bg-gray-900 border border-gray-800 flex items-center justify-center group-hover:bg-[#00AFF5]/10 group-hover:border-[#00AFF5]/30">
                   <Heart size={14} className="text-[#00AFF5]" />
                </div>
                <span className="font-bold text-[13px] text-gray-400 group-hover:text-white truncate">blablabike.official@gmail.com</span>
              </Link>
            </div>
            <div className="flex gap-4">
              <Link href="#" className="bg-gray-900 p-2.5 rounded-xl hover:bg-[#00AFF5] transition-all hover:text-white border border-gray-800 hover:border-transparent">
                <Github size={20} />
              </Link>
              <Link href="#" className="bg-gray-900 p-2.5 rounded-xl hover:bg-[#00AFF5] transition-all hover:text-white border border-gray-800 hover:border-transparent">
                <Twitter size={20} />
              </Link>
              <Link href="#" className="bg-gray-900 p-2.5 rounded-xl hover:bg-[#00AFF5] transition-all hover:text-white border border-gray-800 hover:border-transparent">
                <Linkedin size={20} />
              </Link>
            </div>

          </div>
        </div>

        {/* Footer Bottom */}
        <div className="border-t border-gray-900 mt-14 pt-8 flex flex-col md:flex-row items-center justify-between text-gray-400 text-xs gap-4">
          <div className="font-medium">
            © {new Date().getFullYear()} <span className="notranslate">BlaBlaBike</span>. All rights reserved.

          </div>

        </div>
      </div>
    </footer>
  );
}
