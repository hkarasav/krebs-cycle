"use client";

import { useState } from 'react';
import type { Supplement } from '../../lib/treatment';
import { getSupplementPhoto } from '../../lib/supplement-photos';
import { useLanguage } from './LanguageProvider';

export default function SupplementPhoto({ product, compact = false }: { product: Supplement; compact?: boolean }) {
  const { language } = useLanguage();
  const photo = getSupplementPhoto(product);
  const [failedSrc, setFailedSrc] = useState('');
  const available = photo && photo.src !== failedSrc;
  const label = language === 'el' ? 'Δεν υπάρχει διαθέσιμη φωτογραφία' : 'Photo unavailable';
  const picture = available
    ? <img src={photo.src} alt={compact ? '' : `${product.brand} · ${product.name}`} width={240} height={240}
        loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailedSrc(photo.src)} />
    : <span className="supplement-photo-missing">{label}</span>;
  if (compact) return <span className="supplement-photo-thumb" aria-hidden="true">{picture}</span>;
  return <figure className="supplement-photo">
    <div className="supplement-photo-frame">{picture}</div>
    <figcaption>
      {photo && <><a href={photo.sourcePage} target="_blank" rel="noreferrer">{language === 'el' ? 'Φωτογραφία από την επίσημη σελίδα προϊόντος' : 'Photo from the official product page'}</a>
        <p>{language === 'el' ? 'Ανάκτηση:' : 'Retrieved:'} {photo.retrievedOn}</p></>}
      <p>{language === 'el' ? 'Η φωτογραφία βοηθά μόνο στην αναγνώριση. Η συσκευασία και η σύνθεση μπορεί να αλλάξουν· ελέγξτε το δικό σας προϊόν.' : 'For identification only. Packaging and formulations can change; check your own product.'}</p>
    </figcaption>
  </figure>;
}
