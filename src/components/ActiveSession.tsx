import { useEffect, useState } from 'react'
import { Activity, ArrowRight, Check, ChevronLeft, ChevronRight, Timer } from 'lucide-react'
import type { Exercise, HistoryEntry, LoggedSet, Workout } from '../types'
import { typeColor } from '../utils'

export function ActiveSession({ workout, startedAt, exercises, history, loggedSets, restUntil, onBack, onChange, onToggle, onRestChange, onFinish }: {
  workout: Workout
  startedAt: number
  exercises: Exercise[]
  history: HistoryEntry[]
  loggedSets: LoggedSet[][]
  restUntil: number | null
  onBack: () => void
  onChange: (exerciseIndex: number, setIndex: number, field: 'reps' | 'weight', value: number) => void
  onToggle: (exerciseIndex: number, setIndex: number) => void
  onRestChange: (seconds: number | null) => void
  onFinish: () => void
}) {
  const [currentTime, setCurrentTime] = useState(0)
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0)

  useEffect(() => {
    const refresh = () => setCurrentTime(Date.now())
    refresh()
    const timer = window.setInterval(refresh, 1000)
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [startedAt])

  const elapsed = currentTime ? Math.max(0, Math.floor((currentTime - startedAt) / 1000)) : 0
  const restSeconds = restUntil === null || !currentTime ? null : Math.max(0, Math.ceil((restUntil - currentTime) / 1000))

  useEffect(() => {
    if (restUntil !== null && currentTime && restUntil <= currentTime) onRestChange(null)
  }, [currentTime, onRestChange, restUntil])

  const completedCount = loggedSets.flat().filter((set) => set.completed).length
  const totalSets = loggedSets.flat().length
  const currentExercise = workout.exercises[currentExerciseIndex]
  const currentSets = loggedSets[currentExerciseIndex] ?? []
  const completedCurrentSets = currentSets.filter((set) => set.completed).length
  const mmss = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`

  function navigateExercise(index: number) {
    setCurrentExerciseIndex(Math.max(0, Math.min(workout.exercises.length - 1, index)))
  }

  return (
    <div className="active-session-page">
      <header className="session-topbar">
        <button className="session-back" onClick={onBack}><ChevronLeft size={18} /><span>Quitter la séance</span></button>
        <a className="brand" href="#" onClick={(event) => event.preventDefault()}><span className="brand-mark"><Activity size={21} strokeWidth={2.8} /></span><span>tempo<span className="brand-period">.</span></span></a>
        <span className="session-clock"><Timer size={17} /> {mmss(elapsed)}</span>
      </header>

      <main className="session-main">
        <div className="session-heading">
          <div>
            <span className={`type-pill ${typeColor(workout.type)}`}><i />{workout.type}</span>
            <h1>{workout.name}</h1>
            <p>{completedCount} / {totalSets} séries terminées</p>
          </div>
          <button className="finish-button" disabled={completedCount === 0} title={completedCount === 0 ? 'Valide au moins une série pour terminer.' : undefined} onClick={onFinish}><Check size={17} /> Terminer</button>
        </div>
        <div className="session-progress" role="progressbar" aria-label="Progression de la séance" aria-valuenow={completedCount} aria-valuemin={0} aria-valuemax={totalSets}>
          <span style={{ width: `${totalSets ? completedCount / totalSets * 100 : 0}%` }} />
        </div>

        <nav className="exercise-jump-list" aria-label="Exercices de la séance">
          {workout.exercises.map((item, index) => {
            const exercise = exercises.find((candidate) => candidate.id === item.exerciseId)
            const done = (loggedSets[index] ?? []).filter((set) => set.completed).length
            return <button
              className={`exercise-jump ${index === currentExerciseIndex ? 'current' : ''} ${done === item.sets.length ? 'complete' : ''}`}
              key={`${item.exerciseId}-${index}`}
              aria-current={index === currentExerciseIndex ? 'step' : undefined}
              onClick={() => navigateExercise(index)}
            >
              <span>{String(index + 1).padStart(2, '0')}</span><small>{exercise?.name ?? 'Exercice'}</small>
            </button>
          })}
        </nav>

        <div className="session-exercises">
          {workout.exercises.map((item, exerciseIndex) => {
            const exercise = exercises.find((candidate) => candidate.id === item.exerciseId)
            const previousSets = history
              .filter((entry) => entry.sets.some((set) => set.exerciseName === exercise?.name))
              .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0]
              ?.sets.filter((set) => set.exerciseName === exercise?.name) ?? []
            const previousBest = previousSets.at(-1)
            return <section
              className={`session-exercise-card ${exerciseIndex === currentExerciseIndex ? 'current-exercise' : 'other-exercise'}`}
              key={`${item.exerciseId}-${exerciseIndex}`}
            >
              <div className="session-exercise-heading">
                <span className="session-exercise-index">{String(exerciseIndex + 1).padStart(2, '0')}</span>
                <div>
                  <h2>{exercise?.name ?? 'Exercice'}{item.superset && <span className="session-superset-badge">Superset {item.superset}</span>}</h2>
                  <p>{exercise?.muscle ?? ''} · {item.sets[0]?.rest ?? 60} sec de repos</p>
                  {previousBest && <p className="previous-performance">Dernière fois : {previousSets.length} série{previousSets.length > 1 ? 's' : ''} · {previousBest.weight} kg × {previousBest.reps} reps</p>}
                </div>
                <span className="exercise-set-progress">{(loggedSets[exerciseIndex] ?? []).filter((set) => set.completed).length}/{item.sets.length}</span>
              </div>

              <div className="set-table">
                <div className="set-table-header"><span>SÉRIE</span><span>KG</span><span>REPS</span><span /></div>
                {item.sets.map((plan, setIndex) => {
                  const current = loggedSets[exerciseIndex]?.[setIndex]
                  return <div className={`set-row ${current?.completed ? 'set-completed' : ''}`} key={`${item.exerciseId}-${setIndex}`}>
                    <span className="set-number">{String(setIndex + 1).padStart(2, '0')}</span>
                    <label><input aria-label={`Charge série ${setIndex + 1}`} type="number" min="0" step="0.5" value={current?.weight ?? plan.weight} onChange={(event) => onChange(exerciseIndex, setIndex, 'weight', Number(event.target.value) || 0)} /><small>kg</small></label>
                    <label><input aria-label={`Répétitions série ${setIndex + 1}`} type="number" min="0" value={current?.reps ?? plan.reps} onChange={(event) => onChange(exerciseIndex, setIndex, 'reps', Number(event.target.value) || 0)} /></label>
                    <button className={`set-check ${current?.completed ? 'checked' : ''}`} aria-label={current?.completed ? 'Annuler la série terminée' : 'Valider la série'} aria-pressed={current?.completed ?? false} onClick={() => onToggle(exerciseIndex, setIndex)}><Check size={19} /></button>
                  </div>
                })}
              </div>

              {restSeconds !== null && <div className="rest-banner desktop-rest-banner"><Timer size={18} /><span>Repos en cours</span><strong>{mmss(restSeconds)}</strong><button onClick={() => onRestChange(null)}>Passer</button></div>}
            </section>
          })}
        </div>

        <div className="exercise-step-summary" aria-live="polite">
          Exercice {currentExerciseIndex + 1} sur {workout.exercises.length}
          <span>{completedCurrentSets} / {currentExercise?.sets.length ?? 0} séries terminées</span>
        </div>
        <div className="desktop-exercise-navigation">
          <button className="secondary-button" disabled={currentExerciseIndex === 0} onClick={() => navigateExercise(currentExerciseIndex - 1)}><ChevronLeft size={16} /> Exercice précédent</button>
          <button className="secondary-button" disabled={currentExerciseIndex >= workout.exercises.length - 1} onClick={() => navigateExercise(currentExerciseIndex + 1)}>Exercice suivant <ChevronRight size={16} /></button>
        </div>
        <button className="session-finish-wide" disabled={completedCount === 0} title={completedCount === 0 ? 'Valide au moins une série pour terminer.' : undefined} onClick={onFinish}>Terminer la séance <ArrowRight size={17} /></button>
      </main>

      <div className="mobile-session-controls">
        {restSeconds !== null && <div className="mobile-rest-banner"><Timer size={18} /><span>Repos</span><strong>{mmss(restSeconds)}</strong><button onClick={() => onRestChange(null)}>Passer</button></div>}
        <div className="mobile-exercise-navigation">
          <button aria-label="Exercice précédent" disabled={currentExerciseIndex === 0} onClick={() => navigateExercise(currentExerciseIndex - 1)}><ChevronLeft size={21} /></button>
          <div><strong>{String(currentExerciseIndex + 1).padStart(2, '0')} / {String(workout.exercises.length).padStart(2, '0')}</strong><span>{completedCurrentSets} / {currentExercise?.sets.length ?? 0} séries</span></div>
          <button aria-label="Exercice suivant" disabled={currentExerciseIndex >= workout.exercises.length - 1} onClick={() => navigateExercise(currentExerciseIndex + 1)}><ChevronRight size={21} /></button>
        </div>
        <button className="mobile-finish-button" onClick={onFinish} disabled={completedCount === 0}><Check size={18} /> Terminer la séance</button>
        {completedCount === 0 && <small className="mobile-finish-hint">Valide une série pour enregistrer ta séance.</small>}
      </div>
    </div>
  )
}
