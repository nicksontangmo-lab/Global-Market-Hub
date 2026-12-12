import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, X } from 'lucide-react';
import { usePreferences } from '../../context/PreferencesContext';

export default function InstallAppButton() {
  const { language } = usePreferences();
  const fr = language === 'fr';
  const [installPrompt, setInstallPrompt] = useState(null);
  const [showHelp, setShowHelp] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    setInstalled(isStandalone);
    const onPrompt = event => { event.preventDefault(); setInstallPrompt(event); };
    const onInstalled = () => { setInstalled(true); setInstallPrompt(null); setShowHelp(false); setShowConfirm(false); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => { window.removeEventListener('beforeinstallprompt', onPrompt); window.removeEventListener('appinstalled', onInstalled); };
  }, []);

  useEffect(() => {
    if (!showConfirm) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = event => {
      if (event.key === 'Escape') setShowConfirm(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [showConfirm]);

  function install() {
    setShowHelp(false);
    setShowConfirm(true);
  }

  async function confirmInstall() {
    setShowConfirm(false);
    if (!installPrompt) { setShowHelp(true); return; }
    try {
      await installPrompt.prompt();
      const result = await installPrompt.userChoice;
      if (result.outcome === 'accepted') setInstalled(true);
      setInstallPrompt(null);
    } catch {
      setInstallPrompt(null);
      setShowHelp(true);
    }
  }

  if (installed) return null;
  return <div className="install-app-control">
    <button type="button" className="outline small install-app-button" onClick={install}><Download size={15}/>{fr ? 'Installer' : 'Install app'}</button>
    {showConfirm && createPortal(<div className="confirm-backdrop install-confirm-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setShowConfirm(false); }}>
      <section className="confirm-dialog install-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="install-confirm-title" aria-describedby="install-confirm-description">
        <span className="confirm-icon"><Download size={22}/></span>
        <h2 id="install-confirm-title">{fr ? 'Installer Global Market Hub ?' : 'Install Global Market Hub?'}</h2>
        <p id="install-confirm-description">{fr
          ? 'Ajouter l\u2019application \u00e0 votre \u00e9cran d\u2019accueil pour y acc\u00e9der plus facilement. Cela ajoute un raccourci sur cet appareil ; cela ne cr\u00e9e pas de compte et ne transmet aucune information personnelle.'
          : 'Add the app to your home screen for quicker access. This creates a shortcut on this device; it does not create an account or send personal information.'}</p>
        <div className="confirm-actions">
          <button type="button" className="outline" onClick={() => setShowConfirm(false)}>{fr ? 'Annuler' : 'Cancel'}</button>
          <button type="button" className="button" onClick={confirmInstall}>{fr ? 'Continuer' : 'Continue'}</button>
        </div>
      </section>
    </div>, document.body)}
    {showHelp && <section className="install-help" role="dialog" aria-label={fr ? 'Installer l’application' : 'Install the app'}>
      <button type="button" className="install-help-close" aria-label={fr ? 'Fermer' : 'Close'} onClick={() => setShowHelp(false)}><X size={16}/></button>
      <b>{fr ? 'Ajouter à l’écran d’accueil' : 'Add to your home screen'}</b>
      <p>{fr
        ? 'iPhone/iPad : dans Safari, touchez Partager puis « Sur l’écran d’accueil ». Android : ouvrez le menu du navigateur et choisissez « Installer » ou « Ajouter à l’écran d’accueil ».'
        : 'iPhone/iPad: in Safari, tap Share, then “Add to Home Screen.” Android: open the browser menu and choose “Install” or “Add to Home screen.”'}</p>
    </section>}
  </div>;
}
