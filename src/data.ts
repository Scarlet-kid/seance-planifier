import type { AppData, StoredAppData } from './types'

export const STORAGE_KEY = 'tempo-training-data-v1'
export const APP_LOADED_AT = Date.now()
export const SESSION_TYPES = ['Push', 'Pull', 'Jambes', 'Abdos', 'Cardio', 'Personnalisé']

export const starterData: AppData = {
  exercises: [
    { id: 'ex-1', name: 'Développé couché', muscle: 'Pectoraux', equipment: 'Barre', category: 'Musculation' },
    { id: 'ex-2', name: 'Développé incliné haltères', muscle: 'Pectoraux', equipment: 'Haltères', category: 'Musculation' },
    { id: 'ex-3', name: 'Élévations latérales', muscle: 'Épaules', equipment: 'Haltères', category: 'Musculation' },
    { id: 'ex-4', name: 'Extension triceps à la poulie', muscle: 'Triceps', equipment: 'Poulie', category: 'Musculation' },
    { id: 'ex-5', name: 'Tractions', muscle: 'Dos', equipment: 'Poids du corps', category: 'Musculation' },
    { id: 'ex-6', name: 'Rowing barre', muscle: 'Dos', equipment: 'Barre', category: 'Musculation' },
    { id: 'ex-7', name: 'Curl biceps', muscle: 'Biceps', equipment: 'Haltères', category: 'Musculation' },
    { id: 'ex-8', name: 'Squat', muscle: 'Quadriceps', equipment: 'Barre', category: 'Musculation' },
    { id: 'ex-9', name: 'Soulevé de terre roumain', muscle: 'Ischio-jambiers', equipment: 'Barre', category: 'Musculation' },
    { id: 'ex-10', name: 'Hip thrust', muscle: 'Fessiers', equipment: 'Barre', category: 'Musculation' },
    { id: 'ex-11', name: 'Gainage', muscle: 'Abdominaux', equipment: 'Poids du corps', category: 'Musculation' },
    { id: 'ex-12', name: 'Course sur tapis', muscle: 'Cardio', equipment: 'Tapis de course', category: 'Cardio' },
  ],
  workouts: [
    {
      id: 'wo-1',
      name: 'Push — haut du corps',
      type: 'Push',
      updatedAt: new Date().toISOString(),
      exercises: [
        { exerciseId: 'ex-1', sets: [{ reps: 8, weight: 60, rest: 120 }, { reps: 8, weight: 60, rest: 120 }, { reps: 8, weight: 60, rest: 120 }, { reps: 8, weight: 60, rest: 120 }] },
        { exerciseId: 'ex-2', sets: [{ reps: 10, weight: 20, rest: 90 }, { reps: 10, weight: 20, rest: 90 }, { reps: 10, weight: 20, rest: 90 }] },
        { exerciseId: 'ex-3', sets: [{ reps: 15, weight: 8, rest: 60 }, { reps: 15, weight: 8, rest: 60 }, { reps: 15, weight: 8, rest: 60 }] },
        { exerciseId: 'ex-4', sets: [{ reps: 12, weight: 20, rest: 60 }, { reps: 12, weight: 20, rest: 60 }, { reps: 12, weight: 20, rest: 60 }] },
      ],
    },
    {
      id: 'wo-2',
      name: 'Pull — dos & bras',
      type: 'Pull',
      updatedAt: new Date().toISOString(),
      exercises: [
        { exerciseId: 'ex-5', sets: [{ reps: 8, weight: 0, rest: 120 }, { reps: 8, weight: 0, rest: 120 }, { reps: 8, weight: 0, rest: 120 }] },
        { exerciseId: 'ex-6', sets: [{ reps: 10, weight: 45, rest: 90 }, { reps: 10, weight: 45, rest: 90 }, { reps: 10, weight: 45, rest: 90 }] },
        { exerciseId: 'ex-7', sets: [{ reps: 12, weight: 10, rest: 60 }, { reps: 12, weight: 10, rest: 60 }, { reps: 12, weight: 10, rest: 60 }] },
      ],
    },
    {
      id: 'wo-3',
      name: 'Jambes — force',
      type: 'Jambes',
      updatedAt: new Date().toISOString(),
      exercises: [
        { exerciseId: 'ex-8', sets: [{ reps: 6, weight: 80, rest: 180 }, { reps: 6, weight: 80, rest: 180 }, { reps: 6, weight: 80, rest: 180 }, { reps: 6, weight: 80, rest: 180 }] },
        { exerciseId: 'ex-9', sets: [{ reps: 10, weight: 50, rest: 120 }, { reps: 10, weight: 50, rest: 120 }, { reps: 10, weight: 50, rest: 120 }] },
        { exerciseId: 'ex-10', sets: [{ reps: 12, weight: 60, rest: 90 }, { reps: 12, weight: 60, rest: 90 }, { reps: 12, weight: 60, rest: 90 }] },
      ],
    },
    {
      id: 'wo-4',
      name: 'Abdos & gainage',
      type: 'Abdos',
      updatedAt: new Date().toISOString(),
      exercises: [
        { exerciseId: 'ex-11', sets: [{ reps: 45, weight: 0, rest: 45 }, { reps: 45, weight: 0, rest: 45 }, { reps: 45, weight: 0, rest: 45 }] },
      ],
    },
  ],
  history: [
    { id: 'h-1', workoutName: 'Push — haut du corps', type: 'Push', date: new Date(Date.now() - 86400000 * 1).toISOString(), duration: 54, sets: [{ exerciseName: 'Développé couché', reps: 8, weight: 60 }, { exerciseName: 'Développé couché', reps: 8, weight: 60 }, { exerciseName: 'Élévations latérales', reps: 15, weight: 8 }] },
    { id: 'h-2', workoutName: 'Pull — dos & bras', type: 'Pull', date: new Date(Date.now() - 86400000 * 3).toISOString(), duration: 48, sets: [{ exerciseName: 'Rowing barre', reps: 10, weight: 45 }, { exerciseName: 'Tractions', reps: 8, weight: 0 }] },
    { id: 'h-3', workoutName: 'Jambes — force', type: 'Jambes', date: new Date(Date.now() - 86400000 * 5).toISOString(), duration: 62, sets: [{ exerciseName: 'Squat', reps: 6, weight: 80 }, { exerciseName: 'Squat', reps: 6, weight: 80 }] },
    { id: 'h-4', workoutName: 'Push — haut du corps', type: 'Push', date: new Date(Date.now() - 86400000 * 8).toISOString(), duration: 52, sets: [{ exerciseName: 'Développé couché', reps: 8, weight: 57.5 }, { exerciseName: 'Développé couché', reps: 8, weight: 57.5 }] },
    { id: 'h-5', workoutName: 'Pull — dos & bras', type: 'Pull', date: new Date(Date.now() - 86400000 * 10).toISOString(), duration: 47, sets: [{ exerciseName: 'Rowing barre', reps: 10, weight: 42.5 }] },
  ],
  scheduledSessions: [],
  preferences: { displayName: '', weeklyGoal: 4 },
}

export function readData(): AppData {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) return starterData
    const parsed: unknown = JSON.parse(stored)
    if (isAppData(parsed)) return normalizeAppData(parsed)
    throw new Error('Les données enregistrées ne sont pas au format attendu.')
  } catch (error) {
    console.error('Impossible de lire les données d’entraînement.', error)
    return starterData
  }
}

export function isAppData(value: unknown): value is StoredAppData {
  return typeof value === 'object' &&
    value !== null &&
    'exercises' in value &&
    'workouts' in value &&
    'history' in value &&
    Array.isArray(value.exercises) &&
    Array.isArray(value.workouts) &&
    Array.isArray(value.history)
}

export function normalizeAppData(value: StoredAppData): AppData {
  const weeklyGoal = value.preferences?.weeklyGoal
  return {
    exercises: value.exercises.map((exercise) => ({ ...exercise, favorite: exercise.favorite === true })),
    workouts: value.workouts,
    history: value.history,
    scheduledSessions: Array.isArray(value.scheduledSessions) ? value.scheduledSessions : [],
    preferences: {
      displayName: typeof value.preferences?.displayName === 'string' ? value.preferences.displayName : '',
      weeklyGoal: typeof weeklyGoal === 'number' && Number.isInteger(weeklyGoal) && weeklyGoal >= 1 && weeklyGoal <= 14
        ? weeklyGoal
        : 4,
    },
  }
}

export function uid() {
  return crypto.randomUUID()
}
