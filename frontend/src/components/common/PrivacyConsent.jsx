import React from 'react';
import { Link } from 'react-router-dom';

export default function PrivacyConsent({ checked, onChange }) {
  return <label className="policy-consent">
    <input type="checkbox" required checked={checked} onChange={onChange}/>
    <span>I have read and accept the <Link to="/privacy" target="_blank" rel="noreferrer">Privacy &amp; Confidentiality Policy</Link>.</span>
  </label>;
}
