import React, { useEffect, useState } from 'react';
import { X, FileText, Upload, Check, Eye } from 'lucide-react';
import { Button } from './Button';

interface DocumentPreviewModalProps {
  isOpen: boolean;
  file: File | null;
  onProceed: () => void;
  onCancel: () => void;
  onChangeFile: () => void;
  isUploading?: boolean;
}

export function DocumentPreviewModal({
  isOpen,
  file,
  onProceed,
  onCancel,
  onChangeFile,
  isUploading = false,
}: DocumentPreviewModalProps) {
  const [objectUrl, setObjectUrl] = useState<string>('');

  useEffect(() => {
    if (file) {
      const url = URL.createObjectURL(file);
      setObjectUrl(url);
      return () => {
        URL.revokeObjectURL(url);
      };
    } else {
      setObjectUrl('');
    }
  }, [file]);

  if (!isOpen || !file) return null;

  const isImage = file.type.startsWith('image/');
  const isPdf = file.type === 'application/pdf';

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/80 backdrop-blur-sm transition-opacity" 
        onClick={onCancel}
      />

      {/* Modal Content */}
      <div className="relative bg-zinc-950 border border-white/10 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-white/5 bg-zinc-900/50">
          <div className="flex items-center gap-2">
            <Eye className="w-5 h-5 text-yellow-500" />
            <div>
              <h3 className="font-bold text-white text-sm sm:text-base">Document Preview</h3>
              <p className="text-[10px] sm:text-xs text-zinc-400 truncate max-w-[200px] sm:max-w-md">
                {file.name} ({(file.size / 1024).toFixed(1)} KB)
              </p>
            </div>
          </div>
          <button 
            onClick={onCancel} 
            className="text-zinc-400 hover:text-white p-1.5 hover:bg-white/5 rounded-lg transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Preview Area */}
        <div className="flex-1 overflow-auto p-4 flex items-center justify-center bg-black/40 min-h-[300px]">
          {!objectUrl ? (
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-yellow-500 border-t-transparent" />
          ) : isImage ? (
            <img 
              src={objectUrl} 
              alt="Preview" 
              className="max-h-[50vh] object-contain rounded-lg border border-white/5"
            />
          ) : isPdf ? (
            <iframe 
              src={objectUrl} 
              className="w-full h-[50vh] rounded-lg border border-white/5" 
              title="PDF Preview"
            />
          ) : (
            <div className="text-center py-12 space-y-4">
              <FileText size={64} className="mx-auto text-zinc-600" />
              <div>
                <p className="text-sm font-semibold text-white">Preview not available</p>
                <p className="text-xs text-zinc-400 mt-1">
                  Inline preview is not supported for {file.name.split('.').pop()?.toUpperCase() || 'this'} files.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-white/5 bg-zinc-900/50 flex flex-col sm:flex-row justify-between items-center gap-3">
          <Button 
            type="button" 
            variant="secondary" 
            size="sm" 
            onClick={onChangeFile}
            className="w-full sm:w-auto"
            disabled={isUploading}
          >
            <Upload size={14} className="mr-1.5" />
            Change File
          </Button>

          <div className="flex gap-2 w-full sm:w-auto">
            <Button 
              type="button" 
              variant="secondary" 
              size="sm" 
              onClick={onCancel}
              className="flex-1 sm:flex-none"
              disabled={isUploading}
            >
              Cancel
            </Button>
            <Button 
              type="button" 
              variant="primary" 
              size="sm" 
              onClick={onProceed}
              isLoading={isUploading}
              className="flex-1 sm:flex-none flex items-center justify-center gap-1.5"
            >
              <Check size={14} />
              Proceed
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
