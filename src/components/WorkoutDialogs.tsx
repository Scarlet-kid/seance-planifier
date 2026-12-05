import { useState } from 'react'
import { Activity, ArrowLeftRight, ArrowRight, CalendarDays, Copy, Dumbbell, GripVertical, MoveDown, MoveUp, Pencil, Plus, Search, Timer, Trash2, X } from 'lucide-react'
import { SESSION_TYPES } from '../data'
import type { Exercise, PlannedSet, ScheduledSession, Workout, WorkoutExercise } from '../types'
import { exerciseCount, formatCount, typeColor } from '../utils'

export function WorkoutDetails({ workout, exercises, onClose, onStart, onDuplicate, onEdit, onDelete }: {
  workout: Workout
  exercises: Exercise[]
  onClose: () => void
  onStart: () => void
  onDuplicate: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <div className="overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="side-panel workout-detail-panel">
        <div className="side-panel-top"><span className="eyebrow">DÉTAIL DE LA SÉANCE</span><button className="icon-button" onClick={onClose} aria-label="Fermer"><X size={20} /></button></div>
        <span className={`type-pill ${typeColor(workout.type)}`}><i />{workout.type}</span>
        <h2>{workout.name}</h2><p className="detail-intro">{exerciseCount(workout.exercises.length)} · {formatCount(workout.exercises.reduce((total, item) => total + item.sets.length, 0), 'série')}</p>
        <div className="detail-exercises">{workout.exercises.map((item, index) => {
          const exercise = exercises.find((candidate) => candidate.id === item.exerciseId)
          return <div className="detail-exercise" key={`${item.exerciseId}-${index}`}><span className="detail-exercise-index">{String(index + 1).padStart(2, '0')}</span><div><strong>{exercise?.name ?? 'Exercice'}</strong><small>{exercise?.muscle ?? ''} · {item.sets.length} séries{item.superset ? ` · Superset ${item.superset}` : ''}</small></div><span className="detail-prescription">{item.sets[0]?.reps ?? 0} reps</span></div>
        })}</div>
        <div className="detail-actions"><button className="primary-button full-button" onClick={onStart}><Activity size={18} /> Démarrer la séance</button><button className="secondary-button full-button" onClick={onEdit}><Pencil size={15} /> Modifier la séance</button><button className="secondary-button full-button" onClick={onDuplicate}><Copy size={15} /> Dupliquer cette séance</button><button className="danger-button full-button" onClick={onDelete}><Trash2 size={15} /> Supprimer la séance</button></div>
      </section>
    </div>
  )
}

export function WorkoutForm({ exercises, initialWorkout, onClose, onSave }: {
  exercises: Exercise[]
  initialWorkout: Workout | null
  onClose: () => void
  onSave: (workout: Omit<Workout, 'id' | 'updatedAt'>) => void
}) {
  const [name, setName] = useState(() => initialWorkout?.name ?? '')
  const [type, setType] = useState(() => initialWorkout && SESSION_TYPES.includes(initialWorkout.type) ? initialWorkout.type : initialWorkout ? 'Personnalisé' : 'Push')
  const [customType, setCustomType] = useState(() => initialWorkout && !SESSION_TYPES.includes(initialWorkout.type) ? initialWorkout.type : '')
  const [selected, setSelected] = useState<WorkoutExercise[]>(() => initialWorkout?.exercises.map((item) => ({
    ...item,
    sets: item.sets.map((set) => ({ ...set })),
  })) ?? [])
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null)
  const [alternativeIndex, setAlternativeIndex] = useState<number | null>(null)
  const matches = exercises.filter((exercise) => `${exercise.name} ${exercise.muscle}`.toLocaleLowerCase('fr').includes(search.toLocaleLowerCase('fr')))

  function moveExercise(from: number, to: number) {
    setSelected((current) => {
      if (to < 0 || to >= current.length || from === to) return current
      const reordered = [...current]
      const [moved] = reordered.splice(from, 1)
      if (moved) reordered.splice(to, 0, moved)
      return reordered
    })
  }

  function replaceExercise(index: number, exerciseId: string) {
    setSelected((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, exerciseId } : item))
    setAlternativeIndex(null)
  }

  function addExercise(exercise: Exercise) {
    if (selected.some((item) => item.exerciseId === exercise.id)) return
    setSelected((current) => [...current, { exerciseId: exercise.id, sets: [{ reps: 10, weight: 0, rest: 90 }, { reps: 10, weight: 0, rest: 90 }, { reps: 10, weight: 0, rest: 90 }] }])
    setSearch('')
  }

  function updatePlan(index: number, field: keyof PlannedSet, value: number) {
    setSelected((current) => current.map((item, itemIndex) => itemIndex !== index ? item : {
      ...item,
      sets: item.sets.map((set) => ({ ...set, [field]: value })),
    }))
  }

  function toggleSuperset(index: number) {
    setSelected((current) => {
      const selectedItem = current[index]
      if (!selectedItem) return current
      if (selectedItem.superset) {
        return current.map((item) => item.superset === selectedItem.superset ? { ...item, superset: undefined } : item)
      }
      const groups = Array.from(new Set(current.map((item) => item.superset).filter((group): group is string => Boolean(group))))
      const group = groups.find((candidate) => current.filter((item) => item.superset === candidate).length < 2)
        ?? String.fromCharCode(65 + groups.length)
      return current.map((item, itemIndex) => itemIndex === index ? { ...item, superset: group } : item)
    })
  }

  return (
    <div className="overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="modal workout-form-modal">
        <div className="modal-header"><div><span className="eyebrow">{initialWorkout ? 'MODIFICATION DU PLAN' : 'NOUVEAU PLAN'}</span><h2>{initialWorkout ? 'Modifie ta séance' : 'Compose ta séance'}<span className="heading-period">.</span></h2></div><button className="icon-button" onClick={onClose} aria-label="Fermer"><X size={20} /></button></div>
        <div className="form-grid">
          <label className="form-field form-field-wide"><span>Nom de la séance</span><input autoFocus value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex. Push — volume & contrôle" /></label>
          <label className="form-field"><span>Type</span><select value={type} onChange={(event) => setType(event.target.value)}>{SESSION_TYPES.map((item) => <option key={item}>{item}</option>)}</select></label>
          {type === 'Personnalisé' && <label className="form-field"><span>Nom du type personnalisé</span><input value={customType} onChange={(event) => setCustomType(event.target.value)} placeholder="Ex. Hyrox, mobilité..." /></label>}
          <div className="form-field"><span>Ajouter des exercices</span><div className="exercise-picker"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Chercher un exercice..." /></div>
            {search && <div className="picker-results">{matches.slice(0, 5).map((exercise) => <button key={exercise.id} onClick={() => addExercise(exercise)}>{exercise.name}<small>{exercise.muscle}</small><Plus size={15} /></button>)}{matches.length === 0 && <p>Aucun exercice trouvé.</p>}</div>}
          </div>
        </div>
        <div className="selected-exercises">
          <div className="selected-heading"><span>EXERCICES DE LA SÉANCE</span><span>{selected.length} sélectionné{selected.length > 1 ? 's' : ''}</span></div>
          {selected.map((item, index) => {
            const exercise = exercises.find((candidate) => candidate.id === item.exerciseId)
            return <div
              className={`selected-exercise-row ${draggedIndex === index ? 'is-dragging' : ''}`}
              key={item.exerciseId}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault()
                if (draggedIndex !== null) moveExercise(draggedIndex, index)
                setDraggedIndex(null)
              }}
            >
              <button
                className="exercise-drag-handle"
                draggable
                aria-label={`Déplacer ${exercise?.name}`}
                title="Glisser pour réorganiser"
                onDragStart={() => setDraggedIndex(index)}
                onDragEnd={() => setDraggedIndex(null)}
              ><GripVertical size={15} /></button>
              <span className="selected-index">{String(index + 1).padStart(2, '0')}</span>
              <div className="selected-exercise-title"><strong>{exercise?.name ?? 'Exercice'}</strong><button className={`superset-toggle ${item.superset ? 'is-grouped' : ''}`} onClick={() => toggleSuperset(index)}>{item.superset ? `Superset ${item.superset}` : '+ superset'}</button><button className="alternative-toggle" aria-expanded={alternativeIndex === index} disabled={exercises.length <= selected.length} onClick={() => setAlternativeIndex((current) => current === index ? null : index)}><ArrowLeftRight size={11} /> Alternative</button></div>
              <div className="selected-order-actions">
                <button aria-label={`Monter ${exercise?.name}`} disabled={index === 0} onClick={() => moveExercise(index, index - 1)}><MoveUp size={13} /></button>
                <button aria-label={`Descendre ${exercise?.name}`} disabled={index === selected.length - 1} onClick={() => moveExercise(index, index + 1)}><MoveDown size={13} /></button>
              </div>
              <button className="remove-selected-exercise" aria-label={`Retirer ${exercise?.name}`} onClick={() => setSelected((current) => current.filter((_, entryIndex) => entryIndex !== index))}><X size={16} /></button>
              <div className="selected-prescriptions"><label><input aria-label={`Nombre de séries pour ${exercise?.name}`} type="number" min="1" max="20" value={item.sets.length} onChange={(event) => setSelected((current) => current.map((entry, entryIndex) => {
              if (entryIndex !== index) return entry
              const count = Math.max(1, Math.min(20, Number(event.target.value) || 1))
              const sets = Array.from({ length: count }, (_, setIndex) => entry.sets[setIndex] ?? { reps: 10, weight: 0, rest: 90 })
              return { ...entry, sets }
            }))} /> séries</label><label><input aria-label={`Répétitions pour ${exercise?.name}`} type="number" min="1" value={item.sets[0]?.reps ?? 10} onChange={(event) => updatePlan(index, 'reps', Math.max(1, Number(event.target.value) || 1))} /> reps</label><label><input aria-label={`Charge pour ${exercise?.name}`} type="number" min="0" step="0.5" value={item.sets[0]?.weight ?? 0} onChange={(event) => updatePlan(index, 'weight', Math.max(0, Number(event.target.value) || 0))} /> kg</label><label><input aria-label={`Repos pour ${exercise?.name}`} type="number" min="0" step="15" value={item.sets[0]?.rest ?? 90} onChange={(event) => updatePlan(index, 'rest', Math.max(0, Number(event.target.value) || 0))} /> sec</label></div>
              {alternativeIndex === index && <select className="alternative-picker" aria-label={`Choisir une alternative à ${exercise?.name}`} value="" onChange={(event) => replaceExercise(index, event.target.value)}>
                <option value="">Choisir un exercice de remplacement</option>
                {exercises
                  .filter((candidate) => candidate.id !== item.exerciseId && !selected.some((other, otherIndex) => otherIndex !== index && other.exerciseId === candidate.id))
                  .sort((a, b) => Number(b.muscle === exercise?.muscle) - Number(a.muscle === exercise?.muscle) || Number(b.category === exercise?.category) - Number(a.category === exercise?.category))
                  .map((candidate) => <option key={candidate.id} value={candidate.id}>{candidate.name} · {candidate.muscle}</option>)}
              </select>}
            </div>
          })}
          {selected.length === 0 && <div className="selected-empty"><Dumbbell size={21} /><span>Ajoute tes exercices pour construire ton plan.</span></div>}
        </div>
        {error && <p className="form-error">{error}</p>}
        <div className="modal-footer"><span><Timer size={15} /> Modifiable à tout moment</span><div><button className="secondary-button" onClick={onClose}>Annuler</button><button className="primary-button" onClick={() => {
          if (!name.trim()) { setError('Donne un nom à ta séance pour continuer.'); return }
          if (selected.length === 0) { setError('Ajoute au moins un exercice à la séance.'); return }
          if (type === 'Personnalisé' && !customType.trim()) { setError('Donne un nom à ton type de séance.'); return }
          onSave({ name: name.trim(), type: type === 'Personnalisé' ? customType.trim() : type, exercises: selected })
        }}>{initialWorkout ? 'Enregistrer les modifications' : 'Enregistrer la séance'} <ArrowRight size={16} /></button></div></div>
      </section>
    </div>
  )
}

export function ExerciseForm({ initialExercise, onClose, onSave }: {
  initialExercise?: Exercise | null
  onClose: () => void
  onSave: (exercise: Omit<Exercise, 'id'>) => void
}) {
  const [name, setName] = useState(initialExercise?.name ?? '')
  const [muscle, setMuscle] = useState(initialExercise?.muscle ?? '')
  const [equipment, setEquipment] = useState(initialExercise?.equipment ?? '')
  const [category, setCategory] = useState<Exercise['category']>(initialExercise?.category ?? 'Musculation')
  const [error, setError] = useState('')
  return (
    <div className="overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="modal exercise-form-modal">
        <div className="modal-header"><div><span className="eyebrow">TON CATALOGUE</span><h2>{initialExercise ? 'Modifier l’exercice' : 'Ajouter un exercice'}<span className="heading-period">.</span></h2></div><button className="icon-button" onClick={onClose} aria-label="Fermer"><X size={20} /></button></div>
        <div className="form-grid">
          <label className="form-field form-field-wide"><span>Nom de l’exercice</span><input autoFocus value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex. Développé militaire" /></label>
          <label className="form-field"><span>Groupe musculaire</span><input value={muscle} onChange={(event) => setMuscle(event.target.value)} placeholder="Ex. Épaules" /></label>
          <label className="form-field"><span>Matériel</span><input value={equipment} onChange={(event) => setEquipment(event.target.value)} placeholder="Ex. Barre, haltères..." /></label>
          <label className="form-field form-field-wide"><span>Type d’exercice</span><select value={category} onChange={(event) => setCategory(event.target.value as Exercise['category'])}><option>Musculation</option><option>Cardio</option><option>Mobilité</option></select></label>
        </div>
        {error && <p className="form-error">{error}</p>}
        <div className="modal-footer"><span>{initialExercise ? 'Modifie les informations du mouvement.' : 'Ajoute tes mouvements favoris.'}</span><div><button className="secondary-button" onClick={onClose}>Annuler</button><button className="primary-button" onClick={() => {
          if (!name.trim() || !muscle.trim()) { setError('Renseigne au minimum le nom et le groupe musculaire.'); return }
          onSave({ name: name.trim(), muscle: muscle.trim(), equipment: equipment.trim() || 'Non précisé', category })
        }}>{initialExercise ? 'Enregistrer les modifications' : 'Ajouter au catalogue'} <ArrowRight size={16} /></button></div></div>
      </section>
    </div>
  )
}

function localDateInputValue(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function ScheduleForm({ workouts, initialWorkoutId, onClose, onSave }: {
  workouts: Workout[]
  initialWorkoutId: string
  onClose: () => void
  onSave: (session: Omit<ScheduledSession, 'id'>) => void
}) {
  const [today] = useState(() => localDateInputValue(new Date()))
  const [workoutId, setWorkoutId] = useState(initialWorkoutId || workouts[0]?.id || '')
  const [date, setDate] = useState(today)
  const [time, setTime] = useState('')
  const [error, setError] = useState('')

  return (
    <div className="overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="modal schedule-form-modal">
        <div className="modal-header"><div><span className="eyebrow">TON CALENDRIER</span><h2>Planifier une séance<span className="heading-period">.</span></h2></div><button className="icon-button" onClick={onClose} aria-label="Fermer"><X size={20} /></button></div>
        {workouts.length > 0 ? <>
          <div className="form-grid">
            <label className="form-field form-field-wide"><span>Séance</span><select value={workoutId} onChange={(event) => setWorkoutId(event.target.value)}>{workouts.map((workout) => <option key={workout.id} value={workout.id}>{workout.name}</option>)}</select></label>
            <label className="form-field"><span>Date prévue</span><input type="date" min={today} value={date} onChange={(event) => setDate(event.target.value)} /></label>
            <label className="form-field"><span>Heure <small>(facultative)</small></span><input type="time" value={time} onChange={(event) => setTime(event.target.value)} /></label>
          </div>
          {error && <p className="form-error">{error}</p>}
          <div className="modal-footer"><span><CalendarDays size={15} /> Ta séance sera visible sur l’accueil.</span><div><button className="secondary-button" onClick={onClose}>Annuler</button><button className="primary-button" onClick={() => {
            const currentTime = new Date().toTimeString().slice(0, 5)
            if (!workoutId || !date || date < today || (date === today && time && time < currentTime)) {
              setError(date === today && time && time < currentTime
                ? 'Choisis une heure future pour une séance prévue aujourd’hui.'
                : 'Choisis une séance et une date à partir d’aujourd’hui.')
              return
            }
            onSave({ workoutId, date, ...(time ? { time } : {}) })
          }}>Ajouter au calendrier <ArrowRight size={16} /></button></div></div>
        </> : <div className="empty-large"><div className="empty-graphic"><CalendarDays size={25} /></div><h3>Aucune séance à planifier</h3><p>Crée d’abord un plan d’entraînement.</p></div>}
      </section>
    </div>
  )
}
