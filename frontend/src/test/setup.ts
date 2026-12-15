import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// ما ينقص jsdom من المتصفح
window.matchMedia = (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList
window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver
Element.prototype.scrollIntoView = () => {}

afterEach(() => { cleanup(); localStorage.clear() })
