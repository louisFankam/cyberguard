import * as React from "react"

export interface Breakpoints {
  isMobile: boolean
  isTablet: boolean
  isDesktop: boolean
  isLargeDesktop: boolean
}

const MOBILE_BREAKPOINT = 768
const TABLET_BREAKPOINT = 1024
const DESKTOP_BREAKPOINT = 1280

export function useResponsive(): Breakpoints {
  const [breakpoints, setBreakpoints] = React.useState<Breakpoints>({
    isMobile: false,
    isTablet: false,
    isDesktop: false,
    isLargeDesktop: false,
  })

  React.useEffect(() => {
    const updateBreakpoints = () => {
      const width = window.innerWidth
      setBreakpoints({
        isMobile: width < MOBILE_BREAKPOINT,
        isTablet: width >= MOBILE_BREAKPOINT && width < TABLET_BREAKPOINT,
        isDesktop: width >= TABLET_BREAKPOINT && width < DESKTOP_BREAKPOINT,
        isLargeDesktop: width >= DESKTOP_BREAKPOINT,
      })
    }

    updateBreakpoints()

    const mql = window.matchMedia(`(max-width: ${DESKTOP_BREAKPOINT - 1}px)`)
    mql.addEventListener("change", updateBreakpoints)

    return () => mql.removeEventListener("change", updateBreakpoints)
  }, [])

  return breakpoints
}

export function useIsMobile() {
  return useResponsive().isMobile
}