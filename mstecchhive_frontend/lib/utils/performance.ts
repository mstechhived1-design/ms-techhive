/**
 * Performance Utilities
 * Centralized performance optimization helpers
 */

/**
 * Debounce function to limit execution rate
 * @param func Function to debounce
 * @param wait Wait time in milliseconds
 * @returns Debounced function
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null;
  
  return function executedFunction(...args: Parameters<T>) {
    const later = () => {
      timeout = null;
      func(...args);
    };
    
    if (timeout) {
      clearTimeout(timeout);
    }
    timeout = setTimeout(later, wait);
  };
}

/**
 * Throttle function to limit execution frequency
 * @param func Function to throttle
 * @param limit Time limit in milliseconds
 * @returns Throttled function
 */
export function throttle<T extends (...args: any[]) => any>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean;
  
  return function executedFunction(...args: Parameters<T>) {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}

/**
 * Lazy load images with IntersectionObserver
 * @param imageElement Image element to lazy load
 */
export function lazyLoadImage(imageElement: HTMLImageElement) {
  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const img = entry.target as HTMLImageElement;
          const src = img.dataset.src;
          
          if (src) {
            img.src = src;
            img.removeAttribute('data-src');
          }
          
          obs.unobserve(img);
        }
      });
    },
    {
      rootMargin: '50px',
    }
  );
  
  observer.observe(imageElement);
}

/**
 * Preload critical images
 * @param urls Array of image URLs to preload
 */
export function preloadImages(urls: string[]): Promise<void[]> {
  const promises = urls.map(url => {
    return new Promise<void>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve();
      img.onerror = reject;
      img.src = url;
    });
  });
  
  return Promise.all(promises);
}

/**
 * Request animation frame wrapper for smooth animations
 * @param callback Function to execute
 */
export function rafThrottle(callback: FrameRequestCallback): () => void {
  let requestId: number | null = null;
  
  return () => {
    if (requestId === null) {
      requestId = requestAnimationFrame((time) => {
        requestId = null;
        callback(time);
      });
    }
  };
}

/**
 * Compress image file
 * @param file Image file to compress
 * @param maxSizeMB Maximum size in MB
 * @param quality Quality (0-1)
 * @returns Compressed file
 */
export async function compressImage(
  file: File,
  maxSizeMB: number = 1,
  quality: number = 0.8
): Promise<File> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      const img = new Image();
      
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        
        // Calculate new dimensions if needed
        const maxDimension = 2048;
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = (height / width) * maxDimension;
            width = maxDimension;
          } else {
            width = (width / height) * maxDimension;
            height = maxDimension;
          }
        }
        
        canvas.width = width;
        canvas.height = height;
        
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not get canvas context'));
          return;
        }
        
        ctx.drawImage(img, 0, 0, width, height);
        
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Canvas to Blob failed'));
              return;
            }
            
            // Check size
            const sizeMB = blob.size / 1024 / 1024;
            if (sizeMB > maxSizeMB && quality > 0.1) {
              // Recursively compress with lower quality
              const newFile = new File([blob], file.name, { type: file.type });
              compressImage(newFile, maxSizeMB, quality - 0.1).then(resolve).catch(reject);
            } else {
              const compressedFile = new File([blob], file.name, {
                type: file.type,
                lastModified: Date.now(),
              });
              resolve(compressedFile);
            }
          },
          file.type,
          quality
        );
      };
      
      img.onerror = () => reject(new Error('Image load failed'));
      img.src = e.target?.result as string;
    };
    
    reader.onerror = () => reject(new Error('File read failed'));
    reader.readAsDataURL(file);
  });
}
