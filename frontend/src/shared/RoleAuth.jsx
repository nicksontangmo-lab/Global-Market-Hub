import React from 'react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import PrivacyConsent from '../components/common/PrivacyConsent';
import CameroonPhoneInput, { formatCameroonPhone } from '../components/common/CameroonPhoneInput';
import { PRIVACY_POLICY_VERSION } from '../services/policy';
import { supabase } from '../services/api';
import { usePreferences } from '../context/PreferencesContext';

export default function RoleAuth({role,register=false}){
  const [form,setForm]=useState({email:'',password:'',confirmPassword:'',full_name:'',business_name:'',phone:'',business_description:'',address:''});
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const [showPassword,setShowPassword]=useState(false);
  const [showConfirmPassword,setShowConfirmPassword]=useState(false);
  const [privacyAccepted,setPrivacyAccepted]=useState(false);
  const navigate=useNavigate();
  const {language}=usePreferences();
  const isSeller=role==='seller';

  async function submit(event){
    event.preventDefault();
    if(register&&form.password!==form.confirmPassword){setMessage(language==='fr'?'Les mots de passe ne correspondent pas.':'Passwords do not match.');return;}
    if(register&&isSeller&&(!form.full_name.trim()||!form.business_name.trim()||!form.phone||!form.business_description.trim()||!form.address.trim())){setMessage(language==='fr'?'Veuillez remplir tous les champs obligatoires.':'Please complete every required field.');return;}
    setBusy(true);
    setMessage('');
    try{
      if(register){
        const {data,error}=await supabase.auth.signUp({email:form.email.trim(),password:form.password,options:{data:{full_name:form.full_name.trim(),role:'seller',business_name:form.business_name.trim().toLocaleUpperCase(),phone:formatCameroonPhone(form.phone),business_description:form.business_description.trim(),address:form.address.trim(),privacy_policy_accepted:true,privacy_policy_version:PRIVACY_POLICY_VERSION}}});
        if(error)throw error;
        if(data.session){navigate('/seller',{replace:true});return;}setMessage('Application received. Confirm your email, then sign in to browse your seller dashboard while an admin reviews your business.');
      }else{
        const {data,error}=await supabase.auth.signInWithPassword({email:form.email,password:form.password});
        if(error)throw error;
        const {data:profile,error:profileError}=await supabase.from('profiles').select('role').eq('id',data.user.id).single();
        if(profileError)throw profileError;
        const allowedLoginRoles=role==='admin'?['admin','sub_admin']:['seller','admin','sub_admin'];
        if(!allowedLoginRoles.includes(profile.role)){
          await supabase.auth.signOut();
          throw new Error('This account is not authorized to use this sign-in.');
        }
        navigate(['admin','sub_admin'].includes(profile.role)?'/admin':'/seller');
      }
    }catch(error){const fetchFailed=error instanceof TypeError||/failed to fetch|networkerror|fetch failed/i.test(error.message||'');setMessage(fetchFailed?(language==='fr'?'Connexion au service impossible. Vérifiez votre connexion Internet et la configuration Supabase.':'Could not reach the sign-in service. Check your internet connection and Supabase configuration.'):error.message);}
    finally{setBusy(false);}
  }

  return <main className="auth-wrap role-auth-wrap account-auth-wrap">
    <form className="panel auth role-auth" data-role={role} onSubmit={submit}>
      <div className="auth-heading">
        <span className="auth-mark"><StoreMark /></span>
        <span className="eyebrow">{isSeller?'SELLER PORTAL':'ADMINISTRATOR PORTAL'}</span>
        <h2>{register?'Create your seller account':`Welcome back`}</h2>
        <p>{register?'Set up your business profile to join the marketplace.':`Sign in to your ${role} workspace.`}</p>
      </div>
      {register&&<label className="field-label">Full name<input required minLength="2" maxLength="100" autoComplete="name" placeholder="Your full name" value={form.full_name} onChange={event=>setForm({...form,full_name:event.target.value})}/></label>}
      {register&&<label className="field-label">Business name<input required minLength="2" maxLength="140" autoComplete="organization" placeholder="Your shop or business name" value={form.business_name} onChange={event=>setForm({...form,business_name:event.target.value.toLocaleUpperCase()})}/></label>}
      {register&&<label className="field-label">WhatsApp contact number<CameroonPhoneInput required value={form.phone} onChange={phone=>setForm({...form,phone})} placeholder="Phone number"/></label>}
      {register&&<label className="field-label">What does your business sell?<textarea required minLength="2" maxLength="1000" rows="3" placeholder="Briefly describe your products or services" value={form.business_description} onChange={event=>setForm({...form,business_description:event.target.value})}/></label>}
      {register&&<label className="field-label">Business location<input required minLength="2" maxLength="300" autoComplete="address-level2" placeholder="Town or city, region" value={form.address} onChange={event=>setForm({...form,address:event.target.value})}/></label>}
      <label className="field-label">Email address<input required type="email" autoComplete="email" placeholder="name@example.com" value={form.email} onChange={event=>setForm({...form,email:event.target.value})}/></label>
      <label className="field-label">Password<span className="password-control"><input required minLength="8" type={showPassword?'text':'password'} autoComplete={register?'new-password':'current-password'} placeholder="At least 8 characters" value={form.password} onChange={event=>setForm({...form,password:event.target.value})}/><button type="button" className="password-toggle" aria-label={showPassword?'Hide password':'Show password'} aria-pressed={showPassword} onClick={()=>setShowPassword(value=>!value)}>{showPassword?<EyeOff size={18}/>:<Eye size={18}/>}</button></span></label>
      {register&&<label className="field-label">Repeat password<span className="password-control"><input required minLength="8" type={showConfirmPassword?'text':'password'} autoComplete="new-password" placeholder="Repeat your password" value={form.confirmPassword} onChange={event=>setForm({...form,confirmPassword:event.target.value})}/><button type="button" className="password-toggle" aria-label={showConfirmPassword?'Hide repeated password':'Show repeated password'} aria-pressed={showConfirmPassword} onClick={()=>setShowConfirmPassword(value=>!value)}>{showConfirmPassword?<EyeOff size={18}/>:<Eye size={18}/>}</button></span></label>}
      {register&&<PrivacyConsent checked={privacyAccepted} onChange={event=>setPrivacyAccepted(event.target.checked)}/>}
      <button className="button full" disabled={busy||(register&&!privacyAccepted)}>{busy?'Please wait...':register?'Create seller account':'Sign in securely'}</button>
      {message&&<p className="notice" role="status">{message}</p>}
      {!register&&<Link className="forgot-password-link" to="/forgot-password">Forgot password?</Link>}
      {isSeller&&<p className="auth-switch">{register?'Already registered? ':'Need a seller account? '}<Link to={register?'/seller/login':'/seller/register'}>{register?'Sign in':'Register'}</Link></p>}
      <Link className="auth-return" to="/catalogue">Return to marketplace</Link>
    </form>
  </main>;
}

function StoreMark() {
  return <span aria-hidden="true">GM</span>;
}
