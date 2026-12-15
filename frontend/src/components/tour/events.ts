const START = 'capstone:start-tour'

/** يفتح الجولة التعريفية من أي مكان في البوابة */
export const startTour = () => window.dispatchEvent(new Event(START))

export function onStartTour(fn: () => void) {
  window.addEventListener(START, fn)
  return () => window.removeEventListener(START, fn)
}
