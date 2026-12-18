import React, { useEffect, useState } from 'react';
import { usePreferences } from '../../context/PreferencesContext';

const COUNTRIES = [
  ['CM','Cameroon','237'],['US','United States','1'],['CA','Canada','1'],['GB','United Kingdom','44'],['FR','France','33'],['DE','Germany','49'],['BE','Belgium','32'],['CH','Switzerland','41'],['IT','Italy','39'],['ES','Spain','34'],['PT','Portugal','351'],['NL','Netherlands','31'],['NG','Nigeria','234'],['GH','Ghana','233'],['CI','Côte d’Ivoire','225'],['SN','Senegal','221'],['KE','Kenya','254'],['ZA','South Africa','27'],['EG','Egypt','20'],['MA','Morocco','212'],['CD','DR Congo','243'],['IN','India','91'],['CN','China','86'],['JP','Japan','81'],['AU','Australia','61'],['NZ','New Zealand','64'],['BR','Brazil','55'],['MX','Mexico','52'],['AE','United Arab Emirates','971'],['SA','Saudi Arabia','966']
];
const flag = iso => String.fromCodePoint(...iso.toUpperCase().split('').map(char => 127397 + char.charCodeAt(0)));
export function formatCameroonPhone(value) { const normalized=String(value||'').replace(/[^+\d]/g,''); return normalized||null; }
export default function CameroonPhoneInput({value,onChange,required=false,disabled=false,placeholder='Enter phone number'}) {
  const {language}=usePreferences();
  const countryNames=new Intl.DisplayNames([language==='fr'?'fr':'en'],{type:'region'});
  const [countryCode,setCountryCode]=useState('');
  const localNumber=String(value||'').replace(/\D/g,'').replace(new RegExp(`^${countryCode}`),'');
  useEffect(()=>{const digits=String(value||'').replace(/\D/g,'');if(!digits)return;const match=[...COUNTRIES].sort((a,b)=>b[2].length-a[2].length).find(country=>digits.startsWith(country[2]));if(match)setCountryCode(match[2]);},[value]);
  function selectCountry(code){setCountryCode(code);const digits=String(value||'').replace(/\D/g,'');const current=[...COUNTRIES].sort((a,b)=>b[2].length-a[2].length).find(country=>digits.startsWith(country[2]));const local=current?digits.slice(current[2].length):digits;onChange(code&&local?`+${code}${local}`:'');}
  function updateNumber(input){const digits=input.replace(/\D/g,'');onChange(countryCode&&digits?`+${countryCode}${digits}`:'');}
  return <span className="cameroon-phone"><select aria-label={language==='fr'?'Choisir l’indicatif du pays':'Choose country calling code'} required={required} disabled={disabled} value={countryCode} onChange={event=>selectCountry(event.target.value)}><option value="">{language==='fr'?'Indicatif du pays':'Country code'}</option>{COUNTRIES.map(([iso,name,code])=><option key={iso} value={code}>{flag(iso)} {countryNames.of(iso)||name} (+{code})</option>)}</select><input type="tel" inputMode="tel" aria-label={language==='fr'?'Numéro de téléphone':'Phone number'} autoComplete="tel-national" maxLength={countryCode?Math.max(1,15-countryCode.length):15} placeholder={placeholder} value={localNumber} required={required} disabled={disabled||!countryCode} onChange={event=>updateNumber(event.target.value)}/></span>;
}
