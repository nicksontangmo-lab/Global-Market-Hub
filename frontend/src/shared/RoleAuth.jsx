import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import PrivacyConsent from '../components/common/PrivacyConsent';
import CameroonPhoneInput, { formatCameroonPhone } from '../components/common/CameroonPhoneInput';
import { PRIVACY_POLICY_VERSION } from '../services/policy';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { usePreferences } from '../context/PreferencesContext';

export default function RoleAuth({ role, register = false }) {
  const [form, setForm] = useState({ email: '', password: '', confirmPassword: '', full_name: '', business_name: '', phone: '', business_description: '', address: '' });
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { language } = usePreferences();
  const fr = language === 'fr';
  const isSeller = role === 'seller';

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
    if (register && form.password !== form.confirmPassword) {
      setMessage(fr ? 'Les mots de passe ne correspondent pas.' : 'Passwords do not match.');
      return;
    }
    if (register && isSeller && (!form.full_name.trim() || !form.business_name.trim() || !form.phone || !form.business_description.trim() || !form.address.trim())) {
      setMessage(fr ? 'Veuillez remplir tous les champs obligatoires.' : 'Please complete every required field.');
      return;
    }

    setBusy(true);
    try {
      const email = form.email.trim().toLowerCase();
      if (register) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password: form.password,
          options: {
            emailRedirectTo: `${window.location.origin}/seller/login?confirmed=1`,
            data: {
              full_name: form.full_name.trim(),
              role: 'seller',
              business_name: form.business_name.trim().toLocaleUpperCase(),
              phone: formatCameroonPhone(form.phone),
              business_description: form.business_description.trim(),
              address: form.address.trim(),
              privacy_policy_accepted: true,
              privacy_policy_version: PRIVACY_POLICY_VERSION
            }
          }
        });
        if (error) throw error;
        if (data.session) {
          navigate('/seller', { replace: true });
          return;
        }
        setMessage(fr
          ? 'Votre demande vendeur a bien été reçue. Confirmez votre adresse e-mail pour ouvrir votre espace vendeur. Un administrateur examine les informations de votre boutique et vous enverra un message de confirmation dès que possible.'
          : 'Your seller application has been received. Confirm your email to open your seller workspace. An administrator is reviewing your shop details and will send you a confirmation message as soon as possible.');
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password: form.password });
        if (error) throw error;
        const { data: profile, error: profileError } = await supabase
          .from('profiles').select('role').eq('id', data.user.id).maybeSingle();
        if (profileError) throw profileError;
        if (!profile) throw new Error(fr ? 'Profil introuvable. Contactez l’assistance.' : 'Your account profile is missing. Contact support.');
        const allowedLoginRoles = role === 'admin' ? ['admin', 'sub_admin'] : ['seller', 'buyer', 'admin', 'sub_admin'];
        if (!allowedLoginRoles.includes(profile.role)) {
          await supabase.auth.signOut({ scope: 'local' });
          throw new Error(fr ? 'Ce compte ne peut pas utiliser cette page de connexion.' : 'This account is not authorized to use this sign-in.');
        }
        navigate({ admin: '/admin', sub_admin: '/admin', seller: '/seller', buyer: '/buyer' }[profile.role], { replace: true });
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

  return <main className="auth-wrap role-auth-wrap account-auth-wrap">
    <form className="panel auth role-auth" data-role={role} onSubmit={submit}>
      <div className="auth-heading">
        <span className="auth-mark"><StoreMark /></span>
        <span className="eyebrow">{isSeller ? 'SELLER PORTAL' : 'ADMINISTRATOR PORTAL'}</span>
        <h2>{register ? (fr ? 'Créer votre compte vendeur' : 'Create your seller account') : (fr ? 'Bon retour' : 'Welcome back')}</h2>
        <p>{register ? (fr ? 'Créez le profil de votre entreprise pour rejoindre la marketplace.' : 'Set up your business profile to join the marketplace.') : (fr ? `Connectez-vous à votre espace ${role}.` : `Sign in to your ${role} workspace.`)}</p>
      </div>
      {!isSupabaseConfigured && <p className="notice" role="status">{fr ? 'Les services de compte ne sont pas configurés. Réessayez plus tard.' : 'Account services are not configured. Please try again later.'}</p>}
      {register && <label className="field-label">{fr ? 'Nom complet' : 'Full name'}<input required minLength="2" maxLength="100" autoComplete="name" placeholder="Your full name" value={form.full_name} onChange={event => setForm({ ...form, full_name: event.target.value })} disabled={!isSupabaseConfigured} /></label>}
      {register && <label className="field-label">{fr ? 'Nom de l’entreprise' : 'Business name'}<input required minLength="2" maxLength="140" autoComplete="organization" placeholder="Your shop or business name" value={form.business_name} onChange={event => setForm({ ...form, business_name: event.target.value.toLocaleUpperCase() })} disabled={!isSupabaseConfigured} /></label>}
      {register && <label className="field-label">{fr ? 'Numéro WhatsApp' : 'WhatsApp contact number'}<CameroonPhoneInput required value={form.phone} disabled={!isSupabaseConfigured} onChange={phone => setForm({ ...form, phone })} placeholder={fr ? 'Numéro de téléphone' : 'Phone number'} /></label>}
      {register && <label className="field-label">{fr ? 'Produits ou services proposés' : 'Products or services offered'}<textarea required minLength="2" maxLength="1000" rows="3" placeholder="Briefly describe your products or services" value={form.business_description} onChange={event => setForm({ ...form, business_description: event.target.value })} disabled={!isSupabaseConfigured} /></label>}
      {register && <label className="field-label">{fr ? 'Lieu de l’entreprise' : 'Business location'}<input required minLength="2" maxLength="300" autoComplete="address-level2" placeholder="Town or city, region" value={form.address} onChange={event => setForm({ ...form, address: event.target.value })} disabled={!isSupabaseConfigured} /></label>}
      <label className="field-label">{fr ? 'Adresse e-mail' : 'Email address'}<input required type="email" autoComplete="email" placeholder="name@example.com" value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} disabled={!isSupabaseConfigured} /></label>
      <label className="field-label">{fr ? 'Mot de passe' : 'Password'}<span className="password-control"><input required minLength="8" type={showPassword ? 'text' : 'password'} autoComplete={register ? 'new-password' : 'current-password'} placeholder={fr ? '8 caractères minimum' : 'At least 8 characters'} value={form.password} onChange={event => setForm({ ...form, password: event.target.value })} disabled={!isSupabaseConfigured} /><button type="button" className="password-toggle" aria-label={showPassword ? (fr ? 'Masquer le mot de passe' : 'Hide password') : (fr ? 'Afficher le mot de passe' : 'Show password')} aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)} disabled={!isSupabaseConfigured}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></span></label>
      {register && <label className="field-label">{fr ? 'Confirmer le mot de passe' : 'Repeat password'}<span className="password-control"><input required minLength="8" type={showConfirmPassword ? 'text' : 'password'} autoComplete="new-password" placeholder={fr ? 'Répétez le mot de passe' : 'Repeat your password'} value={form.confirmPassword} onChange={event => setForm({ ...form, confirmPassword: event.target.value })} disabled={!isSupabaseConfigured} /><button type="button" className="password-toggle" aria-label={showConfirmPassword ? (fr ? 'Masquer le mot de passe répété' : 'Hide repeated password') : (fr ? 'Afficher le mot de passe répété' : 'Show repeated password')} aria-pressed={showConfirmPassword} onClick={() => setShowConfirmPassword(value => !value)} disabled={!isSupabaseConfigured}>{showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></span></label>}
      {register && <PrivacyConsent checked={privacyAccepted} onChange={event => setPrivacyAccepted(event.target.checked)} />}
      <button className="button full" disabled={busy || !isSupabaseConfigured || (register && !privacyAccepted)}>{busy ? (fr ? 'Patientez…' : 'Please wait…') : register ? (fr ? 'Créer un compte vendeur' : 'Create seller account') : (fr ? 'Se connecter' : 'Sign in securely')}</button>
      {message && <p className="notice" role="status">{message}</p>}
      {!register && <Link className="forgot-password-link" to="/forgot-password">{fr ? 'Mot de passe oublié ?' : 'Forgot password?'}</Link>}
      {isSeller && <p className="auth-switch">{register ? (fr ? 'Déjà inscrit(e) ? ' : 'Already registered? ') : (fr ? 'Besoin d’un compte vendeur ? ' : 'Need a seller account? ')}<Link to={register ? '/seller/login' : '/seller/register'}>{register ? (fr ? 'Se connecter' : 'Sign in') : (fr ? 'S’inscrire' : 'Register')}</Link></p>}
      <Link className="auth-return" to="/catalogue">{fr ? 'Retour à la marketplace' : 'Return to marketplace'}</Link>
    </form>
  </main>;
}

function StoreMark() {
  return <span aria-hidden="true">GM</span>;
}
