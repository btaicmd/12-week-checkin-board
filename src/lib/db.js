import { supabase } from './supabase'
import { DAYS, getCardScore, weekHasStarted } from '../utils/dataUtils'

function rowToAction(row, checkRows = []) {
  if (row.frequency_type === 'week') {
    const checks = { mon: false, tue: false, wed: false, thu: false, fri: false, sat: false, sun: false }
    checkRows.forEach(c => { checks[c.day_key] = c.checked })
    return {
      id: row.id,
      goal: row.goal,
      action: row.action,
      frequencyType: row.frequency_type,
      frequencyCount: row.frequency_count,
      deadline: row.deadline,
      checks,
    }
  } else {
    const checks = new Array(row.frequency_count).fill(false)
    checkRows.forEach(c => {
      const i = parseInt(c.day_key)
      if (!isNaN(i) && i < checks.length) checks[i] = c.checked
    })
    return {
      id: row.id,
      goal: row.goal,
      action: row.action,
      frequencyType: row.frequency_type,
      frequencyCount: row.frequency_count,
      deadline: row.deadline,
      checks,
    }
  }
}

export async function loadWeek(weekNum) {
  const { data: studentRows, error: se } = await supabase
    .from('students')
    .select('*')
    .order('sort_order', { ascending: true })
  if (se) throw se
  if (!studentRows?.length) return []

  const { data: actionRows, error: ae } = await supabase
    .from('actions')
    .select('*')
    .eq('week', weekNum)
    .order('sort_order', { ascending: true })
  if (ae) throw ae

  // Auto-copy: students with no actions this week → copy from previous week
  const weekKey = String(weekNum)
  const studentsWithActions = new Set((actionRows || []).map(a => a.student_id))
  const newActions = []

  if (weekNum > 1) {
    for (const student of studentRows) {
      if (studentsWithActions.has(student.id)) continue
      const { data: prevActions } = await supabase
        .from('actions')
        .select('*')
        .eq('student_id', student.id)
        .eq('week', weekNum - 1)
        .order('sort_order', { ascending: true })
      if (!prevActions?.length) continue
      const copies = prevActions.map(a => ({
        student_id: a.student_id,
        week: weekNum,
        goal: a.goal,
        action: a.action,
        frequency_type: a.frequency_type,
        frequency_count: a.frequency_count,
        deadline: a.deadline,
        sort_order: a.sort_order,
      }))
      const { data: inserted } = await supabase.from('actions').insert(copies).select()
      if (inserted) newActions.push(...inserted)
    }
  }

  const allActions = [...(actionRows || []), ...newActions]
  const allActionIds = allActions.map(a => a.id)

  let checkRows = []
  if (allActionIds.length > 0) {
    const { data: cr } = await supabase.from('checks').select('*').in('action_id', allActionIds)
    checkRows = cr || []
  }

  const checksByAction = {}
  checkRows.forEach(c => {
    if (!checksByAction[c.action_id]) checksByAction[c.action_id] = []
    checksByAction[c.action_id].push(c)
  })

  const actionsByStudent = {}
  allActions.forEach(a => {
    if (!actionsByStudent[a.student_id]) actionsByStudent[a.student_id] = []
    actionsByStudent[a.student_id].push(rowToAction(a, checksByAction[a.id] || []))
  })

  return studentRows.map(s => ({
    id: s.id,
    name: s.name,
    deadline: s.deadline || '',
    weeks: { [weekKey]: { actions: actionsByStudent[s.id] || [] } },
  }))
}

export async function createStudent() {
  const { data, error } = await supabase
    .from('students')
    .insert({ name: '新學員', sort_order: Date.now() })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteStudent(studentId) {
  const { error } = await supabase.from('students').delete().eq('id', studentId)
  if (error) throw error
}

export async function updateStudentName(studentId, name) {
  const { error } = await supabase.from('students').update({ name }).eq('id', studentId)
  if (error) throw error
}

export async function updateStudentDeadline(studentId, deadline) {
  const { error } = await supabase.from('students').update({ deadline }).eq('id', studentId)
  if (error) throw error
}

export async function createAction(studentId, weekNum, goal = '') {
  const { data, error } = await supabase
    .from('actions')
    .insert({
      student_id: studentId,
      week: weekNum,
      goal,
      action: '',
      frequency_type: 'week',
      frequency_count: 4,
      deadline: '',
      sort_order: Date.now(),
    })
    .select()
    .single()
  if (error) throw error
  return rowToAction(data, [])
}

export async function deleteAction(actionId) {
  const { error } = await supabase.from('actions').delete().eq('id', actionId)
  if (error) throw error
}

export async function updateActionMeta(actionId, changes) {
  const dbChanges = {}
  if (changes.goal !== undefined) dbChanges.goal = changes.goal
  if (changes.action !== undefined) dbChanges.action = changes.action
  if (changes.frequencyType !== undefined) dbChanges.frequency_type = changes.frequencyType
  if (changes.frequencyCount !== undefined) dbChanges.frequency_count = changes.frequencyCount
  if (changes.deadline !== undefined) dbChanges.deadline = changes.deadline
  if (!Object.keys(dbChanges).length) return
  const { error } = await supabase.from('actions').update(dbChanges).eq('id', actionId)
  if (error) throw error
}

export async function upsertCheck(actionId, dayKey, checked) {
  if (checked) {
    const { error } = await supabase
      .from('checks')
      .upsert({ action_id: actionId, day_key: dayKey, checked: true }, { onConflict: 'action_id,day_key' })
    if (error) throw error
  } else {
    const { error } = await supabase
      .from('checks').delete().eq('action_id', actionId).eq('day_key', String(dayKey))
    if (error) throw error
  }
}

export async function deleteChecksForAction(actionId) {
  const { error } = await supabase.from('checks').delete().eq('action_id', actionId)
  if (error) throw error
}

export async function loadStudentScoreSummary(studentId) {
  const { data: actionRows, error: ae } = await supabase
    .from('actions')
    .select('*')
    .eq('student_id', studentId)
  if (ae) throw ae
  if (!actionRows?.length) return {}

  const actionIds = actionRows.map(a => a.id)
  const { data: checkRows } = await supabase
    .from('checks')
    .select('*')
    .in('action_id', actionIds)

  const checksByAction = {}
  ;(checkRows || []).forEach(c => {
    if (!checksByAction[c.action_id]) checksByAction[c.action_id] = []
    checksByAction[c.action_id].push(c)
  })

  const weekActions = {}
  actionRows.forEach(a => {
    if (!weekActions[a.week]) weekActions[a.week] = []
    weekActions[a.week].push(rowToAction(a, checksByAction[a.id] || []))
  })

  const scores = {}
  for (let w = 1; w <= 12; w++) {
    const wa = weekActions[w]
    scores[w] = wa && weekHasStarted(wa) ? getCardScore(wa) : null
  }
  return scores
}

export async function loadStudentAllWeeks(studentId) {
  const { data: student, error: se } = await supabase
    .from('students')
    .select('*')
    .eq('id', studentId)
    .single()
  if (se) throw se

  const { data: actionRows, error: ae } = await supabase
    .from('actions')
    .select('*')
    .eq('student_id', studentId)
    .order('week', { ascending: true })
    .order('sort_order', { ascending: true })
  if (ae) throw ae

  if (!actionRows?.length) return { student, weeks: {} }

  const actionIds = actionRows.map(a => a.id)
  const { data: checkRows } = await supabase
    .from('checks')
    .select('*')
    .in('action_id', actionIds)

  const checksByAction = {}
  ;(checkRows || []).forEach(c => {
    if (!checksByAction[c.action_id]) checksByAction[c.action_id] = []
    checksByAction[c.action_id].push(c)
  })

  const weeks = {}
  actionRows.forEach(a => {
    if (!weeks[a.week]) weeks[a.week] = []
    weeks[a.week].push(rowToAction(a, checksByAction[a.id] || []))
  })

  return { student, weeks }
}

export function syncActionToDb(actionId, prev, next) {
  const metaChanges = {}
  if (next.goal !== prev.goal) metaChanges.goal = next.goal
  if (next.action !== prev.action) metaChanges.action = next.action
  if (next.deadline !== prev.deadline) metaChanges.deadline = next.deadline

  const typeChanged = next.frequencyType !== prev.frequencyType
  const countChanged = next.frequencyCount !== prev.frequencyCount

  if (typeChanged) metaChanges.frequencyType = next.frequencyType
  if (countChanged) metaChanges.frequencyCount = next.frequencyCount

  if (Object.keys(metaChanges).length) updateActionMeta(actionId, metaChanges).catch(console.error)

  // If type changed, wipe all checks (they're reset to false in state too)
  if (typeChanged) {
    deleteChecksForAction(actionId).catch(console.error)
    return
  }

  if (next.frequencyType === 'week') {
    DAYS.forEach(({ key }) => {
      const prevVal = prev.checks?.[key] ?? false
      const nextVal = next.checks?.[key] ?? false
      if (nextVal !== prevVal) upsertCheck(actionId, key, nextVal).catch(console.error)
    })
  } else {
    const prevArr = Array.isArray(prev.checks) ? prev.checks : []
    const nextArr = Array.isArray(next.checks) ? next.checks : []
    nextArr.forEach((val, i) => {
      if (val !== (prevArr[i] ?? false)) upsertCheck(actionId, String(i), val).catch(console.error)
    })
    // Delete checks for removed indices when count decreased
    for (let i = nextArr.length; i < prevArr.length; i++) {
      upsertCheck(actionId, String(i), false).catch(console.error)
    }
  }
}
