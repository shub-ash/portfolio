/**
 * State shared between the DOM (GSAP tweens, pointer events) and the WebGL
 * render loops. It is mutated in place and read every frame, so nothing here
 * ever triggers a React render. Keep this file free of three.js imports: it is
 * part of the main bundle, the 3D scenes are lazy-loaded chunks.
 */
export const stage = {
  /** Pointer, normalised to -1…1 across the viewport (y up). */
  px: 0,
  py: 0,
  /** Raw pointer position in CSS pixels. */
  clientX: -1,
  clientY: -1,
  /** Pointer is inside the hero / over a link, button or field. */
  inHero: false,
  overUI: false,
  /** Drag spin velocity, radians per frame. */
  spinX: 0,
  spinY: 0,
  /** Distance travelled by the current mouse drag, to tell drags from clicks. */
  dragTravel: 0,
  /** Hero scroll scene: 0 = assembled on the right, 1 = exploded view. */
  explode: 0,
  /** Opening camera move: 1 = close-up, 0 = settled. */
  intro: 1,
  /** Request round trip: -1 idle, 0 → 0.5 travelling down, 0.5 → 1 back up. */
  trace: -1,
  /** Layer under the pointer, -1 for none. Written by the render loop. */
  hover: -1,
}

/** Fired when a visitor sends a request through the hero's stack model. */
export const STACK_REQUEST_EVENT = 'stack:request'
export const sendStackRequest = () => window.dispatchEvent(new Event(STACK_REQUEST_EVENT))
