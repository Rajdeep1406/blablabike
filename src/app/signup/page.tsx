"use client";

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Camera, Check, Eye, EyeOff } from 'lucide-react';
import dynamic from 'next/dynamic';

const LiveMap = dynamic(() => import('@/components/LiveMap'), { ssr: false });

export default function Signup() {
  const router = useRouter();
  
  // Multi-step State
  const [step, setStep] = useState<1 | 2>(1);
  const [userOTP, setUserOTP] = useState<string>('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);



  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    role: 'passenger',
    bikeDetails: { model: '', licensePlate: '' }
  });

  const [passwordStats, setPasswordStats] = useState({
    length: false,
    uppercase: false,
    lowercase: false,
    number: false,
    symbol: false,
  });

  const [showPassword, setShowPassword] = useState(false);

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setFormData({ ...formData, password: val });
    setPasswordStats({
      length: val.length >= 8,
      uppercase: /[A-Z]/.test(val),
      lowercase: /[a-z]/.test(val),
      number: /[0-9]/.test(val),
      symbol: /[^A-Za-z0-9]/.test(val),
    });
  };
  
  const [files, setFiles] = useState({
    drivingLicense: null as File | null,
    bikePhoto: null as File | null,
  });

  const [capturedPic, setCapturedPic] = useState<Blob | null>(null);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Assign stream to videoRef when both are available
  useEffect(() => {
    if (isCameraOn && stream && videoRef.current) {
      if (!videoRef.current.srcObject) {
         videoRef.current.srcObject = stream;
      }
    }
  }, [isCameraOn, stream]);


  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, key: string) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024 || file.size < 50 * 1024) {
        setError('Files must be between 50KB and 2MB.');
        return;
      }
      setFiles(prev => ({ ...prev, [key]: file }));
      setError('');
    }
  };

  const startCamera = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: true });
      setStream(s);
      setIsCameraOn(true);
      setError('');
    } catch (err) {
      setError('Camera access denied or unavailable. Please check browser permissions, ensure no other app is using it, and that you are using a secure connection (localhost or HTTPS).');
    }
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        
        // Use toDataURL for more reliable extraction across browsers
        const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
        
        // Convert base64 to Blob
        fetch(dataUrl)
          .then(res => res.blob())
          .then(blob => {
            if (blob.size > 2 * 1024 * 1024) {
              setError(`Captured photo is too large (${Math.round(blob.size / 1024)}KB). Must be under 2MB.`);
              return;
            }
            setCapturedPic(blob);
            stopCamera();
            setError('');
          })
          .catch(err => {
            setError('Failed to capture photo. Please try again.');
          });
      }
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setIsCameraOn(false);
  };


  const uploadFile = async (file: Blob | File) => {
    const fileData = new FormData();
    fileData.append('file', file, 'upload.jpg');
    const res = await fetch('/api/upload', {
      method: 'POST',
      body: fileData
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to upload image');
    return data.url;
  };

  const startResendTimer = () => {
    setResendTimer(60);
    const interval = setInterval(() => {
      setResendTimer(prev => {
        if (prev <= 1) { clearInterval(interval); return 0; }
        return prev - 1;
      });
    }, 1000);
  };

  const handleSendOtp = async () => {
    if (!formData.email) { setError('Please enter your email first.'); return; }
    setOtpLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: formData.email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send OTP');
      setOtpSent(true);
      setOtpVerified(false);
      setUserOTP('');
      startResendTimer();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setOtpLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (userOTP.length !== 6) { setError('Please enter the 6-digit OTP.'); return; }
    setOtpLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: formData.email, otp: userOTP }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Invalid OTP');
      setOtpVerified(true);
      setError('');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setOtpLoading(false);
    }
  };



  const handleFirstStepSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.phone.length !== 10) {
      setError('Phone number must be exactly 10 digits.');
      return;
    }
    
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    // Check if ALL password stats are true
    const isPasswordValid = Object.values(passwordStats).every(Boolean);
    if (!isPasswordValid) {
      setError('Please ensure your password meets all security requirements.');
      return;
    }

    if (!otpVerified) {
      setError('Please verify your email OTP before continuing.');
      return;
    }


    if (formData.role === 'rider' && !capturedPic) {
      setError('Profile picture must be captured via Camera for riders.');
      return;
    }
    if (formData.role === 'rider' && (!files.bikePhoto || !files.drivingLicense)) {
       setError('Bike photo and Driving License are required for riders.');
       return;
    }
    
    setStep(2);
    setError('');
  };

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      let finalPayload: any = { ...formData };

      // Upload files sequentially if present
      if (capturedPic) {
        finalPayload.profilePicUrl = await uploadFile(capturedPic);
      }
      
      if (formData.role === 'rider') {
        finalPayload.bikeDetails.drivingLicenseUrl = await uploadFile(files.drivingLicense!);
        finalPayload.bikeDetails.bikePhotoUrl = await uploadFile(files.bikePhoto!);
      }

      // Submit actual registration
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(finalPayload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Signup failed');

      window.location.href = '/dashboard';
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-white dark:bg-gray-950">
      {/* Left side: Premium Illustration/Brand Layout */}
      <div className="hidden lg:flex lg:w-1/2 hero-gradient relative items-center justify-center p-12 overflow-hidden">
        {/* Animated Orbs/Shapes */}
        <div className="absolute top-1/4 -left-12 w-64 h-64 bg-white/10 rounded-full blur-3xl animate-float"></div>
        <div className="absolute bottom-1/4 -right-12 w-80 h-80 bg-[#00AFF5]/20 rounded-full blur-3xl animate-float animation-delay-2000"></div>

        <div className="relative z-10 max-w-sm text-gray-900 dark:text-white">
          <h1 className="text-6xl font-black tracking-tight leading-snug mb-6 drop-shadow-sm text-gray-900 dark:text-white">
            Make New Friends
          </h1>
          <p className="text-gray-600 dark:text-white/80 text-xl font-medium mb-8">
            Ride sharing is not just about fuel cost savings, it's about connecting with your local community.
          </p>

          {/* Feature highlights grid */}
          <div className="space-y-4">
            <div className="flex items-center gap-3 bg-white/40 dark:bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-gray-200/50 dark:border-white/10 shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-[#00AFF5]/10 flex items-center justify-center text-[#00AFF5]">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7h6l2 4m-8-4v8m0 0l-6-6m6 6l6-6" /></svg>
              </div>
              <div>
                <h4 className="font-bold text-gray-900 dark:text-white">Eco-Friendly</h4>
                <p className="text-xs text-gray-500 dark:text-white/60">Reduce carbon score together.</p>
              </div>
            </div>

            <div className="flex items-center gap-3 bg-white/40 dark:bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-gray-200/50 dark:border-white/10 shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-[#00AFF5]/10 flex items-center justify-center text-[#00AFF5]">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
              </div>
              <div>
                <h4 className="font-bold text-gray-900 dark:text-white">Save Fuel Costs</h4>
                <p className="text-xs text-gray-500 dark:text-white/60">Travel more while paying less.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right side: Signup Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-4 sm:p-8 md:p-12 bg-gray-50/50 dark:bg-gray-950 overflow-y-auto">
        <div className="max-w-xl w-full bg-white dark:bg-gray-900 rounded-3xl p-6 sm:p-10 border border-gray-100 dark:border-gray-800 shadow-xl shadow-gray-200/20 dark:shadow-none my-8">
          <div className="text-left mb-8">
            <h2 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-[#00AFF5] to-violet-500 tracking-tight mb-2">Join BlaBlaBike</h2>
            <p className="text-gray-500 dark:text-gray-400 font-medium">Start sharing money-saving rides today</p>
          </div>
          
          {error && (
            <div className="p-4 mb-6 bg-red-50 text-red-600 rounded-2xl border border-red-100 text-sm font-medium">
              {error}
            </div>
          )}

          {step === 1 ? (
            <form onSubmit={handleFirstStepSubmit} className="space-y-5">
              <input required type="text" placeholder="Full Name" className="w-full px-5 py-4 rounded-xl border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#00AFF5] text-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 transition-all font-medium" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />

              {/* Email + OTP Verification */}
              <div className="space-y-2">
                <div className="flex gap-2">
                  <input
                    required
                    type="email"
                    placeholder="Email address"
                    className={`flex-1 px-5 py-4 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#00AFF5] text-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 transition-all font-medium ${
                      otpVerified ? 'border-green-400 dark:border-green-600' : 'border-gray-200 dark:border-gray-700'
                    }`}
                    value={formData.email}
                    onChange={(e) => { setFormData({ ...formData, email: e.target.value }); setOtpSent(false); setOtpVerified(false); }}
                    disabled={otpVerified}
                  />
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={otpLoading || otpVerified || resendTimer > 0 || !formData.email}
                    className="px-4 py-2 rounded-xl bg-[#00AFF5] text-white font-bold text-sm hover:bg-[#0096D6] transition-all disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    {otpLoading ? '...' : otpVerified ? '✓ Verified' : otpSent ? (resendTimer > 0 ? `${resendTimer}s` : 'Resend') : 'Send OTP'}
                  </button>
                </div>

                {otpSent && !otpVerified && (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={6}
                      placeholder="Enter 6-digit OTP from email"
                      className="flex-1 px-5 py-4 rounded-xl border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#00AFF5] text-xl text-center bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 transition-all font-black tracking-widest"
                      value={userOTP}
                      onChange={(e) => setUserOTP(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    />
                    <button
                      type="button"
                      onClick={handleVerifyOtp}
                      disabled={otpLoading || userOTP.length !== 6}
                      className="px-4 py-2 rounded-xl bg-violet-500 text-white font-bold text-sm hover:bg-violet-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {otpLoading ? '...' : 'Verify'}
                    </button>
                  </div>
                )}

                {otpVerified && (
                  <div className="flex items-center gap-2 text-green-600 dark:text-green-400 text-sm font-bold px-1">
                    <Check size={16} /> Email verified successfully!
                  </div>
                )}
                {otpSent && !otpVerified && (
                  <p className="text-xs text-gray-500 px-1">📧 OTP sent to <strong>{formData.email}</strong>. Check your inbox (and spam folder). Expires in 5 min.</p>
                )}
              </div>

              {/* Phone Number */}
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold">+91</span>
                <input
                  required
                  type="tel"
                  maxLength={10}
                  placeholder="Phone Number"
                  className="w-full pl-14 pr-5 py-4 rounded-xl border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#00AFF5] text-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 transition-all font-medium"
                  value={formData.phone}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                    setFormData({ ...formData, phone: val });
                  }}
                />
              </div>

              <div className="space-y-3">
              <div className="relative">
                <input 
                  required 
                  type={showPassword ? 'text' : 'password'} 
                  placeholder="Choose Password" 
                  className="w-full px-5 py-4 rounded-xl border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#00AFF5] text-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 transition-all font-medium pr-14" 
                  value={formData.password} 
                  onChange={handlePasswordChange} 
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-4 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
                >
                  {showPassword ? <EyeOff size={22} /> : <Eye size={22} />}
                </button>
              </div>

              <div className="relative">
                <input 
                  required 
                  type={showPassword ? 'text' : 'password'} 
                  placeholder="Confirm Password" 
                  className="w-full px-5 py-4 rounded-xl border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#00AFF5] text-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 transition-all font-medium pr-14" 
                  value={formData.confirmPassword} 
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })} 
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-4 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
                >
                  {showPassword ? <EyeOff size={22} /> : <Eye size={22} />}
                </button>
              </div>
                
                <div className="bg-gray-50 dark:bg-gray-800/80 p-4 rounded-xl border border-gray-100 dark:border-gray-800 space-y-2 dark:text-gray-300">
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Password must contain:</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm font-medium">
                    <div className={`flex items-center gap-2 ${passwordStats.length ? 'text-green-600' : 'text-gray-400'}`}>
                      <div className={`w-2 h-2 rounded-full ${passwordStats.length ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                      At least 8 characters
                    </div>
                    <div className={`flex items-center gap-2 ${passwordStats.uppercase ? 'text-green-600' : 'text-gray-400'}`}>
                      <div className={`w-2 h-2 rounded-full ${passwordStats.uppercase ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                      One uppercase letter
                    </div>
                    <div className={`flex items-center gap-2 ${passwordStats.lowercase ? 'text-green-600' : 'text-gray-400'}`}>
                      <div className={`w-2 h-2 rounded-full ${passwordStats.lowercase ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                      One lowercase letter
                    </div>
                    <div className={`flex items-center gap-2 ${passwordStats.number ? 'text-green-600' : 'text-gray-400'}`}>
                      <div className={`w-2 h-2 rounded-full ${passwordStats.number ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                      One number
                    </div>
                    <div className={`flex items-center gap-2 ${passwordStats.symbol ? 'text-green-600' : 'text-gray-400'}`}>
                      <div className={`w-2 h-2 rounded-full ${passwordStats.symbol ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                      One symbol
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-gray-100 dark:bg-gray-800 p-2 rounded-2xl flex">
                <button type="button" className={`flex-1 py-3 rounded-xl font-bold transition-all ${formData.role === 'passenger' ? 'bg-white shadow text-[#00AFF5]' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'}`} onClick={() => setFormData({ ...formData, role: 'passenger' })}>Passenger</button>
                <button type="button" className={`flex-1 py-3 rounded-xl font-bold transition-all ${formData.role === 'rider' ? 'bg-[#00AFF5] shadow text-white' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'}`} onClick={() => setFormData({ ...formData, role: 'rider' })}>Bike Rider</button>
              </div>

              {formData.role === 'rider' && (
                <div className="space-y-5 pt-4 border-t border-gray-200/50 dark:border-gray-800">
                  
                  {/* Webcam Section */}
                  <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
                    <label className="text-sm font-bold text-gray-700 dark:text-gray-300 block mb-3">Live Profile Picture * (Max 2MB)</label>
                    
                    {!isCameraOn && !capturedPic && (
                      <button type="button" onClick={startCamera} className="w-full py-4 border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-xl text-gray-500 hover:text-[#00AFF5] hover:border-[#00AFF5] transition-all flex justify-center items-center gap-2 font-medium">
                        <Camera size={20} /> Start Camera
                      </button>
                    )}

                    {isCameraOn && (
                      <div className="relative rounded-xl overflow-hidden bg-black aspect-video flex flex-col items-center">
                        <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover"></video>

                        <button type="button" onClick={capturePhoto} className="absolute bottom-4 px-6 py-2 bg-[#00AFF5] text-white font-bold rounded-full shadow-lg hover:bg-[#0096D6]">
                          Capture
                        </button>
                      </div>
                    )}

                    {capturedPic && !isCameraOn && (
                      <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-900/10 rounded-xl border border-green-200 dark:border-green-800">
                        <div className="flex items-center gap-2 text-green-700 dark:text-green-500 font-bold">
                          <Check size={20} /> Photo Captured
                        </div>
                        <button type="button" onClick={() => { setCapturedPic(null); startCamera(); }} className="text-sm text-[#00AFF5] font-bold hover:underline">
                          Retake
                        </button>
                      </div>
                    )}
                  </div>

                  <input required type="text" placeholder="Bike Model (e.g., Royal Enfield)" className="w-full px-5 py-4 rounded-xl border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#00AFF5] text-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 transition-all font-medium" value={formData.bikeDetails.model} onChange={(e) => setFormData({ ...formData, bikeDetails: { ...formData.bikeDetails, model: e.target.value } })} />
                  <input required type="text" placeholder="License Plate (e.g. MH12AB1234)" className="w-full px-5 py-4 rounded-xl border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#00AFF5] text-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 transition-all font-medium uppercase tracking-widest" value={formData.bikeDetails.licensePlate} onChange={(e) => setFormData({ ...formData, bikeDetails: { ...formData.bikeDetails, licensePlate: e.target.value.toUpperCase() } })} />
                  
                  <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
                    <label className="text-sm font-bold text-gray-700 dark:text-gray-300 block mb-2">Driving License Photo * (50KB - 2MB)</label>
                    <input required type="file" accept="image/*" onChange={(e) => handleFileChange(e, 'drivingLicense')} className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 dark:file:bg-blue-900/30 file:text-[#00AFF5] hover:file:bg-blue-100" />
                  </div>
                  
                  <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
                    <label className="text-sm font-bold text-gray-700 dark:text-gray-300 block mb-2">Bike Photo * (50KB - 2MB)</label>
                    <input required type="file" accept="image/*" onChange={(e) => handleFileChange(e, 'bikePhoto')} className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 dark:file:bg-blue-900/30 file:text-[#00AFF5] hover:file:bg-blue-100" />
                  </div>
                </div>
              )}

              <button type="submit" className="w-full py-4 mt-4 rounded-xl bg-[#00AFF5] text-white font-bold text-lg hover:bg-[#0096D6] shadow-lg shadow-blue-200 dark:shadow-none transition-all flex justify-center items-center gap-2">
                Next Step
              </button>
            </form>
          ) : (
            <form onSubmit={handleFinalSubmit} className="space-y-6">
              <div className="p-4 bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/30 rounded-xl text-center">
                <p className="text-sm text-gray-500 dark:text-gray-400">Review your details and submit to complete registration.</p>
                <p className="text-sm font-bold text-[#00AFF5] mt-1">{formData.name} · {formData.email}</p>
              </div>

              <div className="flex gap-4">
                <button type="button" onClick={() => setStep(1)} disabled={loading} className="w-1/3 py-4 rounded-xl bg-gray-200 text-gray-700 font-bold text-lg hover:bg-gray-300 transition-all disabled:opacity-50">
                  Back
                </button>
                <button type="submit" disabled={loading} className="w-2/3 py-4 rounded-xl bg-[#00AFF5] text-white font-bold text-lg hover:bg-[#0096D6] transition-all disabled:opacity-70 disabled:cursor-not-allowed flex justify-center items-center gap-2">
                  {loading ? <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div> : 'Create Account 🎉'}
                </button>
              </div>
            </form>
          )}

          {step === 1 && (
            <p className="mt-8 text-center text-gray-500 font-medium">
              Already a member?{' '}
              <Link href="/login" className="text-[#00AFF5] font-bold hover:underline">
                Log in
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
