// @vitest-environment jsdom

import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SliderRow } from './controls'

let container: HTMLDivElement
let root: Root | null

function setRangeValue(input: HTMLInputElement, value: number) {
  const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')
  descriptor?.set?.call(input, String(value))
  input.dispatchEvent(new Event('input', { bubbles: true }))
  input.dispatchEvent(new Event('change', { bubbles: true }))
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  container = document.createElement('div')
  document.body.append(container)
})

afterEach(async () => {
  if (root) await act(async () => { root!.unmount() })
  root = null
  container.remove()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('SliderRow debounce race handling', () => {
  it('cancels pending debounced onChange and clears draft when value changes externally (auto-adjust / reset)', async () => {
    const onChange = vi.fn()
    root = createRoot(container)
    await act(async () => {
      root!.render(
        <SliderRow label="明るさ" value={100} onChange={onChange} min={50} max={150} liveMs={300} />,
      )
    })

    const input = container.querySelector('input[type="range"]') as HTMLInputElement
    expect(input.value).toBe('100')

    // ユーザーがスライダーをドラッグ（300ms デバウンス待機中）
    await act(async () => {
      setRangeValue(input, 140)
    })
    expect(input.value).toBe('140')
    expect(onChange).not.toHaveBeenCalled()

    // 300ms 経過前に外部（おまかせ自動調整・リセット等）から value が 85 へ更新される
    await act(async () => {
      vi.advanceTimersByTime(150)
      root!.render(
        <SliderRow label="明るさ" value={85} onChange={onChange} min={50} max={150} liveMs={300} />,
      )
    })
    expect(input.value).toBe('85')

    // 残りのデバウンス時間が経過しても古い 140 で onChange が発火しない
    await act(async () => {
      vi.advanceTimersByTime(500)
    })
    expect(onChange).not.toHaveBeenCalled()
    expect(input.value).toBe('85')
  })

  it('emits debounced value normally when no external update interrupts', async () => {
    const onChange = vi.fn()
    root = createRoot(container)
    await act(async () => {
      root!.render(
        <SliderRow label="色数" value={8} onChange={onChange} min={2} max={24} liveMs={300} />,
      )
    })

    const input = container.querySelector('input[type="range"]') as HTMLInputElement
    await act(async () => {
      setRangeValue(input, 14)
    })
    await act(async () => {
      vi.advanceTimersByTime(299)
    })
    expect(onChange).not.toHaveBeenCalled()

    await act(async () => {
      vi.advanceTimersByTime(1)
    })
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(14)
  })

  it('preserves ongoing drag draft when parent reflects our own previous debounced emission', async () => {
    const onChange = vi.fn()
    root = createRoot(container)
    await act(async () => {
      root!.render(
        <SliderRow label="彩度" value={100} onChange={onChange} min={50} max={150} liveMs={300} />,
      )
    })

    const input = container.querySelector('input[type="range"]') as HTMLInputElement
    await act(async () => {
      setRangeValue(input, 120)
    })
    await act(async () => {
      vi.advanceTimersByTime(300)
    })
    expect(onChange).toHaveBeenLastCalledWith(120)

    // 親の 120 反映前に続けて 135 へドラッグ
    await act(async () => {
      setRangeValue(input, 135)
    })
    // 親が 120 を props として反映しても、進行中の 135 ドラッグを潰さない
    await act(async () => {
      root!.render(
        <SliderRow label="彩度" value={120} onChange={onChange} min={50} max={150} liveMs={300} />,
      )
    })
    expect(input.value).toBe('135')

    await act(async () => {
      vi.advanceTimersByTime(300)
    })
    expect(onChange).toHaveBeenLastCalledWith(135)
  })
})
