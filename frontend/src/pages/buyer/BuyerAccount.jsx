import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import PrivacyConsent from '../../components/common/PrivacyConsent';
import { PRIVACY_POLICY_VERSION } from '../../services/policy';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { usePreferences } from '../../context/PreferencesContext';

export default function Account() {
  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState(() => searchParams.get('mode') === 'register' ? 'register' : 'login');
  const [form, setForm] = useState({ email: '', password: '', confirmPassword: '', full_name: '' });
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const navigate = useNavigate();
  const { language } = usePreferences();
  const fr = language === 'fr';

  useEffect(() => {
    if (searchParams.get('confirmed') !== '1') return undefined;
    let current = true;
    setMessage(fr ? 'Votre adresse e-mail est confirmée. Vous pouvez vous connecter.' : 'Your email is confirmed. You can sign in now.');
    supabase.auth.getSession().then(async ({ data }) => {
      if (!current || !data.session) return;
      const { data: profile } = await supabase.from('profiles').select('role').eq('id', data.session.user.id).maybeSingle();
      const destination = { admin: '/admin', sub_admin: '/admin', seller: '/seller', buyer: '/buyer' }[profile?.role];
      if (current && destination) navigate(destination, { replace: true });
    }).catch(() => {});
    return () => { current = false; };
  }, [fr, navigate, searchParams]);

  async function submit(event) {
    event.preventDefault();
    setMessage('');
    if (!isSupabaseConfigured) {
      setMessage(fr ? 'Les services de compte ne sont pas configurés.' : 'Account services are not configured yet.');
      return;
    }
    if (mode === 'register' && form.password !== form.confirmPassword) {
      setMessage(fr ? 'Les mots de passe ne correspondent pas.' : 'Passwords do not match.');
      return;
    }

    setBusy(true);
    try {
      const email = form.email.trim().toLowerCase();
      if (mode === 'login') {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password: form.password });
        if (error) throw error;
        const { data: profile, error: profileError } = await supabase.from('profiles').select('role').eq('id', data.user.id).maybeSingle();
        if (profileError) {
          await supabase.auth.signOut({ scope: 'local' });
          throw profileError;
        }
        const destination = { admin: '/admin', sub_admin: '/admin', seller: '/seller', buyer: '/buyer' }[profile?.role];
        if (!destination) {
          await supabase.auth.signOut({ scope: 'local' });
          throw new Error(fr ? 'Profil de compte introuvable. Contactez l’assistance.' : 'Your account profile is missing. Contact support.');
        }
        navigate(destination, { replace: true });
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password: form.password,
          options: {
            emailRedirectTo: `${window.location.origin}/account?mode=login&confirmed=1`,
            data: {
              full_name: form.full_name.trim(),
              role: 'buyer',
              privacy_policy_accepted: true,
              privacy_policy_version: PRIVACY_POLICY_VERSION
            }
          }
        });
        if (error) throw error;
        setMessage(data.session
          ? (fr ? 'Compte créé.' : 'Account created.')
          : (fr ? 'Compte créé. Consultez votre e-mail pour confirmer votre inscription, puis connectez-vous.' : 'Account created. Check your email to confirm, then sign in.'));
        if (data.session) navigate('/buyer', { replace: true });
      }
    } catch (error) {
      const fetchFailed = error instanceof TypeError || /failed to fetch|networkerror|fetch failed/i.test(error?.message || '');
      const authMessage = error?.message || (fr ? 'La demande a échoué.' : 'The request failed.');
      setMessage(fetchFailed
        ? (fr ? 'Connexion au service impossible. Vérifiez votre connexion Internet et réessayez.' : 'Could not reach the sign-in service. Check your internet connection and try again.')
        : fr ? ({ 'Invalid login credentials': 'Identifiants incorrects.', 'Email not confirmed': 'Confirmez votre adresse e-mail avant de vous connecter.' }[authMessage] || authMessage) : authMessage);
    } finally {
      setBusy(false);
    }
  }

  function switchMode() {
    if (mode === 'login') {
      navigate('/seller/register');
      return;
    }
    const nextMode = mode === 'login' ? 'register' : 'login';
    setMode(nextMode);
    setMessage('');
    setShowPassword(false);
    setShowConfirmPassword(false);
    setPrivacyAccepted(false);
  }

  return <main className="auth-wrap account-auth-wrap">
    <div className="account-auth-content">
      <form className="panel auth role-auth buyer-auth" onSubmit={submit}>
        <div className="auth-heading">
          <span className="auth-mark">GM</span>
          <span className="eyebrow">{fr ? 'COMPTE ACHETEUR' : 'BUYER ACCOUNT'}</span>
          <h2>{mode === 'login' ? (fr ? 'Bon retour' : 'Welcome back') : (fr ? 'Créer un compte' : 'Create an account')}</h2>
          <p>{fr ? 'Connectez-vous pour suivre vos demandes et commandes.' : 'Sign in to track your enquiries and purchase requests.'}</p>
        </div>
        {!isSupabaseConfigured && <p className="notice" role="status">{fr ? 'L’inscription et la connexion sont désactivées tant que Supabase n’est pas configuré.' : 'Sign-in and account creation are unavailable until Supabase is configured.'}</p>}
        {mode === 'register' && <label className="field-label">{fr ? 'Nom complet' : 'Full name'}<input required minLength="2" maxLength="100" autoComplete="name" placeholder={fr ? 'Votre nom complet' : 'Your full name'} value={form.full_name} onChange={event => setForm({ ...form, full_name: event.target.value })} disabled={!isSupabaseConfigured} /></label>}
        <label className="field-label">{fr ? 'Adresse e-mail' : 'Email address'}<input required type="email" autoComplete="email" maxLength="254" placeholder="name@example.com" value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} disabled={!isSupabaseConfigured} /></label>
        <label className="field-label">{fr ? 'Mot de passe' : 'Password'}<span className="password-control"><input required minLength="8" type={showPassword ? 'text' : 'password'} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} placeholder={fr ? '8 caractères minimum' : 'At least 8 characters'} value={form.password} onChange={event => setForm({ ...form, password: event.target.value })} disabled={!isSupabaseConfigured} /><button type="button" className="password-toggle" aria-label={showPassword ? (fr ? 'Masquer le mot de passe' : 'Hide password') : (fr ? 'Afficher le mot de passe' : 'Show password')} aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)} disabled={!isSupabaseConfigured}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></span></label>
        {mode === 'register' && <label className="field-label">{fr ? 'Confirmer le mot de passe' : 'Repeat password'}<span className="password-control"><input required minLength="8" type={showConfirmPassword ? 'text' : 'password'} autoComplete="new-password" placeholder={fr ? 'Répétez le mot de passe' : 'Repeat your password'} value={form.confirmPassword} onChange={event => setForm({ ...form, confirmPassword: event.target.value })} disabled={!isSupabaseConfigured} /><button type="button" className="password-toggle" aria-label={showConfirmPassword ? (fr ? 'Masquer le mot de passe répété' : 'Hide repeated password') : (fr ? 'Afficher le mot de passe répété' : 'Show repeated password')} aria-pressed={showConfirmPassword} onClick={() => setShowConfirmPassword(value => !value)} disabled={!isSupabaseConfigured}>{showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></span></label>}
        {mode === 'register' && <PrivacyConsent checked={privacyAccepted} onChange={event => setPrivacyAccepted(event.target.checked)} />}
        <button className="button full" disabled={busy || !isSupabaseConfigured || (mode === 'register' && !privacyAccepted)}>{busy ? (fr ? 'Patientez…' : 'Please wait…') : mode === 'login' ? (fr ? 'Se connecter' : 'Sign in') : (fr ? 'Créer un compte acheteur' : 'Create buyer account')}</button>
        {message && <p className="notice" role="status">{message}</p>}
        {isSupabaseConfigured && mode === 'login' && <button type="button" className="text-button forgot-password-link" onClick={() => navigate('/forgot-password')}>{fr ? 'Mot de passe oublié ?' : 'Forgot password?'}</button>}
        {isSupabaseConfigured && <button type="button" className="text-button auth-switch" onClick={switchMode}>{mode === 'login' ? (fr ? 'Vous souhaitez vendre ? Créer un compte vendeur' : 'Want to sell? Create a seller account') : (fr ? 'Déjà inscrit(e) ? Se connecter' : 'Already registered? Sign in')}</button>}
      </form>
    </div>
  </main>;
}
