import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { usePreferences } from '../../context/PreferencesContext';

const recoveryMarker = 'gmh-password-recovery-authorized';

function clearRecoveryMarker() {
  try { sessionStorage.removeItem(recoveryMarker); } catch { /* Session storage can be disabled. */ }
}

export default function PasswordRecovery({ reset = false }) {
  const { language } = usePreferences();
  const fr = language === 'fr';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [authorized, setAuthorized] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!reset || !isSupabaseConfigured) return undefined;
    let current = true;
    const onRecovery = (event, session) => {
      if (event !== 'PASSWORD_RECOVERY' || !session) return;
      try { sessionStorage.setItem(recoveryMarker, 'true'); } catch { /* The event itself authorizes this page. */ }
      window.history.replaceState({}, document.title, `${window.location.pathname}${window.location.search}`);
      if (current) setAuthorized(true);
    };
    const { data: { subscription } } = supabase.auth.onAuthStateChange(onRecovery);
    const recoveryHash = new URLSearchParams(window.location.hash.slice(1)).get('type') === 'recovery';
    const recoveryType = new URLSearchParams(window.location.search).get('type');
    const tokenHash = new URLSearchParams(window.location.search).get('token_hash');

    if (tokenHash && recoveryType === 'recovery') {
      supabase.auth.verifyOtp({ token_hash: tokenHash, type: 'recovery' }).then(({ error }) => {
        if (!current) return;
        if (error) {
          setAuthorized(false);
          setMessage(fr ? 'Ce lien de récupération a expiré ou a déjà été utilisé. Demandez un nouveau lien.' : 'This recovery link has expired or was already used. Request a new link.');
          return;
        }
        try { sessionStorage.setItem(recoveryMarker, 'true'); } catch { /* The authorized session also supports this route. */ }
        window.history.replaceState({}, document.title, window.location.pathname);
        setAuthorized(true);
      }).catch(() => {});
    }

    supabase.auth.getSession().then(({ data, error }) => {
      if (!current) return;
      if (error) {
        setAuthorized(false);
        return;
      }
      let marker = false;
      try { marker = sessionStorage.getItem(recoveryMarker) === 'true'; } catch { /* The recovery hash can authorize this page. */ }
      const validRecovery = Boolean(data.session && (recoveryHash || recoveryType === 'recovery' || marker));
      if (validRecovery) {
        window.history.replaceState({}, document.title, `${window.location.pathname}${window.location.search}`);
      } else if (!data.session) {
        clearRecoveryMarker();
      }
      setAuthorized(previous => previous || validRecovery);
    }).catch(() => {
      // A recovery event may already have authorized the page while session
      // initialization failed. Preserve that event-derived authorization.
    });

    return () => {
      current = false;
      subscription.unsubscribe();
    };
  }, [reset]);

  async function requestReset(event) {
    event.preventDefault();
    if (!isSupabaseConfigured) {
      setMessage(fr ? 'La récupération du mot de passe nécessite une configuration Supabase.' : 'Password recovery requires Supabase to be configured.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: new URL('/reset-password', window.location.origin).toString()
      });
      if (error) throw error;
      setMessage(fr
        ? 'Si un compte correspond à cette adresse, un lien de récupération a été envoyé.'
        : 'If an account matches this email, a password reset link has been sent.');
    } catch {
      setMessage(fr
        ? 'Impossible d’envoyer le lien maintenant. Vérifiez votre connexion puis réessayez.'
        : 'We could not send the link right now. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  async function updatePassword(event) {
    event.preventDefault();
    setMessage('');
    if (!authorized || !isSupabaseConfigured) return;
    if (password !== confirmation) {
      setMessage(fr ? 'Les mots de passe ne correspondent pas.' : 'The passwords do not match.');
      return;
    }
    if (password.length < 12) {
      setMessage(fr ? 'Utilisez au moins 12 caractères.' : 'Use at least 12 characters.');
      return;
    }

    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      clearRecoveryMarker();
      setPassword('');
      setConfirmation('');
      setAuthorized(false);
      setCompleted(true);
      setMessage(fr
        ? 'Votre mot de passe a été mis à jour. Connectez-vous avec votre nouveau mot de passe.'
        : 'Your password has been updated. Sign in with your new password.');
    } catch {
      setMessage(fr
        ? 'Le mot de passe n’a pas pu être modifié. Vérifiez le lien de récupération et réessayez.'
        : 'The password could not be changed. Check the recovery link and try again.');
    } finally {
      setBusy(false);
    }
  }

  const title = reset
    ? (fr ? 'Choisir un nouveau mot de passe' : 'Choose a new password')
    : (fr ? 'Mot de passe oublié ?' : 'Forgot your password?');

  return <main className="auth-wrap account-auth-wrap"><form className="panel auth role-auth recovery-auth" onSubmit={reset ? updatePassword : requestReset}>
    <span className="eyebrow">{reset ? (fr ? 'NOUVEAU MOT DE PASSE' : 'NEW PASSWORD') : (fr ? 'RÉCUPÉRATION DU COMPTE' : 'ACCOUNT RECOVERY')}</span>
    <h2>{completed ? (fr ? 'Mot de passe mis à jour' : 'Password updated') : title}</h2>
    {completed ? <p className="muted" role="status">{message}</p> : !reset ? <>
      <p className="muted">{fr ? 'Saisissez votre adresse e-mail. Si elle correspond à un compte, nous vous enverrons un lien sécurisé.' : 'Enter your email address. If it matches an account, we will send you a secure reset link.'}</p>
      <label className="field-label">{fr ? 'Adresse e-mail' : 'Email address'}<input type="email" required autoComplete="email" maxLength="254" value={email} onChange={event => setEmail(event.target.value)} /></label>
    </> : !authorized ? <p className="notice" role="status">{!isSupabaseConfigured
      ? (fr ? 'Configurez Supabase pour utiliser la récupération de mot de passe.' : 'Configure Supabase to use password recovery.')
      : (fr ? 'Ouvrez le lien de récupération reçu par e-mail dans cet onglet. Vous pouvez demander un nouveau lien si celui-ci a expiré.' : 'Open the recovery link from your email in this tab. Request a new link if it has expired.')}</p> : <>
      <label className="field-label">{fr ? 'Nouveau mot de passe' : 'New password'}<input type="password" required minLength="12" autoComplete="new-password" value={password} onChange={event => setPassword(event.target.value)} /></label>
      <label className="field-label">{fr ? 'Confirmer le mot de passe' : 'Confirm password'}<input type="password" required minLength="12" autoComplete="new-password" value={confirmation} onChange={event => setConfirmation(event.target.value)} /></label>
      <small className="muted">{fr ? '12 caractères minimum.' : 'Use at least 12 characters.'}</small>
    </>}
    {!completed && message && <p className="notice" role="status">{message}</p>}
    {!completed && (!reset || authorized) && <button className="button full" disabled={busy}>{busy ? (fr ? 'Patientez…' : 'Please wait…') : reset ? (fr ? 'Mettre à jour le mot de passe' : 'Update password') : (fr ? 'Envoyer le lien' : 'Send reset link')}</button>}
    {completed ? <nav className="recovery-signin-links" aria-label={fr ? 'Options de connexion' : 'Sign in options'}>
      <Link to="/seller/login">{fr ? 'Vendeur' : 'Seller'}</Link>{' · '}
      <Link to="/admin/login">{fr ? 'Administration' : 'Admin'}</Link>
    </nav> : <Link className="auth-return" to="/seller/login">{fr ? 'Retour à la connexion vendeur' : 'Back to seller sign in'}</Link>}
  </form></main>;
}
