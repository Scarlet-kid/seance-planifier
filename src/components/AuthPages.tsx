import { useState } from 'react'
import type { FormEvent } from 'react'
import { Activity, ArrowLeft, ArrowRight, Check, CircleHelp, Eye, EyeOff } from 'lucide-react'
import { supabase } from '../lib/supabase'

type AuthMode = 'signin' | 'signup' | 'forgot' | 'recovery'

function getAppRedirectUrl() {
  return new URL(import.meta.env.BASE_URL, window.location.href).toString()
}

export function AuthGate({ loading, error, recoveryMode, backendConfigured, onClearError, onRecoveryComplete, onContinueDemo }: {
  loading: boolean
  error: string
  recoveryMode: boolean
  backendConfigured: boolean
  onClearError: () => void
  onRecoveryComplete?: () => void
  onContinueDemo: () => void
}) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [mode, setMode] = useState<AuthMode>(recoveryMode ? 'recovery' : 'signin')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [formError, setFormError] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  async function submitAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setFormError('')
    setMessage('')
    onClearError()
    try {
      if (!supabase) throw new Error('La connexion des comptes n’est pas configurée. Renseigne les clés Supabase dans .env.local puis redémarre l’application.')
      if (mode === 'forgot') {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: getAppRedirectUrl(),
        })
        if (authError) throw authError
        setMessage('E-mail de réinitialisation envoyé. Consulte ta boîte de réception.')
      } else if (mode === 'recovery') {
        if (password.length < 6) throw new Error('Le nouveau mot de passe doit contenir au moins 6 caractères.')
        if (password !== confirmPassword) throw new Error('Les deux mots de passe ne correspondent pas.')
        const { error: authError } = await supabase.auth.updateUser({ password })
        if (authError) throw authError
        setPassword('')
        setConfirmPassword('')
        setMode('signin')
        setMessage('Ton mot de passe a été changé. Tu peux maintenant te connecter.')
        onRecoveryComplete?.()
      } else {
        if (password.length < 6) throw new Error('Le mot de passe doit contenir au moins 6 caractères.')
        const authResult = mode === 'signup'
          ? await supabase.auth.signUp({
              email: email.trim(),
              password,
              options: { emailRedirectTo: getAppRedirectUrl() },
            })
          : await supabase.auth.signInWithPassword({ email: email.trim(), password })
        const authError = authResult.error
        if (authError) throw authError
        if (mode === 'signup') setMessage('Compte créé. Vérifie ton e-mail si une confirmation est demandée.')
      }
    } catch (error) {
      console.error('Échec de l’opération d’authentification.', error)
      setFormError(error instanceof Error ? error.message : 'L’opération n’a pas pu être effectuée.')
    } finally {
      setBusy(false)
    }
  }

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode)
    setFormError('')
    setMessage('')
  }

  const title = mode === 'signup'
    ? 'Crée ton espace.'
    : mode === 'forgot'
      ? 'Mot de passe oublié.'
      : mode === 'recovery'
        ? 'Nouveau mot de passe.'
        : 'Bon retour.'
  const description = mode === 'signup'
    ? 'Crée ton compte pour retrouver tes séances sur tous tes appareils.'
    : mode === 'forgot'
      ? 'Saisis ton e-mail pour recevoir un lien de réinitialisation.'
      : mode === 'recovery'
        ? 'Choisis un nouveau mot de passe sécurisé.'
        : 'Connecte-toi pour retrouver tes séances et ta progression.'

  return (
    <div className="auth-page">
      <a className="brand auth-brand" href="#" onClick={(event) => event.preventDefault()}><span className="brand-mark"><Activity size={21} strokeWidth={2.8} /></span><span>tempo<span className="brand-period">.</span></span></a>
      <main className="auth-card">
        <div className="auth-illustration"><Activity size={32} /><span className="auth-illustration-spark">✳</span></div>
        <span className="eyebrow"><span className="eyebrow-line" /> TON ESPACE, TON RYTHME</span>
        <h1>{title}<span className="heading-period">.</span></h1>
        <p>{description}</p>
        {!backendConfigured && (
          <div className="auth-config-warning">
            <strong>Connexion en ligne non configurée</strong>
            <span>Les comptes nécessitent un projet Supabase. Ajoute son URL et sa clé publique dans <code>.env.local</code>, puis redémarre le serveur. Les actions de compte ne sont pas encore disponibles.</span>
          </div>
        )}
        <form onSubmit={submitAuth}>
          {mode !== 'recovery' && (
            <label className="form-field"><span>Adresse e-mail</span><input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="toi@exemple.fr" /></label>
          )}
          {mode !== 'forgot' && (
            <label className="form-field password-field">
              <span>{mode === 'recovery' ? 'Nouveau mot de passe' : 'Mot de passe'}</span>
              <input type={showPassword ? 'text' : 'password'} autoComplete={mode === 'recovery' ? 'new-password' : mode === 'signup' ? 'new-password' : 'current-password'} required minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Au moins 6 caractères" />
              <button type="button" aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} onClick={() => setShowPassword((value) => !value)}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button>
            </label>
          )}
          {mode === 'recovery' && (
            <label className="form-field"><span>Confirmer le mot de passe</span><input type={showPassword ? 'text' : 'password'} autoComplete="new-password" required minLength={6} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /></label>
          )}
          <button className="primary-button auth-submit" type="submit" disabled={busy || loading || !backendConfigured}>
            {busy || loading ? 'Un instant…' : mode === 'signin' ? 'Se connecter' : mode === 'signup' ? 'Créer mon compte' : mode === 'forgot' ? 'Envoyer le lien' : 'Changer le mot de passe'}
            <ArrowRight size={16} />
          </button>
        </form>
        {mode === 'signin' && (
          <div className="auth-links">
            <button type="button" onClick={() => changeMode('forgot')}>Mot de passe oublié ?</button>
            <button type="button" onClick={() => changeMode('signup')}>Créer un compte</button>
          </div>
        )}
        {(mode === 'signup' || mode === 'forgot') && (
          <button type="button" className="auth-back" onClick={() => changeMode('signin')}><ArrowLeft size={14} /> Retour à la connexion</button>
        )}
        {mode !== 'recovery' && <button type="button" className="auth-demo-button" onClick={onContinueDemo}>Continuer en mode démo local</button>}
        {message && <div className="auth-success"><Check size={16} />{message}</div>}
        {(formError || error) && <div className="auth-error">{formError || error}</div>}
        <div className="auth-footnote"><span />{backendConfigured ? 'Connexion à ton espace sécurisé.' : 'Tes données démo restent dans ce navigateur.'}</div>
      </main>
      <span className="auth-background-note">SHOW UP FOR YOURSELF.</span>
    </div>
  )
}

export function LoadingScreen({ error, onRetry, onSignOut }: { error: string; onRetry: () => void; onSignOut: () => void }) {
  return (
    <div className="loading-page">
      <a className="brand" href="#" onClick={(event) => event.preventDefault()}><span className="brand-mark"><Activity size={21} strokeWidth={2.8} /></span><span>tempo<span className="brand-period">.</span></span></a>
      {error
        ? <div className="loading-message"><div className="empty-graphic"><CircleHelp size={27} /></div><h1>On n’a pas pu charger tes données.</h1><p>{error}</p><div><button className="primary-button" onClick={onRetry}>Réessayer <ArrowRight size={15} /></button><button className="secondary-button" onClick={onSignOut}>Se déconnecter</button></div></div>
        : <div className="loading-message"><div className="loading-spinner" /><h1>On prépare ton espace…</h1><p>Récupération de tes séances et de ta progression.</p></div>}
    </div>
  )
}
