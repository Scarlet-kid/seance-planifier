import { useState } from 'react'
import { ArrowUpRight, Trash2 } from 'lucide-react'
import type { AppData, HistoryEntry } from '../types'
import { formatDate, typeColor } from '../utils'

export function Progress({ data, latest, onDeleteHistory }: { data: AppData; latest: HistoryEntry[]; onDeleteHistory: (id: string) => void }) {
  const [now] = useState(() => Date.now())
  const [period, setPeriod] = useState('all')
  const [typeFilter, setTypeFilter] = useState('Tout')
  const types = Array.from(new Set(data.history.map((entry) => entry.type))).sort((a, b) => a.localeCompare(b, 'fr'))
  const cutoff = new Date(now)
  if (period !== 'all') cutoff.setDate(cutoff.getDate() - Number(period))
  const filteredHistory = latest.filter((entry) => (
    (period === 'all' || new Date(entry.date).getTime() >= cutoff.getTime()) &&
    (typeFilter === 'Tout' || entry.type === typeFilter)
  ))
  const workoutCounts = Array.from(new Set(filteredHistory.map((entry) => entry.type)))
    .map((type) => ({ type, count: filteredHistory.filter((entry) => entry.type === type).length }))
    .filter((item) => item.count > 0)
  const exerciseNames = Array.from(new Set(filteredHistory.flatMap((entry) => entry.sets.map((set) => set.exerciseName))))
  const [selectedExercise, setSelectedExercise] = useState(exerciseNames[0] ?? '')
  const activeExercise = exerciseNames.includes(selectedExercise) ? selectedExercise : exerciseNames[0] ?? ''
  const progressEntries = [...filteredHistory]
    .reverse()
    .flatMap((entry) => entry.sets.filter((set) => set.exerciseName === activeExercise).map((set) => ({ ...set, date: entry.date })))
  const maxVolume = Math.max(1, ...progressEntries.map((entry) => entry.weight * entry.reps))
  const bars = progressEntries.slice(-8)
  const best = progressEntries.reduce<{ weight: number; reps: number } | null>((record, entry) => (
    !record || entry.weight * entry.reps > record.weight * record.reps ? entry : record
  ), null)

  return (
    <div className="content-wrap inner-page">
      <div className="welcome-row">
        <div><div className="eyebrow"><span className="eyebrow-line" /> TON CHEMIN PARCOURU</div><h1>Progression<span className="heading-period">.</span></h1><p className="page-subtitle">Tes efforts, mis en perspective.</p></div>
        <div className="progress-filters">
          <label><span className="sr-only">Période de l’historique</span><select value={period} onChange={(event) => setPeriod(event.target.value)}><option value="all">Toute période</option><option value="30">30 derniers jours</option><option value="90">90 derniers jours</option></select></label>
          <label><span className="sr-only">Type de séance</span><select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}><option value="Tout">Tous les types</option>{types.map((type) => <option key={type}>{type}</option>)}</select></label>
        </div>
      </div>
      <section className="progress-overview">
        <div><span className="progress-label">SÉANCES TERMINÉES</span><strong>{filteredHistory.length}<small> séances au total</small></strong><span className="progress-note"><span className="trend-positive"><ArrowUpRight size={14} /> Belle régularité</span> · continue comme ça</span></div>
        <div><span className="progress-label">TEMPS D’ENTRAÎNEMENT</span><strong>{Math.floor(filteredHistory.reduce((sum, entry) => sum + entry.duration, 0) / 60)}<small> h {filteredHistory.reduce((sum, entry) => sum + entry.duration, 0) % 60} min</small></strong><span className="progress-note">Chaque minute compte.</span></div>
        <div><span className="progress-label">MEILLEURE SÉRIE</span><strong>{best?.weight ?? '—'}<small> kg · {best?.reps ?? '—'} reps</small></strong><span className="progress-note">{activeExercise || 'Enregistre une séance pour commencer'}</span></div>
      </section>
      <div className="progress-grid">
        <section className="panel progress-chart-panel">
          <div className="section-heading"><div><h3>Évolution par exercice</h3><p>Volume par série au fil du temps.</p></div><select className="exercise-select" value={activeExercise} onChange={(event) => setSelectedExercise(event.target.value)} disabled={exerciseNames.length === 0}>{exerciseNames.map((name) => <option key={name}>{name}</option>)}</select></div>
          <div className="progress-chart">
            {bars.map((entry, index) => <div className="progress-bar-column" key={`${entry.date}-${index}`}><span className="bar-value">{entry.weight}×{entry.reps}</span><div className={`progress-bar ${index === bars.length - 1 ? 'current' : ''}`} title={`${entry.weight} kg × ${entry.reps} reps`} style={{ height: `${Math.max(6, entry.weight * entry.reps / maxVolume * 100)}%` }} /><span className="bar-caption">{formatDate(entry.date).split(' ')[1]}</span></div>)}
            {bars.length === 0 && <div className="empty-state">Aucune donnée pour cet exercice. Termine une séance pour commencer le suivi.</div>}
          </div>
          <div className="chart-legend"><span /> Volume par série · kg × reps</div>
        </section>
        <section className="panel breakdown-panel">
          <div className="section-heading"><div><h3>Répartition</h3><p>Tes entraînements par type.</p></div></div>
          <div className="breakdown-list">{workoutCounts.map((item) => (
            <div className="breakdown-item" key={item.type}><span className={`breakdown-dot ${typeColor(item.type)}`} /><span className="breakdown-name">{item.type}</span><span className="breakdown-track"><i style={{ width: `${item.count / Math.max(1, filteredHistory.length) * 100}%` }} /></span><strong>{item.count}</strong></div>
          ))}
            {workoutCounts.length === 0 && <div className="empty-state">Tes entraînements apparaîtront ici.</div>}
          </div>
          <div className="breakdown-total"><span>Total entraînements</span><strong>{filteredHistory.length}</strong></div>
        </section>
      </div>
      <section className="recent-section history-section"><div className="section-heading recent-heading"><div><h3>Historique</h3><p>Toutes tes séances, sans rien oublier.</p></div></div><div className="history-table">
        <div className="history-head"><span>SÉANCE</span><span>DATE</span><span>DURÉE</span><span>SÉRIES</span><span>TYPE</span><span /></div>
        {filteredHistory.map((entry) => <div className="history-row" key={entry.id}><strong>{entry.workoutName}</strong><span>{formatDate(entry.date)}</span><span>{entry.duration} min</span><span>{entry.sets.length}</span><span><span className={`type-pill ${typeColor(entry.type)}`}><i />{entry.type}</span></span><button className="history-delete" aria-label={`Supprimer ${entry.workoutName} du ${formatDate(entry.date)}`} title="Supprimer de l’historique" onClick={() => onDeleteHistory(entry.id)}><Trash2 size={15} /><span>Supprimer</span></button></div>)}
        {filteredHistory.length === 0 && <div className="empty-state">Aucun entraînement pour ces filtres.</div>}
      </div></section>
    </div>
  )
}
