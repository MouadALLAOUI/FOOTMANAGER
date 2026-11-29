import React from 'react'

export default function Button({ children, className = '', variant = 'primary', ...props }) {
  const base = 'inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-bold transition-[color,background-color,border-color,opacity,transform,box-shadow] disabled:opacity-50 disabled:cursor-not-allowed select-none'
  const variants = {
    primary: 'bg-lime dark:bg-[#D0FF38] text-lime-ink dark:text-[#101211] font-black hover:opacity-90 active:scale-[0.98]',
    secondary: 'bg-ink dark:bg-[#252B27] text-on-ink hover:bg-[#252B27] dark:hover:bg-[#303832] active:scale-[0.98]',
    outline: 'border border-line dark:border-[#303832] bg-transparent text-ink dark:text-on-ink hover:bg-paper-2 dark:hover:bg-[#252B27]',
    ghost: 'bg-transparent text-muted dark:text-[#B2B9B3] hover:bg-paper-2 dark:hover:bg-[#252B27] hover:text-ink dark:hover:text-on-ink',
    danger: 'bg-[#D93636] dark:bg-[#FF6868] text-white hover:opacity-90 active:scale-[0.98]',
  }

  return (
    <button className={`${base} ${variants[variant] || variants.primary} ${className}`} {...props}>
      {children}
    </button>
  )
}
