export type SessionType = string
export type Page = 'Accueil' | 'Mes séances' | 'Exercices' | 'Progression'

export type Exercise = {
  id: string
  name: string
  muscle: string
  equipment: string
  category: 'Musculation' | 'Cardio' | 'Mobilité'
  favorite?: boolean
}

export type PlannedSet = { reps: number; weight: number; rest: number }
export type WorkoutExercise = { exerciseId: string; sets: PlannedSet[]; superset?: string }
export type Workout = {
  id: string
  name: string
  type: SessionType
  exercises: WorkoutExercise[]
  updatedAt: string
}
export type LoggedSet = { reps: number; weight: number; completed: boolean }
export type HistoryEntry = {
  id: string
  workoutName: string
  type: SessionType
  date: string
  duration: number
  sets: { exerciseName: string; reps: number; weight: number }[]
}
export type ScheduledSession = { id: string; workoutId: string; date: string; time?: string }
export type UserPreferences = { displayName: string; weeklyGoal: number }
export type ActiveSessionDraft = {
  workoutId: string
  startedAt: number
  savedAt: number
  loggedSets: LoggedSet[][]
  restUntil: number | null
}
export type AppData = {
  exercises: Exercise[]
  workouts: Workout[]
  history: HistoryEntry[]
  scheduledSessions: ScheduledSession[]
  preferences: UserPreferences
}
export type StoredAppData = Omit<AppData, 'scheduledSessions' | 'preferences'> & {
  scheduledSessions?: ScheduledSession[]
  preferences?: Partial<UserPreferences>
}
