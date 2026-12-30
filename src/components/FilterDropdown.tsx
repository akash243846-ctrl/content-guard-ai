import { ChevronDown } from 'lucide-react';

export interface FilterOption {
  label: string;
  value: string;
}

interface FilterDropdownProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  options: FilterOption[];
  className?: string;
}

export function FilterDropdown({
  label,
  value,
  onChange,
  options,
  className = '',
}: FilterDropdownProps) {
  return (
    <div className={`relative inline-flex items-center ${className}`}>
      {label && (
        <span className="mr-2 text-xs font-medium text-[#64748B] whitespace-nowrap">
          {label}
        </span>
      )}
      <div className="relative w-full">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label={label ?? 'Filter options'}
          className="h-10 w-full appearance-none rounded-xl border border-[#E2E8F0] bg-white pr-9 pl-3.5 text-sm font-medium text-[#0F172A] shadow-2xs transition-all hover:border-[#CBD5E1] focus:border-[#2563EB] focus:ring-3 focus:ring-[#2563EB]/12 focus:outline-none"
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[#64748B]"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
