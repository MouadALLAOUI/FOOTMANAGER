import React from 'react'

export default function Card({ children, className = '' }) {
  return (
    <div className={`rounded-xl border border-line dark:border-[#303832] bg-white dark:bg-[#1B201D] text-ink dark:text-on-ink p-4 sm:p-5 shadow-xs transition-colors ${className}`}>
      {children}
    </div>
  )
}
