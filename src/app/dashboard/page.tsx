"use client";

import { useEffect, useRef, useState } from 'react';
import ChatModal from '@/components/ChatModal';
import { 
  Check, 
  X, 
  Calendar, 
  MapPin, 
  User, 
  LogOut, 
  Phone, 
  IndianRupee, 
  Star, 
  Navigation, 
  List, 
  History, 
  CheckCircle, 
  PlusCircle, 
  MessageSquare,
  MessageCircle,
  ShieldCheck,
  Share2,
  Mail,
  Lock
} from 'lucide-react';
import io from 'socket.io-client';
import dynamic from 'next/dynamic';

const LiveMap = dynamic(() => import('@/components/LiveMap'), { ssr: false });

export default function Dashboard() {
  const [user, setUser] = useState<any>(null);
  const [bookings, setBookings] = useState<any[]>([]);
  const [myRides, setMyRides] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [notifications, setNotifications] = useState<any[]>([]);

  // Feedback State
  const [feedbackState, setFeedbackState] = useState<{ [bookingId: string]: { rating: number, hover: number, comment: string } }>({});
  const [submittingFeedback, setSubmittingFeedback] = useState<string | null>(null);

  // Cancellation Modal State
  const [cancelModal, setCancelModal] = useState<{ isOpen: boolean, bookingId: string | null, type: 'cancelled' | 'rejected' }>({ isOpen: false, bookingId: null, type: 'cancelled' });
  const [cancelReason, setCancelReason] = useState('');

  // Reschedule Modal State
  const [rescheduleRideId, setRescheduleRideId] = useState<string | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState<string>('');
  const [rescheduleTime, setRescheduleTime] = useState<string>('');
  const [rescheduleLoading, setRescheduleLoading] = useState<boolean>(false);
  
  const [riderFeedbackModal, setRiderFeedbackModal] = useState<{ isOpen: boolean, rideId: string | null, bookingId: string | null }>({ isOpen: false, rideId: null, bookingId: null });
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [passwordState, setPasswordState] = useState({ old: '', new: '', confirm: '' });
  const [passwordLoading, setPasswordLoading] = useState(false);

  const [chatModal, setChatModal] = useState<{isOpen: boolean, bookingId: string, receiverId: string, receiverName: string}>({
    isOpen: false,
    bookingId: '',
    receiverId: '',
    receiverName: ''
  });





  // Auto-close feedback modal when all passengers are rated
  useEffect(() => {
    if (!riderFeedbackModal.isOpen) return;
    const modalBookings = riderFeedbackModal.rideId 
      ? bookings.filter(b => b.rideId?._id === riderFeedbackModal.rideId && (b.status === 'confirmed' || b.status === 'completed'))
      : riderFeedbackModal.bookingId
        ? bookings.filter(b => b._id === riderFeedbackModal.bookingId)
        : [];
        
    if (modalBookings.length > 0 && modalBookings.every(b => b.riderFeedback)) {
      const timer = setTimeout(() => {
        setRiderFeedbackModal({ isOpen: false, rideId: null, bookingId: null });
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [bookings, riderFeedbackModal.isOpen, riderFeedbackModal.rideId, riderFeedbackModal.bookingId]);

  // Location State: { [bookingId]: { riderLat, riderLng, passengerLat, passengerLng } }
  const [locationData, setLocationData] = useState<{ [bookingId: string]: any }>({});
  const [sharingLocation, setSharingLocation] = useState<{ [bookingId: string]: boolean }>({});
  const [activeTab, setActiveTab] = useState('active'); // active, published, completed, past
  const watchIdRef = useRef<{ [bookingId: string]: number }>({});

  const startSharingLocation = (bookingId: string) => {
    if (!navigator.geolocation) return;
    const watchId = navigator.geolocation.watchPosition(
      async (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        await fetch('/api/location', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ bookingId, lat, lng }),
        });
        // Also update local state immediately
        setLocationData(prev => ({
          ...prev,
          [bookingId]: { ...prev[bookingId], riderLat: lat, riderLng: lng }
        }));
      },
      (err) => console.error('Geolocation error:', err),
      { enableHighAccuracy: true, maximumAge: 5000 }
    );
    watchIdRef.current[bookingId] = watchId;
    setSharingLocation(prev => ({ ...prev, [bookingId]: true }));
  };

  const stopSharingLocation = (bookingId: string) => {
    if (watchIdRef.current[bookingId] != null) {
      navigator.geolocation.clearWatch(watchIdRef.current[bookingId]);
      delete watchIdRef.current[bookingId];
    }
    setSharingLocation(prev => ({ ...prev, [bookingId]: false }));
  };

  // Poll location every 5s for ONGOING bookings (both rider & passenger)
  useEffect(() => {
    const ongoingBookings = bookings.filter(b => b.status === 'confirmed' && b.rideId?.tripStatus === 'started');
    if (ongoingBookings.length === 0) return;

    const poll = async () => {
      // Don't poll if the page is not visible
      if (document.visibilityState !== 'visible') return;
      
      try {
        const ids = ongoingBookings.map(b => b._id).join(',');
        const res = await fetch(`/api/location?bookingId=${ids}`);
        if (res.ok) {
          const data = await res.json();
          if (data.locations) {
            setLocationData(prev => ({ ...prev, ...data.locations }));
          }
        }
      } catch (err) {
        console.error('Location poll error:', err);
      }
    };

    poll();
    const interval = setInterval(poll, 10000); // Increased polling interval to 10s for better performance
    return () => clearInterval(interval);
  }, [bookings]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const userRes = await fetch('/api/auth/me');
        let loggedInUser = null;
        if (userRes.ok) {
          const data = await userRes.json();
          loggedInUser = data.user;
          setUser(loggedInUser);
        } else {
          window.location.href = '/login';
        }

        const bookingRes = await fetch('/api/bookings');
        if (bookingRes.ok) setBookings((await bookingRes.json()).bookings);

        const notifRes = await fetch('/api/notifications');
        if (notifRes.ok) setNotifications((await notifRes.json()).notifications);

        // Only fetch published rides for riders
        if (loggedInUser?.role === 'rider') {
          const ridesRes = await fetch('/api/rides?myRides=true');
          if (ridesRes.ok) setMyRides((await ridesRes.json()).rides);
        }

      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleReschedule = async () => {
    if (!rescheduleRideId || !rescheduleTime) return;
    setRescheduleLoading(true);

    try {
      const res = await fetch(`/api/rides/${rescheduleRideId}/reschedule`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ time: rescheduleTime })
      });

      if (res.ok) {
        const data = await res.json();
        setMyRides(myRides.map(r => r._id === rescheduleRideId ? data.ride : r));
        setRescheduleRideId(null);
        setRescheduleTime('');
      } else {
        const errData = await res.json();
        alert('Reschedule failed: ' + (errData.error || 'Unknown error'));
      }
    } catch (err) {
      console.error('Error Rescheduling:', err);
    } finally {
      setRescheduleLoading(false);
    }
  };

  const handleApproveReschedule = async (bookingId: string, approve: boolean) => {
    try {
      const res = await fetch(`/api/bookings/${bookingId}/approve-reschedule`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ approve })
      });

      if (res.ok) {
        const data = await res.json();
        setBookings(bookings.map(b => b._id === bookingId ? data.booking : b));
        
        // Refresh My Rides too if needed
        const ridesRes = await fetch('/api/rides?myRides=true');
        if (ridesRes.ok) setMyRides((await ridesRes.json()).rides);
      }
    } catch (err) {
      console.error('Error Approving Reschedule:', err);
    }
  };

  const handleUpdateStatus = async (bookingId: string, status: string, reason?: string) => {
    try {
      const res = await fetch(`/api/bookings/${bookingId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, cancelReason: reason })
      });
      if (res.ok) {
        setBookings(bookings.map(b => b._id === bookingId ? { ...b, status, ...(reason && { cancelReason: reason }) } : b));
        setCancelModal({ isOpen: false, bookingId: null, type: 'cancelled' });
        setCancelReason('');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateTripStatus = async (rideId: string, tripStatus: string) => {
    try {
      const res = await fetch(`/api/rides/${rideId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tripStatus })
      });
      if (res.ok) {
        setMyRides(myRides.map(r => r._id === rideId ? { ...r, tripStatus, status: tripStatus === 'completed' ? 'completed' : r.status } : r));
        // Also update bookings associated with this ride
        setBookings(bookings.map(b => {
          if (b.rideId?._id === rideId) {
            return {
              ...b,
              status: tripStatus === 'completed' ? 'completed' : b.status,
              rideId: { ...b.rideId, tripStatus }
            };
          }
          return b;
        }));

        // If rider finished a ride, open feedback modal for all passengers of this ride
        if (user.role === 'rider' && tripStatus === 'completed') {
          setRiderFeedbackModal({ isOpen: true, rideId, bookingId: null });
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleFeedbackSubmit = async (bookingId: string) => {
    const feedback = feedbackState[bookingId];
    if (!feedback || feedback.rating === 0) return;

    setSubmittingFeedback(bookingId);
    try {
      const res = await fetch(`/api/bookings/${bookingId}/feedback`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating: feedback.rating, comment: feedback.comment })
      });
      if (res.ok) {
        // Update local booking state to reflect submitted feedback
        setBookings(bookings.map(b => {
          if (b._id === bookingId) {
            return user.role === 'rider' 
              ? { ...b, riderFeedback: { rating: feedback.rating, comment: feedback.comment } }
              : { ...b, feedback: { rating: feedback.rating, comment: feedback.comment } };
          }
          return b;
        }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmittingFeedback(null);
    }
  };

  const handleShareTracking = (bookingId: string) => {
    const trackingLink = `${window.location.origin}/tracking/${bookingId}`;
    navigator.clipboard.writeText(trackingLink);
    alert('Tracking link copied to clipboard! You can share it with friends or family.');
  };

  const handleUpdatePassword = async () => {
    if (!passwordState.old || !passwordState.new || !passwordState.confirm) {
      alert('Please fill all password fields');
      return;
    }
    if (passwordState.new !== passwordState.confirm) {
      alert('New passwords do not match');
      return;
    }
    if (passwordState.new.length < 6) {
      alert('Password must be at least 6 characters');
      return;
    }

    setPasswordLoading(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ oldPassword: passwordState.old, newPassword: passwordState.new })
      });
      if (res.ok) {
        alert('Password changed successfully!');
        setShowPasswordForm(false);
        setPasswordState({ old: '', new: '', confirm: '' });
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to change password');
      }
    } catch (err) {
      console.error(err);
      alert('Error updating password');
    } finally {
      setPasswordLoading(false);
    }
  };

  const StatusBadge = ({ status }: { status: string }) => {
    const colors: any = {
      pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      confirmed: 'bg-green-100 text-green-800 border-green-200',
      rejected: 'bg-red-100 text-red-800 border-red-200',
      cancelled: 'bg-gray-100 text-gray-800 border-gray-200',
      completed: 'bg-indigo-100 text-indigo-800 border-indigo-200',
      pending_reschedule: 'bg-purple-100 text-purple-800 border-purple-200',
    };
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-bold border capitalize flex items-center gap-1 ${colors[status]}`}>
        {status}
        {(status === 'confirmed' || status === 'completed') && <Check size={12} />}
      </span>
    );
  };

  const initFeedbackState = (bookingId: string) => {
    if (!feedbackState[bookingId]) {
      setFeedbackState(prev => ({ ...prev, [bookingId]: { rating: 0, hover: 0, comment: '' } }));
    }
  };

  // Cancel allowed karo sirf tak tak jab ride actual mein start na ho
  const isCancelAllowed = (ride: any): boolean => {
    if (!ride) return true;
    // Trip start hone ke baad ya completed par cancel allow nahi hona chahiye
    return ride.tripStatus !== 'started' && ride.tripStatus !== 'completed';
  };

  const getRideFullDate = (ride: any): Date | null => {
    const rideDate = (ride?.status === 'pending_reschedule' || ride?.isRescheduledPending) ? (ride?.rescheduledTo?.date || ride?.date) : ride?.date;
    const rideTime = (ride?.status === 'pending_reschedule' || ride?.isRescheduledPending) ? (ride?.rescheduledTo?.time || ride?.time) : ride?.time;
    
    if (!rideDate || !rideTime) return null;
    try {
      const d = new Date(rideDate);
      const timeParts = rideTime.match(/(\d+):(\d+)\s*(AM|PM)?/i);
      if (!timeParts) return d;
      let hours = parseInt(timeParts[1], 10);
      const minutes = parseInt(timeParts[2], 10);
      const period = timeParts[3];
      if (period) {
        if (period.toUpperCase() === 'PM' && hours !== 12) hours += 12;
        if (period.toUpperCase() === 'AM' && hours === 12) hours = 0;
      }
      d.setHours(hours, minutes, 0, 0);
      return d;
    } catch {
      return null;
    }
  };

  const sortByRideTime = (a: any, b: any, desc = false) => {
    const timeA = getRideFullDate(a.rideId || a)?.getTime() || 0;
    const timeB = getRideFullDate(b.rideId || b)?.getTime() || 0;
    return desc ? timeB - timeA : timeA - timeB;
  };

  const isRidePast = (ride: any): boolean => {
    const fullDate = getRideFullDate(ride);
    return !!fullDate && new Date() > fullDate;
  };

  const isRideTooLateToStart = (ride: any): boolean => {
    const fullDate = getRideFullDate(ride);
    if (!fullDate) return false;
    const buffer = 2 * 60 * 60 * 1000; // 2 hour allowance
    return new Date() > new Date(fullDate.getTime() + buffer);
  };

  const isRidePastDate = (ride: any): boolean => {
    if (!ride?.date) return false;
    try {
      const rideDate = new Date(ride.date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return rideDate < today;
    } catch {
      return false;
    }
  };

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

  if (loading) return (
    <div className="min-h-[calc(100vh-80px)] bg-gray-50 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-8 animate-pulse">
        {/* 📋 Modern Tabbed Navigation */}
        <div className="flex bg-white dark:bg-gray-800 p-1.5 rounded-[28px] shadow-sm border border-gray-100 dark:border-gray-700 w-fit mx-auto sticky top-24 z-40 backdrop-blur-md">
          {['Active', 'Completed', 'Past Activity'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-8 py-3 rounded-[22px] text-sm font-black transition-all duration-300 transform ${
                activeTab === tab 
                  ? 'bg-[#00AFF5] text-white shadow-lg shadow-blue-200 scale-105' 
                  : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
        {/* Header Skeleton */}
        <div className="bg-white dark:bg-gray-800 rounded-3xl p-8 shadow-sm flex items-center gap-6 border border-gray-100 dark:border-gray-700">
          <div className="w-20 h-20 bg-gray-200 dark:bg-gray-700 rounded-full flex-shrink-0"></div>
          <div className="space-y-3 flex-1">
            <div className="h-7 w-1/4 bg-gray-200 dark:bg-gray-700 rounded-xl"></div>
            <div className="h-4 w-1/6 bg-gray-100 dark:bg-gray-800 rounded-lg"></div>
          </div>
        </div>

        {/* Stats Skeleton */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((_, i) => (
            <div key={i} className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-gray-200 dark:bg-gray-700 flex-shrink-0"></div>
              <div className="space-y-2 flex-1">
                <div className="h-3 w-3/4 bg-gray-100 dark:bg-gray-800 rounded"></div>
                <div className="h-5 w-1/2 bg-gray-200 dark:bg-gray-700 rounded"></div>
              </div>
            </div>
          ))}
        </div>

        {/* Content Skeleton */}
        <div className="space-y-5">
          <div className="h-6 w-1/5 bg-gray-200 dark:bg-gray-700 rounded-xl ml-2"></div>
          {[1, 2].map((_, i) => (
            <div key={i} className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 space-y-4">
              <div className="flex justify-between items-start">
                <div className="space-y-3 flex-1">
                  <div className="h-4 w-1/3 bg-gray-100 dark:bg-gray-800 rounded-md"></div>
                  <div className="h-6 w-1/2 bg-gray-200 dark:bg-gray-700 rounded-md"></div>
                  <div className="h-4 w-1/4 bg-gray-100 dark:bg-gray-800 rounded-md"></div>
                </div>
                <div className="w-24 h-9 bg-gray-200 dark:bg-gray-700 rounded-xl"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  if (!user) return null;

  // Split bookings into Upcoming / Active vs Past (History)

  const pendingRequests = (user?.role === 'rider' ? bookings.filter(b => b.status === 'pending') : [])
    .sort((a, b) => sortByRideTime(a, b));
  
  const activeBookings = (bookings.filter(b => {
    const isPastState = b.status === 'completed' || b.status === 'cancelled' || b.status === 'rejected';
    const isRiderPending = user?.role === 'rider' && b.status === 'pending';
    const isPastDue = isRideTooLateToStart(b.rideId);
    const isOngoing = b.rideId?.tripStatus === 'started';
    return !isPastState && !isRiderPending && !isPastDue && !isOngoing && b.rideId?.status !== 'cancelled';
  })).sort((a, b) => sortByRideTime(a, b));

  const ongoingBookings = bookings.filter(b => b.status === 'confirmed' && b.rideId?.tripStatus === 'started');

  const pastBookings = bookings.filter(b => {
    const isPastState = b.status === 'completed' || b.status === 'cancelled' || b.status === 'rejected';
    const isPastDue = isRideTooLateToStart(b.rideId);
    return isPastState || isPastDue;
  }).sort((a, b) => sortByRideTime(a, b, true));

  const renderBookingCard = (booking: any) => (
    <div key={booking._id} className={`bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border ${booking.status === 'confirmed' ? 'border-green-200 ring-1 ring-green-100 bg-green-50/20' : 'border-gray-100 dark:border-gray-700'}`}>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <StatusBadge status={booking.status} />
            {booking.status === 'confirmed' && booking.rideId?.tripStatus === 'pending' && isRidePast(booking.rideId) && (
              <span className="px-2 py-0.5 rounded-md text-xs font-bold border border-yellow-200 bg-yellow-50 text-yellow-700 flex items-center gap-1">
                ⚠️ Past Time
              </span>
            )}
            <span className="text-sm font-medium text-gray-400 ml-auto">
              Booked on: {new Date(booking.createdAt).toLocaleDateString()}
            </span>
          </div>
          
          {booking.proposal ? (
            <div className="mt-4 p-4 bg-blue-50/50 dark:bg-blue-900/10 rounded-2xl border border-blue-100 dark:border-blue-800/40 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-black text-[#00AFF5] uppercase tracking-widest px-2 py-0.5 bg-blue-100/50 dark:bg-blue-800/30 rounded-md">Partial Trip Proposal</p>
                <div className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400 font-black text-lg">
                  <IndianRupee size={16} /> {booking.proposal.price}
                </div>
              </div>
              <div className="space-y-1 pl-1">
                <div className="flex items-center gap-2 text-sm font-bold text-gray-700 dark:text-gray-200">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#00AFF5]"></div>
                  <span className="truncate">{booking.proposal.origin}</span>
                </div>
                <div className="flex items-center gap-2 text-sm font-bold text-gray-700 dark:text-gray-200">
                  <div className="w-1.5 h-1.5 rounded-full bg-purple-500"></div>
                  <span className="truncate">{booking.proposal.destination}</span>
                </div>
              </div>
              <p className="text-[13px] text-gray-400 font-bold italic">Rider's full path: {booking.rideId?.origin} → {booking.rideId?.destination}</p>
            </div>
          ) : (
            <>
              <div className="text-lg font-bold text-gray-900 dark:text-white flex flex-wrap items-center gap-2 mt-2">
                <span>{booking.rideId?.origin}</span>
                <MapPin size={16} className="text-[#00AFF5]" />
                <span>{booking.rideId?.destination}</span>
              </div>
              
              <div className="flex flex-wrap items-center gap-4 mt-3 text-sm text-gray-500 font-medium">
                <span className="flex items-center gap-1.5"><Calendar size={16} /> {booking.rideId?.date ? new Date(booking.rideId.date).toLocaleDateString() : 'N/A'}</span>
                <span>•</span>
                <span>{formatTimeTo12h(booking.rideId?.time)}</span>
                <span>•</span>
                <span className="flex items-center gap-1 text-green-600 font-bold bg-green-50 px-2.5 py-1 rounded-lg">
                  <IndianRupee size={14} /> 
                  {booking.rideId?.price || 'N/A'}
                </span>
              </div>
            </>
          )}

          {booking.cancelReason && (
            <div className="mt-3 text-sm p-3 bg-red-50 text-red-700 rounded-xl border border-red-100 mb-4">
              <span className="font-bold">Reason:</span> {booking.cancelReason}
            </div>
          )}
        </div>

        <div className="md:text-right border-t md:border-t-0 md:border-l pt-4 md:pt-0 pl-0 md:pl-6 border-gray-100 dark:border-gray-700 w-full md:w-auto">
          <p className="text-sm text-gray-500 font-medium mb-1">
            {user.role === 'rider' ? 'Passenger Details' : 'Rider Details'}
          </p>
          <p className="font-bold text-lg text-gray-900 dark:text-white flex items-center md:justify-end gap-2">
            <User size={16} className="text-[#00AFF5]" />
            {user.role === 'rider' ? booking.passengerId?.name : booking.rideId?.riderId?.name}
          </p>
          
          {/* 📞 Unified Communication Portal */}
          <div className="mt-2 flex flex-col md:items-end gap-2.5">
            {booking.status === 'confirmed' && !isRideTooLateToStart(booking.rideId) && booking.rideId?.tripStatus !== 'completed' ? (
                <div className="flex flex-wrap items-center md:justify-end gap-2">
                  <a 
                    href={`tel:${user.role === 'rider' ? booking.passengerId?.phone : booking.rideId?.riderId?.phone}`} 
                    className="flex items-center gap-2 text-[#00AFF5] bg-blue-50 dark:bg-blue-900/20 px-4 py-2 rounded-2xl border border-blue-100 dark:border-blue-800 transition-all hover:bg-blue-100 hover:shadow-lg hover:shadow-blue-200/50"
                    title="Call"
                  >
                    <Phone size={16} />
                    <span className="text-[11px] font-black uppercase tracking-widest">{user.role === 'rider' ? 'Call Passenger' : 'Call Rider'}</span>
                  </a>
                  
                  <button
                    onClick={() => setChatModal({
                      isOpen: true,
                      bookingId: booking._id,
                      receiverId: user.role === 'rider' ? booking.passengerId?._id : booking.rideId?.riderId?._id,
                      receiverName: user.role === 'rider' ? booking.passengerId?.name : booking.rideId?.riderId?.name
                    })}
                    className="flex items-center gap-2 text-purple-600 bg-purple-50 dark:bg-purple-900/20 px-4 py-2 rounded-2xl border border-purple-100 dark:border-purple-800 transition-all hover:bg-purple-100 hover:shadow-lg hover:shadow-purple-200/50"
                    title="Chat"
                  >
                    <MessageCircle size={16} />
                    <span className="text-[11px] font-black uppercase tracking-widest">Chat Now</span>
                  </button>
                </div>
            ) : (booking.status === 'completed' || booking.rideId?.tripStatus === 'completed') ? (
              <span className="text-gray-400 text-[10px] font-black uppercase tracking-widest italic flex items-center gap-1.5 opacity-60">
                 <ShieldCheck size={12} /> Contact Hidden (Ride Completed)
              </span>
            ) : (booking.status === 'confirmed' || booking.status === 'active') && isRideTooLateToStart(booking.rideId) ? (
              <span className="text-gray-400 text-[10px] font-black uppercase tracking-widest italic flex items-center gap-1.5 opacity-60">
                 <ShieldCheck size={12} /> Contact Hidden (Time Expired)
              </span>
            ) : (
              <span className="text-gray-400 text-[10px] font-black uppercase tracking-widest italic flex items-center gap-1.5 opacity-60">
                 <ShieldCheck size={12} /> Number hidden until Accepted
              </span>
            )}
          </div>
        </div>
      </div>

      {user.role === 'passenger' && booking.status === 'pending_reschedule' && (
        <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-700 bg-yellow-50/50 dark:bg-yellow-900/10 p-4 rounded-2xl border border-yellow-100 dark:border-yellow-800/30">
          <p className="text-sm font-black text-yellow-800 dark:text-yellow-200 mb-1">The Rider has changed the time for this ride:</p>
          <div className="flex items-center gap-3 text-xs font-bold mb-3 px-3 py-2 bg-white/60 dark:bg-gray-800/60 rounded-xl border border-yellow-200/50 w-fit">
            <span className="text-gray-400 line-through">{formatTimeTo12h(booking.rideId?.time)}</span>
            <span className="text-gray-400">→</span>
            <span className="text-purple-600 dark:text-purple-300 flex items-center gap-1">
              <Calendar size={12} /> {booking.rideId?.rescheduledTo?.time ? formatTimeTo12h(booking.rideId.rescheduledTo.time) : 'Pending...'}
            </span>
          </div>
          <p className="text-xs text-gray-600 dark:text-gray-300 font-medium mb-3">
            Do you want to confirm the ride at this new time?
          </p>

          <div className="flex gap-3 mt-3">
            <button 
              onClick={() => handleApproveReschedule(booking._id, true)}
              className="flex-1 py-2.5 rounded-xl bg-green-600 text-white hover:bg-green-700 font-bold transition-all shadow-md shadow-green-300 flex items-center justify-center gap-1"
            >
              <Check size={16} /> Yes (Accept)
            </button>
            <button 
              onClick={() => handleApproveReschedule(booking._id, false)}
              className="flex-1 py-2.5 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 font-bold transition-all border border-red-200 flex items-center justify-center gap-1"
            >
              <X size={16} /> No (Cancel)
            </button>
          </div>
        </div>
      )}

      {user.role === 'rider' && booking.status === 'pending' && (
        <div className="mt-6 pt-4 border-t border-gray-100 dark:border-gray-700 flex gap-3">
          <button 
            onClick={() => handleUpdateStatus(booking._id, 'confirmed')}
            className="flex-1 py-2.5 rounded-xl bg-green-50 text-green-700 hover:bg-green-100 font-bold transition-colors flex justify-center items-center gap-2 border border-green-200"
          >
            <Check size={18} /> Accept Request
          </button>
          <button 
            onClick={() => setCancelModal({ isOpen: true, bookingId: booking._id, type: 'rejected' })}
            className="flex-1 py-2.5 rounded-xl bg-red-50 text-red-700 hover:bg-red-100 font-bold transition-colors flex justify-center items-center gap-2 border border-red-200"
          >
            <X size={18} /> Reject
          </button>
        </div>
      )}

      {user.role === 'passenger' && booking.status === 'rejected' && (
        <div className="mt-4 pt-4 border-t border-red-100 dark:border-red-900/30">
          <div className="p-4 bg-red-50/60 dark:bg-red-900/10 rounded-2xl border border-red-100 dark:border-red-800/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                <X size={16} className="text-red-500" />
              </div>
              <div>
                <p className="text-sm font-black text-red-700 dark:text-red-400">Rider ne aapki request reject kar di</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 font-medium">
                  Don't worry — same route ke aur rides milenge!
                </p>
              </div>
            </div>
            <a
              href={`/search?origin=${encodeURIComponent(booking.proposal?.origin || booking.rideId?.origin || '')}&destination=${encodeURIComponent(booking.proposal?.destination || booking.rideId?.destination || '')}`}
              className="flex-shrink-0 flex items-center gap-2 px-5 py-2.5 bg-[#00AFF5] hover:bg-[#0096D6] text-white font-black rounded-2xl shadow-lg shadow-blue-200/50 dark:shadow-none transition-all hover:shadow-xl hover:-translate-y-0.5 duration-200 text-sm"
            >
              <MapPin size={15} />
              Doosri Ride Dhundho
            </a>
          </div>
        </div>
      )}

      {user.role === 'rider' && booking.status === 'confirmed' && (
        <div className="mt-6 pt-4 border-t border-gray-100 dark:border-gray-700 flex flex-col gap-3">
          
          {/* Trip Status Controls */}
          {booking.rideId?.tripStatus === 'pending' && (
            isRideTooLateToStart(booking.rideId) ? (
              <div className="p-3 bg-red-50 text-red-700 rounded-xl border border-red-100 text-center font-semibold text-sm">
                 ⚠️ Ride starts past schedule (delay exceeded). Cannot start trip.
              </div>
            ) : (
              <button
                onClick={() => handleUpdateTripStatus(booking.rideId._id, 'started')}
                className="w-full py-2.5 rounded-xl bg-blue-600 text-white hover:bg-blue-700 font-bold transition-colors flex justify-center items-center gap-2 shadow-lg shadow-blue-200"
              >
                <Navigation size={18} /> Start Trip
              </button>
            )
          )}

          {booking.rideId?.tripStatus === 'started' && (
            <>
              {/* Location Sharing Toggle */}
              <button
                onClick={() => sharingLocation[booking._id] ? stopSharingLocation(booking._id) : startSharingLocation(booking._id)}
                className={`w-full py-2.5 rounded-xl font-bold transition-colors flex justify-center items-center gap-2 border ${
                  sharingLocation[booking._id]
                    ? 'bg-red-50 text-red-600 hover:bg-red-100 border-red-200'
                    : 'bg-blue-50 text-[#00AFF5] hover:bg-blue-100 border-blue-200'
                }`}
              >
                <Navigation size={18} />
                {sharingLocation[booking._id] ? '🔴 Stop Sharing Location' : '📍 Share My Location'}
              </button>

              <div className="w-full h-64 sm:h-80 md:h-96 rounded-2xl overflow-hidden shadow-sm border border-gray-200 dark:border-gray-700">
                    <LiveMap
                      riderLocation={locationData[booking._id]?.riderLat ? { lat: locationData[booking._id].riderLat, lng: locationData[booking._id].riderLng } : null}
                      passengerLocation={locationData[booking._id]?.passengerLat ? { lat: locationData[booking._id].passengerLat, lng: locationData[booking._id].passengerLng } : null}
                      origin={booking.proposal?.origin || booking.rideId?.origin}
                      destination={booking.proposal?.destination || booking.rideId?.destination}
                      originCoords={booking.proposal?.originCoords || booking.rideId?.originCoords}
                      destinationCoords={booking.proposal?.destinationCoords || booking.rideId?.destinationCoords}
                    />
              </div>

              <button
                onClick={() => handleUpdateTripStatus(booking.rideId._id, 'completed')}
                className="w-full py-2.5 rounded-xl bg-green-600 text-white hover:bg-green-700 font-bold transition-colors flex justify-center items-center gap-2 shadow-lg shadow-green-200"
              >
                <Check size={18} /> Finish Ride
              </button>
            </>
          )}

          {booking.rideId?.tripStatus === 'completed' && (
            <p className="text-center font-bold text-green-600 py-2">Ride Successfully Completed!</p>
          )}
        </div>
      )}
      
      {user.role === 'passenger' && (booking.status === 'pending' || booking.status === 'confirmed') && (
        <div className="mt-6 pt-4 border-t border-gray-100 dark:border-gray-700 flex flex-col gap-3">
          {/* Live Map for confirmed passenger booking */}
          {booking.status === 'confirmed' && (
            <>
              {booking.rideId?.tripStatus === 'pending' && (
                <div className="p-4 bg-blue-50 text-blue-800 rounded-xl border border-blue-100 text-center">
                  <p className="font-bold">Wait for rider to start the trip.</p>
                  <p className="text-xs">The map will appear when the trip starts.</p>
                </div>
              )}

              {booking.rideId?.tripStatus === 'started' && (
                <>
                  {/* Passenger location share & link share */}
                  <div className="grid grid-cols-2 gap-3 mb-3">
                    <button
                      onClick={() => sharingLocation[booking._id] ? stopSharingLocation(booking._id) : startSharingLocation(booking._id)}
                      className={`w-full py-2.5 rounded-xl text-white font-bold transition-colors flex items-center justify-center gap-2 shadow-lg ${sharingLocation[booking._id] ? 'bg-red-500 hover:bg-red-600 shadow-red-200' : 'bg-[#00AFF5] hover:bg-blue-600 shadow-blue-200'}`}
                    >
                      {sharingLocation[booking._id] ? '🔴 Stop Live' : '📍 Share Live'}
                    </button>
                    <button
                      onClick={() => handleShareTracking(booking._id)}
                      className="w-full py-2.5 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 font-bold transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-100"
                    >
                      <Share2 size={18} /> Share Trip
                    </button>
                  </div>
                  <div className="w-full h-64 sm:h-80 md:h-96 rounded-2xl overflow-hidden shadow-sm border border-gray-200 dark:border-gray-700">
                    <LiveMap
                      riderLocation={locationData[booking._id]?.riderLat ? { lat: locationData[booking._id].riderLat, lng: locationData[booking._id].riderLng } : null}
                      passengerLocation={locationData[booking._id]?.passengerLat ? { lat: locationData[booking._id].passengerLat, lng: locationData[booking._id].passengerLng } : null}
                      origin={booking.proposal?.origin || booking.rideId?.origin}
                      destination={booking.proposal?.destination || booking.rideId?.destination}
                      originCoords={booking.proposal?.originCoords || booking.rideId?.originCoords}
                      destinationCoords={booking.proposal?.destinationCoords || booking.rideId?.destinationCoords}
                    />
                  </div>
                  {!locationData[booking._id]?.riderLat && (
                    <p className="text-xs text-center text-gray-400 italic">Rider has not shared location yet.</p>
                  )}
                </>
              )}
            </>
          )}
          <div className="flex items-center justify-end">
            {isCancelAllowed(booking.rideId) ? (
              <button
                onClick={() => setCancelModal({ isOpen: true, bookingId: booking._id, type: 'cancelled' })}
                className="px-6 py-2.5 rounded-xl bg-gray-50 text-gray-700 hover:bg-gray-100 font-bold transition-colors flex justify-center items-center gap-2 border border-gray-200"
              >
                Cancel Booking
              </button>
            ) : (
              <button 
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-gray-50 text-gray-400 font-bold border border-gray-200 cursor-not-allowed flex justify-center items-center gap-2"
                disabled
              >
                Cancel Booking
              </button>
            )}
          </div>
        </div>
      )}

      {/* Post-Ride Feedback UI for Both Roles */}
      {booking.status === 'completed' && (
        <div className="mt-6 pt-6 border-t border-gray-200/50 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/40 -mx-6 -mb-6 p-6 rounded-b-2xl">
          {/* 💰 Payment Card */}
          <div className="mb-6 p-5 bg-white dark:bg-gray-800 border border-[#00AFF5]/20 rounded-[24px] flex items-center justify-between shadow-xl shadow-[#00AFF5]/5 relative overflow-hidden">
             <div className="absolute top-0 right-0 p-4 opacity-[0.03] scale-[4]">
              <IndianRupee size={40} className="text-[#00AFF5]" />
             </div>
             <div className="relative z-10">
               <div className="flex items-center gap-2 mb-1.5">
                  <div className="w-2 h-2 rounded-full bg-green-500"></div>
                  <p className="text-[11px] font-black text-gray-400 uppercase tracking-[0.2em]">{user.role === 'rider' ? 'Cash Collected' : 'Payment Completed'}</p>
               </div>
               <p className="text-sm font-bold text-gray-700 dark:text-gray-300">
                  {user.role === 'rider' ? `Payment received from ${booking.passengerId?.name}` : `Paid to ${booking.rideId?.riderId?.name}`}
               </p>
             </div>
             <div className="text-right relative z-10">
               <p className="text-3xl font-black text-gray-900 dark:text-white flex items-center justify-end">
                <IndianRupee size={24} className="text-[#00AFF5]/70 mr-0.5" /> 
                {booking.proposal?.price || booking.rideId?.price}
               </p>
               <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-0.5">Total Fare Charged</p>
             </div>
          </div>

          <h4 className="text-sm font-bold text-gray-900 dark:text-white mb-3">
            {user.role === 'rider' ? `How was your trip with ${booking.passengerId?.name}?` : `How was your ride with ${booking.rideId?.riderId?.name}?`}
          </h4>
          
          {(user.role === 'rider' ? booking.riderFeedback : booking.feedback) ? (
            <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-1 mb-2">
                {[1, 2, 3, 4, 5].map((star) => {
                  const savedRating = user.role === 'rider' ? booking.riderFeedback.rating : booking.feedback.rating;
                  return (
                    <Star key={star} size={16} className={star <= savedRating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'} />
                  );
                })}
                <span className="ml-2 text-sm font-bold text-gray-700 dark:text-gray-300">
                  {user.role === 'rider' ? booking.riderFeedback.rating : booking.feedback.rating}/5
                </span>
              </div>
              {(user.role === 'rider' ? booking.riderFeedback.comment : booking.feedback.comment) && (
                <p className="text-sm text-gray-600 dark:text-gray-400 italic">
                  "{user.role === 'rider' ? booking.riderFeedback.comment : booking.feedback.comment}"
                </p>
              )}
            </div>
          ) : (
            <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 space-y-4" onMouseEnter={() => initFeedbackState(booking._id)}>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setFeedbackState(prev => ({ ...prev, [booking._id]: { ...prev[booking._id], rating: star } }))}
                    onMouseEnter={() => setFeedbackState(prev => ({ ...prev, [booking._id]: { ...prev[booking._id], hover: star } }))}
                    onMouseLeave={() => setFeedbackState(prev => ({ ...prev, [booking._id]: { ...prev[booking._id], hover: 0 } }))}
                    className="p-1 focus:outline-none transition-transform hover:scale-110"
                  >
                    <Star 
                      size={28} 
                      className={`transition-colors ${(feedbackState[booking._id]?.hover || feedbackState[booking._id]?.rating) >= star ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`} 
                    />
                  </button>
                ))}
              </div>
              <textarea
                placeholder={user.role === 'rider' ? "Leave a mandatory comment about the passenger..." : "Leave a mandatory comment about the rider..."}
                className="w-full p-3 rounded-lg border border-gray-200 dark:border-gray-700 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-[#00AFF5] resize-none h-20"
                value={feedbackState[booking._id]?.comment || ''}
                onChange={(e) => setFeedbackState(prev => ({ ...prev, [booking._id]: { ...prev[booking._id], comment: e.target.value } }))}
              ></textarea>
              <button
                onClick={() => handleFeedbackSubmit(booking._id)}
                disabled={!feedbackState[booking._id]?.rating || !feedbackState[booking._id]?.comment?.trim() || submittingFeedback === booking._id}
                className="px-6 py-2 bg-[#00AFF5] text-white font-bold rounded-lg hover:bg-[#0096D6] disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2 text-sm"
              >
                {submittingFeedback === booking._id ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div> : 'Submit Feedback'}
              </button>
            </div>
          )}
        </div>
      )}


    </div>
  );

  const renderRideCard = (ride: any) => {
    const rideStatusColors: any = {
      active: 'bg-green-100 text-green-800 border-green-200',
      completed: 'bg-indigo-100 text-indigo-800 border-indigo-200',
      cancelled: 'bg-gray-100 text-gray-600 border-gray-200',
    };
    
    // Find confirmed or completed bookings for this ride to show passengers
    const rideBookings = bookings.filter(b => b.rideId?._id === ride._id && (b.status === 'confirmed' || b.status === 'completed'));

    return (
      <div key={ride._id} className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <span className={`px-3 py-1 rounded-full text-xs font-bold border capitalize ${rideStatusColors[ride.status]}`}>
                {ride.status}
              </span>
              {ride.status === 'active' && isRidePast(ride) && (
                <span className="px-2 py-1 rounded-full text-xs font-bold border border-yellow-200 bg-yellow-100 text-yellow-800 flex items-center gap-1">
                  ⏰ Time Passed
                </span>
              )}
              <span className="text-xs text-gray-400 font-medium">
                {new Date(ride.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                &nbsp;•&nbsp;{formatTimeTo12h(ride.time)}
              </span>
            </div>
            <div className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <MapPin size={16} className="text-[#00AFF5]" />
              {ride.origin} → {ride.destination}
            </div>
          </div>
          <div className="flex items-center gap-6 text-sm font-semibold text-gray-500">
            <div className="flex flex-col items-center justify-center bg-white dark:bg-gray-800 border-2 border-gray-100 dark:border-gray-700 rounded-xl px-4 py-2 shadow-sm">
              <span className="text-xl font-black text-gray-900 dark:text-white leading-none mb-1">₹{ride.price}</span>
              {ride.distance > 0 && (
                <span className="text-[9px] text-gray-400 font-black uppercase tracking-wider">
                  ₹{(ride.price / (ride.distance / 1000)).toFixed(1)} / KM
                </span>
              )}
            </div>
            <span className="flex items-center gap-1">
              <User size={14} /> {ride.availableSeats} seat{ride.availableSeats !== 1 ? 's' : ''} left
            </span>
          </div>
        </div>

        {rideBookings.length > 0 && (
          <div className="bt-gray-50 border-t pt-3 mt-1">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Confirmed Passengers</p>
            <div className="grid grid-cols-1 gap-3">
              {rideBookings.map(b => (
                  <div key={b._id} className="bg-gray-50 dark:bg-gray-700/50 p-3 rounded-xl border border-gray-100 dark:border-gray-700 flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-indigo-100 text-indigo-700 rounded-full flex items-center justify-center text-xs font-bold">
                          {b.passengerId?.name?.charAt(0)}
                        </div>
                        <span className="text-sm font-bold">{b.passengerId?.name}</span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        {ride.status === 'active' && !isRideTooLateToStart(ride) && ride.tripStatus !== 'completed' ? (
                            <div className="flex items-center gap-2">
                              <a 
                                href={`tel:${b.passengerId?.phone}`} 
                                className="flex items-center gap-1.5 text-[#00AFF5] bg-white dark:bg-gray-800 px-3 py-1.5 rounded-xl border border-blue-100 dark:border-gray-700 shadow-sm hover:bg-blue-50 transition-all hover:shadow-md" 
                                title="Call"
                              >
                                <Phone size={12} />
                                <span className="text-[10px] font-black uppercase tracking-widest leading-none">Call</span>
                              </a>
                              <button 
                                onClick={() => setChatModal({
                                  isOpen: true,
                                  bookingId: b._id,
                                  receiverId: b.passengerId?._id || b.passengerId,
                                  receiverName: b.passengerId?.name || 'Passenger'
                                })}
                                className="flex items-center gap-1.5 text-purple-600 bg-white dark:bg-gray-800 px-3 py-1.5 rounded-xl border border-purple-100 dark:border-gray-700 shadow-sm hover:bg-purple-50 transition-all hover:shadow-md"
                                title="Chat"
                              >
                                <MessageCircle size={12} />
                                <span className="text-[10px] font-black uppercase tracking-widest leading-none">Chat</span>
                              </button>
                            </div>
                        ) : (
                          <span className="text-[9px] font-bold text-gray-400 uppercase italic flex items-center gap-1">
                             <ShieldCheck size={10} /> Contact Hidden
                          </span>
                        )}
                        {(ride.status === 'completed' && !b.riderFeedback) && (
                          <button 
                            onClick={() => setRiderFeedbackModal({ isOpen: true, rideId: null, bookingId: b._id })}
                            className="text-xs font-bold text-orange-500 bg-orange-50 dark:bg-orange-950/30 px-2.5 py-1 rounded-lg border border-orange-100 dark:border-orange-800/20 hover:bg-orange-100 transition-colors"
                          >
                            ⭐ Give Feedback
                          </button>
                        )}
                        {b.riderFeedback && (
                          <span className="text-[10px] font-black uppercase text-green-500 tracking-wider">
                            Done ✓
                          </span>
                        )}
                      </div>
                    </div>

                    {b.proposal && (
                      <div className="mt-1 pt-2 border-t border-gray-200/50 dark:border-gray-600/50 space-y-1.5 bg-white/30 dark:bg-black/10 rounded-lg p-2">
                        <div className="flex items-start gap-2 text-[11px] font-bold text-gray-500 dark:text-gray-400">
                          <MapPin size={14} className="text-[#00AFF5] shrink-0" />
                          <span className="leading-tight">Pick up: {b.proposal.origin}</span>
                        </div>
                        <div className="flex items-start gap-2 text-[11px] font-bold text-gray-500 dark:text-gray-400">
                          <MapPin size={14} className="text-purple-500 shrink-0" />
                          <span className="leading-tight">Drop off: {b.proposal.destination}</span>
                        </div>
                      </div>
                    )}
                  </div>
              ))}
            </div>
          </div>
        )}

        {ride.status === 'active' && ride.tripStatus === 'pending' && rideBookings.length > 0 && (
          isRideTooLateToStart(ride) ? (
            <div className="w-full p-2.5 bg-red-50 text-red-700 rounded-xl border border-red-100 text-center text-sm font-semibold">
               ⚠️ Time Delay Exceeded! Cannot start ride.
            </div>
          ) : (
           <button
            onClick={() => handleUpdateTripStatus(ride._id, 'started')}
            className="w-full py-2.5 rounded-xl bg-[#00AFF5] text-white hover:bg-[#0096D6] font-bold transition-colors flex justify-center items-center gap-2 shadow-lg shadow-blue-100"
          >
            <Navigation size={18} /> Start Trip
          </button>
          )
        )}

        {ride.status === 'active' && ride.tripStatus === 'pending' && !ride.isRescheduledPending && !isRidePastDate(ride) && (
          <div className="flex flex-col sm:flex-row gap-2 mt-1">
            <button
              onClick={() => setRescheduleRideId(ride._id)}
              className="flex-1 py-2.5 px-4 rounded-xl border-2 border-dashed border-[#00AFF5]/40 hover:border-[#00AFF5] text-[#00AFF5] font-bold hover:bg-blue-50/50 dark:hover:bg-blue-900/10 transition-all flex justify-center items-center gap-2"
            >
              <Calendar size={18} /> Reschedule
            </button>
            <button
              onClick={async () => {
                if (window.confirm('Are you sure you want to cancel this ride? All passengers will be notified.')) {
                    await handleUpdateTripStatus(ride._id, 'cancelled');
                }
              }}
              className="flex-1 py-2.5 px-4 rounded-xl border border-red-200 hover:bg-red-50 dark:hover:bg-red-900/10 text-red-600 font-bold transition-all flex justify-center items-center gap-2"
            >
              <X size={18} /> Cancel Ride
            </button>
          </div>
        )}

        {ride.isRescheduledPending && (
          <div className="w-full p-3 bg-yellow-50 dark:bg-yellow-900/20 text-yellow-800 dark:text-yellow-200 rounded-xl border border-yellow-200 dark:border-yellow-800/50 text-sm font-semibold flex items-center justify-center gap-2">
            <span className="w-2 h-2 rounded-full bg-yellow-500 animate-pulse"></span>
            ⏳ Reschedule approval sent to passengers
          </div>
        )}

        {/* 🗺️ Map aur Finish Ride option for Rider inside Published Rides */}
        {ride.status === 'active' && ride.tripStatus === 'started' && rideBookings.length > 0 && (
          <div className="flex flex-col gap-3 mt-1">
            <div className="w-full h-64 sm:h-80 md:h-96 rounded-2xl overflow-hidden shadow-sm border border-gray-200 dark:border-gray-700">
              <LiveMap
                riderLocation={locationData[rideBookings[0]._id]?.riderLat ? { lat: locationData[rideBookings[0]._id].riderLat, lng: locationData[rideBookings[0]._id].riderLng } : null}
                passengerLocation={locationData[rideBookings[0]._id]?.passengerLat ? { lat: locationData[rideBookings[0]._id].passengerLat, lng: locationData[rideBookings[0]._id].passengerLng } : null}
                origin={rideBookings[0].proposal?.origin || ride.origin}
                destination={rideBookings[0].proposal?.destination || ride.destination}
                originCoords={rideBookings[0].proposal?.originCoords || ride.originCoords}
                destinationCoords={rideBookings[0].proposal?.destinationCoords || ride.destinationCoords}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => sharingLocation[rideBookings[0]._id] ? stopSharingLocation(rideBookings[0]._id) : startSharingLocation(rideBookings[0]._id)}
                className={`w-full py-2.5 rounded-xl text-white font-bold transition-colors flex items-center justify-center gap-2 shadow-lg ${sharingLocation[rideBookings[0]._id] ? 'bg-red-500 hover:bg-red-600 shadow-red-200' : 'bg-[#00AFF5] hover:bg-blue-600 shadow-blue-200'}`}
              >
                {sharingLocation[rideBookings[0]._id] ? '🔴 Stop Live' : '📍 Share Live'}
              </button>
              <button
                onClick={() => handleShareTracking(rideBookings[0]._id)}
                className="w-full py-2.5 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 font-bold transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-100"
              >
                <Share2 size={18} /> Share Trip
              </button>
            </div>
            <button
              onClick={() => handleUpdateTripStatus(ride._id, 'completed')}
              className="w-full py-2.5 rounded-xl bg-green-600 text-white hover:bg-green-700 font-bold transition-colors flex justify-center items-center gap-2 shadow-lg shadow-green-200"
            >
              <Check size={18} /> Finish Ride
            </button>
          </div>
        )}
      </div>
    );
  };

  const activeMyRides = myRides.filter(r => r.status === 'active' && r.tripStatus === 'pending' && !isRideTooLateToStart(r))
    .sort((a, b) => sortByRideTime(a, b));

  const ongoingMyRides = myRides.filter(r => r.status === 'active' && r.tripStatus === 'started');

  // Categorize for Rider's View
  const ridesWithConfirmedPassengers = activeMyRides.filter(r => 
    bookings.some(b => String(b.rideId?._id || b.rideId) === String(r._id) && b.status === 'confirmed')
  );
  const ridesWatchingForBookees = activeMyRides.filter(r => 
    !bookings.some(b => String(b.rideId?._id || b.rideId) === String(r._id) && b.status === 'confirmed')
  );

  const pastMyRides = myRides.filter(r => r.status === 'completed' || r.status === 'cancelled' || (r.status === 'active' && isRideTooLateToStart(r)));

  // Combined History for Interleaved Time Sorting
  const combinedHistory = [
    ...pastMyRides,
    ...(user.role === 'rider' 
      ? pastBookings.filter(b => !pastMyRides.some(r => r._id === b.rideId?._id)) // Hide bookings belonging to rides already in history list
      : pastBookings)
  ].sort((a, b) => sortByRideTime(a, b, true));

  const completedHistory = combinedHistory.filter(h => h.status === 'completed');
  const otherHistory = combinedHistory.filter(h => h.status !== 'completed');

  const stats = {
    active: user.role === 'rider' ? activeMyRides.length : activeBookings.length,
    completed: user.role === 'rider' ? myRides.filter(r => r.status === 'completed').length : bookings.filter(b => b.status === 'completed').length,
    pending: bookings.filter(b => b.status === 'pending').length,
earnings: user.role === 'rider' ? bookings.filter(b => b.status === 'completed').reduce((sum, b) => sum + (b.proposal?.price || b.rideId?.price || 0), 0) : 0,
    spent: user.role === 'passenger' ? bookings.filter(b => b.status === 'completed').reduce((sum, b) => sum + (b.proposal?.price || b.rideId?.price || 0), 0) : 0
  };

  return (
    <div className="min-h-[calc(100vh-80px)] bg-gray-50 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header Profile Card */}
        <div 
          onClick={() => setProfileModalOpen(true)}
          className="bg-white dark:bg-gray-800 rounded-3xl p-8 shadow-sm flex items-center gap-6 border border-gray-100 dark:border-gray-700 relative overflow-hidden cursor-pointer group hover:shadow-lg transition-all hover:scale-[1.01]"
        >
          <div className="absolute top-0 left-0 w-2 h-full bg-[#00AFF5]"></div>
          <div className="w-20 h-20 bg-[#00AFF5] text-white rounded-full flex items-center justify-center text-3xl font-bold shadow-lg shadow-[#00AFF5]/30 group-hover:scale-110 transition-transform">
            {user.name.charAt(0)}
          </div>
          <div className="flex-1">
            <h1 className="text-3xl font-black text-gray-900 dark:text-white mb-1">
              Hey, {user.name.split(' ')[0]}!👋
            </h1>
            <p className="text-gray-500 font-bold flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-900/20 text-[#00AFF5] text-[10px] font-black uppercase tracking-widest border border-blue-100/50">
                {user.role}
              </span>
              <span>•</span>
              Ready for a trip today?
            </p>
          </div>
          <div className="hidden sm:block">
             <button className="px-5 py-2.5 rounded-2xl bg-gray-50 dark:bg-gray-700/50 text-[#00AFF5] text-sm font-black hover:bg-[#00AFF5] hover:text-white transition-all shadow-sm">
                View Full Profile
             </button>
          </div>
        </div>

        {/* 📊 Stats Grid — Quick Overview at the top */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
          <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 flex items-center gap-4 hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-900/40 flex items-center justify-center text-[#00AFF5]">
              <Navigation size={22} />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Active</p>
              <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-0.5">{stats.active}</h3>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 flex items-center gap-4 hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-2xl bg-yellow-50 dark:bg-yellow-900/40 flex items-center justify-center text-yellow-500">
              <Calendar size={22} />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Requests</p>
              <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-0.5">{stats.pending}</h3>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 flex items-center gap-4 hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-2xl bg-green-50 dark:bg-green-900/40 flex items-center justify-center text-green-500">
              <Check size={22} />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Completed</p>
              <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-0.5">{stats.completed}</h3>
            </div>
          </div>

          {user.role === 'rider' ? (
            <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 flex items-center gap-4 hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-900/40 flex items-center justify-center text-emerald-500">
                <IndianRupee size={21} />
              </div>
              <div>
                <p className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Earned</p>
                <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-0.5">₹{stats.earnings}</h3>
              </div>
            </div>
          ) : (
             <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 flex items-center gap-4 hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-900/40 flex items-center justify-center text-indigo-500">
                <IndianRupee size={21} />
              </div>
              <div>
                <p className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Completed Ride</p>
                <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-0.5">₹{stats.spent}</h3>
              </div>
            </div>
          )}
        </div>

        {/* 🚀 Persistent Live Trip Section (Highest Priority) */}
        {user.role === 'rider' && ongoingMyRides.length > 0 && (
          <div className="animate-in zoom-in duration-500 overflow-hidden bg-white dark:bg-gray-800 rounded-3xl border-2 border-[#00AFF5]/30 shadow-2xl shadow-blue-100/50 dark:shadow-none">
            <div className="bg-[#00AFF5] p-3 text-white text-center text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2">
              <span className="w-2 h-2 rounded-full bg-white animate-pulse"></span>
              Live Trip in Progress
            </div>
            <div className="p-1">
              {ongoingMyRides.map(renderRideCard)}
            </div>
          </div>
        )}

        {user.role === 'passenger' && ongoingBookings.length > 0 && (
          <div className="animate-in zoom-in duration-500 overflow-hidden bg-white dark:bg-gray-800 rounded-3xl border-2 border-[#00AFF5]/30 shadow-2xl shadow-blue-100/50 dark:shadow-none">
            <div className="bg-[#00AFF5] p-3 text-white text-center text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2">
              <span className="w-2 h-2 rounded-full bg-white animate-pulse"></span>
              You are currently on a Ride
            </div>
            <div className="p-1">
              {ongoingBookings.map(renderBookingCard)}
            </div>
          </div>
        )}

        {/* 📢 New Action Required Requests Section (Always High Priority, Independent of Tabs) */}
        {user.role === 'rider' && pendingRequests.length > 0 && (
          <div className="animate-in fade-in slide-in-from-top-4 duration-500 p-6 bg-yellow-50/50 dark:bg-yellow-900/10 rounded-3xl border border-yellow-200/50 dark:border-yellow-800/20">
            <h2 className="text-2xl font-black text-gray-900 dark:text-white mb-6 flex items-center gap-3">
              <span className="relative flex h-4 w-4">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-yellow-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-4 w-4 bg-yellow-500"></span>
              </span>
              New Booking Requests
            </h2>
            <div className="grid grid-cols-1 gap-4">
              {pendingRequests.map(renderBookingCard)}
            </div>
          </div>
        )}



        {/* 📑 Tab Navigation System */}
        <div className="flex bg-white dark:bg-gray-800 p-1.5 rounded-[28px] shadow-sm border border-gray-100 dark:border-gray-700 w-fit mx-auto sticky top-24 z-40 backdrop-blur-md">
          {(user.role === 'rider' ? ['Active', 'Published', 'Completed', 'Past Activity'] : ['Active', 'Completed', 'Past Activity']).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-8 py-3 rounded-[22px] text-sm font-black transition-all duration-300 transform ${
                activeTab === tab 
                  ? 'bg-[#00AFF5] text-white shadow-lg shadow-blue-200 scale-105' 
                  : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Tab Content Rendering */}
        <div className="space-y-8 min-h-[400px]">
          
          {/* TAB: ACTIVE (Bookings or Active Trips) */}
          {activeTab === 'Active' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
              <h2 className="text-2xl font-black text-gray-900 dark:text-white flex items-center gap-3">
                <span className="w-2 h-8 bg-[#00AFF5] rounded-full"></span>
                {user.role === 'rider' ? 'Active Ride Requests' : 'Upcoming Booked Rides'}
              </h2>
              <div className="grid grid-cols-1 gap-6">
                {user.role === 'rider' ? (
                  ridesWithConfirmedPassengers.length === 0 ? (
                    <div className="p-12 text-center bg-white dark:bg-gray-800 rounded-3xl border border-dashed border-gray-100 dark:border-gray-700">
                      <p className="text-gray-500 font-bold mb-1">No active ride requests found.</p>
                      <p className="text-sm text-gray-400">Rides with confirmed passengers will appear here.</p>
                    </div>
                  ) : (
                    ridesWithConfirmedPassengers.map(renderRideCard)
                  )
                ) : (
                  activeBookings.length === 0 ? (
                    <div className="p-12 text-center bg-white dark:bg-gray-800 rounded-3xl border border-dashed border-gray-100 dark:border-gray-700">
                      <p className="text-gray-500 font-bold mb-1">No active bookings found.</p>
                      <p className="text-sm text-gray-400">Your upcoming trips will appear here.</p>
                    </div>
                  ) : (
                    activeBookings.map(renderBookingCard)
                  )
                )}
              </div>
            </div>
          )}

          {/* TAB: PUBLISHED (Riders Only) */}
          {activeTab === 'Published' && user.role === 'rider' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
              <h2 className="text-2xl font-black text-gray-900 dark:text-white flex items-center gap-3">
                <span className="w-2 h-8 bg-purple-500 rounded-full"></span>
                Waiting for Passengers
              </h2>
              <div className="grid grid-cols-1 gap-6">
                {ridesWatchingForBookees.length === 0 ? (
                  <div className="text-center py-20 bg-white dark:bg-gray-800 rounded-3xl border-2 border-dashed border-gray-100 dark:border-gray-700">
                    <List size={32} className="mx-auto text-gray-300 mb-3" />
                    <p className="text-gray-400 font-bold">No published rides waiting for passengers.</p>
                  </div>
                ) : (
                  ridesWatchingForBookees.map(renderRideCard)
                )}
              </div>
            </div>
          )}

          {/* TAB: COMPLETED */}
          {activeTab === 'Completed' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
              <h2 className="text-2xl font-black text-gray-900 dark:text-white flex items-center gap-3">
                <span className="w-2 h-8 bg-green-500 rounded-full"></span>
                Completed Activity
              </h2>
              <div className="grid grid-cols-1 gap-6">
                {completedHistory.length === 0 ? (
                  <div className="p-12 text-center bg-white dark:bg-gray-800 rounded-3xl border border-dashed border-gray-100 dark:border-gray-700">
                    <p className="text-gray-500 font-bold mb-1">No completed trips found.</p>
                  </div>
                ) : (
                  completedHistory.map((item: any) => 
                    item.rideId ? renderBookingCard(item) : renderRideCard(item)
                  )
                )}
              </div>
            </div>
          )}

          {/* TAB: PAST ACTIVITY */}
          {activeTab === 'Past Activity' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
              <h2 className="text-2xl font-black text-gray-900 dark:text-white flex items-center gap-3">
                <span className="w-2 h-8 bg-gray-400 rounded-full"></span>
                Past Statistics & Records
              </h2>
              <div className="grid grid-cols-1 gap-6">
                {combinedHistory.length === 0 ? (
                  <div className="p-12 text-center bg-white dark:bg-gray-800 rounded-3xl border border-dashed border-gray-100 dark:border-gray-700">
                    <p className="text-gray-500 font-bold mb-1">No past records found.</p>
                  </div>
                ) : (
                  combinedHistory.map((item: any) => (
                    <div key={item._id} className={item.status !== 'completed' ? "opacity-75 grayscale hover:grayscale-0 hover:opacity-100 transition-all" : ""}>
                      {item.rideId ? renderBookingCard(item) : renderRideCard(item)}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>


        
      </div>

      {rescheduleRideId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-md shadow-2xl border border-gray-100 dark:border-gray-700 animate-fade-in">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">Reschedule Ride</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Choose a new date and time. Confirmed passengers will need to approve.</p>
            
            <div className="space-y-4 mb-6">
              <div>
                <label className="text-xs font-bold text-gray-400 block mb-1">New Time</label>
                <input 
                  type="time" 
                  value={rescheduleTime} 
                  onChange={(e) => setRescheduleTime(e.target.value)}
                  className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-[#00AFF5] dark:[color-scheme:dark]" 
                />
              </div>
            </div>

            <div className="flex gap-3 justify-end items-center">
              <button
                onClick={() => { setRescheduleRideId(null); setRescheduleTime(''); }}
                className="px-4 py-2.5 rounded-xl font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors"
                disabled={rescheduleLoading}
              >
                Cancel
              </button>
              <button
                onClick={handleReschedule}
                disabled={!rescheduleTime || rescheduleLoading}
                className="px-5 py-2.5 rounded-xl font-bold text-white bg-[#00AFF5] hover:bg-[#0096D6] disabled:opacity-50 transition-all flex items-center gap-1 shadow-md shadow-blue-200 dark:shadow-none"
              >
                {rescheduleLoading ? 'Processing...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

      {cancelModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-md shadow-xl border border-gray-100 dark:border-gray-700">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
              {cancelModal.type === 'cancelled' ? 'Cancel Booking' : 'Reject Booking'}
            </h3>
            <p className="text-sm text-gray-500 mb-4">Please provide a reason for {cancelModal.type === 'cancelled' ? 'cancelling' : 'rejecting'} this ride.</p>
            <textarea
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="E.g., Change of plans, found another ride..."
              className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00AFF5] resize-none h-24 mb-4"
            ></textarea>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => { setCancelModal({ isOpen: false, bookingId: null, type: 'cancelled' }); setCancelReason(''); }}
                className="px-4 py-2 rounded-lg font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors"
              >
                Back
              </button>
              <button
                onClick={() => {
                  if (cancelModal.bookingId) {
                    handleUpdateStatus(cancelModal.bookingId, cancelModal.type, cancelReason);
                  }
                }}
                disabled={!cancelReason.trim()}
                className="px-4 py-2 rounded-lg font-bold text-white bg-red-500 hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
      {/* 🌟 New Post-Ride Rider Feedback Modal (Pops up when trip ends) */}
      {riderFeedbackModal.isOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-fade-in">
          <div className="bg-white dark:bg-gray-800 rounded-[32px] p-8 w-full max-w-xl shadow-2xl border border-white/20 relative overflow-hidden">
             {/* Decorative Background for Modal */}
            <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-green-400 to-blue-500"></div>
            <div className="absolute -top-24 -right-24 w-48 h-48 bg-green-500/10 rounded-full blur-3xl"></div>

            <div className="flex justify-between items-start mb-6">
              <div>
                <h3 className="text-2xl font-black text-gray-900 dark:text-white leading-tight">Rate your passengers!</h3>
                <p className="text-gray-500 font-medium">Trip completed. How was your experience with everyone?</p>
              </div>
              <button 
                onClick={() => setRiderFeedbackModal({ isOpen: false, rideId: null, bookingId: null })}
                className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                <X size={24} className="text-gray-400" />
              </button>
            </div>

            <div className="space-y-8 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
              {(riderFeedbackModal.rideId 
                ? bookings.filter(b => b.rideId?._id === riderFeedbackModal.rideId && (b.status === 'confirmed' || b.status === 'completed'))
                : riderFeedbackModal.bookingId
                  ? bookings.filter(b => b._id === riderFeedbackModal.bookingId)
                  : []
              ).map((booking) => (
                <div key={booking._id} className="p-6 bg-gray-50 dark:bg-gray-900/40 rounded-3xl border border-gray-100 dark:border-gray-700">
                  <div className="flex items-center justify-between mb-5">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-indigo-100 text-indigo-700 rounded-2xl flex items-center justify-center text-lg font-black shadow-sm">
                        {booking.passengerId?.name?.charAt(0)}
                      </div>
                      <div>
                        <h4 className="font-bold text-gray-900 dark:text-white">{booking.passengerId?.name}</h4>
                        <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Passenger</p>
                      </div>
                    </div>
                    <div className="text-right">
                       <div className="flex items-center justify-end text-green-600 font-black text-xl">
                         <IndianRupee size={16} /> {booking.proposal?.price || booking.rideId?.price}
                       </div>
                       <p className="text-[9px] font-black text-gray-400 uppercase tracking-wider">Collection</p>
                    </div>
                  </div>

                  <div className="space-y-4" onMouseEnter={() => initFeedbackState(booking._id)} onClick={() => initFeedbackState(booking._id)}>
                    <div className="flex items-center gap-2 mb-2">
                       {/* Exact Rating Logic from renderBookingCard */}
                       {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setFeedbackState(prev => ({ ...prev, [booking._id]: { ...prev[booking._id], rating: star } }))}
                          onMouseEnter={() => setFeedbackState(prev => ({ ...prev, [booking._id]: { ...prev[booking._id], hover: star } }))}
                          onMouseLeave={() => setFeedbackState(prev => ({ ...prev, [booking._id]: { ...prev[booking._id], hover: 0 } }))}
                          className="p-1.5 focus:outline-none transition-transform hover:scale-125"
                        >
                          <Star 
                            size={32} 
                            className={`transition-colors ${(feedbackState[booking._id]?.hover || feedbackState[booking._id]?.rating) >= star ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'} ${(feedbackState[booking._id]?.rating) >= star ? 'drop-shadow-sm' : ''}`} 
                          />
                        </button>
                      ))}
                    </div>
                    
                    <textarea
                      placeholder="Comment (Mandatory)..."
                      className="w-full p-4 rounded-2xl border border-gray-200 dark:border-gray-700 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-[#00AFF5] resize-none h-24 shadow-inner"
                      value={feedbackState[booking._id]?.comment || ''}
                      onChange={(e) => setFeedbackState(prev => ({ ...prev, [booking._id]: { ...prev[booking._id], comment: e.target.value } }))}
                    ></textarea>

                    <button
                      onClick={async () => {
                        await handleFeedbackSubmit(booking._id);
                      }}
                      disabled={!feedbackState[booking._id]?.rating || !feedbackState[booking._id]?.comment?.trim() || !!booking.riderFeedback}
                      className={`w-full py-3.5 rounded-2xl font-black transition-all flex items-center justify-center gap-2 shadow-lg ${
                        booking.riderFeedback
                          ? 'bg-green-500 text-white shadow-green-100'
                          : 'bg-[#00AFF5] text-white hover:bg-[#0096D6] shadow-blue-100'
                      }`}
                    >
                      {booking.riderFeedback ? 'Feedback Done ✓' : 'Submit Feedback'}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-8 pt-6 border-t border-gray-100 dark:border-gray-700 flex justify-end">
              <button 
                onClick={() => setRiderFeedbackModal({ isOpen: false, rideId: null, bookingId: null })}
                className="px-8 py-3 bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 font-black rounded-2xl hover:opacity-90 transition-all shadow-xl"
              >
                Close & Finish
              </button>
            </div>
          </div>
        </div>
      )}



      {/* 👤 Premium Profile Detail Modal */}
      {profileModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-300">
          <div className="bg-white dark:bg-gray-800 rounded-[32px] p-8 w-full max-w-md shadow-2xl border border-white/20 relative overflow-hidden animate-in zoom-in duration-300">
             {/* Decorative Background */}
             <div className="absolute top-0 left-0 w-full h-24 bg-gradient-to-r from-[#00AFF5] to-blue-600 opacity-10 dark:opacity-20"></div>
             
             <div className="flex justify-between items-start relative z-10 mb-8">
               <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-[#00AFF5] text-white rounded-[22px] flex items-center justify-center text-2xl font-black shadow-lg shadow-[#00AFF5]/40 border-2 border-white dark:border-gray-700">
                    {user.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="text-2xl font-black text-gray-900 dark:text-white leading-tight">{user.name}</h3>
                    <div className="flex items-center gap-1.5 mt-0.5">
                       <ShieldCheck size={14} className="text-green-500" />
                       <p className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest">Verified {user.role}</p>
                    </div>
                  </div>
               </div>
               <button 
                onClick={() => setProfileModalOpen(false)}
                className="p-2.5 rounded-2xl bg-gray-50 dark:bg-gray-700/50 text-gray-400 hover:text-gray-900 dark:hover:text-white transition-all shadow-sm"
               >
                 <X size={20} />
               </button>
             </div>

             <div className="space-y-5 relative z-10">
                <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-900/40 border border-gray-100 dark:border-gray-700 flex items-center gap-4 group hover:bg-white dark:hover:bg-gray-800 transition-all cursor-default">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-[#00AFF5] flex items-center justify-center shrink-0">
                    <User size={18} />
                  </div>
                  <div className="flex-1">
                    <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest leading-none mb-1">Full Identity</p>
                    <p className="text-sm font-bold text-gray-700 dark:text-gray-200 capitalize">{user.name}</p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-900/40 border border-gray-100 dark:border-gray-700 flex items-center gap-4 group hover:bg-white dark:hover:bg-gray-800 transition-all cursor-default">
                  <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-900/30 text-purple-500 flex items-center justify-center shrink-0">
                    <Mail size={18} />
                  </div>
                  <div className="flex-1">
                    <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest leading-none mb-1">Email Address</p>
                    <p className="text-sm font-bold text-gray-700 dark:text-gray-200">{user.email || 'Not Provided'}</p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-900/40 border border-gray-100 dark:border-gray-700 flex items-center gap-4 group hover:bg-white dark:hover:bg-gray-800 transition-all cursor-default">
                  <div className="w-10 h-10 rounded-xl bg-orange-50 dark:bg-orange-900/30 text-orange-500 flex items-center justify-center shrink-0">
                    <Phone size={18} />
                  </div>
                  <div className="flex-1">
                    <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest leading-none mb-1">Mobile Number</p>
                    <p className="text-sm font-bold text-gray-700 dark:text-gray-200">{user.phone || 'N/A'}</p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-900/40 border border-gray-100 dark:border-gray-700 flex items-center gap-4 group hover:bg-white dark:hover:bg-gray-800 transition-all cursor-default">
                  <div className="w-10 h-10 rounded-xl bg-green-50 dark:bg-green-900/30 text-green-500 flex items-center justify-center shrink-0">
                    <Calendar size={18} />
                  </div>
                  <div className="flex-1">
                    <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest leading-none mb-1">Member Since</p>
                    <p className="text-sm font-bold text-gray-700 dark:text-gray-200">
                      {new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })} (Active)
                    </p>
                  </div>
                </div>
             </div>

             {/* 🔐 Change Password Section */}
             <div className="mt-6 pt-6 border-t border-gray-100 dark:border-gray-700">
                {!showPasswordForm ? (
                  <button 
                    onClick={() => setShowPasswordForm(true)}
                    className="w-full py-3.5 rounded-2xl bg-white dark:bg-gray-800 text-[#00AFF5] font-black text-sm border-2 border-dashed border-[#00AFF5]/30 hover:border-[#00AFF5] transition-all flex items-center justify-center gap-2"
                  >
                    <Lock size={16} /> Change Account Password
                  </button>
                ) : (
                  <div className="space-y-3 animate-in slide-in-from-top-2 duration-300">
                    <div className="flex items-center justify-between mb-2">
                       <h4 className="text-[11px] font-black text-gray-400 uppercase tracking-widest">Update Security</h4>
                       <button onClick={() => setShowPasswordForm(false)} className="text-[10px] font-black text-red-500 uppercase hover:underline">Cancel</button>
                    </div>
                    <input 
                      type="password" 
                      placeholder="Old Password"
                      className="w-full p-3.5 rounded-xl bg-gray-50 dark:bg-gray-900/40 border border-gray-100 dark:border-gray-700 text-sm focus:outline-none focus:ring-2 focus:ring-[#00AFF5]"
                      value={passwordState.old}
                      onChange={(e) => setPasswordState({...passwordState, old: e.target.value})}
                    />
                    <input 
                      type="password" 
                      placeholder="New Password (Min 6 chars)"
                      className="w-full p-3.5 rounded-xl bg-gray-50 dark:bg-gray-900/40 border border-gray-100 dark:border-gray-700 text-sm focus:outline-none focus:ring-2 focus:ring-[#00AFF5]"
                      value={passwordState.new}
                      onChange={(e) => setPasswordState({...passwordState, new: e.target.value})}
                    />
                    <input 
                      type="password" 
                      placeholder="Confirm New Password"
                      className="w-full p-3.5 rounded-xl bg-gray-50 dark:bg-gray-900/40 border border-gray-100 dark:border-gray-700 text-sm focus:outline-none focus:ring-2 focus:ring-[#00AFF5]"
                      value={passwordState.confirm}
                      onChange={(e) => setPasswordState({...passwordState, confirm: e.target.value})}
                    />
                    <button 
                      onClick={handleUpdatePassword}
                      disabled={passwordLoading}
                      className="w-full py-3.5 rounded-xl bg-[#00AFF5] text-white font-black text-sm hover:bg-blue-600 shadow-lg shadow-blue-200 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {passwordLoading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> : <><Check size={16} /> Update Securely</>}
                    </button>
                  </div>
                )}
             </div>

             <div className="mt-8 flex gap-3">
               <button 
                onClick={() => {
                  setProfileModalOpen(false);
                  setShowPasswordForm(false);
                  setPasswordState({ old: '', new: '', confirm: '' });
                }}
                className="w-full py-4 rounded-2xl bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 font-black text-sm hover:opacity-90 shadow-xl shadow-gray-200 dark:shadow-none transition-all active:scale-95"
               >
                 Close Detail
               </button>
             </div>
          </div>
        </div>
      )}
      {chatModal.isOpen && (
        <ChatModal 
          isOpen={chatModal.isOpen}
          onClose={() => setChatModal({ ...chatModal, isOpen: false })}
          bookingId={chatModal.bookingId}
          receiverId={chatModal.receiverId}
          receiverName={chatModal.receiverName}
          currentUserId={user?._id}
        />
      )}
    </div>
  );
}
