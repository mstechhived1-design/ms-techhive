'use client';

import React from 'react';
import { X, Eye } from 'lucide-react';
import { Button } from './Button';
import { FileViewer } from './FileViewer';

interface FileViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  fileUrl: string | null | undefined;
  fileName: string;
  mimeType?: string;
  fileSize?: number;
  uploadDate?: string;
  publicId?: string;
}

export function FileViewerModal({
  isOpen,
  onClose,
  fileUrl,
  fileName,
  mimeType,
  fileSize,
  uploadDate,
  publicId,
}: FileViewerModalProps) {
  if (!isOpen || !fileUrl) return null;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/80 backdrop-blur-sm transition-opacity" 
        onClick={onClose}
      />

      {/* Modal Content */}
      <div className="relative bg-zinc-950 border border-white/10 rounded-2xl w-full max-w-4xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-white/5 bg-zinc-900/50">
          <div className="flex items-center gap-2.5 truncate mr-4">
            <Eye className="w-5 h-5 text-yellow-500 shrink-0" />
            <div className="truncate">
              <h3 className="font-bold text-white text-sm sm:text-base truncate">{fileName}</h3>
              <p className="text-[10px] sm:text-xs text-zinc-400">Inline Document Viewer</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2 shrink-0">
            <button 
              onClick={onClose} 
              className="text-zinc-400 hover:text-white p-1.5 hover:bg-white/5 rounded-lg transition-colors ml-1"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* View Area (delegated to FileViewer component) */}
        <div className="flex-1 overflow-auto p-4 bg-black/40 min-h-[350px]">
          <FileViewer 
            fileUrl={fileUrl} 
            fileName={fileName}
            mimeType={mimeType}
            fileSize={fileSize}
            uploadDate={uploadDate}
            publicId={publicId}
          />
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-white/5 bg-zinc-900/50 flex justify-end">
          <Button 
            type="button" 
            variant="secondary" 
            size="sm" 
            onClick={onClose}
          >
            Close Viewer
          </Button>
        </div>
      </div>
    </div>
  );
}
