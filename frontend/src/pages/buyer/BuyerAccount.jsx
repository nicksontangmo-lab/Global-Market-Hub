import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import PrivacyConsent from '../../components/common/PrivacyConsent';
import FrontendPreviewAccess from '../../components/common/FrontendPreviewAccess';
import { PRIVACY_POLICY_VERSION } from '../../services/policy';
import { isDemoMode, supabase } from '../../services/api';

export default function Account(){
  const [mode,setMode]=useState('login');
  const [form,setForm]=useState({email:'',password:'',confirmPassword:'',full_name:''});
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const [showPassword,setShowPassword]=useState(false);
  const [showConfirmPassword,setShowConfirmPassword]=useState(false);
  const [privacyAccepted,setPrivacyAccepted]=useState(false);
  const [previewPickerOpen,setPreviewPickerOpen]=useState(false);
  const navigate=useNavigate();
  const localPreviewMode=import.meta.env.DEV&&isDemoMode;
  async function submit(e){
    e.preventDefault();setMessage('');
    if(mode==='register'&&form.password!==form.confirmPassword){setMessage('Passwords do not match.');return;}
    setBusy(true);
    try{
      if(mode==='login'){
        const{data,error}=await supabase.auth.signInWithPassword({email:form.email,password:form.password});
        if(error)throw error;
        const{data:profile,error:profileError}=await supabase.from('profiles').select('role').eq('id',data.user.id).maybeSingle();
        if(profileError){await supabase.auth.signOut();throw profileError;}
        const destination={admin:'/admin',sub_admin:'/admin',seller:'/seller',buyer:'/buyer'}[profile?.role];
        if(!destination){await supabase.auth.signOut();throw new Error('Your account profile is missing. Contact support.');}
        navigate(destination,{replace:true});
      }
      else{const{data,error}=await supabase.auth.signUp({email:form.email,password:form.password,options:{data:{full_name:form.full_name,role:'buyer',privacy_policy_accepted:true,privacy_policy_version:PRIVACY_POLICY_VERSION}}});if(error)throw error;setMessage(data.session?'Account created.':'Account created. Check your email to confirm, then sign in.');if(data.session)navigate('/buyer');}
    }catch(e){setMessage(e.message);}finally{setBusy(false);}
  }
  return <main className="auth-wrap account-auth-wrap">
    <div className="account-auth-content">
      <form className="panel auth role-auth buyer-auth" onSubmit={submit}>
        <div className="auth-heading">
          <span className="auth-mark">GM</span>
          <span className="eyebrow">BUYER ACCOUNT</span>
          <h2>{mode==='login'?'Welcome back':'Create an account'}</h2>
          <p>Sign in to track your enquiries and purchase requests.</p>
        </div>
        {isDemoMode&&<p className="notice" role="status">Sign-in and account creation require Supabase. Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in frontend/.env to enable them.</p>}
        {mode==='register'&&<label className="field-label">Full name<input required minLength="2" autoComplete="name" placeholder="Your full name" value={form.full_name} onChange={e=>setForm({...form,full_name:e.target.value})} disabled={isDemoMode}/></label>}
        <label className="field-label">Email address<input required type="email" autoComplete="email" placeholder="name@example.com" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} disabled={isDemoMode}/></label>
        <label className="field-label">Password<span className="password-control"><input required minLength="8" type={showPassword?'text':'password'} autoComplete={mode==='register'?'new-password':'current-password'} placeholder="At least 8 characters" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} disabled={isDemoMode}/><button type="button" className="password-toggle" aria-label={showPassword?'Hide password':'Show password'} aria-pressed={showPassword} onClick={()=>setShowPassword(value=>!value)} disabled={isDemoMode}>{showPassword?<EyeOff size={18}/>:<Eye size={18}/>}</button></span></label>
        {mode==='register'&&<label className="field-label">Repeat password<span className="password-control"><input required minLength="8" type={showConfirmPassword?'text':'password'} autoComplete="new-password" placeholder="Repeat your password" value={form.confirmPassword} onChange={e=>setForm({...form,confirmPassword:e.target.value})} disabled={isDemoMode}/><button type="button" className="password-toggle" aria-label={showConfirmPassword?'Hide repeated password':'Show repeated password'} aria-pressed={showConfirmPassword} onClick={()=>setShowConfirmPassword(value=>!value)} disabled={isDemoMode}>{showConfirmPassword?<EyeOff size={18}/>:<Eye size={18}/>}</button></span></label>}
        {mode==='register'&&<PrivacyConsent checked={privacyAccepted} onChange={event=>setPrivacyAccepted(event.target.checked)}/>}
        <button className="button full" disabled={busy||isDemoMode||(mode==='register'&&!privacyAccepted)}>{busy?'Please wait...':mode==='login'?'Sign in':'Create buyer account'}</button>
        {message&&<p className="notice" role="status">{message}</p>}
        {!isDemoMode&&mode==='login'&&<Link className="forgot-password-link" to="/forgot-password">Forgot password?</Link>}
        {!isDemoMode&&<button type="button" className="text-button auth-switch" onClick={()=>{setMode(mode==='login'?'register':'login');setMessage('');setShowPassword(false);setShowConfirmPassword(false);setPrivacyAccepted(false)}}>{mode==='login'?'New here? Create a buyer account':'Already registered? Sign in'}</button>}
      </form>
      {localPreviewMode&&<div className="account-preview-options">
        <button type="button" className="text-button" aria-expanded={previewPickerOpen} onClick={()=>setPreviewPickerOpen(open=>!open)}>{previewPickerOpen?'Hide interface previews':'Open local interface preview'}</button>
        {previewPickerOpen&&<FrontendPreviewAccess/>}
      </div>}
    </div>
  </main>;
}
