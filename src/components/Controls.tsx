import React from 'react';

interface ToggleProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}

export function ToggleRow({
  checked,
  onChange,
  label,
  description,
  disabled,
}: ToggleProps) {
  return (
    <label
      className={`flex items-start justify-between gap-3 rounded-xl px-3 py-2.5 transition-colors ${
        disabled
          ? 'opacity-50 cursor-not-allowed'
          : 'cursor-pointer hover:bg-[#efece3]/80'
      }`}
    >
      <div className="min-w-0">
        <div className="text-[13px] font-medium text-[#1d2a25] leading-snug">
          {label}
        </div>
        {description && (
          <div className="text-[11.5px] text-[#5e6e67] leading-snug mt-0.5">
            {description}
          </div>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={(e) => {
          e.preventDefault();
          if (!disabled) onChange(!checked);
        }}
        className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2f6f6a] ${
          checked ? 'bg-[#2f6f6a]' : 'bg-[#c7c5bb]'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
            checked ? 'translate-x-4' : 'translate-x-0'
          }`}
        />
      </button>
    </label>
  );
}

interface SliderRowProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  displayValue: string;
  onChange: (value: number) => void;
  hint?: string;
}

export function SliderRow({
  label,
  value,
  min,
  max,
  step = 1,
  displayValue,
  onChange,
  hint,
}: SliderRowProps) {
  return (
    <div className="px-3 py-2">
      <div className="flex items-center justify-between gap-2 mb-1">
        <span className="text-[13px] font-medium text-[#1d2a25]">{label}</span>
        <span className="text-[12px] font-semibold text-[#2f6f6a] tabular-nums">
          {displayValue}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="nd-range w-full"
      />
      {hint && <div className="text-[11px] text-[#64736c] mt-0.5">{hint}</div>}
    </div>
  );
}

export function SectionCard({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-[#dcd8cb] bg-[#fcfbf7] p-4 shadow-[0_1px_2px_rgba(25,38,33,0.04)]">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <h2 className="text-[14px] font-semibold text-[#1a2822] leading-snug">
            {title}
          </h2>
          {subtitle && (
            <p className="text-[12px] text-[#5e6e67] mt-0.5 leading-snug">
              {subtitle}
            </p>
          )}
        </div>
        {action}
      </div>
      <div className="space-y-1">{children}</div>
    </section>
  );
}
