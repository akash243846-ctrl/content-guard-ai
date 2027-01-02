import { Check, Eye, EyeOff, Lock } from 'lucide-react';
import { useState } from 'react';
import { evaluatePasswordStrength } from '../utils/formatters';

interface PasswordFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoComplete?: string;
  showStrength?: boolean;
  error?: string;
}

export function PasswordField({
  id,
  label,
  value,
  onChange,
  placeholder = 'Enter your password',
  autoComplete = 'current-password',
  showStrength = false,
  error,
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  const strength = evaluatePasswordStrength(value);

  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block text-xs font-semibold text-[#EDE3D5]"
      >
        {label}
      </label>
      <div className="relative">
        <Lock
          className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#C8B9A6]"
          aria-hidden="true"
        />
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          className={`h-11 w-full rounded-xl border bg-[#151311] pr-11 pl-10 text-sm text-[#EDE3D5] placeholder:text-[#9C8E7D] transition-all focus:ring-2 focus:outline-none ${
            error
              ? 'border-red-500/60 focus:border-red-400 focus:ring-red-500/20'
              : 'border-[#EDE3D5]/16 focus:border-[#D2AA77] focus:ring-[#D2AA77]/20'
          }`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1.5 text-[#C8B9A6] transition-colors hover:bg-[#272320] hover:text-[#EDE3D5]"
        >
          {visible ? (
            <EyeOff className="h-4 w-4" />
          ) : (
            <Eye className="h-4 w-4" />
          )}
        </button>
      </div>

      {error && (
        <p className="mt-1.5 text-xs font-medium text-red-400">{error}</p>
      )}

      {showStrength && value.length > 0 && (
        <div className="mt-2.5 space-y-2 rounded-xl border border-[#EDE3D5]/12 bg-[#171513] p-3">
          <div className="flex items-center justify-between text-[11px] font-semibold">
            <span className="text-[#C8B9A6]">Password strength</span>
            <span
              className={
                strength.score >= 3
                  ? 'text-emerald-400'
                  : strength.score === 2
                    ? 'text-[#D2AA77]'
                    : 'text-red-400'
              }
            >
              {strength.label}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {[1, 2, 3, 4].map((level) => (
              <div
                key={level}
                className={`h-1.5 rounded-full transition-colors ${
                  strength.score >= level ? strength.colorClass : 'bg-[#2B2621]'
                }`}
              />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-1 text-[11px] text-[#C8B9A6]">
            {[
              { ok: strength.checks.minLength, text: '8+ characters' },
              { ok: strength.checks.hasUpper, text: 'Uppercase letter' },
              { ok: strength.checks.hasNumber, text: 'Number' },
              { ok: strength.checks.hasSpecial, text: 'Special symbol' },
            ].map((item) => (
              <span
                key={item.text}
                className={`inline-flex items-center gap-1 ${
                  item.ok ? 'font-medium text-emerald-400' : ''
                }`}
              >
                <Check className="h-3 w-3" />
                {item.text}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
