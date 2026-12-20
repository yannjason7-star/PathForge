"use client";

import { useId, useState } from "react";
import { AlertCircle, Check, Eye, EyeOff } from "lucide-react";
import { getPasswordStrength } from "@/lib/validation";

type PasswordFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete?: "current-password" | "new-password";
  placeholder?: string;
  error?: string;
  hint?: string;
  showStrength?: boolean;
  disabled?: boolean;
  name?: string;
};

const STRENGTH_STYLES = [
  "bg-[#d5dee8]",
  "bg-[#c5a059]",
  "bg-[#c5a059]",
  "bg-[#087f71]",
  "bg-[#087f71]",
];

/**
 * Password input with visibility toggle, optional strength meter and
 * the shared teal focus ring from the PathForge design system.
 */
export default function PasswordField({
  label,
  value,
  onChange,
  autoComplete = "current-password",
  placeholder = "Votre mot de passe",
  error,
  hint,
  showStrength = false,
  disabled = false,
  name,
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  const inputId = useId();
  const hintId = `${inputId}-hint`;
  const strength = getPasswordStrength(value);
  const checks = [
    { key: "length", label: "8 caractères minimum", ok: strength.checks.length },
    { key: "uppercase", label: "Une majuscule", ok: strength.checks.uppercase },
    { key: "lowercase", label: "Une minuscule", ok: strength.checks.lowercase },
    { key: "digit", label: "Un chiffre", ok: strength.checks.digit },
    { key: "special", label: "Un caractère spécial", ok: strength.checks.special },
  ];

  return (
    <div className="space-y-1.5">
      <label htmlFor={inputId} className="block text-xs font-semibold text-[#25364a]">
        {label}
      </label>

      <div className="relative">
        <input
          id={inputId}
          name={name}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          placeholder={placeholder}
          disabled={disabled}
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={hint || error ? hintId : undefined}
          className={`h-12 w-full rounded-xl border bg-white pr-12 pl-3.5 text-sm text-[#081e2c] outline-none transition-all duration-200 placeholder:text-[#a6b2c1] focus:ring-2 disabled:cursor-not-allowed disabled:bg-[#f8fafc] ${
            error
              ? "border-[#c5a059] focus:border-[#c5a059] focus:ring-[#c5a059]/15"
              : "border-[#dfe6ed] focus:border-[#087f71] focus:ring-[#087f71]/15"
          }`}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
          aria-pressed={visible}
          tabIndex={-1}
          className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-[#758396] transition-colors hover:text-[#081e2c] focus-visible:outline-none"
        >
          {visible ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
        </button>
      </div>

      {showStrength && value.length > 0 ? (
        <div className="animate-in fade-in slide-in-from-top-2 duration-200 space-y-2 pt-1">
          <div className="flex items-center gap-2">
            <div className="flex flex-1 gap-1" aria-hidden="true">
              {[0, 1, 2, 3].map((index) => (
                <span
                  key={index}
                  className={`h-1 flex-1 rounded-full transition-all duration-500 ease-out ${
                    index < strength.score ? STRENGTH_STYLES[strength.score] : "bg-[#e7edf3]"
                  }`}
                />
              ))}
            </div>
            <span className="w-20 text-right text-[10px] font-semibold uppercase tracking-wider text-[#758396]">
              {strength.label}
            </span>
          </div>
          <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
            {checks.map((check) => (
              <li
                key={check.key}
                className={`flex items-center gap-1.5 text-[11px] ${
                  check.ok ? "text-[#087f71]" : "text-[#758396]"
                }`}
              >
                <span
                  className={`flex h-3.5 w-3.5 items-center justify-center rounded-full border transition-colors ${
                    check.ok
                      ? "border-[#087f71] bg-[#087f71] text-white"
                      : "border-[#dfe6ed] bg-white text-transparent"
                  }`}
                  aria-hidden="true"
                >
                  <Check size={9} strokeWidth={3.5} />
                </span>
                {check.label}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {error ? (
        <p id={hintId} role="alert" className="flex items-start gap-1.5 pt-0.5 text-[11px] font-medium text-[#a0522d]">
          <AlertCircle size={13} className="mt-px shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="pt-0.5 text-[11px] text-[#758396]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
