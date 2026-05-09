export const generateId = () => `id_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`

export const DAYS = [
  { key: 'mon', label: '一' },
  { key: 'tue', label: '二' },
  { key: 'wed', label: '三' },
  { key: 'thu', label: '四' },
  { key: 'fri', label: '五' },
  { key: 'sat', label: '六' },
  { key: 'sun', label: '日' },
]

export const createWeekChecks = () => ({
  mon: false, tue: false, wed: false, thu: false, fri: false, sat: false, sun: false
})

export const createAction = () => ({
  id: generateId(),
  goal: '',
  action: '',
  frequencyType: 'week',
  frequencyCount: 4,
  deadline: '',
  checks: createWeekChecks(),
})

export const copyWeekData = (weekData) => ({
  actions: weekData.actions.map(action => ({
    ...action,
    id: generateId(),
    checks: action.frequencyType === 'week'
      ? createWeekChecks()
      : new Array(action.frequencyCount).fill(false),
  })),
})

export const getRowProgress = (action) => {
  let checked, total
  if (action.frequencyType === 'week') {
    checked = DAYS.filter(d => action.checks[d.key]).length
    total = action.frequencyCount
  } else {
    const arr = Array.isArray(action.checks) ? action.checks : []
    checked = arr.filter(Boolean).length
    total = action.frequencyCount
  }
  const pct = total > 0 ? Math.min(100, Math.round((checked / total) * 100)) : 0
  return { checked, total, pct }
}

export const weekHasStarted = (actions) =>
  actions.some(a =>
    a.frequencyType === 'week'
      ? Object.values(a.checks).some(Boolean)
      : Array.isArray(a.checks) && a.checks.some(Boolean)
  )

export const getCardScore = (actions) => {
  if (!actions || actions.length === 0) return null
  const completeCount = actions.filter(a => getRowProgress(a).pct >= 100).length
  return Math.round((completeCount / actions.length) * 100)
}
