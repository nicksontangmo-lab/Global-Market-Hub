import React from 'react';

export function formatCameroonPhone(localNumber) {
  const digits = String(localNumber || '').replace(/\D/g, '').replace(/^237/, '');
  return digits ? `+237${digits}` : null;
}

export default function CameroonPhoneInput({ value, onChange, required = false, placeholder = '6 12 34 56 78' }) {
  return <span className="cameroon-phone">
    <span className="phone-prefix">+237</span>
    <input
      type="tel"
      inputMode="tel"
      aria-label="Phone number"
      autoComplete="tel-national"
      maxLength="9"
      pattern="[0-9]{9}"
      placeholder={placeholder}
      value={value}
      required={required}
      onChange={event => onChange(event.target.value.replace(/\D/g, '').replace(/^237/, ''))}
    />
  </span>;
}
