import { useEffect, useMemo, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import {
  Activity,
  BarChart3,
  Bell,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Dumbbell,
  LayoutDashboard,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import './App.css'
import { supabase } from './lib/supabase'
import { SESSION_TYPES, isAppData, normalizeAppData, readData, starterData, uid, STORAGE_KEY } from './data'
import type { ActiveSessionDraft, AppData, Exercise, HistoryEntry, LoggedSet, Page, ScheduledSession, StoredAppData, Workout } from './types'
import { ExerciseLibrary, WorkoutLibrary } from './components/WorkoutLibrary'
import { Progress } from './components/ProgressPage'
import { AuthGate, LoadingScreen } from './components/AuthPages'
import { ExerciseForm, ScheduleForm, WorkoutDetails, WorkoutForm } from './components/WorkoutDialogs'
import { ActiveSession } from './components/ActiveSession'
import { Dashboard } from './components/Dashboard'
import { formatDate, normalizeSearchText, typeColor } from './utils'

const NAV_ITEMS: { label: Page; icon: typeof LayoutDashboard }[] = [
  { label: 'Accueil', icon: LayoutDashboard },
  { label: 'Mes séances', icon: CalendarDays },
  { label: 'Exercices', icon: Dumbbell },
  { label: 'Progression', icon: BarChart3 },
]

function getSessionDraftKey(workoutId: string, userId: string | undefined, demoMode: boolean) {
  const accountKey = demoMode ? 'demo' : userId ?? 'local'
  return `tempo-active-session-v1:${accountKey}:${workoutId}`
}

function isActiveSessionDraft(value: unknown, workout: Workout): value is ActiveSessionDraft {
  if (typeof value !== 'object' || value === null) return false
  const draft = value as Record<string, unknown>
  if (
    draft.workoutId !== workout.id ||
    typeof draft.startedAt !== 'number' ||
    !Number.isFinite(draft.startedAt) ||
    typeof draft.savedAt !== 'number' ||
    !Number.isFinite(draft.savedAt) ||
    (draft.restUntil !== null && (typeof draft.restUntil !== 'number' || !Number.isFinite(draft.restUntil))) ||
    !Array.isArray(draft.loggedSets) ||
    draft.loggedSets.length !== workout.exercises.length
  ) return false
  return draft.loggedSets.every((sets, exerciseIndex) => (
    Array.isArray(sets) &&
    sets.length === workout.exercises[exerciseIndex].sets.length &&
    sets.every((set) => (
      typeof set === 'object' &&
      set !== null &&
      typeof set.reps === 'number' &&
      Number.isFinite(set.reps) &&
      typeof set.weight === 'number' &&
      Number.isFinite(set.weight) &&
      typeof set.completed === 'boolean'
    ))
  ))
}

function hasSessionProgress(workout: Workout, loggedSets: LoggedSet[][]) {
  return loggedSets.some((sets, exerciseIndex) => sets.some((set, setIndex) => {
    const planned = workout.exercises[exerciseIndex]?.sets[setIndex]
    return set.completed || !planned || set.reps !== planned.reps || set.weight !== planned.weight
  }))
}

function readActiveSessionDraft(key: string, workout: Workout) {
  let saved: string | null
  try {
    saved = window.sessionStorage.getItem(key)
  } catch (error) {
    console.error('Impossible de lire la séance interrompue.', error)
    return null
  }
  if (!saved) return null
  try {
    const parsed: unknown = JSON.parse(saved)
    if (isActiveSessionDraft(parsed, workout)) return parsed
    console.error('La séance interrompue enregistrée est invalide.')
    clearActiveSessionDraft(key)
    return null
  } catch (error) {
    console.error('Impossible de lire la séance interrompue.', error)
    clearActiveSessionDraft(key)
    return null
  }
}

function saveActiveSessionDraft(key: string, draft: ActiveSessionDraft) {
  try {
    window.sessionStorage.setItem(key, JSON.stringify(draft))
    return true
  } catch (error) {
    console.error('Impossible de sauvegarder la séance interrompue.', error)
    return false
  }
}

function clearActiveSessionDraft(key: string) {
  try {
    window.sessionStorage.removeItem(key)
  } catch (error) {
    console.error('Impossible de supprimer la séance interrompue.', error)
  }
}

function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [demoMode, setDemoMode] = useState(false)
  const [authLoading, setAuthLoading] = useState(Boolean(supabase))
  const [dataReady, setDataReady] = useState(!supabase)
  const [cloudRetry, setCloudRetry] = useState(0)
  const [saveRetry, setSaveRetry] = useState(0)
  const [cloudStatus, setCloudStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle')
  const [cloudErrorMessage, setCloudErrorMessage] = useState('')
  const [backendError, setBackendError] = useState('')
  const [data, setData] = useState<AppData>(() => supabase ? starterData : readData())
  const dataRef = useRef(data)
  const [page, setPage] = useState<Page>('Accueil')
  const [query, setQuery] = useState('')
  const [workoutFilter, setWorkoutFilter] = useState('Tout')
  const [exerciseMuscleFilter, setExerciseMuscleFilter] = useState('Tous')
  const [exerciseEquipmentFilter, setExerciseEquipmentFilter] = useState('Tout')
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [modal, setModal] = useState<'workout' | 'exercise' | 'schedule' | null>(null)
  const [scheduledWorkoutId, setScheduledWorkoutId] = useState('')
  const [workoutToEdit, setWorkoutToEdit] = useState<Workout | null>(null)
  const [exerciseToEdit, setExerciseToEdit] = useState<Exercise | null>(null)
  const [selectedWorkout, setSelectedWorkout] = useState<Workout | null>(null)
  const [activeWorkout, setActiveWorkout] = useState<Workout | null>(null)
  const [loggedSets, setLoggedSets] = useState<LoggedSet[][]>([])
  const [activeStartedAt, setActiveStartedAt] = useState<number>(0)
  const [restUntil, setRestUntil] = useState<number | null>(null)
  const [notice, setNotice] = useState('')
  const [storageError, setStorageError] = useState(false)
  const [recoveryMode, setRecoveryMode] = useState(false)
  const [accountModalOpen, setAccountModalOpen] = useState(false)
  const [accountBusy, setAccountBusy] = useState(false)
  const [profileNameInput, setProfileNameInput] = useState('')
  const [weeklyGoalInput, setWeeklyGoalInput] = useState('4')
  const [preferencesError, setPreferencesError] = useState('')
  const userId = session?.user.id

  useEffect(() => {
    const hasOverlay = Boolean(selectedWorkout || modal || accountModalOpen)
    if (!hasOverlay) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previousOverflow }
  }, [accountModalOpen, modal, selectedWorkout])

  useEffect(() => {
    if (!supabase) return
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') setDataReady(false)
      if (event === 'PASSWORD_RECOVERY') setRecoveryMode(true)
      setSession(nextSession)
      setBackendError('')
      setCloudStatus('idle')
    })
    supabase.auth.getSession()
      .then(({ data: sessionData, error }) => {
        if (error) throw error
        setSession(sessionData.session)
        setDataReady(!sessionData.session)
        setAuthLoading(false)
      })
      .catch((error: unknown) => {
        console.error('Impossible de vérifier la session Supabase.', error)
        setBackendError(error instanceof Error ? error.message : 'Impossible de vérifier ta session.')
        setAuthLoading(false)
      })
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!supabase || !userId || demoMode) return
    let cancelled = false
    async function loadRemoteData() {
      setBackendError('')
      setCloudStatus('syncing')
      try {
        const { data: result, error } = await supabase!
          .from('user_training_data')
          .select('data')
          .eq('user_id', userId)
          .maybeSingle()
        if (error) throw error
        if (result && !isAppData(result.data)) throw new Error('Les données du compte ne sont pas au format attendu.')
        if (cancelled) return
        const nextData = result ? normalizeAppData(result.data as StoredAppData) : starterData
        dataRef.current = nextData
        setData(nextData)
        setDataReady(true)
        if (result) setCloudStatus('synced')
      } catch (error) {
        if (cancelled) return
        console.error('Impossible de charger les données du compte.', error)
        setBackendError(error instanceof Error ? error.message : 'Impossible de charger les données du compte.')
        setCloudStatus('error')
      }
    }
    void loadRemoteData()
    return () => { cancelled = true }
  }, [cloudRetry, demoMode, userId])

  useEffect(() => {
    if (!supabase || !userId || !dataReady || demoMode) return
    const timeout = window.setTimeout(async () => {
      setCloudStatus('syncing')
      setCloudErrorMessage('')
      try {
        const { error } = await supabase!
          .from('user_training_data')
          .upsert({ user_id: userId, data, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
        if (error) throw error
        setCloudStatus('synced')
      } catch (error) {
        console.error('Impossible de synchroniser les données du compte.', error)
        setCloudStatus('error')
        setCloudErrorMessage(error instanceof Error ? error.message : 'La synchronisation a échoué.')
      }
    }, 450)
    return () => window.clearTimeout(timeout)
  }, [data, dataReady, demoMode, saveRetry, userId])
  useEffect(() => {
    if (!activeWorkout) return
    const key = getSessionDraftKey(activeWorkout.id, userId, demoMode)
    if (!hasSessionProgress(activeWorkout, loggedSets)) {
      clearActiveSessionDraft(key)
      return
    }
    const saveDraft = () => saveActiveSessionDraft(key, {
      workoutId: activeWorkout.id,
      startedAt: activeStartedAt,
      savedAt: Date.now(),
      loggedSets,
      restUntil,
    })
    saveDraft()
    const timer = window.setInterval(saveDraft, 5000)
    return () => window.clearInterval(timer)
  }, [activeStartedAt, activeWorkout, demoMode, loggedSets, restUntil, userId])

  const latest = useMemo(
    () => [...data.history].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [data.history],
  )
  const totalVolume = latest.reduce((sum, entry) => sum + entry.sets.reduce((setSum, set) => setSum + set.weight * set.reps, 0), 0)
  const now = new Date()
  const weekStart = new Date(now)
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7))
  weekStart.setHours(0, 0, 0, 0)
  const weekSessions = latest.filter((entry) => new Date(entry.date).getTime() >= weekStart.getTime()).length
  const normalizedQuery = normalizeSearchText(query)
  const visibleWorkouts = data.workouts.filter((workout) => (
    (workoutFilter === 'Tout' || workout.type === workoutFilter) &&
    normalizeSearchText(`${workout.name} ${workout.type}`).includes(normalizedQuery)
  ))
  const visibleExercises = data.exercises.filter((exercise) => (
    normalizeSearchText(`${exercise.name} ${exercise.muscle} ${exercise.equipment}`).includes(normalizedQuery) &&
    (exerciseMuscleFilter === 'Tous' || normalizeSearchText(exercise.muscle) === normalizeSearchText(exerciseMuscleFilter)) &&
    (exerciseEquipmentFilter === 'Tout' || normalizeSearchText(exercise.equipment) === normalizeSearchText(exerciseEquipmentFilter)) &&
    (!favoritesOnly || exercise.favorite === true)
  ))
  const uniqueLabels = (values: string[]) => Array.from(
    new Map(values.map((value) => [normalizeSearchText(value), value])).values(),
  ).sort((a, b) => a.localeCompare(b, 'fr'))
  const exerciseMuscles = uniqueLabels(data.exercises.map((exercise) => exercise.muscle))
  const exerciseEquipment = uniqueLabels(data.exercises.map((exercise) => exercise.equipment))

  function showNotice(message: string) {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 2800)
  }

  function openAccountSettings() {
    setProfileNameInput(data.preferences.displayName)
    setWeeklyGoalInput(String(data.preferences.weeklyGoal))
    setPreferencesError('')
    setAccountModalOpen(true)
  }

  function savePreferences() {
    const weeklyGoal = Number(weeklyGoalInput)
    if (!Number.isInteger(weeklyGoal) || weeklyGoal < 1 || weeklyGoal > 14) {
      setPreferencesError('Choisis un objectif entre 1 et 14 séances par semaine.')
      return
    }
    const saved = updateData((current) => ({
      ...current,
      preferences: { displayName: profileNameInput.trim(), weeklyGoal },
    }))
    if (!saved) {
      setPreferencesError('Impossible d’enregistrer tes préférences sur cet appareil.')
      return
    }
    setAccountModalOpen(false)
    showNotice('Tes préférences ont été enregistrées.')
  }

  function continueInDemo() {
    const demoData = readData()
    dataRef.current = demoData
    setData(demoData)
    setDemoMode(true)
    setBackendError('')
  }

  function updateData(updater: (current: AppData) => AppData) {
    setStorageError(false)
    const updatedData = updater(dataRef.current)
    dataRef.current = updatedData
    setData(updatedData)
    if (!supabase || demoMode) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedData))
        return true
      } catch (error) {
        console.error('Impossible d’enregistrer les données d’entraînement.', error)
        setStorageError(true)
        return false
      }
    }
    return true
  }

  function addWorkout(workout: Omit<Workout, 'id' | 'updatedAt'>) {
    updateData((current) => ({ ...current, workouts: [{ ...workout, id: uid(), updatedAt: new Date().toISOString() }, ...current.workouts] }))
    setModal(null)
    showNotice('Ta séance a bien été créée.')
  }

  function saveWorkout(workout: Omit<Workout, 'id' | 'updatedAt'>) {
    if (workoutToEdit) {
      updateData((current) => ({
        ...current,
        workouts: current.workouts.map((item) => item.id === workoutToEdit.id
          ? { ...workout, id: item.id, updatedAt: new Date().toISOString() }
          : item),
      }))
      setWorkoutToEdit(null)
      setModal(null)
      showNotice('Les modifications de la séance ont été enregistrées.')
      return
    }
    addWorkout(workout)
  }

  function editWorkout(workout: Workout) {
    setSelectedWorkout(null)
    setWorkoutToEdit(workout)
    setModal('workout')
  }

  function deleteWorkout(id: string) {
    const workout = data.workouts.find((item) => item.id === id)
    if (!workout || !window.confirm(`Supprimer la séance « ${workout.name} » ? Cette action est définitive.`)) return
    updateData((current) => ({
      ...current,
      workouts: current.workouts.filter((workout) => workout.id !== id),
      scheduledSessions: current.scheduledSessions.filter((item) => item.workoutId !== id),
    }))
    if (selectedWorkout?.id === id) setSelectedWorkout(null)
    showNotice('La séance a été supprimée.')
  }

  function deleteHistoryEntry(id: string) {
    const entry = data.history.find((item) => item.id === id)
    if (!entry || !window.confirm(`Supprimer l’entraînement « ${entry.workoutName} » du ${formatDate(entry.date)} ? Cette action est définitive.`)) return
    updateData((current) => ({ ...current, history: current.history.filter((item) => item.id !== id) }))
    showNotice('L’entraînement a été retiré de l’historique.')
  }

  function addExercise(exercise: Omit<Exercise, 'id'>) {
    updateData((current) => ({ ...current, exercises: [...current.exercises, { ...exercise, id: uid() }] }))
    setModal(null)
    showNotice('Exercice ajouté au catalogue.')
  }

  function saveExercise(exercise: Omit<Exercise, 'id'>) {
    if (!exerciseToEdit) {
      addExercise(exercise)
      return
    }
    updateData((current) => ({
      ...current,
      exercises: current.exercises.map((item) => item.id === exerciseToEdit.id
        ? { ...exercise, id: item.id, favorite: item.favorite }
        : item),
    }))
    setExerciseToEdit(null)
    setModal(null)
    showNotice('Les modifications de l’exercice ont été enregistrées.')
  }

  function editExercise(exercise: Exercise) {
    setExerciseToEdit(exercise)
    setModal('exercise')
  }

  function toggleFavorite(exercise: Exercise) {
    updateData((current) => ({
      ...current,
      exercises: current.exercises.map((item) => item.id === exercise.id ? { ...item, favorite: !item.favorite } : item),
    }))
  }

  function openSchedule(workout?: Workout) {
    setScheduledWorkoutId(workout?.id ?? '')
    setModal('schedule')
  }

  function addScheduledSession(sessionToSchedule: Omit<ScheduledSession, 'id'>) {
    updateData((current) => ({ ...current, scheduledSessions: [...current.scheduledSessions, { ...sessionToSchedule, id: uid() }] }))
    setModal(null)
    showNotice('Séance ajoutée à ton calendrier.')
  }

  function cancelScheduledSession(scheduled: ScheduledSession) {
    updateData((current) => ({ ...current, scheduledSessions: current.scheduledSessions.filter((item) => item.id !== scheduled.id) }))
    showNotice('Planification annulée.')
  }

  function startScheduledSession(workout: Workout, scheduled: ScheduledSession) {
    updateData((current) => ({ ...current, scheduledSessions: current.scheduledSessions.filter((item) => item.id !== scheduled.id) }))
    launchWorkout(workout)
  }

  function launchWorkout(workout: Workout) {
    const draftKey = getSessionDraftKey(workout.id, userId, demoMode)
    const draft = readActiveSessionDraft(draftKey, workout)
    if (draft && window.confirm('Une séance interrompue a été retrouvée. Reprendre cette séance ? Choisis Annuler pour recommencer.')) {
      setActiveWorkout(workout)
      setLoggedSets(draft.loggedSets)
      setActiveStartedAt(draft.startedAt + Math.max(0, Date.now() - draft.savedAt))
      setRestUntil(draft.restUntil)
      return
    }
    if (draft) clearActiveSessionDraft(draftKey)
    setActiveWorkout(workout)
    setLoggedSets(workout.exercises.map((item) => item.sets.map((set) => ({ reps: set.reps, weight: set.weight, completed: false }))))
    setActiveStartedAt(Date.now())
    setRestUntil(null)
  }

  function leaveWorkout() {
    if (!activeWorkout) return
    const draftKey = getSessionDraftKey(activeWorkout.id, userId, demoMode)
    if (!hasSessionProgress(activeWorkout, loggedSets)) {
      clearActiveSessionDraft(draftKey)
      setActiveWorkout(null)
      setRestUntil(null)
      return
    }
    if (!window.confirm('Mettre cette séance de côté ? Ta progression sera conservée dans cet onglet pour la reprendre plus tard.')) return
    const saved = saveActiveSessionDraft(draftKey, {
      workoutId: activeWorkout.id,
      startedAt: activeStartedAt,
      savedAt: Date.now(),
      loggedSets,
      restUntil,
    })
    if (!saved) {
      showNotice('Impossible de sauvegarder ta séance. Elle reste ouverte.')
      return
    }
    setActiveWorkout(null)
    setRestUntil(null)
    showNotice('Séance mise de côté. Tu pourras la reprendre en la redémarrant.')
  }

  function updateRestTimer(seconds: number | null) {
    setRestUntil(seconds === null ? null : Date.now() + seconds * 1000)
  }

  function updateLoggedSet(exerciseIndex: number, setIndex: number, field: 'reps' | 'weight', value: number) {
    setLoggedSets((current) => current.map((sets, index) => index !== exerciseIndex
      ? sets
      : sets.map((set, indexInExercise) => indexInExercise !== setIndex ? set : { ...set, [field]: value })))
  }

  function toggleCompleted(exerciseIndex: number, setIndex: number) {
    setLoggedSets((current) => current.map((sets, index) => index !== exerciseIndex
      ? sets
      : sets.map((set, indexInExercise) => indexInExercise !== setIndex ? set : { ...set, completed: !set.completed })))
    if (!loggedSets[exerciseIndex]?.[setIndex]?.completed) {
      setRestUntil(Date.now() + (activeWorkout?.exercises[exerciseIndex]?.sets[setIndex]?.rest ?? 60) * 1000)
    } else {
      setRestUntil(null)
    }
  }

  function finishWorkout() {
    if (!activeWorkout) return
    const completed = activeWorkout.exercises.flatMap((item, exerciseIndex) => {
      const exercise = data.exercises.find((candidate) => candidate.id === item.exerciseId)
      return (loggedSets[exerciseIndex] ?? [])
        .filter((set) => set.completed)
        .map((set) => ({ exerciseName: exercise?.name ?? 'Exercice', reps: set.reps, weight: set.weight }))
    })
    if (completed.length === 0) {
      showNotice('Coche au moins une série pour enregistrer ta séance.')
      return
    }
    const entry: HistoryEntry = {
      id: uid(),
      workoutName: activeWorkout.name,
      type: activeWorkout.type,
      date: new Date().toISOString(),
      duration: Math.max(1, Math.round((Date.now() - activeStartedAt) / 60000)),
      sets: completed,
    }
    updateData((current) => ({ ...current, history: [entry, ...current.history] }))
    clearActiveSessionDraft(getSessionDraftKey(activeWorkout.id, userId, demoMode))
    setActiveWorkout(null)
    setRestUntil(null)
    showNotice('Séance terminée — bravo pour le travail !')
  }

  function duplicateWorkout(workout: Workout) {
    addWorkout({ ...workout, name: `${workout.name} (copie)` })
  }

  const greetingText = now.getHours() < 12 ? 'Bonjour' : 'Salut'
  const metadataName = session?.user.user_metadata?.full_name ?? session?.user.user_metadata?.name
  const displayName = data.preferences.displayName.trim() ||
    (typeof metadataName === 'string' && metadataName.trim()) ||
    'toi'
  const syncLabel = cloudStatus === 'error' ? 'Erreur de synchro' : cloudStatus === 'syncing' ? 'Synchronisation…' : 'Connecté'

  async function signOut() {
    if (!supabase) return
    const { error } = await supabase.auth.signOut()
    if (error) {
      console.error('Impossible de fermer la session.', error)
      setBackendError(error.message)
    }
  }

  async function deleteAccount() {
    if (!supabase) return
    if (!window.confirm('Supprimer définitivement ton compte et toutes tes données ? Cette action est irréversible.')) return
    setAccountBusy(true)
    try {
      const { error } = await supabase.rpc('delete_account')
      if (error) throw error
      await supabase.auth.signOut()
      setAccountModalOpen(false)
    } catch (error) {
      console.error('Impossible de supprimer le compte.', error)
      setBackendError(error instanceof Error ? error.message : 'Impossible de supprimer le compte.')
    } finally {
      setAccountBusy(false)
    }
  }

  if (supabase && recoveryMode) {
    return <AuthGate key="recovery" loading={authLoading} error={backendError} recoveryMode backendConfigured onClearError={() => setBackendError('')} onRecoveryComplete={() => setRecoveryMode(false)} onContinueDemo={() => setDemoMode(true)} />
  }
  if ((!supabase && !demoMode) || (supabase && !demoMode && (authLoading || !session))) {
    return <AuthGate key={recoveryMode ? 'recovery' : 'auth'} loading={authLoading} error={backendError} recoveryMode={recoveryMode} backendConfigured={Boolean(supabase)} onClearError={() => setBackendError('')} onContinueDemo={continueInDemo} />
  }
  if (supabase && !demoMode && session && !dataReady) {
    return <LoadingScreen error={backendError} onRetry={() => setCloudRetry((value) => value + 1)} onSignOut={signOut} />
  }

  if (activeWorkout) {
    return (
      <ActiveSession
        workout={activeWorkout}
        startedAt={activeStartedAt}
        exercises={data.exercises}
        history={data.history}
        loggedSets={loggedSets}
        restUntil={restUntil}
        onBack={leaveWorkout}
        onChange={updateLoggedSet}
        onToggle={toggleCompleted}
        onRestChange={updateRestTimer}
        onFinish={finishWorkout}
      />
    )
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" onClick={(event) => { event.preventDefault(); setPage('Accueil') }}>
          <span className="brand-mark"><Activity size={21} strokeWidth={2.8} /></span>
          <span>tempo<span className="brand-period">.</span></span>
        </a>

        <div className="sidebar-caption">MENU</div>
        <nav className="main-nav" aria-label="Navigation principale">
          {NAV_ITEMS.map(({ label, icon: Icon }) => (
            <button key={label} className={`nav-item ${page === label ? 'active' : ''}`} aria-label={label} aria-current={page === label ? 'page' : undefined} onClick={() => { setPage(label); setQuery('') }}>
              <Icon size={19} strokeWidth={1.8} />
              <span>{label}</span>
              {label === 'Mes séances' && <span className="nav-count">{data.workouts.length}</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-caption plans-caption">MES SÉANCES <button aria-label="Ajouter une séance" onClick={() => setModal('workout')}><Plus size={16} /></button></div>
        <div className="quick-workouts">
          {data.workouts.slice(0, 4).map((workout) => (
            <button key={workout.id} className="quick-workout" onClick={() => setSelectedWorkout(workout)}>
              <span className={`mini-dot ${typeColor(workout.type)}`} />
              <span>{workout.name}</span>
            </button>
          ))}
          {data.workouts.length === 0 && <span className="empty-sidebar">Aucune séance pour l’instant</span>}
        </div>

        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <div className="tip-icon"><Sparkles size={16} /></div>
            <p><strong>Un peu mieux, chaque jour.</strong><br />La régularité fait la différence.</p>
            <div className="tip-progress"><span /></div>
            <small>2 séances cette semaine</small>
          </div>
          <button className="profile-button" onClick={() => supabase && !demoMode ? openAccountSettings() : setDemoMode(false)}>
            <span className="avatar">{displayName.slice(0, 1).toUpperCase()}</span>
            <span className="profile-copy"><strong>{displayName}</strong><small>{supabase && !demoMode ? 'Mon compte' : demoMode ? 'Quitter le mode démo' : 'Connexion / inscription'}</small></span>
            <ChevronDown size={16} className="profile-chevron" />
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb"><span>Mon espace</span><ChevronRight size={14} /><strong>{page}</strong></div>
          <div className="topbar-actions">
            <button
              className={`connected-badge ${storageError || cloudStatus === 'error' ? 'storage-error' : ''}`}
              title={supabase && cloudStatus === 'error' ? `${cloudErrorMessage} Cliquer pour réessayer.` : undefined}
              onClick={() => { if (supabase && cloudStatus === 'error') setSaveRetry((value) => value + 1) }}
            ><span /> {supabase && !demoMode ? syncLabel : storageError ? 'Sauvegarde indisponible' : 'Mode démo'}</button>
            <button className="icon-button notification-button" aria-label="Notifications"><Bell size={19} /><i /></button>
            <button className="top-avatar" aria-label={`Préférences ${displayName}`} onClick={openAccountSettings}>{displayName.slice(0, 1).toUpperCase()}</button>
          </div>
        </header>

        {page === 'Accueil' && (
          <Dashboard
            data={data}
            latest={latest}
            weekSessions={weekSessions}
            weeklyGoal={data.preferences.weeklyGoal}
            totalVolume={totalVolume}
            greetingText={greetingText}
            displayName={displayName}
            onCreate={() => setModal('workout')}
            onOpenWorkout={setSelectedWorkout}
            onStartWorkout={launchWorkout}
            scheduledSessions={data.scheduledSessions}
            onSchedule={() => openSchedule()}
            onCancelSchedule={cancelScheduledSession}
            onStartScheduled={startScheduledSession}
            onNavigate={setPage}
          />
        )}
        {page === 'Mes séances' && (
          <WorkoutLibrary
            workouts={visibleWorkouts}
            filters={Array.from(new Set([...SESSION_TYPES, ...data.workouts.map((workout) => workout.type)]))}
            filter={workoutFilter}
            query={query}
            onFilter={setWorkoutFilter}
            onSearch={setQuery}
            onCreate={() => setModal('workout')}
            onOpen={setSelectedWorkout}
            onStart={launchWorkout}
            onSchedule={openSchedule}
            onDuplicate={duplicateWorkout}
            onDelete={deleteWorkout}
            onEdit={editWorkout}
          />
        )}
        {page === 'Exercices' && (
          <ExerciseLibrary
            exercises={visibleExercises}
            query={query}
            onSearch={setQuery}
            onCreate={() => { setExerciseToEdit(null); setModal('exercise') }}
            muscles={exerciseMuscles}
            equipmentOptions={exerciseEquipment}
            muscleFilter={exerciseMuscleFilter}
            equipmentFilter={exerciseEquipmentFilter}
            favoritesOnly={favoritesOnly}
            onMuscleFilter={setExerciseMuscleFilter}
            onEquipmentFilter={setExerciseEquipmentFilter}
            onToggleFavorites={() => setFavoritesOnly((value) => !value)}
            onToggleFavorite={toggleFavorite}
            onEdit={editExercise}
          />
        )}
        {page === 'Progression' && <Progress data={data} latest={latest} onDeleteHistory={deleteHistoryEntry} />}

        <footer className="page-footer"><span>tempo<span className="brand-period">.</span></span><span>Prends le temps de progresser.</span><button aria-label="Aide"><CircleHelp size={15} /> Aide & conseils</button></footer>
      </main>

      {selectedWorkout && (
        <WorkoutDetails
          workout={selectedWorkout}
          exercises={data.exercises}
          onClose={() => setSelectedWorkout(null)}
          onStart={() => { launchWorkout(selectedWorkout); setSelectedWorkout(null) }}
          onDuplicate={() => duplicateWorkout(selectedWorkout)}
          onEdit={() => editWorkout(selectedWorkout)}
          onDelete={() => deleteWorkout(selectedWorkout.id)}
        />
      )}
      {modal === 'workout' && <WorkoutForm key={workoutToEdit?.id ?? 'new'} exercises={data.exercises} initialWorkout={workoutToEdit} onClose={() => { setModal(null); setWorkoutToEdit(null) }} onSave={saveWorkout} />}
      {modal === 'exercise' && <ExerciseForm key={exerciseToEdit?.id ?? 'new'} initialExercise={exerciseToEdit} onClose={() => { setModal(null); setExerciseToEdit(null) }} onSave={saveExercise} />}
      {modal === 'schedule' && <ScheduleForm workouts={data.workouts} initialWorkoutId={scheduledWorkoutId} onClose={() => setModal(null)} onSave={addScheduledSession} />}
      {accountModalOpen && (
        <div className="modal-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setAccountModalOpen(false) }}>
          <section className="account-modal" role="dialog" aria-modal="true" aria-labelledby="account-title">
            <div className="modal-header">
              <div><span className="eyebrow">TON ESPACE</span><h2 id="account-title">Préférences<span className="heading-period">.</span></h2></div>
              <button className="icon-button" onClick={() => setAccountModalOpen(false)} aria-label="Fermer"><X size={20} /></button>
            </div>
            <div className="form-grid">
              <label className="form-field form-field-wide"><span>Nom affiché</span><input maxLength={40} value={profileNameInput} placeholder={session ? 'Ton prénom' : 'Mode démo'} onChange={(event) => setProfileNameInput(event.target.value)} /></label>
              <label className="form-field form-field-wide"><span>Objectif hebdomadaire</span><input type="number" min="1" max="14" step="1" value={weeklyGoalInput} onChange={(event) => setWeeklyGoalInput(event.target.value)} /></label>
            </div>
            {preferencesError && <p className="form-error">{preferencesError}</p>}
            {session && <div className="account-summary"><span className="avatar">{displayName.slice(0, 1).toUpperCase()}</span><div><strong>{displayName}</strong><small>{session.user.email}</small></div></div>}
            <div className="account-actions">
              <button className="secondary-button" onClick={() => setAccountModalOpen(false)}>Annuler</button>
              <button className="primary-button" onClick={savePreferences}>Enregistrer</button>
            </div>
            {supabase && !demoMode && <div className="account-actions">
              <button className="secondary-button" onClick={() => { setAccountModalOpen(false); void signOut() }}>Se déconnecter</button>
              <button className="danger-button" disabled={accountBusy} onClick={() => void deleteAccount()}><Trash2 size={15} /> {accountBusy ? 'Suppression…' : 'Supprimer mon compte'}</button>
            </div>}
          </section>
        </div>
      )}
      {notice && <div className="toast"><span className="toast-check"><Check size={14} /></span>{notice}</div>}
    </div>
  )
}

export default App
