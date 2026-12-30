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
        className="mb-1.5 block text-xs font-semibold text-[#0F172A]"
      >
        {label}
      </label>
      <div className="relative">
        <Lock
          className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#64748B]"
          aria-hidden="true"
        />
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          className={`h-11 w-full rounded-xl border bg-white pr-11 pl-10 text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-all focus:ring-3 focus:outline-none ${
            error
              ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/15'
              : 'border-[#E2E8F0] focus:border-[#2563EB] focus:ring-[#2563EB]/15'
          }`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1.5 text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A]"
        >
          {visible ? (
            <EyeOff className="h-4 w-4" />
          ) : (
            <Eye className="h-4 w-4" />
          )}
        </button>
      </div>

      {error && (
        <p className="mt-1.5 text-xs font-medium text-[#DC2626]">{error}</p>
      )}

      {showStrength && value.length > 0 && (
        <div className="mt-2.5 space-y-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
          <div className="flex items-center justify-between text-[11px] font-semibold">
            <span className="text-[#64748B]">Password strength</span>
            <span
              className={
                strength.score >= 3
                  ? 'text-[#16A34A]'
                  : strength.score === 2
                    ? 'text-[#D97706]'
                    : 'text-[#DC2626]'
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
                  strength.score >= level ? strength.colorClass : 'bg-[#E2E8F0]'
                }`}
              />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-1 text-[11px] text-[#64748B]">
            {[
              { ok: strength.checks.minLength, text: '8+ characters' },
              { ok: strength.checks.hasUpper, text: 'Uppercase letter' },
              { ok: strength.checks.hasNumber, text: 'Number' },
              { ok: strength.checks.hasSpecial, text: 'Special symbol' },
            ].map((item) => (
              <span
                key={item.text}
                className={`inline-flex items-center gap-1 ${
                  item.ok ? 'font-medium text-[#16A34A]' : ''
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
