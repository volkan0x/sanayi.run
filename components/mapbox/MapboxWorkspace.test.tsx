import { act, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'

import { MapboxWorkspace } from './MapboxWorkspace'

const mocks = vi.hoisted(() => ({ error: vi.fn() }))

vi.mock('sonner', () => ({ toast: { error: mocks.error } }))

beforeEach(() => {
  localStorage.clear()
  vi.clearAllMocks()
})

test('updates the existing source when picking a place and measuring', () => {
  const layers = new Set<string>()
  const handlers = new Map<string, (event: any) => void>()
  const source = { setData: vi.fn() }
  let sourceAdded = false
  const map = {
    on: vi.fn((event, handler) => handlers.set(event, handler)),
    off: vi.fn((event, handler) => {
      if (handlers.get(event) === handler) handlers.delete(event)
    }),
    getSource: vi.fn(() => (sourceAdded ? source : undefined)),
    addSource: vi.fn(() => {
      sourceAdded = true
    }),
    removeSource: vi.fn(() => {
      throw new Error('Source is in use')
    }),
    getLayer: vi.fn(id => layers.has(id)),
    addLayer: vi.fn(layer => layers.add(layer.id)),
    removeLayer: vi.fn(id => layers.delete(id))
  }

  render(<MapboxWorkspace map={map as unknown as import('mapbox-gl').Map} />)
  fireEvent.click(screen.getByRole('button', { name: 'Places' }))
  fireEvent.click(screen.getByRole('button', { name: 'Pick location' }))
  act(() => handlers.get('click')?.({ lngLat: { lng: 29, lat: 40 } }))
  fireEvent.click(screen.getByRole('button', { name: 'Measure' }))
  fireEvent.click(screen.getByRole('button', { name: 'Distance' }))
  act(() => handlers.get('click')?.({ lngLat: { lng: 29, lat: 40 } }))
  expect(source.setData).toHaveBeenLastCalledWith(
    expect.objectContaining({
      features: [
        expect.objectContaining({
          geometry: { type: 'Point', coordinates: [29, 40] }
        })
      ]
    })
  )
  act(() => handlers.get('click')?.({ lngLat: { lng: 30, lat: 41 } }))

  expect(map.addSource).toHaveBeenCalledOnce()
  expect(map.removeSource).not.toHaveBeenCalled()
  expect(source.setData).toHaveBeenLastCalledWith(
    expect.objectContaining({
      features: expect.arrayContaining([
        expect.objectContaining({
          geometry: {
            type: 'LineString',
            coordinates: [
              [29, 40],
              [30, 41]
            ]
          }
        })
      ])
    })
  )
  fireEvent.click(screen.getByRole('button', { name: 'Area' }))
  act(() => handlers.get('click')?.({ lngLat: { lng: 29, lat: 40 } }))
  act(() => handlers.get('click')?.({ lngLat: { lng: 30, lat: 40 } }))
  act(() => handlers.get('click')?.({ lngLat: { lng: 30, lat: 41 } }))
  expect(source.setData).toHaveBeenLastCalledWith(
    expect.objectContaining({
      features: expect.arrayContaining([
        expect.objectContaining({
          geometry: {
            type: 'Polygon',
            coordinates: [
              [
                [29, 40],
                [30, 40],
                [30, 41],
                [29, 40]
              ]
            ]
          }
        })
      ])
    })
  )
  expect(mocks.error).not.toHaveBeenCalled()
})
