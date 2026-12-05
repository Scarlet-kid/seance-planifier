import { SESSION_TYPES } from './data'
import type { SessionType, Workout } from './types'

export function formatRelative(date: string) {
  const days = Math.floor((Date.now() - new Date(date).getTime()) / 86400000)
  if (days < 1) return "Aujourd’hui"
  if (days === 1) return 'Hier'
  if (days < 7) return `Il y a ${days} jours`
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' }).format(new Date(date))
}

export function formatDate(date: string) {
  return new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(date))
}

export function estimatedMinutes(workout: Workout) {
  const sets = workout.exercises.reduce((total, item) => total + item.sets.length, 0)
  const restMinutes = workout.exercises.reduce((total, item) => (
    total + item.sets.reduce((setTotal, set) => setTotal + set.rest, 0) / 60
  ), 0)
  return Math.max(1, Math.round(sets * 0.75 + restMinutes + workout.exercises.length * 2))
}

export function exerciseCount(count: number) {
  return formatCount(count, 'exercice')
}

export function formatCount(count: number, singular: string, plural = `${singular}s`) {
  return `${count} ${count > 1 ? plural : singular}`
}

export function normalizeSearchText(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('fr').trim()
}

export function typeColor(type: SessionType) {
  const knownType = SESSION_TYPES.includes(type) ? type : 'Personnalisé'
  return `type-${knownType.toLowerCase()}`
}
