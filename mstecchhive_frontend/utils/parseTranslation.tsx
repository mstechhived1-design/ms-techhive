import React from 'react';

/**
 * Parses translation strings with HTML-like tags and returns React elements
 * Supports: <gold>, <bold>, <italic>
 * Example: "Our <gold>Products</gold>" -> Our <span className="text-primary">Products</span>
 */
export function parseTranslation(text: string): React.ReactNode[] {
  if (!text) return [];
  
  const parts: React.ReactNode[] = [];
  let currentIndex = 0;
  
  // Handle <br /> tags first
  const textWithBreaks = text.split(/<br\s*\/?>/gi);
  
  // Process each segment
  const processedParts: React.ReactNode[] = [];
  
  textWithBreaks.forEach((segment, segmentIndex) => {
    if (segmentIndex > 0) {
      processedParts.push(<br key={`br-${segmentIndex}`} />);
    }
    
    // Regex to match tags: <gold>content</gold>, <bold>content</bold>, <italic>content</italic>
    const tagRegex = /<(gold|bold|italic)>(.*?)<\/\1>/g;
    let match;
    let lastIndex = 0;
    const segmentParts: React.ReactNode[] = [];
    
    while ((match = tagRegex.exec(segment)) !== null) {
      // Add text before the tag
      if (match.index > lastIndex) {
        const beforeText = segment.substring(lastIndex, match.index);
        if (beforeText) {
          segmentParts.push(beforeText);
        }
      }
      
      // Add the tagged content
      const tagType = match[1];
      const content = match[2];
      
      let className = '';
      if (tagType === 'gold') {
        className = 'text-primary';
      } else if (tagType === 'bold') {
        className = 'font-bold';
      } else if (tagType === 'italic') {
        className = 'italic';
      }
      
      segmentParts.push(
        <span key={`${tagType}-${segmentIndex}-${match.index}`} className={className}>
          {content}
        </span>
      );
      
      lastIndex = tagRegex.lastIndex;
    }
    
    // Add remaining text after the last tag in this segment
    if (lastIndex < segment.length) {
      const remainingText = segment.substring(lastIndex);
      if (remainingText) {
        segmentParts.push(remainingText);
      }
    }
    
    // If no tags were found in this segment, add the whole segment
    if (segmentParts.length === 0 && segment) {
      segmentParts.push(segment);
    }
    
    processedParts.push(...segmentParts);
  });
  
  // If no tags or breaks were found, return the original text
  if (processedParts.length === 0) {
    return [text];
  }
  
  return processedParts;
}

