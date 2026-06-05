"use client";

import { useState } from 'react';
import { ShieldAlert, Phone, Library, HardHat, Info, X } from 'lucide-react';

export default function EmergencyWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'emergency' | 'guidelines'>('emergency');

  const emergencyContacts = [
    { name: 'Police Helpline', number: '100', subtitle: 'General Police Emergency' },
    { name: 'Ambulance Helpline', number: '102', subtitle: 'Medical Emergency Services' },
    { name: 'Women Helpline', number: '1091', subtitle: 'Safety & Abuse Assistance' },
    { name: 'Child Helpline', number: '1098', subtitle: 'Children Protection & Support' },
  ];

  const guidelines = [
    {
      title: 'Mandatory Helmet Rule',
      content: 'Under Section 129 of MV Act, both the rider and passenger MUST wear a proper ISI-Certified Helmet during the ride.',
      icon: <HardHat className="text-orange-500" size={24} />,
    },
    {
      title: 'No Triple Riding',
      content: 'Only ONE passenger is allowed with the rider on a descriptive bike route ride sharing service.',
      icon: <Info className="text-blue-500" size={24} />,
    },
    {
      title: 'Respect Traffic Lights',
      content: 'Never skip red lights or ride in wrong lanes. Safety speed limit is within 60 Km/h standard thresholds.',
      icon: <ShieldAlert className="text-red-500" size={24} />,
    },
  ];

  return (
    <>
      {/* Floating Action Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-50 p-4 rounded-full bg-red-600 shadow-xl shadow-red-500/30 text-white hover:bg-red-700 hover:scale-110 active:scale-95 transition-all outline-none animate-bounce"
        aria-label="Safety and Emergency Help"
      >
        <ShieldAlert size={28} />
      </button>

      {/* Slide-over Modal Panel */}
      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex justify-end">
          <div className="w-full max-w-md bg-white dark:bg-gray-950 h-full shadow-2xl flex flex-col transition-all duration-300 transform">
            
            {/* Header */}
            <div className="p-6 bg-red-600 text-white flex justify-between items-center">
              <div>
                <h3 className="text-xl font-bold flex items-center gap-2">
                  <ShieldAlert size={24} /> Safety Help Center
                </h3>
                <p className="text-xs text-red-100">Quick emergencies & Safety guides</p>
              </div>
              <button 
                onClick={() => setIsOpen(false)}
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-all"
              >
                <X size={20} />
              </button>
            </div>

            {/* Sub-Navbar / Tabs */}
            <div className="flex border-b dark:border-gray-800">
              <button 
                onClick={() => setActiveTab('emergency')}
                className={`flex-1 flex items-center justify-center gap-2 py-4 font-semibold text-sm transition-all ${activeTab === 'emergency' ? 'text-red-600 border-b-2 border-red-600 bg-red-50/50 dark:bg-red-900/10' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'}`}
              >
                <Phone size={18} /> Emergency Dial
              </button>
              <button 
                onClick={() => setActiveTab('guidelines')}
                className={`flex-1 flex items-center justify-center gap-2 py-4 font-semibold text-sm transition-all ${activeTab === 'guidelines' ? 'text-red-600 border-b-2 border-red-600 bg-red-50/50 dark:bg-red-900/10' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'}`}
              >
                <Library size={18} /> Guidelines
              </button>
            </div>

            {/* Scrollable Content View Grid */}
            <div className="flex-1 p-6 overflow-y-auto space-y-4">
              {activeTab === 'emergency' ? (
                <div className="space-y-3">
                  <p className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-2">Support hotlines</p>
                  {emergencyContacts.map((contact, index) => (
                    <a 
                      key={index} 
                      href={`tel:${contact.number}`}
                      className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-900/50 rounded-2xl border dark:border-gray-800 hover:bg-red-50 dark:hover:bg-red-950/30 hover:border-red-200 transition-all group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-3 bg-red-100 dark:bg-red-900/30 text-red-600 rounded-xl group-hover:scale-105 transition-all">
                          <Phone size={20} />
                        </div>
                        <div>
                          <h4 className="font-bold text-gray-800 dark:text-gray-100">{contact.name}</h4>
                          <p className="text-xs text-gray-400 font-medium">{contact.subtitle}</p>
                        </div>
                      </div>
                      <span className="text-lg font-black text-red-600">{contact.number}</span>
                    </a>
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-2">Safe travel guides</p>
                  {guidelines.map((guide, index) => (
                    <div 
                      key={index} 
                      className="flex items-start gap-4 p-4 bg-gray-50 dark:bg-gray-900/50 rounded-2xl border dark:border-gray-800"
                    >
                      <div className="p-3 bg-white dark:bg-gray-800 shadow-sm rounded-xl">
                        {guide.icon}
                      </div>
                      <div>
                        <h4 className="font-bold text-gray-800 dark:text-gray-100 mb-1">{guide.title}</h4>
                        <p className="text-sm text-gray-500 dark:text-gray-400 leading-snug">{guide.content}</p>
                      </div>
                    </div>
                  ))}
                  <div className="mt-4 p-4 rounded-xl bg-orange-50 border border-orange-100 dark:bg-orange-950/20 dark:border-orange-900 text-orange-700 dark:text-orange-300 text-xs font-semibold">
                    💡 Remember: Your safety is on priority. Maintain speeds and communicate carefully with the rider dashboard support alerts.
                  </div>
                </div>
              )}
            </div>

            {/* Footer inside slider panel */}
            <div className="p-4 border-t dark:border-gray-800 text-center text-xs text-gray-400">
               BlaBlaBike Support Center 24/7 Hotline Panel.
            </div>

          </div>
        </div>
      )}
    </>
  );
}
