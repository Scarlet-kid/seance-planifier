import { useEffect, useState } from 'react'
import { ArrowDownRight, ArrowRight, ArrowUpRight, CalendarDays, Clock3, Dumbbell, Flame, Plus, TrendingUp, Trophy, X } from 'lucide-react'
import type { AppData, HistoryEntry, Page, ScheduledSession, Workout } from '../types'
import { APP_LOADED_AT } from '../data'
import { estimatedMinutes, exerciseCount, formatCount, formatRelative, typeColor } from '../utils'

export function Dashboard({
  data,
  latest,
  weekSessions,
  weeklyGoal,
  totalVolume,
  greetingText,
  displayName,
  onCreate,
  onOpenWorkout,
  onStartWorkout,
  scheduledSessions,
  onSchedule,
  onCancelSchedule,
  onStartScheduled,
  onNavigate,
}: {
  data: AppData
  latest: HistoryEntry[]
  weekSessions: number
  weeklyGoal: number
  totalVolume: number
  greetingText: string
  displayName: string
  onCreate: () => void
  onOpenWorkout: (workout: Workout) => void
  onStartWorkout: (workout: Workout) => void
  scheduledSessions: ScheduledSession[]
  onSchedule: () => void
  onCancelSchedule: (session: ScheduledSession) => void
  onStartScheduled: (workout: Workout, session: ScheduledSession) => void
  onNavigate: (page: Page) => void
}) {
  const [now, setNow] = useState(APP_LOADED_AT)

  useEffect(() => {
    const refresh = () => setNow(Date.now())
    refresh()
    const timer = window.setInterval(refresh, 60_000)
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])

  const currentDate = new Date(now)
  const today = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(currentDate)
  const chartDays = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']
  const weekStart = new Date(currentDate)
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7))
  weekStart.setHours(0, 0, 0, 0)
  const dayCounts = chartDays.map((_, index) => latest.filter((entry) => {
    const date = new Date(entry.date)
    const entryDay = (date.getDay() + 6) % 7
    return date >= weekStart && entryDay === index
  }).length)
  const maxDay = Math.max(2, ...dayCounts)
  const recent = latest.slice(0, 3)
  const firstWorkout = data.workouts[0]
  const todayISO = new Intl.DateTimeFormat('fr-CA').format(currentDate)
  const currentTime = `${String(currentDate.getHours()).padStart(2, '0')}:${String(currentDate.getMinutes()).padStart(2, '0')}`
  const upcomingSessions = [...scheduledSessions]
    .filter((item) => item.date > todayISO || (item.date === todayISO && (!item.time || item.time >= currentTime)))
    .filter((item) => data.workouts.some((workout) => workout.id === item.workoutId))
    .sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? '').localeCompare(b.time ?? ''))
    .slice(0, 4)
  const nextScheduled = upcomingSessions[0]
  const scheduledWorkout = nextScheduled && data.workouts.find((workout) => workout.id === nextScheduled.workoutId)
  const featuredWorkout = scheduledWorkout ?? firstWorkout

  function displayScheduleDate(date: string) {
    return new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
      .format(new Date(`${date}T12:00:00`))
  }

  return (
    <div className="content-wrap">
      <div className="welcome-row">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" />{today}</div>
          <h1>{greetingText}, {displayName}<span className="heading-period">.</span></h1>
          <p className="page-subtitle">Le plan d’abord. La salle ensuite.</p>
        </div>
        <div className="dashboard-actions"><button className="secondary-button" onClick={onSchedule} disabled={data.workouts.length === 0}><CalendarDays size={16} /> Planifier</button><button className="primary-button" onClick={onCreate}><Plus size={18} strokeWidth={2.3} /> Préparer une séance</button></div>
      </div>

      <section className="hero-card">
        <div className="hero-copy">
          <span className="hero-kicker"><span /> PROCHAINE SÉANCE / {scheduledWorkout ? 'PLANIFIÉE' : 'PLAN PRÊT'}</span>
          <h2>{featuredWorkout?.name ?? 'Ta prochaine séance'}</h2>
          <p>{nextScheduled ? `Prévue le ${displayScheduleDate(nextScheduled.date)}${nextScheduled.time ? ` à ${nextScheduled.time}` : ''}.` : 'Chaque répétition a déjà sa place.'}</p>
          <div className="hero-meta">
            <span><Dumbbell size={15} /> {exerciseCount(featuredWorkout?.exercises.length ?? 0)}</span>
            <span><Clock3 size={15} /> Environ {featuredWorkout ? estimatedMinutes(featuredWorkout) : 0} min</span>
          </div>
          <button className="hero-button" disabled={!featuredWorkout} onClick={() => {
            if (!featuredWorkout) return
            if (nextScheduled && scheduledWorkout) onStartScheduled(scheduledWorkout, nextScheduled)
            else onStartWorkout(featuredWorkout)
          }}>
            Démarrer ma séance <ArrowRight size={17} />
          </button>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
          <div className="hero-sun"><Flame size={36} strokeWidth={1.4} /></div>
          <div className="hero-dumbbell"><span /><i /><span /></div>
          <div className="hero-art-word">LE<br />RYTHME.</div>
          <span className="hero-spark spark-one">✳</span><span className="hero-spark spark-two">✳</span>
        </div>
        <div className="hero-index">01 <span>/ 04</span></div>
      </section>

      <section className="stats-grid">
        <StatCard label="Séances cette semaine" value={String(weekSessions).padStart(2, '0')} suffix={`/ ${weeklyGoal}`} change="Objectif hebdomadaire" icon={<CalendarDays size={18} />} trend="up" />
        <StatCard label="Temps à la salle" value={String(latest.reduce((sum, item) => sum + item.duration, 0))} suffix="min" change="Toutes tes séances" icon={<Clock3 size={18} />} trend="neutral" />
        <StatCard label="Volume soulevé" value={totalVolume > 999 ? `${(totalVolume / 1000).toFixed(1)}` : String(totalVolume)} suffix={totalVolume > 999 ? 't' : 'kg'} change="Toutes tes séances" icon={<TrendingUp size={18} />} trend="up" />
        <StatCard label="Séries réalisées" value={String(latest.reduce((sum, item) => sum + item.sets.length, 0))} suffix="séries" change="Continue comme ça !" icon={<Trophy size={18} />} trend="up" />
      </section>

      <div className="dashboard-grid">
        <section className="panel activity-panel">
          <div className="section-heading">
            <div><h3>Ton activité</h3><p>Une semaine à la fois.</p></div>
            <button className="text-button" onClick={() => onNavigate('Progression')}>Voir progression <ArrowRight size={15} /></button>
          </div>
          <div className="chart-summary"><strong>{formatCount(weekSessions, 'séance')} <span>cette semaine</span></strong><span className="chart-period">Depuis lundi</span></div>
          <div className="weekly-chart">
            {chartDays.map((day, index) => (
              <div className="chart-column" key={day}>
                <div className="bar-track"><div className={`bar-fill ${dayCounts[index] > 0 ? 'has-activity' : ''}`} style={{ height: `${Math.max(8, dayCounts[index] / maxDay * 100)}%` }} /></div>
                <span className="chart-day">{day}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="panel focus-panel">
          <div className="section-heading">
            <div><h3>Cap de la semaine</h3><p>La régularité, pas la perfection.</p></div>
            <span className="focus-badge">OBJECTIF / {String(weeklyGoal).padStart(2, '0')}</span>
          </div>
          <div className="focus-stat"><strong>{weekSessions}<span>/{weeklyGoal}</span></strong><span>séances réalisées</span></div>
          <div className="focus-progress"><span style={{ width: `${Math.min(100, weekSessions / weeklyGoal * 100)}%` }} /></div>
          <p className="focus-message">{weekSessions >= weeklyGoal ? 'Objectif atteint. Belle régularité !' : `Encore ${Math.max(0, weeklyGoal - weekSessions)} séance${weeklyGoal - weekSessions > 1 ? 's' : ''} pour atteindre ton objectif.`}</p>
        </section>
      </div>

      <section className="upcoming-section">
        <div className="section-heading recent-heading"><div><h3>À venir</h3><p>Ton calendrier d’entraînement.</p></div><button className="text-button" onClick={onSchedule} disabled={data.workouts.length === 0}><Plus size={15} /> Planifier une séance</button></div>
        <div className="upcoming-list">
          {upcomingSessions.map((scheduled) => {
            const workout = data.workouts.find((item) => item.id === scheduled.workoutId)
            if (!workout) return null
            return <div className="upcoming-row" key={scheduled.id}>
              <span className={`recent-icon ${typeColor(workout.type)}`}><CalendarDays size={16} /></span>
              <span className="recent-title"><strong>{workout.name}</strong><small>{displayScheduleDate(scheduled.date)}{scheduled.time ? ` · ${scheduled.time}` : ''}</small></span>
              <button className="start-link" onClick={() => onStartScheduled(workout, scheduled)}>Démarrer <ArrowRight size={14} /></button>
              <button className="cancel-schedule" aria-label={`Annuler la planification de ${workout.name}`} onClick={() => onCancelSchedule(scheduled)}><X size={15} /></button>
            </div>
          })}
          {upcomingSessions.length === 0 && <div className="upcoming-empty"><CalendarDays size={19} /><span>Aucune séance prévue pour le moment.</span></div>}
        </div>
      </section>

      <section className="recent-section">
        <div className="section-heading recent-heading">
          <div><h3>Dernières séances</h3><p>Chaque entraînement compte.</p></div>
          <button className="text-button" onClick={() => onNavigate('Mes séances')}>Toutes mes séances <ArrowRight size={15} /></button>
        </div>
        <div className="recent-list">
          {recent.map((entry) => {
            const workout = data.workouts.find((item) => item.name === entry.workoutName)
            return (
              <button className="recent-row" key={entry.id} onClick={() => workout && onOpenWorkout(workout)}>
                <span className={`recent-icon ${typeColor(entry.type)}`}><Dumbbell size={17} /></span>
                <span className="recent-title"><strong>{entry.workoutName}</strong><small>{formatCount(entry.sets.length, 'série')} · {entry.duration} min</small></span>
                <span className="recent-date">{formatRelative(entry.date)}</span>
                <span className="recent-arrow"><ArrowRight size={17} /></span>
              </button>
            )
          })}
          {recent.length === 0 && <div className="empty-state">Tes séances terminées apparaîtront ici.</div>}
        </div>
      </section>
    </div>
  )
}

function StatCard({ label, value, suffix, change, icon, trend }: { label: string; value: string; suffix: string; change: string; icon: React.ReactNode; trend: 'up' | 'neutral' }) {
  return (
    <article className="stat-card">
      <div className="stat-card-top"><span>{label}</span><span className="stat-icon">{icon}</span></div>
      <div className="stat-value">{value}<small>{suffix}</small></div>
      <div className="stat-foot"><span className={trend === 'up' ? 'trend-positive' : 'trend-neutral'}>{trend === 'up' ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}</span>{change}</div>
    </article>
  )
}
