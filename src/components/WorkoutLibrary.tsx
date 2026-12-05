import { useState } from 'react'
import { ArrowRight, CalendarDays, Copy, Dumbbell, Ellipsis, Heart, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import type { Exercise, Workout } from '../types'
import { exerciseCount, formatCount, formatRelative, typeColor } from '../utils'

export function WorkoutLibrary({
  workouts, filters, filter, query, onFilter, onSearch, onCreate, onOpen, onStart, onSchedule, onDuplicate, onDelete, onEdit,
}: {
  workouts: Workout[]
  filters: string[]
  filter: string
  query: string
  onFilter: (filter: string) => void
  onSearch: (query: string) => void
  onCreate: () => void
  onOpen: (workout: Workout) => void
  onStart: (workout: Workout) => void
  onSchedule: (workout: Workout) => void
  onDuplicate: (workout: Workout) => void
  onDelete: (id: string) => void
  onEdit: (workout: Workout) => void
}) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)

  return (
    <div className="content-wrap inner-page">
      <div className="welcome-row">
        <div><div className="eyebrow"><span className="eyebrow-line" /> TON ESPACE D’ENTRAÎNEMENT</div><h1>Mes séances<span className="heading-period">.</span></h1><p className="page-subtitle">Des plans qui te ressemblent, prêts quand tu l’es.</p></div>
        <button className="primary-button" onClick={onCreate}><Plus size={18} /> Créer une séance</button>
      </div>
      <div className="library-toolbar">
        <div className="filter-pills">
          {['Tout', ...filters].map((item) => <button key={item} className={`filter-pill ${filter === item ? 'selected' : ''}`} onClick={() => onFilter(item)}>{item}</button>)}
        </div>
        <label className="search-field"><Search size={17} /><input value={query} onChange={(event) => onSearch(event.target.value)} placeholder="Rechercher une séance" /><kbd>⌘ K</kbd></label>
      </div>
      {workouts.length > 0 ? <div className="workout-grid">
        {workouts.map((workout, index) => (
          <article className={`workout-card workout-card-${index % 4}`} key={workout.id}>
            <div className="workout-card-top">
              <span className={`type-pill ${typeColor(workout.type)}`}><span /> {workout.type}</span>
              <div className="workout-menu-wrap">
                <button className={`card-more ${openMenuId === workout.id ? 'menu-open' : ''}`} aria-label={`Options de séance ${workout.name}`} aria-expanded={openMenuId === workout.id} onClick={() => setOpenMenuId((current) => current === workout.id ? null : workout.id)}><Ellipsis size={18} /><span>Options</span></button>
                {openMenuId === workout.id && <div className="workout-menu" role="menu" aria-label={`Actions pour ${workout.name}`}>
                  <button role="menuitem" onClick={() => { setOpenMenuId(null); onEdit(workout) }}><Pencil size={14} /> Modifier la séance</button>
                  <button role="menuitem" onClick={() => { setOpenMenuId(null); onDuplicate(workout) }}><Copy size={14} /> Dupliquer la séance</button>
                  <button className="menu-delete" role="menuitem" onClick={() => { setOpenMenuId(null); onDelete(workout.id) }}><Trash2 size={14} /> Supprimer la séance</button>
                </div>}
              </div>
            </div>
            <button className="workout-card-main" onClick={() => onOpen(workout)}>
              <span className="workout-art-icon"><Dumbbell size={23} /></span><h3>{workout.name}</h3><p>{exerciseCount(workout.exercises.length)} <span>·</span> {formatCount(workout.exercises.reduce((total, item) => total + item.sets.length, 0), 'série')}</p>
            </button>
            <div className="workout-card-footer"><span>Modifiée {formatRelative(workout.updatedAt)}</span><div><button className="schedule-link" aria-label={`Planifier ${workout.name}`} onClick={() => onSchedule(workout)}><CalendarDays size={14} /> Planifier</button><button className="start-link" onClick={() => onStart(workout)}>Démarrer <ArrowRight size={15} /></button></div></div>
          </article>
        ))}
      </div> : <div className="empty-large"><div className="empty-graphic"><Dumbbell size={30} /></div><h3>Aucune séance trouvée</h3><p>Essaie une autre recherche ou crée ta première séance.</p><button className="primary-button" onClick={onCreate}><Plus size={17} /> Créer une séance</button></div>}
    </div>
  )
}

export function ExerciseLibrary({
  exercises, query, onSearch, onCreate, muscles, equipmentOptions, muscleFilter, equipmentFilter, favoritesOnly,
  onMuscleFilter, onEquipmentFilter, onToggleFavorites, onToggleFavorite, onEdit,
}: {
  exercises: Exercise[]
  query: string
  onSearch: (query: string) => void
  onCreate: () => void
  muscles: string[]
  equipmentOptions: string[]
  muscleFilter: string
  equipmentFilter: string
  favoritesOnly: boolean
  onMuscleFilter: (muscle: string) => void
  onEquipmentFilter: (equipment: string) => void
  onToggleFavorites: () => void
  onToggleFavorite: (exercise: Exercise) => void
  onEdit: (exercise: Exercise) => void
}) {
  return (
    <div className="content-wrap inner-page">
      <div className="welcome-row">
        <div><div className="eyebrow"><span className="eyebrow-line" /> TA BOÎTE À OUTILS</div><h1>Exercices<span className="heading-period">.</span></h1><p className="page-subtitle">Tous tes mouvements, au même endroit.</p></div>
        <button className="primary-button" onClick={onCreate}><Plus size={18} /> Ajouter un exercice</button>
      </div>
      <div className="library-toolbar exercise-toolbar">
        <div><strong>{exercises.length}</strong><span> exercices affichés</span></div>
        <div className="exercise-filter-controls">
          <label className="sr-only" htmlFor="muscle-filter">Filtrer par muscle</label>
          <select id="muscle-filter" value={muscleFilter} onChange={(event) => onMuscleFilter(event.target.value)}><option value="Tous">Tous les muscles</option>{muscles.map((muscle) => <option key={muscle}>{muscle}</option>)}</select>
          <label className="sr-only" htmlFor="equipment-filter">Filtrer par matériel</label>
          <select id="equipment-filter" value={equipmentFilter} onChange={(event) => onEquipmentFilter(event.target.value)}><option value="Tout">Tout le matériel</option>{equipmentOptions.map((equipment) => <option key={equipment}>{equipment}</option>)}</select>
          <button className={`favorite-filter ${favoritesOnly ? 'selected' : ''}`} aria-pressed={favoritesOnly} onClick={onToggleFavorites}><Heart size={14} /> Favoris</button>
          <label className="search-field"><Search size={17} /><input value={query} onChange={(event) => onSearch(event.target.value)} placeholder="Nom, muscle..." /></label>
        </div>
      </div>
      <div className="exercise-table">
        <div className="exercise-table-head"><span>EXERCICE</span><span>GROUPE MUSCULAIRE</span><span>MATÉRIEL</span><span>TYPE</span><span /></div>
        {exercises.map((exercise, index) => (
          <div className="exercise-row" key={exercise.id}>
            <span className="exercise-name"><span className={`exercise-number exercise-number-${index % 5}`}>{String(index + 1).padStart(2, '0')}</span><strong>{exercise.name}</strong></span>
            <span className="exercise-cell">{exercise.muscle}</span><span className="exercise-cell">{exercise.equipment}</span>
            <span><span className="category-tag">{exercise.category}</span></span>
            <div className="exercise-actions">
              <button className="edit-exercise-button" aria-label={`Modifier ${exercise.name}`} title="Modifier l’exercice" onClick={() => onEdit(exercise)}><Pencil size={15} /></button>
              <button className={`favorite-toggle ${exercise.favorite ? 'is-favorite' : ''}`} aria-label={exercise.favorite ? `Retirer ${exercise.name} des favoris` : `Ajouter ${exercise.name} aux favoris`} aria-pressed={exercise.favorite === true} onClick={() => onToggleFavorite(exercise)}><Heart size={17} fill={exercise.favorite ? 'currentColor' : 'none'} /></button>
            </div>
          </div>
        ))}
        {exercises.length === 0 && <div className="empty-state">Aucun exercice ne correspond à ta recherche.</div>}
      </div>
    </div>
  )
}
