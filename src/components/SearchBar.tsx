import { Search, X } from 'lucide-react';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  ariaLabel?: string;
}

export function SearchBar({
  value,
  onChange,
  placeholder = 'Search...',
  className = '',
  ariaLabel = 'Search',
}: SearchBarProps) {
  return (
    <div className={`relative ${className}`}>
      <Search
        className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#C8B9A6]"
        aria-hidden="true"
      />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="h-10 w-full rounded-xl border border-[#EDE3D5]/15 bg-[#151311] pr-9 pl-10 text-sm text-[#EDE3D5] placeholder:text-[#9C8E7D] shadow-none transition-all focus:border-[#D2AA77] focus:ring-2 focus:ring-[#D2AA77]/20 focus:outline-none"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-[#C8B9A6] hover:bg-[#272320] hover:text-[#EDE3D5]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
