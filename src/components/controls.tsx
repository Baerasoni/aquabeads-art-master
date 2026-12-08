// 設定 UI の共通コントロール（segmented / slider / switch / number）

import { useEffect, useRef, useState } from 'react'

export function Segmented<T extends string>({
  value,
  onChange,
  items,
}: {
  value: T
  onChange: (v: T) => void
  items: { value: T; label: string }[]
}) {
  return (
    <div className="segmented" role="group">
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          aria-pressed={value === item.value}
          onClick={() => onChange(item.value)}
        >
          {item.label}
        </button>
      ))}
    </div>
  )
}

export function SliderRow({
  label,
  value,
  onChange,
  min,
  max,
  suffix = '',
  liveMs = 300,
}: {
  label: string
  value: number
  onChange: (v: number) => void
  min: number
  max: number
  suffix?: string
  /** ドラッグ中のライブ反映のデバウンス (ms)。0 以下で無効（離した時のみ確定） */
  liveMs?: number
}) {
  // ドラッグ中はローカル値を即時表示しつつ、liveMs デバウンスで onChange を発火して
  // プレビューを追従させる。外部から value が変更された場合（おまかせ自動調整・プリセット・
  // リセット等）は待機中タイマーと draft を破棄し、古いスライダー値の上書き競合を防ぐ。
  const [draft, setDraft] = useState<number | null>(null)
  const draftRef = useRef<number | null>(null)
  const timer = useRef<number | null>(null)
  const prevValue = useRef(value)
  const pendingEmitted = useRef<number | null>(null)
  const shown = draft ?? value

  useEffect(
    () => () => {
      if (timer.current !== null) clearTimeout(timer.current)
    },
    [],
  )

  useEffect(() => {
    if (value === prevValue.current) return
    prevValue.current = value
    if (pendingEmitted.current === value) {
      pendingEmitted.current = null
      if (draftRef.current === value) {
        draftRef.current = null
        setDraft(null)
      }
      return
    }
    pendingEmitted.current = null
    if (timer.current !== null) {
      clearTimeout(timer.current)
      timer.current = null
    }
    if (draftRef.current !== null) {
      draftRef.current = null
      setDraft(null)
    }
  }, [value])

  const commit = () => {
    if (timer.current !== null) {
      clearTimeout(timer.current)
      timer.current = null
    }
    const currentDraft = draftRef.current
    draftRef.current = null
    setDraft(null)
    if (currentDraft !== null && currentDraft !== value) {
      pendingEmitted.current = currentDraft
      onChange(currentDraft)
    }
  }
  const handleInput = (v: number) => {
    draftRef.current = v
    setDraft(v)
    if (liveMs > 0) {
      if (timer.current !== null) clearTimeout(timer.current)
      timer.current = window.setTimeout(() => {
        timer.current = null
        pendingEmitted.current = v
        onChange(v)
      }, liveMs)
    }
  }
  return (
    <div className="slider-row">
      <span>{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        value={shown}
        aria-label={label}
        onChange={(e) => handleInput(Number(e.target.value))}
        onPointerUp={commit}
        onPointerCancel={commit}
        onKeyUp={commit}
        onBlur={commit}
      />
      <span className="value">
        {shown}
        {suffix}
      </span>
    </div>
  )
}

export function NumberField({
  value,
  onCommit,
  min,
  max,
}: {
  value: number
  onCommit: (v: number) => void
  min: number
  max: number
}) {
  // 入力途中の値では変換しない。blur / Enter で clamp して確定する
  const [draft, setDraft] = useState<string | null>(null)
  const commit = () => {
    if (draft === null) return
    const v = Math.max(min, Math.min(max, Number(draft) || min))
    setDraft(null)
    if (v !== value) onCommit(v)
  }
  return (
    <input
      type="number"
      min={min}
      max={max}
      value={draft ?? value}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') commit()
      }}
    />
  )
}

export function SwitchRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string
  hint?: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <div className="switch-row">
      <div>
        <div className="field-label" style={{ marginBottom: 2 }}>
          {label}
        </div>
        {hint && (
          <p className="field-hint" style={{ marginTop: 0 }}>
            {hint}
          </p>
        )}
      </div>
      <button
        type="button"
        className="switch"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
      />
    </div>
  )
}
