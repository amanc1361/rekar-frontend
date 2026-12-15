'use client';

import { useState } from 'react';

const ENAMAD_CODE = 'CXmfNCzwmq4x69hGsQCUHfclBSkf2jdq';
const ENAMAD_QUERY = `id=9285755&Code=${ENAMAD_CODE}`;

export function EnamadSeal() {
  const [useFallback, setUseFallback] = useState(false);

  return (
    <a
      referrerPolicy="origin"
      target="_blank"
      rel="noopener noreferrer"
      href={`https://trustseal.enamad.ir/?${ENAMAD_QUERY}`}
      className="mx-auto inline-flex h-20 w-20 items-center justify-center rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[var(--color-brand-500)]/40 lg:mx-0 lg:ms-auto"
      aria-label="نماد اعتماد الکترونیکی ریکار"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        referrerPolicy="origin"
        src={useFallback ? '/images/enamad.png' : `https://trustseal.enamad.ir/logo.aspx?${ENAMAD_QUERY}`}
        alt="نماد اعتماد الکترونیکی ریکار"
        width={64}
        height={64}
        loading="lazy"
        style={{ cursor: 'pointer' }}
        className="max-h-full max-w-full object-contain"
        onError={() => setUseFallback(true)}
        {...{ code: ENAMAD_CODE }}
      />
    </a>
  );
}
