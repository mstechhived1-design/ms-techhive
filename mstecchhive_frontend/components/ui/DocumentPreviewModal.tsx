import React, { useEffect, useState } from 'react';
import { X, FileText, FileSpreadsheet, FileArchive, File, Upload, Check, Eye } from 'lucide-react';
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
  const [textContent, setTextContent] = useState<string>('');
  const [readingText, setReadingText] = useState(false);

  useEffect(() => {
    if (file) {
      const url = URL.createObjectURL(file);
      setObjectUrl(url);

      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      const isTextFile = file.type.startsWith('text/') || 
                         file.type === 'application/json' || 
                         file.type === 'application/xml' ||
                         ['txt', 'json', 'xml', 'csv', 'html', 'css', 'js', 'ts'].includes(ext);

      if (isTextFile) {
        setReadingText(true);
        const reader = new FileReader();
        reader.onload = (e) => {
          setTextContent(e.target?.result as string || '');
          setReadingText(false);
        };
        reader.onerror = () => {
          setTextContent('Failed to read local text file.');
          setReadingText(false);
        };
        reader.readAsText(file);
      } else {
        setTextContent('');
      }

      return () => {
        URL.revokeObjectURL(url);
      };
    } else {
      setObjectUrl('');
      setTextContent('');
    }
  }, [file]);

  if (!isOpen || !file) return null;

  const isImage = file.type.startsWith('image/');
  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  const isExcel = ['xlsx', 'xls', 'csv'].includes(ext) || file.type.includes('spreadsheet') || file.type.includes('excel');
  const isWord = ['docx', 'doc', 'rtf'].includes(ext) || file.type.includes('word') || file.type.includes('document');
  const isPowerpoint = ['pptx', 'ppt'].includes(ext) || file.type.includes('presentation') || file.type.includes('powerpoint');
  const isArchive = ['zip', 'rar', '7z', 'tar', 'gz'].includes(ext) || file.type.includes('zip') || file.type.includes('archive');
  const isText = file.type.startsWith('text/') || file.type === 'application/json' || ['txt', 'json', 'xml', 'html', 'css', 'js', 'ts'].includes(ext);

  const getFileIcon = () => {
    if (isExcel) return <FileSpreadsheet className="w-16 h-16 text-emerald-500" />;
    if (isWord) return <FileText className="w-16 h-16 text-blue-500" />;
    if (isPowerpoint) return <FileText className="w-16 h-16 text-orange-500" />;
    if (isArchive) return <FileArchive className="w-16 h-16 text-yellow-600" />;
    return <File className="w-16 h-16 text-zinc-500" />;
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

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
                {file.name} ({formatBytes(file.size)})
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
          ) : isText ? (
            <div className="w-full h-[50vh] bg-zinc-950 rounded-lg overflow-hidden border border-white/5 flex flex-col">
              <div className="px-4 py-1.5 bg-zinc-900 border-b border-white/5 text-[10px] text-zinc-400">
                Local Text Preview
              </div>
              <div className="flex-1 overflow-auto p-4 font-mono text-[11px] text-zinc-300 whitespace-pre-wrap select-text text-left">
                {readingText ? 'Reading file...' : textContent || 'Empty File'}
              </div>
            </div>
          ) : (
            // Premium Local File Card for Binary files (Office documents, ZIPs, etc.) that can't be rendered via local blob URLs
            <div className="flex flex-col items-center justify-center p-8 text-center space-y-4 max-w-md bg-zinc-900/60 rounded-2xl border border-white/5 shadow-xl">
              {getFileIcon()}
              <div>
                <p className="text-sm font-bold text-white break-all">{file.name}</p>
                <p className="text-xs text-zinc-400 mt-1">File Size: {formatBytes(file.size)}</p>
                <p className="text-xs text-zinc-400">MIME Type: <span className="font-mono">{file.type || 'unknown'}</span></p>
              </div>
              <div className="bg-emerald-500/10 text-emerald-400 text-xs px-3 py-1.5 rounded-full border border-emerald-500/20 font-medium">
                Ready for Upload
              </div>
              <p className="text-[11px] text-zinc-500">
                This document format cannot be rendered inside the local preview. Press &ldquo;Proceed&rdquo; to upload this file.
              </p>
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
