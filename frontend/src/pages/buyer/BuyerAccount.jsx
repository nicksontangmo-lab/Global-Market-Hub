import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import PrivacyConsent from '../../components/common/PrivacyConsent';
import { PRIVACY_POLICY_VERSION } from '../../services/policy';
import { isSupabaseConfigured, supabase } from '../../services/api';
import { usePreferences } from '../../context/PreferencesContext';

export default function Account(){
  const [searchParams]=useSearchParams();
  const [mode,setMode]=useState(()=>searchParams.get('mode')==='register'?'register':'login');
  const [form,setForm]=useState({email:'',password:'',confirmPassword:'',full_name:''});
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const [showPassword,setShowPassword]=useState(false);
  const [showConfirmPassword,setShowConfirmPassword]=useState(false);
  const [privacyAccepted,setPrivacyAccepted]=useState(false);
  const navigate=useNavigate();
  const {language}=usePreferences(); const fr=language==='fr';
  async function submit(e){
    e.preventDefault();setMessage('');
    if(mode==='register'&&form.password!==form.confirmPassword){setMessage(fr?'Les mots de passe ne correspondent pas.':'Passwords do not match.');return;}
    setBusy(true);
    try{
      if(mode==='login'){
        const{data,error}=await supabase.auth.signInWithPassword({email:form.email,password:form.password});
        if(error)throw error;
        const{data:profile,error:profileError}=await supabase.from('profiles').select('role').eq('id',data.user.id).maybeSingle();
        if(profileError){await supabase.auth.signOut();throw profileError;}
        const destination={admin:'/admin',sub_admin:'/admin',seller:'/seller',buyer:'/buyer'}[profile?.role];
        if(!destination){await supabase.auth.signOut();throw new Error(fr?'Le profil de votre compte est introuvable. Contactez l’assistance.':'Your account profile is missing. Contact support.');}
        navigate(destination,{replace:true});
      }
      else{const{data,error}=await supabase.auth.signUp({email:form.email,password:form.password,options:{data:{full_name:form.full_name,role:'buyer',privacy_policy_accepted:true,privacy_policy_version:PRIVACY_POLICY_VERSION}}});if(error)throw error;setMessage(data.session?(fr?'Compte créé.':'Account created.'):(fr?'Compte créé. Consultez votre e-mail pour confirmer votre inscription, puis connectez-vous.':'Account created. Check your email to confirm, then sign in.'));if(data.session)navigate('/buyer');}
    }catch(e){const fetchFailed=e instanceof TypeError||/failed to fetch|networkerror|fetch failed/i.test(e.message||'');setMessage(fetchFailed?(fr?'Connexion au service impossible. Vérifiez votre connexion Internet et la configuration Supabase.':'Could not reach the sign-in service. Check your internet connection and Supabase configuration.'):fr?({['Invalid login credentials']:'Identifiants de connexion incorrects',['Email not confirmed']:'Adresse e-mail non confirmée'}[e.message]||e.message):e.message);}finally{setBusy(false);}
  }
  return <main className="auth-wrap account-auth-wrap">
    <div className="account-auth-content">
      <form className="panel auth role-auth buyer-auth" onSubmit={submit}>
        <div className="auth-heading">
          <span className="auth-mark">GM</span>
          <span className="eyebrow">{fr?'COMPTE ACHETEUR':'BUYER ACCOUNT'}</span>
          <h2>{mode==='login'?(fr?'Bon retour':'Welcome back'):(fr?'Créer un compte':'Create an account')}</h2>
          <p>{fr?'Connectez-vous pour suivre vos demandes et commandes.':'Sign in to track your enquiries and purchase requests.'}</p>
        </div>
        {!isSupabaseConfigured&&<p className="notice" role="status">{fr?'L’inscription et la connexion sont désactivées tant que Supabase n’est pas configuré.':'Sign-in and account creation are unavailable until Supabase is configured.'}</p>}
        {mode==='register'&&<label className="field-label">Full name<input required minLength="2" autoComplete="name" placeholder="Your full name" value={form.full_name} onChange={e=>setForm({...form,full_name:e.target.value})} disabled={!isSupabaseConfigured}/></label>}
        <label className="field-label">Email address<input required type="email" autoComplete={mode==='register'?'off':'email'} placeholder="name@example.com" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} disabled={!isSupabaseConfigured}/></label>
        <label className="field-label">Password<span className="password-control"><input required minLength="8" type={showPassword?'text':'password'} autoComplete={mode==='register'?'new-password':'current-password'} placeholder="At least 8 characters" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} disabled={!isSupabaseConfigured}/><button type="button" className="password-toggle" aria-label={showPassword?'Hide password':'Show password'} aria-pressed={showPassword} onClick={()=>setShowPassword(value=>!value)} disabled={!isSupabaseConfigured}>{showPassword?<EyeOff size={18}/>:<Eye size={18}/>}</button></span></label>
        {mode==='register'&&<label className="field-label">Repeat password<span className="password-control"><input required minLength="8" type={showConfirmPassword?'text':'password'} autoComplete="new-password" placeholder="Repeat your password" value={form.confirmPassword} onChange={e=>setForm({...form,confirmPassword:e.target.value})} disabled={!isSupabaseConfigured}/><button type="button" className="password-toggle" aria-label={showConfirmPassword?'Hide repeated password':'Show repeated password'} aria-pressed={showConfirmPassword} onClick={()=>setShowConfirmPassword(value=>!value)} disabled={!isSupabaseConfigured}>{showConfirmPassword?<EyeOff size={18}/>:<Eye size={18}/>}</button></span></label>}
        {mode==='register'&&<PrivacyConsent checked={privacyAccepted} onChange={event=>setPrivacyAccepted(event.target.checked)}/>}
        <button className="button full" disabled={busy||!isSupabaseConfigured||(mode==='register'&&!privacyAccepted)}>{busy?'Please wait...':mode==='login'?'Sign in':'Create buyer account'}</button>
        {message&&<p className="notice" role="status">{message}</p>}
        {isSupabaseConfigured&&mode==='login'&&<button type="button" className="text-button forgot-password-link" onClick={()=>navigate('/forgot-password')}>Forgot password?</button>}
        {isSupabaseConfigured&&<button type="button" className="text-button auth-switch" onClick={()=>{const nextMode=mode==='login'?'register':'login';setMode(nextMode);if(nextMode==='register')setForm(previous=>({...previous,email:''}));setMessage('');setShowPassword(false);setShowConfirmPassword(false);setPrivacyAccepted(false)}}>{mode==='login'?'New here? Create a buyer account':'Already registered? Sign in'}</button>}
      </form>
    </div>
  </main>;
}
