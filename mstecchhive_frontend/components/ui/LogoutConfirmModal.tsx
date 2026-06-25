import React from 'react';
import { LogOut } from 'lucide-react';

interface LogoutConfirmModalProps {
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  userName?: string;
}

export function LogoutConfirmModal({ isOpen, onConfirm, onCancel, userName }: LogoutConfirmModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] animate-in slide-in-from-top-4 fade-in duration-200">
      <div className="bg-zinc-900 border border-zinc-700 shadow-2xl rounded-xl p-4 flex flex-col sm:flex-row items-center gap-4 min-w-[320px]">
        <div className="flex items-center gap-3 flex-1">
          <div className="bg-yellow-500/10 p-2 rounded-full">
            <LogOut className="w-5 h-5 text-yellow-500" />
          </div>
          <p className="text-sm text-zinc-200 font-medium">
            {userName ? `Hi ${userName}, are you sure you want to log out?` : 'Are you sure you want to log out?'}
          </p>
        </div>
        <div className="flex items-center gap-2 mt-3 sm:mt-0 w-full sm:w-auto">
          <button 
            onClick={onCancel}
            className="flex-1 sm:flex-none px-3 py-1.5 text-xs font-semibold text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-md transition-colors"
          >
            Cancel
          </button>
          <button 
            onClick={onConfirm}
            className="flex-1 sm:flex-none px-3 py-1.5 text-xs font-semibold bg-red-500/10 text-red-500 hover:bg-red-500/20 rounded-md transition-colors border border-red-500/20"
          >
            Log out
          </button>
        </div>
      </div>
    </div>
  );
}
