import React, { useEffect } from 'react';
import { X, CheckCircle, AlertCircle } from 'lucide-react';

interface CustomToastProps {
  message: string;
  type: 'success' | 'error';
  onClose: () => void;
  duration?: number;
}

export default function CustomToast({ message, type, onClose, duration = 4000 }: CustomToastProps) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => {
      onClose();
    }, duration);
    return () => clearTimeout(timer);
  }, [message, duration, onClose]);

  if (!message) return null;

  return (
    <div className="fixed top-24 sm:top-1/3 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-[100] w-[90%] max-w-sm transition-all duration-300">
      <div className={`flex items-center gap-3 p-4 rounded-xl shadow-2xl border backdrop-blur-md ${
        type === 'success' 
          ? 'bg-zinc-900/90 border-green-500/50 text-green-400' 
          : 'bg-zinc-900/90 border-red-500/50 text-red-400'
      }`}>
        {type === 'success' ? (
          <CheckCircle className="w-6 h-6 flex-shrink-0" />
        ) : (
          <AlertCircle className="w-6 h-6 flex-shrink-0" />
        )}
        <p className="flex-1 text-sm font-medium text-white">{message}</p>
        <button 
          onClick={onClose} 
          className="p-1 rounded-md hover:bg-white/10 transition-colors"
        >
          <X className="w-5 h-5 text-zinc-400 hover:text-white" />
        </button>
      </div>
    </div>
  );
}
