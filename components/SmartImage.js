import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';

// Bilder fra disse domenene kjøres gjennom next/image-optimalisering.
// Alt annet (bilder hentet fra eksterne arrangør-sider) vises som vanlig <img>,
// siden vi ikke kan whiteliste hvert nye løps eget bildedomene på forhånd.
const OPTIMIZED_HOSTS = ['aqigjepaomgykibkiklz.supabase.co', 'therunningchannel.com'];

// Vises hvis et eksternt bilde er flyttet eller slettet hos arrangøren.
const FALLBACK_SRC = '/fallback.jpg';

function isOptimizable(src) {
  if (!src) return false;
  if (src.startsWith('/')) return true;
  try {
    return OPTIMIZED_HOSTS.includes(new URL(src).hostname);
  } catch {
    return false;
  }
}

export default function SmartImage({ src, alt, fill, priority, sizes, className, style }) {
  const [currentSrc, setCurrentSrc] = useState(src || FALLBACK_SRC);
  const imgRef = useRef(null);

  // Start på nytt hvis komponenten får et nytt bilde (f.eks. ved navigasjon mellom løp)
  useEffect(() => {
    setCurrentSrc(src || FALLBACK_SRC);
  }, [src]);

  const handleError = () => {
    if (currentSrc !== FALLBACK_SRC) setCurrentSrc(FALLBACK_SRC);
  };

  // Et bilde kan feile før React er lastet i nettleseren, og da kjøres ikke onError.
  // Sjekk derfor om <img> allerede er ferdig uten å ha fått noe innhold.
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0) handleError();
  });

  if (isOptimizable(currentSrc)) {
    return (
      <Image
        src={currentSrc}
        alt={alt}
        fill={fill}
        priority={priority}
        sizes={sizes}
        className={className}
        style={style}
        onError={handleError}
      />
    );
  }

  return (
    <img
      ref={imgRef}
      src={currentSrc}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      className={fill ? `absolute inset-0 w-full h-full ${className || ''}` : className}
      style={style}
      onError={handleError}
    />
  );
}
