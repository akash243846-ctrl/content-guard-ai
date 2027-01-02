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
        <span className="mr-2 text-xs font-medium text-[#C8B9A6] whitespace-nowrap">
          {label}
        </span>
      )}
      <div className="relative w-full">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label={label ?? 'Filter options'}
          className="h-10 w-full appearance-none rounded-xl border border-[#EDE3D5]/15 bg-[#151311] pr-9 pl-3.5 text-sm font-medium text-[#EDE3D5] transition-all hover:border-[#D2AA77]/45 focus:border-[#D2AA77] focus:ring-2 focus:ring-[#D2AA77]/20 focus:outline-none"
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} className="bg-[#1E1B18] text-[#EDE3D5]">
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[#C8B9A6]"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
