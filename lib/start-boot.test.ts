// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { STORAGE_KEY } from '@/lib/presentations'
import { RESUME_KEY, startBootScript } from '@/lib/start-boot'

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  location.hash = ''
  delete document.documentElement.dataset.start
})

describe('start screen before scripts load', () => {
  it('shows the start screen on a first visit', () => {
    expect(booted()).toBe(true)
  })

  it('keeps it hidden for saved presentations and share links', () => {
    save()
    expect(booted()).toBe(false)
    localStorage.clear()
    location.hash = '#s=1abc'
    expect(booted()).toBe(false)
  })

  it('shows it again when coming back from sign-in', () => {
    save()
    sessionStorage.setItem(RESUME_KEY, '1')
    expect(booted()).toBe(true)
  })
})

function save() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ current: 'a', items: [{ id: 'a', name: 'A', source: '# A' }] }),
  )
}

function booted() {
  new Function(startBootScript())()
  return document.documentElement.dataset.start !== undefined
}
