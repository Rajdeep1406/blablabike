"use client";

import { useState, useEffect, useRef } from 'react';
import { MapPin, Loader2, Navigation, X } from 'lucide-react';

interface AddressAutocompleteProps {
  placeholder: string;
  value: string;
  onChange: (value: string, coords?: { lat: number, lng: number }) => void;
  icon?: React.ReactNode;
  className?: string;
  required?: boolean;
}

export default function AddressAutocomplete({ 
  placeholder, 
  value, 
  onChange, 
  icon, 
  className = "",
  required = false 
}: AddressAutocompleteProps) {
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);
  const cacheRef = useRef<Map<string, any[]>>(new Map());

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser');
      return;
    }

    setLoading(true);
    navigator.geolocation.getCurrentPosition(async (position) => {
      try {
        const { latitude, longitude } = position.coords;
        const response = await fetch(`https://photon.komoot.io/reverse?lat=${latitude}&lon=${longitude}`);
        const data = await response.json();
        
        if (data.features && data.features.length > 0) {
          const p = data.features[0].properties;
          // More detailed part collection for better address labels
          const parts = [
            p.housenumber || p.street,
            p.name !== p.street ? p.name : null,
            p.district || p.city,
            p.state
          ].filter((val, index, self) => val && self.indexOf(val) === index);
          
          const label = parts.join(', ');
          const coords = {
            lat: data.features[0].geometry.coordinates[1],
            lng: data.features[0].geometry.coordinates[0]
          };
          onChange(label, coords);
        } else {
          alert('Could not find a specific address for your current location.');
        }
      } catch (error) {
        console.error('Reverse geocoding error:', error);
        alert('Failed to fetch address');
      } finally {
        setLoading(false);
      }
    }, (error) => {
      console.error('Geolocation error:', error);
      alert('Could not get your location. Please check permissions.');
      setLoading(false);
    }, { timeout: 5000, maximumAge: 300000 });
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchSuggestions = async (query: string) => {
    if (!query || query.length < 2) {
      setSuggestions([]);
      setShowDropdown(false);
      return;
    }

    const cacheKey = (query || "").toLowerCase();
    if (cacheRef.current.has(cacheKey)) {
      const cached = cacheRef.current.get(cacheKey)!;
      setSuggestions(cached);
      setShowDropdown(cached.length > 0);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      // Use India's bounding box (~68.1, 7.5, 97.4, 37.5) to strictly get Indian results efficiently
      const response = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=20&bbox=68.1,7.5,97.4,37.5`);
      const data = await response.json();
      
      const features = data.features
        .filter((f: any) => f.properties.country === 'India' || f.properties.countrycode === 'IN') 
        .map((f: any) => {
          const p = f.properties;
          // Smart address formatting: prioritize building/street names over just the area name
          const parts = [
            p.name,
            p.street !== p.name ? p.street : null,
            p.district || p.city,
            p.state
          ].filter((val, index, self) => val && self.indexOf(val) === index);

          return {
            label: parts.join(', '),
            name: p.name,
            coords: {
              lat: f.geometry.coordinates[1],
              lng: f.geometry.coordinates[0]
            }
          };
        })
        .filter((val: any, index: number, self: any[]) => 
          index === self.findIndex((t) => t.label === val.label) // Deduplicate
        )
        .slice(0, 10);

      cacheRef.current.set(cacheKey, features);
      setSuggestions(features);
      setShowDropdown(features.length > 0);
    } catch (error) {
      console.error('Error fetching suggestions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    onChange(val); // Clear coords when user types manually

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetchSuggestions(val);
    }, 300);
  };

  const handleSelect = (s: any) => {
    onChange(s.label, s.coords);
    setShowDropdown(false);
  };

  return (
    <div className={`relative w-full ${className}`} ref={dropdownRef}>
      <div className="relative">
        <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
          {icon || <MapPin className="text-gray-400" size={20} />}
        </div>
        <input
          required={required}
          type="text"
          placeholder={placeholder}
          className={`w-full pl-10 ${value ? 'pr-20' : 'pr-12'} py-4 rounded-xl border border-gray-200 focus:outline-none focus:border-[#00AFF5] focus:ring-1 focus:ring-[#00AFF5] text-base lg:text-lg transition-all dark:bg-gray-900 dark:border-gray-700 dark:text-white font-medium`}
          value={value}
          onChange={handleChange}
          onFocus={() => value.length >= 2 && suggestions.length > 0 && setShowDropdown(true)}
        />
        <div className="absolute inset-y-0 right-3 flex items-center gap-1">
          {loading ? (
            <Loader2 className="animate-spin text-[#00AFF5]" size={18} />
          ) : (
            <>
              {value && (
                <button
                  type="button"
                  onClick={() => {
                    onChange('');
                    setSuggestions([]);
                    setShowDropdown(false);
                  }}
                  className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full text-gray-400 hover:text-red-500 transition-colors"
                  title="Clear"
                >
                  <X size={18} />
                </button>
              )}
              <button
                type="button"
                onClick={handleLocateMe}
                className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full text-[#00AFF5] transition-colors"
                title="Use current location"
              >
                <Navigation size={18} />
              </button>
            </>
          )}
        </div>
      </div>

      {showDropdown && (
        <div className="absolute z-[100] w-[120%] lg:w-full mt-2 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-[0_25px_50px_-12px_rgba(0,0,0,0.25)] overflow-y-auto max-h-[280px] animate-in fade-in slide-in-from-top-2 duration-200 scrollbar-thin scrollbar-thumb-gray-200 dark:scrollbar-thumb-gray-700">
          <ul className="py-2">
            {suggestions.length > 0 ? (
              suggestions.map((s, idx) => (
                <li 
                  key={idx}
                  onClick={() => handleSelect(s)}
                  className="px-5 py-3 hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer flex items-start gap-3 group transition-colors border-b border-gray-50 last:border-0 dark:border-gray-800/50"
                >
                  <MapPin className="text-gray-400 group-hover:text-[#00AFF5] mt-1 shrink-0" size={18} />
                  <div className="flex flex-col">
                    <span className="text-gray-900 dark:text-gray-100 font-bold text-sm leading-tight group-hover:text-[#00AFF5] transition-colors">{s.name}</span>
                    <span className="text-gray-500 dark:text-gray-400 text-[11px] font-medium truncate max-w-[280px] lg:max-w-xs">{s.label.split(', ').slice(1).join(', ')}</span>
                  </div>
                </li>
              ))
            ) : (
              <li className="px-5 py-8 text-center">
                <p className="text-gray-400 text-sm font-medium">No locations found for "{value}"</p>
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
