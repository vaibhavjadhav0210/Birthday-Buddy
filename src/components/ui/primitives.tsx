'use client';

import React from 'react';
import { cn, getAvatarGradient, getInitials } from '@/lib/utils';

export function Card({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-[#e9e2fb] dark:border-[#2e2447] bg-white/90 dark:bg-[#1a1428]/90 backdrop-blur-sm shadow-[0_4px_24px_-6px_rgba(139,92,246,0.08)] transition-all duration-200',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  className,
  children,
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('px-5 pt-5 pb-3 flex items-center justify-between gap-3', className)}>
      {children}
    </div>
  );
}

export function CardContent({
  className,
  children,
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('px-5 pb-5', className)}>{children}</div>;
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'whatsapp';
  size?: 'sm' | 'md' | 'lg' | 'icon';
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...props
}: ButtonProps) {
  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary:
      'bg-gradient-to-r from-violet-600 to-pink-500 hover:from-violet-700 hover:to-pink-600 text-white shadow-sm shadow-violet-500/20',
    secondary:
      'bg-violet-100/90 hover:bg-violet-200/80 text-violet-900 dark:bg-violet-950/70 dark:hover:bg-violet-900/80 dark:text-violet-100',
    outline:
      'border border-[#e2d8fa] dark:border-[#372b54] bg-white/80 dark:bg-[#1a1428] hover:bg-violet-50/80 dark:hover:bg-violet-950/40 text-[#1e1633] dark:text-violet-100',
    ghost:
      'hover:bg-violet-100/70 dark:hover:bg-violet-950/50 text-[#4c3f6e] dark:text-violet-200',
    danger:
      'bg-rose-600 hover:bg-rose-700 text-white shadow-sm',
    whatsapp:
      'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm',
  };

  const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'h-8 px-3 text-xs rounded-xl gap-1.5',
    md: 'h-10 px-4 text-sm rounded-xl gap-2',
    lg: 'h-11 px-5 text-sm rounded-xl gap-2',
    icon: 'h-9 w-9 rounded-xl justify-center',
  };

  return (
    <button
      className={cn(
        'inline-flex items-center justify-center font-medium transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function Badge({
  children,
  variant = 'lavender',
  className,
}: {
  children: React.ReactNode;
  variant?: 'lavender' | 'pink' | 'emerald' | 'amber' | 'slate' | 'rose';
  className?: string;
}) {
  const styles = {
    lavender:
      'bg-violet-100 text-violet-800 dark:bg-violet-950/70 dark:text-violet-200 border-violet-200/70 dark:border-violet-800/60',
    pink: 'bg-pink-100 text-pink-800 dark:bg-pink-950/60 dark:text-pink-200 border-pink-200/70 dark:border-pink-800/60',
    emerald:
      'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200 border-emerald-200/70 dark:border-emerald-800/60',
    amber:
      'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200 border-amber-200/70 dark:border-amber-800/60',
    slate:
      'bg-slate-100 text-slate-700 dark:bg-slate-800/70 dark:text-slate-200 border-slate-200/70 dark:border-slate-700/60',
    rose: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200 border-rose-200/70 dark:border-rose-800/60',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export function Avatar({
  name,
  photoUrl,
  size = 'md',
  className,
}: {
  name: string;
  photoUrl?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}) {
  const sizeClasses = {
    xs: 'h-6 w-6 text-[10px]',
    sm: 'h-9 w-9 text-xs',
    md: 'h-11 w-11 text-sm',
    lg: 'h-16 w-16 text-lg',
    xl: 'h-24 w-24 text-2xl',
  };

  if (photoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={photoUrl}
        alt={name}
        className={cn(
          'rounded-full object-cover ring-2 ring-white dark:ring-[#2e2447] shadow-sm shrink-0',
          sizeClasses[size],
          className
        )}
      />
    );
  }

  return (
    <div
      aria-label={name}
      className={cn(
        'rounded-full bg-gradient-to-br flex items-center justify-center font-semibold text-white ring-2 ring-white dark:ring-[#2e2447] shadow-sm shrink-0 select-none',
        getAvatarGradient(name),
        sizeClasses[size],
        className
      )}
    >
      {getInitials(name)}
    </div>
  );
}

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'w-full h-10 rounded-xl border border-[#e2d8fa] dark:border-[#372b54] bg-white dark:bg-[#140f21] px-3.5 text-sm text-[#1e1633] dark:text-violet-50 placeholder:text-[#9c8fb8] focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500 transition',
        className
      )}
      {...props}
    />
  );
}

export function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        'w-full rounded-xl border border-[#e2d8fa] dark:border-[#372b54] bg-white dark:bg-[#140f21] p-3.5 text-sm text-[#1e1633] dark:text-violet-50 placeholder:text-[#9c8fb8] focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500 transition',
        className
      )}
      {...props}
    />
  );
}

export function Select({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        'w-full h-10 rounded-xl border border-[#e2d8fa] dark:border-[#372b54] bg-white dark:bg-[#140f21] px-3 text-sm text-[#1e1633] dark:text-violet-50 focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500 transition',
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 rounded-2xl border border-dashed border-[#dfd4fb] dark:border-[#372b54] bg-white/60 dark:bg-[#1a1428]/50">
      <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-violet-100 to-pink-100 dark:from-violet-950 dark:to-pink-950 flex items-center justify-center text-violet-600 dark:text-violet-300 mb-4">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-[#1e1633] dark:text-violet-50">
        {title}
      </h3>
      <p className="mt-1.5 text-sm text-[#6b5f85] dark:text-violet-300/80 max-w-md">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-xl',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={cn(
          'w-full max-h-[90vh] overflow-y-auto rounded-2xl border border-[#e9e2fb] dark:border-[#2e2447] bg-white dark:bg-[#1a1428] shadow-2xl animate-pop-in',
          maxWidth
        )}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[#f0ebfc] dark:border-[#2e2447] bg-white/95 dark:bg-[#1a1428]/95 backdrop-blur-sm px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-[#1e1633] dark:text-violet-50">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-[#6b5f85] dark:text-violet-300/80 mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#6b5f85] hover:bg-violet-100 dark:hover:bg-violet-900/50 cursor-pointer"
          >
            ✕
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}
