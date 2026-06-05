import Link from 'next/link';
import { HelpCircle, ChevronRight, MessageSquare, Phone } from 'lucide-react';

export default function HelpPage() {
  const faqs = [
    { q: 'How do I book a ride?', a: 'Search for your route on the homepage, select a rider, and click Book. Wait for confirmation.' },
    { q: 'How do I publish a ride?', a: 'Log in, click "Publish a ride", enter your route, date, and price per seat.' },
    { q: 'What are the charges for booking?', a: 'Prices are split proportionally according to travel costs, set by the rider themselves.' },
    { q: 'Can I cancel my ride booking?', a: 'Yes, you can cancel from your ride history in the dashboard easily for free or minimal rates if rider confirms started.' },
  ];

  return (
    <div className="bg-gray-50 dark:bg-gray-950 font-sans min-h-screen">
      {/* Hero Section */}
      <section className="bg-gray-900 text-white text-center py-20">
        <div className="max-w-4xl mx-auto px-4">
          <h1 className="text-4xl font-extrabold mb-4 tracking-tight"><span className="text-[#00AFF5]">Help</span> Center</h1>
          <p className="text-gray-400 font-medium">Have questions? We are here to help you get started with BlaBlaBike.</p>
        </div>
      </section>

      {/* FAQs Section */}
      <section className="max-w-4xl mx-auto px-4 py-16">
        <h2 className="text-2xl font-bold font-sans text-gray-900 border-b pb-4 mb-8">Frequently Asked Questions</h2>
        <div className="space-y-4">
          {faqs.map((faq, idx) => (
            <details key={idx} className="group bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-100 dark:border-gray-700 hover:border-[#00AFF5] shadow-sm transition-all hover:shadow-md cursor-pointer">
              <summary className="flex justify-between items-center font-bold text-lg text-gray-900 dark:text-gray-100 list-none">
                {faq.q}
                <ChevronRight className="transform group-open:rotate-90 transition-transform text-gray-400" />
              </summary>
              <p className="mt-4 text-gray-600 dark:text-gray-400 leading-relaxed font-medium">
                {faq.a}
              </p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
