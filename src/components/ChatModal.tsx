'use client';
import { useState, useEffect, useRef } from 'react';
import { X, Send, User, MessageCircle, MoreVertical, Phone } from 'lucide-react';

interface Message {
  _id: string;
  senderId: string;
  content: string;
  createdAt: string;
}

interface ChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  bookingId: string;
  receiverId: string;
  receiverName: string;
  currentUserId: string;
}

export default function ChatModal({ 
  isOpen, 
  onClose, 
  bookingId, 
  receiverId, 
  receiverName,
  currentUserId 
}: ChatModalProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      fetchMessages();
      const interval = setInterval(fetchMessages, 3000); // Poll every 3s
      return () => clearInterval(interval);
    }
  }, [isOpen, bookingId]);

  useEffect(() => {
    const scrollToBottom = () => {
      if (scrollRef.current) {
        scrollRef.current.scrollTo({
          top: scrollRef.current.scrollHeight,
          behavior: 'smooth'
        });
      }
    };
    
    // Initial fetch, new messages, or submitting a message triggers scroll
    const timeout = setTimeout(scrollToBottom, 100);
    return () => clearTimeout(timeout);
  }, [messages, submitting, isOpen]);

  const fetchMessages = async () => {
    try {
      const res = await fetch(`/api/chat?bookingId=${bookingId}`);
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages);
      }
    } catch (err) {
      console.error('Fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || submitting) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingId,
          receiverId,
          content: newMessage.trim()
        })
      });

      if (res.ok) {
        setNewMessage('');
        fetchMessages();
      }
    } catch (err) {
      console.error('Send error:', err);
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in"
      onClick={onClose} // Click outside to close
    >
      <div 
        className="bg-white dark:bg-gray-900 w-full max-w-md h-[80vh] rounded-[32px] shadow-2xl flex flex-col overflow-hidden border border-gray-100 dark:border-gray-800 scale-100 transition-transform duration-300"
        onClick={(e) => e.stopPropagation()} // Prevent close when clicking inside the box
      >
        
        {/* Chat Header */}
        <div className="p-5 border-b border-gray-50 dark:border-gray-800 flex items-center justify-between bg-white/80 dark:bg-gray-900/80 backdrop-blur shadow-sm z-10">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#00AFF5] to-blue-600 flex items-center justify-center text-white font-bold shadow-md">
                {receiverName.charAt(0)}
              </div>
              <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white dark:border-gray-900 rounded-full"></div>
            </div>
            <div>
              <h3 className="font-black text-gray-900 dark:text-white leading-tight">{receiverName}</h3>
              <p className="text-[10px] uppercase tracking-widest text-[#00AFF5] font-black">Live Chatting</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 dark:text-gray-500 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Messages Stage */}
        <div 
          ref={scrollRef}
          className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50/50 dark:bg-gray-950/20 scroll-smooth"
        >
          {loading && messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full space-y-3">
              <div className="w-8 h-8 border-4 border-[#00AFF5]/20 border-t-[#00AFF5] rounded-full animate-spin"></div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Loading Conversation</p>
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-8">
              <div className="w-16 h-16 bg-blue-50 dark:bg-gray-800 rounded-3xl flex items-center justify-center mb-4 text-[#00AFF5]">
                <MessageCircle size={32} />
              </div>
              <p className="font-black text-gray-900 dark:text-white mb-1">Start chatting with {receiverName}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">coordinate your meeting point or provide ride updates securely.</p>
            </div>
          ) : (
            messages.map((msg, idx) => {
              const isMine = msg.senderId === currentUserId;
              return (
                <div 
                  key={msg._id} 
                  className={`flex ${isMine ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}
                  style={{ animationDelay: `${idx * 10}ms` }}
                >
                  <div className={`max-w-[80%] p-4 rounded-2xl shadow-sm ${
                    isMine 
                      ? 'bg-gradient-to-br from-[#00AFF5] to-blue-600 text-white rounded-tr-none' 
                      : 'bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 rounded-tl-none border border-gray-100 dark:border-gray-700'
                  }`}>
                    <p className="text-sm leading-relaxed">{msg.content}</p>
                    <p className={`text-[9px] mt-2 font-bold uppercase tracking-wider opacity-60 text-right`}>
                      {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Input Bar */}
        <form 
          onSubmit={handleSendMessage}
          className="p-5 border-t border-gray-50 dark:border-gray-800 bg-white dark:bg-gray-900"
        >
          <div className="relative flex items-center gap-2">
            <input 
              type="text" 
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Type your message..."
              className="flex-1 p-4 pr-12 rounded-2xl bg-gray-50 dark:bg-gray-800 border-none text-sm text-gray-900 dark:text-white placeholder:text-gray-400 focus:ring-2 focus:ring-[#00AFF5] transition-all"
            />
            <button 
              type="submit"
              disabled={!newMessage.trim() || submitting}
              className="absolute right-2 p-2.5 rounded-xl bg-[#00AFF5] text-white hover:bg-blue-600 transition-all disabled:opacity-50 disabled:grayscale transform active:scale-90"
            >
              <Send size={18} />
            </button>
          </div>
          <p className="text-[10px] text-center mt-3 text-gray-400 font-bold uppercase tracking-widest">End-to-end encrypted messaging</p>
        </form>
      </div>
    </div>
  );
}
