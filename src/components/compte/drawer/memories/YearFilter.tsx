'use client';

import React from 'react';

/** Filtre d'année de la Timeline — verre liquide clair, contraste actif garanti (#fff sur #17402C). */
export function YearFilter({
  years,
  active,
  onChange,
}: {
  years: number[];
  active: number | 'all';
  onChange: (year: number | 'all') => void;
}) {
  if (years.length === 0) return null;

  return (
    <div
      role="group"
      aria-label="Filtrer par année"
      className="lkdv-mem-years"
      data-hscroll="true"
    >
      <button
        type="button"
        aria-pressed={active === 'all'}
        onClick={() => onChange('all')}
        className={`lkdv-mem-year-btn${active === 'all' ? ' on' : ''}`}
      >
        Toutes
      </button>
      {years.map((year) => (
        <button
          key={year}
          type="button"
          aria-pressed={active === year}
          onClick={() => onChange(year)}
          className={`lkdv-mem-year-btn is-num${active === year ? ' on' : ''}`}
        >
          {year}
        </button>
      ))}
    </div>
  );
}

export default YearFilter;
