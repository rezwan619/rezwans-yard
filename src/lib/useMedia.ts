import { useEffect, useState } from 'react'

/* True while the media query matches. Updates when the window changes size. */
export function useMedia(query: string) {
  const [match, setMatch] = useState(() =>
    typeof window === 'undefined' ? false : window.matchMedia(query).matches,
  )
  useEffect(() => {
    const mq = window.matchMedia(query)
    const on = () => setMatch(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [query])
  return match
}

/* Phones and tablets: below the desktop layout. Matches the desk: style variant. */
export const TOUCH_LAYOUT = '(max-width: 1023px), (max-width: 1279px) and (orientation: portrait)'
/* Phones only. */
export const PHONE = '(max-width: 767px)'
/* Where the paper letter replaces the 3D scroll: phones, and tablets held upright. */
export const LETTER = '(max-width: 767px), (max-width: 1279px) and (orientation: portrait), (max-width: 1023px) and (max-height: 520px)'
