const query = (q: string) => typeof window !== 'undefined' && window.matchMedia(q).matches

/** True when the user asked the OS to minimise motion. */
export const prefersReducedMotion = () => query('(prefers-reduced-motion: reduce)')

/** True on devices with a precise, hover-capable pointer (mouse / trackpad). */
export const hasFinePointer = () => query('(hover: hover) and (pointer: fine)')

export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(' ')
}
