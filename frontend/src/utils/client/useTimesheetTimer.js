// Copyright (c) 2026 Blueway Consulting LLC.
// Licensed under the LGPL-3.0 License. See LICENSE file for details.

import { ref, computed, onUnmounted } from 'vue'
import { roundHours } from './dates'

const pad = (value) => String(value).padStart(2, '0')

const formatDate = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

const formatDateTime = (date) =>
  `${formatDate(date)} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`

/**
 * @param {Object} options
 * @param {Function} options.getProject - Returns the timesheet's current project
 * @param {Function} options.getLogForDate - Returns (may be async) the time log to track on a date
 * @param {Function} options.save - Saves the timesheet with the completed log; resolves to true on success
 */
export function useTimesheetTimer({ getProject, getLogForDate, save }) {
  const timerRunning = ref(false)
  const timerLog = ref(null) // The time log being timed
  const startedAt = ref(null)
  const elapsedSeconds = ref(0)
  const validationActive = ref(false) // Highlight missing fields after a failed start
  let interval = null

  const formattedTimerElapsed = computed(() => {
    const total = elapsedSeconds.value
    return `${pad(Math.floor(total / 3600))}:${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`
  })

  const missing = computed(() => ({
    project: !getProject(),
    activity: !timerLog.value?.activity_type,
    description: !(timerLog.value?.description || '').trim()
  }))

  const timerMissingLabels = computed(() => {
    const labels = []
    if (missing.value.project) labels.push('Project')
    if (missing.value.activity) labels.push('Activity')
    if (missing.value.description) labels.push('Description')
    return labels
  })

  const showTimerErrors = computed(() =>
    validationActive.value && !timerRunning.value && timerMissingLabels.value.length > 0
  )

  const isTimerFieldInvalid = (log, field) => {
    if (!showTimerErrors.value) return false
    if (field === 'project') return missing.value.project
    return log === timerLog.value && missing.value[field]
  }

  const stopTicking = () => {
    clearInterval(interval)
    interval = null
  }

  const updateElapsed = () => {
    elapsedSeconds.value = Math.floor((Date.now() - startedAt.value.getTime()) / 1000)
    timerLog.value.hours = roundHours(elapsedSeconds.value / 3600)
  }

  const startTicking = () => {
    stopTicking()
    interval = setInterval(updateElapsed, 1000)
  }

  const resetTimer = () => {
    stopTicking()
    timerRunning.value = false
    timerLog.value = null
    startedAt.value = null
    elapsedSeconds.value = 0
    validationActive.value = false
  }

  const startTimer = async () => {
    timerLog.value = await getLogForDate(formatDate(new Date()))

    if (timerMissingLabels.value.length > 0) {
      validationActive.value = true
      return
    }

    validationActive.value = false
    startedAt.value = new Date()
    elapsedSeconds.value = 0
    timerLog.value.from_time = formatDateTime(startedAt.value)
    timerLog.value.to_time = ''
    timerLog.value.hours = 0
    timerRunning.value = true
    startTicking()
  }

  const completeTimer = async () => {
    stopTicking()
    const log = timerLog.value
    elapsedSeconds.value = Math.max(1, Math.floor((Date.now() - startedAt.value.getTime()) / 1000))
    log.from_time = formatDateTime(startedAt.value)
    log.to_time = formatDateTime(new Date(startedAt.value.getTime() + elapsedSeconds.value * 1000))
    log.hours = roundHours(elapsedSeconds.value / 3600)

    if (await save(log)) {
      resetTimer()
    } else if (timerRunning.value) {
      startTicking() // Saving failed: keep timing so nothing is lost
    }
  }

  const toggleTimer = () => (timerRunning.value ? completeTimer() : startTimer())

  // True when there is nothing to lose or the user agrees to discard the running timer
  const confirmDiscardTimer = () =>
    !timerRunning.value || window.confirm('The timer is running. Closing will discard it. Continue?')

  onUnmounted(stopTicking)

  return {
    timerRunning,
    timerLog,
    formattedTimerElapsed,
    timerMissingLabels,
    showTimerErrors,
    isTimerFieldInvalid,
    toggleTimer,
    resetTimer,
    confirmDiscardTimer
  }
}
