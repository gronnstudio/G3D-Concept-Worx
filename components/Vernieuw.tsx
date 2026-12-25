"use client";

import { useEffect, useRef, useState } from "react"

// Trek omlaag om te vernieuwen, overgenomen van gronn.studio (GRONN26, components/vernieuw.tsx). Alleen in de app op het beginscherm:
// daar is geen browserbalk. In een gewone browser tekent dit niets en blijft de eigen beweging van de browser werken.

const THRESHOLD = 70 // pull distance (after resistance) that arms a reload
const MAX_PULL = 110
const RESISTANCE = 0.45

export function PullToRefresh() {
  const [reduced, setReduced] = useState(false)

  const [standalone, setStandalone] = useState(false)
  const [pull, setPull] = useState(0)
  const [phase, setPhase] = useState<"idle" | "pulling" | "refreshing">("idle")

  const start = useRef<{ x: number; y: number } | null>(null)
  const engaged = useRef(false)
  const pullNow = useRef(0)

  useEffect(() => {
    const mq = window.matchMedia("(display-mode: standalone)")
    const ios = (navigator as Navigator & { standalone?: boolean }).standalone === true
    const read = () => {
      setStandalone(mq.matches || ios)
      setReduced(matchMedia("(prefers-reduced-motion: reduce)").matches)
    }
    const tijd = setTimeout(read, 0)
    mq.addEventListener("change", read)
    return () => {
      clearTimeout(tijd)
      mq.removeEventListener("change", read)
    }
  }, [])

  useEffect(() => {
    if (!standalone) return

    const onStart = (e: TouchEvent) => {
      if (
        e.touches.length !== 1 ||
        window.scrollY > 0 ||
        pullNow.current > 0 ||
        (e.target as Element | null)?.closest(".dock, .schuifbalk, .strook")
      )
        return
      start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
      engaged.current = false
    }

    const onMove = (e: TouchEvent) => {
      if (!start.current) return
      const dx = e.touches[0].clientX - start.current.x
      const dy = e.touches[0].clientY - start.current.y

      if (!engaged.current) {
        // Only claim clearly vertical downward pulls that begin at the
        // top — sideways drags (horizontal galleries) and upward scrolls
        // are handed back to the browser untouched.
        if (dy < 0 || Math.abs(dx) > 16 || window.scrollY > 0) {
          start.current = null
          return
        }
        if (dy > 12 && dy > Math.abs(dx) * 1.5) engaged.current = true
        else return
      }

      e.preventDefault()
      const next = Math.max(0, Math.min(MAX_PULL, dy * RESISTANCE))
      pullNow.current = next
      setPull(next)
      setPhase("pulling")
    }

    const onEnd = () => {
      if (!start.current) return
      start.current = null
      engaged.current = false
      if (pullNow.current >= THRESHOLD) {
        setPhase("refreshing")
        setPull(THRESHOLD)
        window.location.reload()
      } else {
        pullNow.current = 0
        setPull(0)
        setPhase("idle")
      }
    }

    document.addEventListener("touchstart", onStart, { passive: true })
    document.addEventListener("touchmove", onMove, { passive: false })
    document.addEventListener("touchend", onEnd)
    document.addEventListener("touchcancel", onEnd)
    return () => {
      document.removeEventListener("touchstart", onStart)
      document.removeEventListener("touchmove", onMove)
      document.removeEventListener("touchend", onEnd)
      document.removeEventListener("touchcancel", onEnd)
    }
  }, [standalone])

  if (!standalone) return null

  const progress = Math.min(1, pull / THRESHOLD)
  const armed = progress >= 1

  return (
    <div className="trek" aria-hidden="true" data-trek={phase} style={{ transform: `translateY(${pull - 72}px)`, opacity: phase === "idle" ? 0 : Math.min(1, progress * 1.6), transition: phase === "pulling" || reduced ? "none" : undefined }}>
      <div>
        {phase === "refreshing" ? (
          <svg className={reduced ? "" : "draait"} viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" opacity="0.25" /><path d="M21 12a9 9 0 0 0-9-9" /></svg>
        ) : (
          <svg viewBox="0 0 14 14" style={{ transform: `rotate(${armed ? 180 : progress * 180}deg)` }}><path d="M7 2v10M7 12l4.5-4.5M7 12 2.5 7.5" /></svg>
        )}
      </div>
      <p>{phase === "refreshing" ? "Vernieuwen" : armed ? "Loslaten om te vernieuwen" : "Trek om te vernieuwen"}</p>
    </div>
  )
}
