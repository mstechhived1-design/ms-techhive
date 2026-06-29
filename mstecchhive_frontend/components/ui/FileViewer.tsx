'use client';

import React, { useEffect, useState } from 'react';
import { 
  FileText, FileSpreadsheet, FileArchive, FileCode, File, 
  Download, ExternalLink, RefreshCw, Eye 
} from 'lucide-react';
import { Button } from './Button';
import { env } from '@/lib/config/env';

interface FileViewerProps {
  fileUrl: string | null | undefined;
  fileName: string;
  mimeType?: string;
  fileSize?: number;
  uploadDate?: string;
  publicId?: string; // Cloudinary public_id if known — skips URL parsing
}

export function FileViewer({
  fileUrl,
  fileName,
  mimeType,
  fileSize,
  uploadDate,
  publicId,
}: FileViewerProps) {
  const [textContent, setTextContent] = useState<string>('');
  const [loadingText, setLoadingText] = useState(false);
  const [errorText, setErrorText] = useState(false);
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      const userAgentMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      const screenMobile = window.matchMedia('(max-width: 768px)').matches;
      setIsMobile(userAgentMobile || screenMobile);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Reusable File Detection Helper
  const detectFileType = (url: string, name: string, mime?: string) => {
    const urlLower = url.toLowerCase();
    const nameLower = name.toLowerCase();
    const mimeLower = (mime || '').toLowerCase();

    // Check images
    if (
      mimeLower.startsWith('image/') || 
      /\.(png|jpe?g|gif|webp|svg|bmp|ico)$/i.test(nameLower) ||
      /\.(png|jpe?g|gif|webp|svg|bmp|ico)$/i.test(urlLower)
    ) {
      return 'image';
    }

    // Check PDF
    if (
      mimeLower === 'application/pdf' || 
      /\.pdf$/i.test(nameLower) ||
      /\.pdf$/i.test(urlLower)
    ) {
      return 'pdf';
    }

    // Check Office Files
    if (
      /excel|spreadsheet|sheet/i.test(mimeLower) ||
      /\.(xlsx|xls|csv)$/i.test(nameLower) ||
      /\.(xlsx|xls|csv)$/i.test(urlLower)
    ) {
      return 'excel';
    }

    if (
      /word|document/i.test(mimeLower) ||
      /\.(docx|doc|rtf)$/i.test(nameLower) ||
      /\.(docx|doc|rtf)$/i.test(urlLower)
    ) {
      return 'word';
    }

    if (
      /powerpoint|presentation/i.test(mimeLower) ||
      /\.(pptx|ppt)$/i.test(nameLower) ||
      /\.(pptx|ppt)$/i.test(urlLower)
    ) {
      return 'powerpoint';
    }

    // Check Text Files
    if (
      mimeLower.startsWith('text/') || 
      mimeLower === 'application/json' || 
      mimeLower === 'application/xml' ||
      /\.(txt|json|xml|html|css|js|ts|tsx|jsx|ini|log|csv)$/i.test(nameLower)
    ) {
      return 'text';
    }

    // Check ZIP/Archive
    if (
      /zip|archive|compressed/i.test(mimeLower) ||
      /\.(zip|rar|7z|tar|gz)$/i.test(nameLower)
    ) {
      return 'archive';
    }

    return 'unknown';
  };

  // Define resolvedUrl and rewrite Cloudinary PDF/text URLs to backend proxy
  let resolvedUrl = fileUrl || '';
  if (resolvedUrl && !resolvedUrl.startsWith('http') && !resolvedUrl.startsWith('data:')) {
    const backendBase = env.apiUrl.replace(/\/api\/?$/, '');
    const cleanPath = resolvedUrl.startsWith('/') ? resolvedUrl : `/${resolvedUrl}`;
    resolvedUrl = `${backendBase}${cleanPath}`;
  }
  const fileType = fileUrl ? detectFileType(fileUrl, fileName, mimeType) : 'unknown';

  if (fileType === 'pdf' || fileType === 'text') {
    // Use publicId directly if provided — most reliable, no URL parsing needed
    let resolvedPublicId = publicId;

    if (!resolvedPublicId && fileUrl && fileUrl.includes('res.cloudinary.com')) {
      // Fallback: extract publicId from URL — skip s--signature--/ and v12345/ parts
      // Signed URL format: .../image/upload/s--SIGNATURE--/vVERSION/public_id.ext
      const match = fileUrl.match(/\/(?:image|raw)\/upload\/(?:s--[A-Za-z0-9_]+--\/)?(?:v\d+\/)?(.+?)(?:\.[a-z0-9]{1,5})?$/i);
      if (match && match[1]) {
        resolvedPublicId = match[1];
      }
    }

    if (resolvedPublicId) {
      const backendBase = env.apiUrl.replace(/\/api\/?$/, ''); // strip /api suffix
      resolvedUrl = `${backendBase}/api/upload/view-file?publicId=${encodeURIComponent(resolvedPublicId)}&ext=${fileType === 'pdf' ? 'pdf' : 'txt'}`;
    }
  }

  if (!fileUrl) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center space-y-4 bg-zinc-900/20 rounded-2xl border border-white/5 min-h-[300px]">
        <File size={48} className="text-zinc-600" />
        <div>
          <p className="text-sm font-semibold text-white">No Document Selected</p>
          <p className="text-xs text-zinc-400 mt-1">Please upload or select a file to view.</p>
        </div>
      </div>
    );
  }

  // Fetch text file content
  const loadTextContent = async () => {
    setLoadingText(true);
    setErrorText(false);
    try {
      const response = await fetch(resolvedUrl);
      if (!response.ok) throw new Error('Failed to fetch text content');
      const text = await response.text();
      setTextContent(text);
    } catch (err) {
      console.error(err);
      setErrorText(true);
    } finally {
      setLoadingText(false);
    }
  };

  // Fetch PDF as blob to bypass X-Frame-Options on the backend proxy
  const loadPdfBlob = async (url: string) => {
    setLoadingPdf(true);
    setPdfError(false);
    setPdfBlobUrl(null);
    try {
      const response = await fetch(url, { credentials: 'omit' });
      if (!response.ok) throw new Error(`PDF fetch failed: ${response.status}`);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      setPdfBlobUrl(blobUrl);
    } catch (err) {
      console.error('[FileViewer] PDF load error:', err);
      setPdfError(true);
    } finally {
      setLoadingPdf(false);
    }
  };

  const triggerDownload = async (e: React.MouseEvent) => {
    e.preventDefault();
    try {
      const response = await fetch(resolvedUrl);
      if (!response.ok) throw new Error('Download failed');
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error('Failed to download file:', err);
      window.open(resolvedUrl, '_blank');
    }
  };

  useEffect(() => {
    if (fileType === 'text') {
      loadTextContent();
    }
    if (fileType === 'pdf' && resolvedUrl && !isMobile) {
      // Revoke previous blob URL to free memory
      if (pdfBlobUrl) URL.revokeObjectURL(pdfBlobUrl);
      loadPdfBlob(resolvedUrl);
    }
    // Cleanup blob URL on unmount
    return () => {
      if (pdfBlobUrl) URL.revokeObjectURL(pdfBlobUrl);
    };
  }, [resolvedUrl, fileType, isMobile]);

  // Render based on type
  if (fileType === 'image') {
    return (
      <div className="flex items-center justify-center w-full min-h-[350px]">
        <img 
          src={resolvedUrl} 
          alt={fileName} 
          className="max-h-[60vh] max-w-full object-contain rounded-lg border border-white/10 shadow-2xl"
        />
      </div>
    );
  }

  if (fileType === 'pdf') {
    return (
      <div className="w-full h-[60vh] min-h-[400px] bg-zinc-900 rounded-lg overflow-hidden border border-white/10 relative flex items-center justify-center">
        {loadingPdf && !isMobile && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-zinc-900 z-10">
            <RefreshCw className="w-8 h-8 text-yellow-500 animate-spin" />
            <p className="text-zinc-400 text-sm">Loading PDF...</p>
          </div>
        )}
        {isMobile && (
          <div className="flex flex-col items-center gap-4 text-center p-6 max-w-sm">
            <div className="w-16 h-16 bg-yellow-500/10 border border-yellow-500/20 rounded-2xl flex items-center justify-center">
              <FileText className="w-8 h-8 text-yellow-500" />
            </div>
            <div>
              <p className="text-white font-bold text-base">PDF Document</p>
              <p className="text-zinc-400 text-xs mt-1">Inline PDF previews are not supported on mobile devices. Please open the file to view it.</p>
            </div>
            <div className="flex flex-col gap-2 w-full mt-2">
              <a
                href={resolvedUrl}
                target="_blank"
                rel="noreferrer"
                className="w-full px-4 py-2.5 bg-yellow-500 text-black text-xs font-bold rounded-xl hover:bg-yellow-400 transition-colors flex items-center justify-center gap-1.5"
              >
                <ExternalLink size={14} />
                Open PDF
              </a>
              <button
                onClick={triggerDownload}
                className="w-full px-4 py-2.5 bg-zinc-800 text-white text-xs font-bold rounded-xl hover:bg-zinc-700 transition-colors flex items-center justify-center gap-1.5 border border-white/5"
              >
                <Download size={14} />
                Download PDF
              </button>
            </div>
          </div>
        )}
        {pdfError && !loadingPdf && !isMobile && (
          <div className="flex flex-col items-center gap-3 text-center p-8">
            <File className="w-12 h-12 text-zinc-500" />
            <p className="text-zinc-300 text-sm font-semibold">Could not load PDF preview</p>
            <a
              href={resolvedUrl}
              target="_blank"
              rel="noreferrer"
              className="px-4 py-2 bg-yellow-500 text-black text-xs font-bold rounded-lg hover:bg-yellow-400 transition-colors"
            >
              Open PDF in new tab
            </a>
          </div>
        )}
        {pdfBlobUrl && !loadingPdf && !isMobile && (
          <iframe
            src={pdfBlobUrl}
            className="w-full h-full border-0"
            title={fileName}
          />
        )}
      </div>
    );
  }

  if (fileType === 'text') {
    return (
      <div className="w-full h-[60vh] min-h-[400px] bg-zinc-950 rounded-lg overflow-hidden border border-white/10 flex flex-col">
        <div className="px-4 py-2 bg-zinc-900 border-b border-white/5 flex items-center justify-between text-xs text-zinc-400">
          <span>Text Preview</span>
          <button 
            onClick={loadTextContent} 
            disabled={loadingText}
            className="hover:text-white transition-colors flex items-center gap-1"
          >
            <RefreshCw size={12} className={loadingText ? 'animate-spin' : ''} />
            Reload
          </button>
        </div>
        <div className="flex-1 overflow-auto p-4 font-mono text-xs text-zinc-300 whitespace-pre-wrap select-text">
          {loadingText ? (
            <div className="flex items-center justify-center h-full">
              <RefreshCw className="w-6 h-6 text-yellow-500 animate-spin" />
            </div>
          ) : errorText ? (
            <div className="text-red-400 text-center py-12">
              Failed to load text preview. Please use download/open link.
            </div>
          ) : (
            textContent || 'Empty File'
          )}
        </div>
      </div>
    );
  }

  // Office Files (Word, Excel, PowerPoint) / Archives / Unknown
  const getFileIcon = () => {
    switch (fileType) {
      case 'excel':
        return <FileSpreadsheet className="w-16 h-16 text-emerald-500" />;
      case 'word':
        return <FileText className="w-16 h-16 text-blue-500" />;
      case 'powerpoint':
        return <FileText className="w-16 h-16 text-orange-500" />;
      case 'archive':
        return <FileArchive className="w-16 h-16 text-yellow-600" />;
      default:
        return <File className="w-16 h-16 text-zinc-500" />;
    }
  };

  const formatBytes = (bytes?: number) => {
    if (!bytes) return 'Unknown size';
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Google Docs Viewer URL for Word, Excel, PPT
  const isOffice = ['excel', 'word', 'powerpoint'].includes(fileType);
  const googleViewerUrl = `https://docs.google.com/viewer?url=${encodeURIComponent(resolvedUrl)}&embedded=true`;

  return (
    <div className="w-full flex flex-col gap-4">
      {isOffice && (
        <div className="w-full h-[50vh] min-h-[350px] bg-zinc-900 rounded-lg overflow-hidden border border-white/10">
          <iframe 
            src={googleViewerUrl} 
            className="w-full h-full border-0" 
            title={fileName}
          />
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-center justify-between p-6 bg-zinc-900/40 rounded-2xl border border-white/5 gap-4">
        <div className="flex items-center gap-4 text-left">
          {getFileIcon()}
          <div>
            <h4 className="font-bold text-white text-sm sm:text-base break-all">{fileName}</h4>
            <div className="text-xs text-zinc-400 space-y-0.5 mt-1">
              {mimeType && <p>MIME Type: <span className="text-zinc-300 font-mono">{mimeType}</span></p>}
              <p>File Size: <span className="text-zinc-300">{formatBytes(fileSize)}</span></p>
              {uploadDate && <p>Uploaded: <span className="text-zinc-300">{new Date(uploadDate).toLocaleString()}</span></p>}
            </div>
          </div>
        </div>

        <div className="flex gap-2 w-full sm:w-auto shrink-0">
                  <Button 
            type="button"
            variant="secondary" 
            size="sm" 
            onClick={triggerDownload}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5"
          >
            <Download size={14} />
            Download
          </Button>
          <a 
            href={resolvedUrl} 
            target="_blank" 
            rel="noreferrer"
            className="flex-1 sm:flex-none"
          >
            <Button 
              type="button"
              variant="primary" 
              size="sm" 
              className="w-full flex items-center justify-center gap-1.5"
            >
              <ExternalLink size={14} />
              Open File
            </Button>
          </a>
        </div>
      </div>
    </div>
  );
}
