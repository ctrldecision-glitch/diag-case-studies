import * as React from "react"
import { createPortal } from "react-dom"

/**
 * Standalone After navigation. Use in place of the existing nav.
 * Framer: Width Fill, Height Fit Content. The component reserves its own height.
 * Original logo symbol and the earlier Sentient/Satoshi fonts are embedded unchanged.
 * The lowercase Sentient wordmark retains the existing logo alignment and no tagline.
 * External navigation/contact remain disabled; the logo scrolls to the top.
 *
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 1440
 */
export default function WorthTheJourneyNav({ style }: { style?: React.CSSProperties }) {
    const anchor = React.useRef<HTMLDivElement>(null)
    const header = React.useRef<HTMLElement>(null)
    const bar = React.useRef<HTMLDivElement>(null)
    const burger = React.useRef<HTMLButtonElement>(null)
    const desktopServices = React.useRef<HTMLButtonElement>(null)
    const mobileServices = React.useRef<HTMLButtonElement>(null)
    const [frame, setFrame] = React.useState({ left: 0, width: 0 })
    const [height, setHeight] = React.useState<number | null>(null)
    const [ready, setReady] = React.useState(false)
    const [navEntered, setNavEntered] = React.useState(false)
    const [restoring, setRestoring] = React.useState(false)
    const restoreCleanup = React.useRef<(() => void) | null>(null)
    const [visible, setVisible] = React.useState(true)
    const [menuOpen, setMenuOpen] = React.useState(false)
    const [folderOpen, setFolderOpen] = React.useState(false)
    const [dropdownOpen, setDropdownOpen] = React.useState(false)
    const mobile = frame.width > 0 && frame.width <= 800
    const id = React.useId()

    const useClientLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect
    useClientLayoutEffect(() => {
        const element = anchor.current
        if (!element || element.getBoundingClientRect().width <= 0) return
        if (!restoreCleanup.current) restoreCleanup.current = preserveAfterReadingPosition(element, setRestoring)
        return () => {
            // React Strict Mode repeats effect setup before the same DOM is removed.
            queueMicrotask(() => {
                if (!anchor.current?.isConnected) {
                    restoreCleanup.current?.()
                    restoreCleanup.current = null
                }
            })
        }
    }, [frame.width])

    React.useEffect(() => {
        if (!ready || !frame.width || restoring || navEntered) return
        let second = 0
        const first = requestAnimationFrame(() => {
            second = requestAnimationFrame(() => setNavEntered(true))
        })
        return () => { cancelAnimationFrame(first); cancelAnimationFrame(second) }
    }, [ready, frame.width, restoring, navEntered])

    React.useEffect(() => {
        let active = true
        Promise.all([
            document.fonts.load('500 16px "WTJ Nav Sentient"'),
            document.fonts.load('500 16px "WTJ Nav Satoshi"'),
        ])
            .then(() => document.fonts.ready)
            .catch(() => undefined)
            .then(() => { if (active) setReady(true) })
        return () => { active = false }
    }, [])

    React.useEffect(() => {
        const element = anchor.current
        if (!element) return
        const measure = () => {
            const r = element.getBoundingClientRect()
            setFrame(previous => Math.abs(previous.left - r.left) < 0.1 && Math.abs(previous.width - r.width) < 0.1
                ? previous : { left: r.left, width: r.width })
            if (r.width > 800 || !r.width) {
                setMenuOpen(false)
                setFolderOpen(false)
            }
        }
        measure()
        const observer = new ResizeObserver(measure)
        observer.observe(element)
        addEventListener("resize", measure)
        return () => { observer.disconnect(); removeEventListener("resize", measure) }
    }, [])

    React.useEffect(() => {
        const element = bar.current
        if (!element) return
        const measure = () => {
            const next = element.getBoundingClientRect().height
            setHeight(previous => previous !== null && Math.abs(previous - next) < 0.1 ? previous : next)
        }
        measure()
        const observer = new ResizeObserver(measure)
        observer.observe(element)
        return () => observer.disconnect()
    }, [ready, frame.width])

    React.useEffect(() => {
        let lastY = Math.max(0, scrollY)
        let direction = 0
        let distance = 0
        let raf = 0
        const update = () => {
            raf = 0
            const y = Math.max(0, scrollY)
            const delta = y - lastY
            lastY = y
            if (menuOpen || dropdownOpen || header.current?.querySelector(":focus-visible")) {
                setVisible(true)
                return
            }
            if (y <= 120) { setVisible(true); distance = 0; return }
            if (!delta) return
            const nextDirection = delta > 0 ? 1 : -1
            distance = nextDirection === direction ? distance + Math.abs(delta) : Math.abs(delta)
            direction = nextDirection
            if (distance >= 8) setVisible(direction < 0)
        }
        const scroll = () => { if (!raf) raf = requestAnimationFrame(update) }
        addEventListener("scroll", scroll, { passive: true })
        return () => { removeEventListener("scroll", scroll); cancelAnimationFrame(raf) }
    }, [menuOpen, dropdownOpen])

    React.useEffect(() => {
        if (mobile) setDropdownOpen(false)
    }, [mobile])

    React.useEffect(() => {
        if (folderOpen && mobile) header.current?.querySelector<HTMLButtonElement>(".wtj-nav-back")?.focus()
    }, [folderOpen, mobile])

    React.useEffect(() => {
        if (!menuOpen || !mobile) return
        setVisible(true)
        const body = document.body
        const html = document.documentElement
        const previousOverflow = body.style.overflow
        const previousGutter = html.style.scrollbarGutter
        if (innerWidth - html.clientWidth > 0) html.style.scrollbarGutter = "stable"
        body.style.overflow = "hidden"
        return () => { body.style.overflow = previousOverflow; html.style.scrollbarGutter = previousGutter }
    }, [menuOpen, mobile])

    React.useEffect(() => {
        const outside = (event: PointerEvent) => {
            if (event.target instanceof Node && !header.current?.contains(event.target)) setDropdownOpen(false)
        }
        document.addEventListener("pointerdown", outside)
        return () => document.removeEventListener("pointerdown", outside)
    }, [])

    function handleClick(event: React.MouseEvent<HTMLElement>) {
        if (!(event.target instanceof Element)) return
        if (event.target.closest("[data-nav-top]")) {
            event.preventDefault()
            setMenuOpen(false); setFolderOpen(false); setDropdownOpen(false); setVisible(true)
            window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
        } else if (event.target.closest('[aria-disabled="true"]')) {
            event.preventDefault()
        }
    }

    function handleKeyDown(event: React.KeyboardEvent<HTMLElement>) {
        if (event.key === "Escape") {
            event.preventDefault()
            if (folderOpen) { setFolderOpen(false); requestAnimationFrame(() => mobileServices.current?.focus()) }
            else if (menuOpen) { setMenuOpen(false); burger.current?.focus() }
            else if (dropdownOpen) { setDropdownOpen(false); desktopServices.current?.focus() }
        }
        if (event.key === "Tab" && mobile && menuOpen) {
            const controls = Array.from(header.current?.querySelectorAll<HTMLElement>('button, a[role="link"]') ?? [])
                .filter(element => element.getClientRects().length && getComputedStyle(element).visibility !== "hidden")
            const first = controls[0], last = controls[controls.length - 1]
            if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
            else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
        }
        if ((event.key === "Enter" || event.key === " ") && event.target instanceof Element
            && event.target.matches('a[aria-disabled="true"]')) event.preventDefault()
    }

    const serviceLinks = SERVICES.map(([label, destination]) => (
        <a key={label} role="link" aria-disabled="true" tabIndex={0} data-demo-destination={destination}>{label}</a>
    ))

    return (
        <div ref={anchor} className="wtj-nav-spacer" data-wtj-nav-spacer style={{ ...style, width: style?.width ?? "100%", height: height ?? undefined,
            minWidth: 0, position: "relative", display: "block", background: "#f0eafc" }}>
            <style>{CSS}</style>
            {ready && frame.width > 0 && createPortal(
                <header ref={header} className="wtj-original-nav" data-nav-entered={navEntered ? "" : undefined} data-hidden={!visible && !menuOpen && !dropdownOpen ? "" : undefined}
                    style={{ left: frame.left, width: frame.width, "--wtj-nav-height": (height ?? (mobile ? 72 : 80.4412)) + "px" } as React.CSSProperties}
                    onClick={handleClick} onAuxClick={handleClick} onKeyDown={handleKeyDown}
                    onFocusCapture={() => setVisible(true)}>
                    <div className="wtj-nav-bar" ref={bar}>
                        <div className="wtj-nav-inner">
                            <button className="wtj-nav-brand" type="button" data-nav-top aria-label="Worth the Journey — scroll to top">
                                <span className="wtj-nav-symbol" aria-hidden="true"><img src={LOGO} width="684" height="110" alt="" /></span>
                                <span className="wtj-nav-wordmark" aria-hidden="true">worth the journey</span>
                            </button>
                            <nav className="wtj-nav-desktop" aria-label="Main navigation">
                                <div className="wtj-nav-folder"
                                    onPointerEnter={event => { if (event.pointerType !== "touch" && !mobile) setDropdownOpen(true) }}
                                    onPointerLeave={() => { if (!header.current?.querySelector(".wtj-nav-folder :focus-visible")) setDropdownOpen(false) }}
                                    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setDropdownOpen(false) }}>
                                    <button type="button" ref={desktopServices} aria-expanded={dropdownOpen} aria-controls={id + "-dropdown"}
                                        onClick={event => setDropdownOpen(open => event.detail === 0 ? !open : true)}>Services<span className="wtj-nav-chevron" aria-hidden="true" /></button>
                                    <div className="wtj-nav-dropdown" id={id + "-dropdown"} hidden={!dropdownOpen}>{serviceLinks}</div>
                                </div>
                                <a role="link" aria-disabled="true" tabIndex={0} data-demo-destination="https://worththejourney.com/about-seattle-web-design-studio">About</a>
                                <a role="link" aria-disabled="true" tabIndex={0} data-demo-destination="https://worththejourney.com/blog">Blog</a>
                                <button type="button" aria-disabled="true">Contact us</button>
                            </nav>
                            <button className="wtj-nav-burger" ref={burger} type="button" aria-label={menuOpen ? "Close menu" : "Open menu"}
                                aria-expanded={menuOpen} aria-controls={id + "-mobile"}
                                onClick={() => { setMenuOpen(open => !open); setFolderOpen(false); setVisible(true) }}>
                                <span /><span />
                            </button>
                        </div>
                    </div>
                    <nav className="wtj-nav-mobile" id={id + "-mobile"} aria-label="Mobile navigation" hidden={!menuOpen || !mobile}>
                        <div className="wtj-nav-mobile-inner">
                            <div className="wtj-nav-mobile-main" hidden={folderOpen}>
                                <button ref={mobileServices} type="button" aria-expanded={folderOpen} aria-controls={id + "-mobile-services"}
                                    onClick={() => setFolderOpen(true)}>Services<span className="wtj-nav-next" aria-hidden="true">→</span></button>
                                <a role="link" aria-disabled="true" tabIndex={0} data-demo-destination="https://worththejourney.com/about-seattle-web-design-studio">About</a>
                                <a role="link" aria-disabled="true" tabIndex={0} data-demo-destination="https://worththejourney.com/blog">Blog</a>
                                <button type="button" aria-disabled="true">Contact us</button>
                            </div>
                            <div className="wtj-nav-mobile-services" id={id + "-mobile-services"} hidden={!folderOpen}>
                                <button className="wtj-nav-back" type="button" onClick={() => { setFolderOpen(false); requestAnimationFrame(() => mobileServices.current?.focus()) }}>← Back</button>
                                {serviceLinks}
                            </div>
                        </div>
                    </nav>
                </header>, document.body
            )}
        </div>
    )
}

type AfterScrollRecord = {
    y: number
    height: number
    active: boolean
    url: string
    anchor?: string
    offset?: number
    background?: string
}

type AfterReadingManager = {
    active: boolean
    acquire: (element: HTMLElement, listener: (value: boolean) => void) => () => void
}

type AfterScrollWindow = Window & {
    __wtjAfterReadingManager?: AfterReadingManager
    __wtjAfterScrollState?: { attempted: boolean; restoring: boolean }
}

// Framer restores history after its separate code components have mounted.
// Reserve the saved document range and restore before that first top-of-page paint.
function preserveAfterReadingPosition(anchor: HTMLElement, listener: (value: boolean) => void) {
    const pageWindow = window as AfterScrollWindow
    const existing = pageWindow.__wtjAfterReadingManager
    if (existing?.active) return existing.acquire(anchor, listener)
    return createAfterReadingManager(anchor, listener)
}

function createAfterReadingManager(anchor: HTMLElement, listener: (value: boolean) => void) {
    const pageWindow = window as AfterScrollWindow
    const owners = new Map<HTMLElement, (value: boolean) => void>([[anchor, listener]])
    const onRestoring = (value: boolean) => { owners.forEach(notify => notify(value)) }
    const visibleElement = (selector: string) => Array.from(document.querySelectorAll<HTMLElement>(selector)).find(element => {
        const box = element.getBoundingClientRect()
        return box.width > 0 && box.height > 0
    }) ?? null
    const status = pageWindow.__wtjAfterScrollState ?? { attempted: false, restoring: false }
    pageWindow.__wtjAfterScrollState = status
    const manager: AfterReadingManager = {
        active: true,
        acquire(element, notify) {
            owners.set(element, notify)
            notify(status.restoring)
            return () => {
                owners.delete(element)
                if (!owners.size) { manager.active = false; dispose() }
            }
        },
    }
    pageWindow.__wtjAfterReadingManager = manager
    const key = "wtj-after-reading:" + location.pathname + location.search + location.hash
    const sections = [".after-hero", ".after-recognition", ".after-cost", ".after-outcomes", ".after-steps",
        ".after-bloomdance", ".after-business-results", ".after-coaching-support", ".after-package",
        ".after-focus-session", ".after-closing", ".after-footer"]
    let saved: AfterScrollRecord | null = null
    try { saved = JSON.parse(sessionStorage.getItem(key) ?? "null") } catch {}
    const hostY = Number(history.state?.scrollPosition?.y)
    const reload = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type === "reload"
    const fromStorage = saved?.active && saved.url === location.href && Number.isFinite(saved.y) && saved.y > 2
    const inactiveView = saved?.url === location.href && saved.active === false
    const record: AfterScrollRecord | null = fromStorage ? saved : !inactiveView && Number.isFinite(hostY) && hostY > 2
        ? { y: hostY, height: hostY + innerHeight + 1, active: true, url: location.href } : null
    let restoring = !!(reload && record && !status.attempted)
    status.attempted = true
    status.restoring = restoring
    let leaving = false
    let disposed = false
    let raf = 0
    let saveTimer: ReturnType<typeof setTimeout> | null = null
    let timeout: ReturnType<typeof setTimeout> | null = null
    let reserve: HTMLDivElement | null = null
    let veil: HTMLDivElement | null = null
    let lastRecord = saved

    const backgroundFor = (element: Element | null) => {
        while (element) {
            const color = getComputedStyle(element).backgroundColor
            if (color !== "rgba(0, 0, 0, 0)" && color !== "transparent") return color
            element = element.parentElement
        }
        return "#f0eafc"
    }
    const write = (value: AfterScrollRecord) => {
        lastRecord = value
        try { sessionStorage.setItem(key, JSON.stringify(value)) } catch {}
    }
    const save = () => {
        if (saveTimer !== null) clearTimeout(saveTimer)
        saveTimer = null
        if (restoring || disposed) return
        const y = Math.max(0, scrollY)
        let reading: Element | null = null
        let selector: string | undefined
        for (const candidate of sections) {
            const element = visibleElement(candidate)
            if (!element) continue
            const box = element.getBoundingClientRect()
            if (box.height && box.top <= 32) { reading = element; selector = candidate }
        }
        write({ y, height: document.documentElement.scrollHeight, active: Array.from(owners.keys()).some(owner => owner.isConnected && owner.getBoundingClientRect().width > 0),
            url: location.href, anchor: selector, offset: reading ? -reading.getBoundingClientRect().top : undefined,
            background: backgroundFor(reading) })
    }
    const finish = () => {
        if (!restoring) return
        restoring = false
        status.restoring = false
        cancelAnimationFrame(raf)
        if (timeout !== null) clearTimeout(timeout)
        reserve?.remove(); veil?.remove()
        reserve = null; veil = null
        document.documentElement.removeAttribute("data-wtj-after-restoring")
        onRestoring(false)
        window.dispatchEvent(new Event("wtj-after-scroll-restored"))
        if (!leaving && owners.size) save()
    }
    if (restoring && record) {
        onRestoring(true)
        document.documentElement.setAttribute("data-wtj-after-restoring", "")
        reserve = document.createElement("div")
        reserve.setAttribute("aria-hidden", "true")
        reserve.setAttribute("data-wtj-reading-reserve", "")
        Object.assign(reserve.style, { position: "absolute", top: "0", left: "0", width: "1px",
            height: Math.max(record.height, record.y + innerHeight + 1) + "px", visibility: "hidden", pointerEvents: "none" })
        veil = document.createElement("div")
        veil.setAttribute("aria-hidden", "true")
        veil.setAttribute("data-wtj-reading-veil", "")
        Object.assign(veil.style, { position: "fixed", inset: "0", zIndex: "2147483000", pointerEvents: "none",
            background: record.background ?? "#f0eafc" })
        document.body.append(reserve, veil)
        const start = performance.now()
        let previousBottom = -1
        let stableSince = start
        let lastCorrection = start
        const restore = () => {
            if (!restoring) return
            const now = performance.now()
            const page = visibleElement(".wtj-after-page")
            const hero = visibleElement(".wtj-after-hero")
            const bottom = page ? page.getBoundingClientRect().bottom + scrollY : 0
            if (Math.abs(bottom - previousBottom) > 0.5) { previousBottom = bottom; stableSince = now }
            const fontsReady = document.fonts.status === "loaded"
            const reading = record.anchor ? visibleElement(record.anchor) : null
            const targetY = fontsReady && reading ? reading.getBoundingClientRect().top + scrollY + (record.offset ?? 0) : record.y
            const target = Math.max(0, page && fontsReady ? Math.min(targetY, Math.max(0, bottom - innerHeight)) : targetY)
            if (Math.abs(scrollY - target) > 0.75) {
                window.scrollTo({ top: target, left: 0, behavior: "instant" as ScrollBehavior })
                lastCorrection = now
            }
            if (veil && reading) veil.style.background = record.background ?? backgroundFor(reading)
            const contentReady = !!page && !!hero && !!visibleElement(".after-footer") && fontsReady
            if ((contentReady && now - start >= 400 && now - stableSince >= 150 && now - lastCorrection >= 180)
                || now - start > 2200) { finish(); return }
            raf = requestAnimationFrame(restore)
        }
        restore()
        timeout = setTimeout(finish, 2500)
    } else {
        status.restoring = false
        onRestoring(false)
        save()
    }
    const scroll = () => { if (!restoring && saveTimer === null) saveTimer = setTimeout(save, 120) }
    const interrupt = (event: Event) => {
        if (!restoring || !event.isTrusted) return
        if (event instanceof KeyboardEvent && !["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " ", "Tab"].includes(event.key)) return
        finish()
    }
    const pagehide = () => {
        leaving = true
        if (restoring && record) write({ ...record, active: true })
        else save()
    }
    const pageshow = () => { leaving = false; save() }
    addEventListener("pageshow", pageshow)
    addEventListener("scroll", scroll, { passive: true })
    addEventListener("pagehide", pagehide)
    addEventListener("wheel", interrupt, { passive: true })
    addEventListener("touchstart", interrupt, { passive: true })
    addEventListener("pointerdown", interrupt, { passive: true })
    addEventListener("keydown", interrupt)
    function dispose() {
        if (saveTimer !== null) clearTimeout(saveTimer)
        finish()
        if (!leaving && lastRecord) write({ ...lastRecord, active: false })
        disposed = true
        removeEventListener("pageshow", pageshow)
        removeEventListener("scroll", scroll)
        removeEventListener("pagehide", pagehide)
        removeEventListener("wheel", interrupt)
        removeEventListener("touchstart", interrupt)
        removeEventListener("pointerdown", interrupt)
        removeEventListener("keydown", interrupt)
    }
    return () => {
        owners.delete(anchor)
        if (!owners.size) { manager.active = false; dispose() }
    }
}

const SERVICES = [
    ["Branding", "https://worththejourney.com/seattle-branding-agency"],
    ["Graphic Design", "https://worththejourney.com/graphic-design-services"],
    ["Web Design", "https://worththejourney.com/seattle-web-design-agency"],
    ["SEO Copywriting", "https://worththejourney.com/seo-copywriting-services"],
    ["Business Coaching", "https://worththejourney.com/business-coaching-services"],
]

const LOGO = "data:image/png;base64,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"

const CSS = `
.wtj-nav-spacer { height:80.4412px; }
@media(max-width:800px) { .wtj-nav-spacer { height:72px; } }

@font-face {
  font-family: 'WTJ Nav Sentient';
  src: url('data:font/woff2;base64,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') format('woff2');
  font-style: normal;
  font-weight: 500;
  font-display: swap;
}
@font-face {
  font-family: 'WTJ Nav Satoshi';
  src: url('data:font/woff2;base64,d09GMk9UVE8AAGp8AAwAAAAAxLAAAGosAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAADYHMXBqCNhv4aByXQgZgAIokATYCJAOPYAQGBYw8ByAb28MnmCqDfneNarew+uIc2I/WmlSMbRb0bucdItRPG5GKtILg///PPhZjzPvDe3hQVTBbVWvjcs8iJVBqqfCopc0Laq1YY9u3uh7K6MKxYsO8YR9HznHe6FivcV9KNREniik/VLJu3Fnzioe59Uae2E03jkunFV5w6/7UaZThLnTPyI4Q8q2xzHPSe8y48EEpLQIX4kElKlGJSuyJnjogImjyZYLf9dxGN3FE+MuUQSUqUSk5I8u+Hyycd/odzr4qzCV+sMAHq2xjS8qc7KJK+DPNCJW4UMJmwRF34sEz8wki7X5eKNPFhP90N+fczFwcF8Jk2sQHdVFPXwTGLXxUzXn95/m1/a997r1TxUBLDjB0WoQRARhFlQFW/vfNwMpEqbIBq5+PxW2f3BSNtEKJVZzn6f17/LXPfckkrdHKFVgBqqwKRB1/ERWgAXJbxyEHwnYwlrEFBRw4ARXMWbnargEOcG0aWoYrG1p90dbKf61NY9lSy6bNqdW3BrWpwDHI2UueoJV1FlkRGSPK1NPfbt/8JtIAIEAMNOpfLpx9PzkAKuClxAW1Xqqqhy3Dyi1dfYonnky1Riqlv4DnExYKAzwE0Ze/dyv5UUQjYpVY0VzpkAyccA7sOncRbZp40cEZdapmxbE1ibfP/39as/9vXT2r7vzztZJ59KsmIYKFRtxC4pA4GRKGEBsxZCyiNkAymahhAxEnDhFE47s6p5j/c1qeUyzq3Pn17iuXfr26SxE7w4WEndEl9kABLYPCLJpZwQj9IQq+QLO7bVAAcBBLufv42Cbo/f9pzv5bkj0vXyyFJHvfW6vbX7aLiMRkJjaRmSheaFkxrAItBU+CacWgtmL+VYc9Uz6qcM1B5GI4ZLLFih6mwphm43Z0yGnQAzog5y/shXCAYNyAAsXYEO5OHyyidbC41OcH906gtd7dn801fApHEEmhZs1/bllXatCrJu//rByuZndxGxFDAx5gCEEjREnG3G/r9G1hc3h9wyI3OlfeAypLMIK0AwCjkJOLf+Xe/+LX7Ndu9y9mi6/3FTts3gtEBwIRN9ZEJyZrxmZNHH6yYokTUYjZ6Z7Tj//j5+zX5k7/yxd7WRrOvFCFloWKGVAxoSti7JaKCHhCwIOGBCsNeKACdaRCKav/Tv59FCTatbftGhRRUZqewDbYuJitj6DoFr92uyIARhIBcY+onBCNaDLygzyp//9LU6qnp3XRrs/RO/LJyulKxQJM1qYVOcgFkACoP3/W0p+r2aaU/R63piitK0VbPRrJm9ImpTEXQEzXTq2oNBrCQoNgAMIBJGDpZn/rjU9AGJzstCNIhIPn08mMQE0ilOu/l+6W4EAtdXMIi5vj/7fpZ3uvxvKODCv6oCXQAvpsUTlAVDFq3p3xgIA+CBYkfRJ8krRgWJgFhi6AHcqy/1nBkvRZCtkOIXWbErjfpkxVpkz7ywCWOSlTFSmKlssinUEOKeWE579f/jd718wA7xGiUFuObOFICqm6+8fzm5QeIao7oyA3McusEJJCyFejhpEIhVCWhzk7iLVzCBRoNn+d2DE22y2aL8GaiL7YqIfJV0CFsQkVf6FJHfeTWSinUHpWYDdn+EVRjBBXPKmzG/bvTzrsrsIrTlyQIEEkBAki7jy/mPAFFFL3/iU7LWvsOK/3CXLs/jfS5k+p+NUFvncNwK9u+L07fWvKPyd/ylU+5//MYZMKohF/7a1VsPmN0CrY/Ui8xYKhr651sPuZFMoAIqZiyo4LT/6ixOuqt4GGGyddngLzLLfRFvscdcYld5Wq9twHX/zS8oacVGSNS8pbgLA617thjS+17KY0rxWtb2u7OtCxLnarB5VX28s+9C0WvUG02GEGyARJUySLAsrQQ8HAUc+TuCCIwCLTTB9TDPHhxEgqfoIyjZKKXpPmrVuqQYsOWet9Soc+SWNyNtntoK8dG8hdm1l7+IYs2bDnxDV9xhxJuQuXqlhWRVVliCnS8ZxRCbU10riwdUXnQTrLsaJMZfbMnQWwSJbIMtlYNoV9weaxIraArWTbWAU7xarZHfacvUI4RICOMf+Cf8BAGAJeEATRkARZMAbGw3SYBV9DKSyAlbABdsLvcBjOQA1chTvwBNrgFYT612mrp2HyPEuvvvLpZ1t4LcNHjBo7dSPzdjTY2TWm6CGClHibD/mSX8inHjcUPK3085AKXvJNkZd2ncas+57fmm29fgV7nPZh1FcnH7/MLx5vmBsQ3tnckbN4zVVApU5EtlE8rU+3kwKi3dPPtNj63WF3T6XjgKO48LSrpEoOgAvOKBzGC4/1QlCqwJyE5kGOzT+DwT2Mz33ft7iAXzLry6BSy1tbstISV8VrbCLOm66Ns9pi54V3xbvHFZb2TbSEu6PR4K3vNxP7IDZCc2v9ZNEcik8onWulNC2VxlAZteJyorocUF39yke48tR1jkHqXD8/Y++cKzgnGl8g9CWk93+RCr/8u/vL98B4Hn7zgG82+O5z/LssHzrvhTAYQi7UQVgKxiHvQ7kAEQiJFkgkCDYGg5DI1DSaVlFRKD37ikZbD43F2hZuLk4Oj7cnrKDgMBhebN5iYuKMRJLSkUjq6HjpF+Alyznif1z/qafvjzqUfhjujv+o4kj8dHuDBK16398v185i2jg53Whada613dQNz6DuCEME4YH0pZ8l4Tako8a3cgWiWblwA/5NCOlzbtWQGzaL2CaEN1Qc+iwmS1r3pj3WPAAgHCHYOTcFuSErYQhBoIQ4E/C00XjWAAAIcA6AACtAAChwBrtGjNek4teQSzYL3yZ4NxT/Pp8QuL+CKWJxf7HeNlElVulLjvdPSHKAzoZ5sbI1PvzrPn/l0PuP8HrujndWNAZbTv2P/jwHkPfvZDKmsV8ptk8fuwI6ss5795Q2DCeJW+4LQ06iTxGY7iXxmy3tp2+RfiXS9q/dC1pCdO1a47njOsJf9CZYhVazpwFL4FLIkfRAQoCEGGVNTtaC5c+rEXVonY5JNUuqjqze+y+VjlGpNjIKuyfQV3jyqKu6xCRVKwikKBmwRoBZ6Z5tSEmQV2pGRF2eMKvspIuHpHIYoeaMIVMxHJcVuyLLdqBYSHYs6bLT3stq1k5TYvVdtcjWhypeKA3kq3a0qBOLlajwM8hC3/qItCPi7QOZikxKR5EmJp9YUnclApOU7qoPjVKOwE9ib2dExNYnhS4E8pWpb1KYYhMu0qTUFckRBeQfZ+VyPdAcGMNX7B3IeSEzj8gV+y4xohNll3yWfR8BHN61HHs6L1Cj3qBvcdzsd+/q3iAufRCCNBLEJkvoTQ6n8d03k2GDd+1jP/7IvUv9XlZeBv7VqIFwxYGMxPyr/OhxaCACJU/BwrURq4s+voaRlNRkjoWrskUd62Yl6bPH4oKXErmUUoUeOxxhznDOxq/tWWqtbXIOOTe1irhF+UtWLbeSdHmK1JQpX4nkWhvsdV6zjkvK21JExBEJ2desiP3CquF/YBRshVvcYDO2N5/JN/A6zmIxUuAnKmGY5bViX7v+rsVGNaf9kKZQwzIz5o9tsPI+j3TO8UxpA0QdNo/FkUi0jIemwvAiwB81cWgw4acFDzGa6GSUQyIkSnHeCvUywFALVUvLWufjOiWNK9nmgLYTj1xbyh5Te3U+wtkSTYRGwlNpMqQ/7DbcCJ8+lazkCZ3tWHI62K7YY2iSJuNMzV1VBbiGsj82J1GgtE0WcxjfQFia9+7DqlAGSXF+qgjy6LImKcsoYVHVBRce2eBzGhSTBnwzDXhsncduUHjf2oLeUO4o7bq/IFtAxKQwOR91x+KhRh7HfoyL9TIKhw03EPzioyvMGNl8JuZNoss6LCY39pAvjKiz1KMjLQFLiGx0GU+blUzoOoYRSfs+9UZB3rLHsTojU61PTdFcelObdJelh+OR/n0aFOZyzGdUVRknQISfffE6RvtjaYHPirndHOtmpAmrBGwyQRTtMVZjwrAS/JAtQvpDRrBQ7MGoVCHWJj+4rKhIKrFojkbL/KKd/llL73ytuUhMfPJ3k5FWCsn2TpQlWl5PY+loQ83usJkkE3O7MEB20rZffVnsedJRPCvIOT1rm2vGOy0aKegH5x3If418CVwOFl2RmZC+Rll5SIBgBB36iGNjTddeT7eMHDdXgIgcWwFULNNzRtL+aelbnTPf6fnl9F8dHaXT+5kJ0V6vjr16p9hKo0YQ8zKLPeuavmO6WZbTftuxMa0ddwNIM/c0ELuUxe18mZhRSp+UBLmodpIfsUUAczW7/nmivVQRWWjY6pZ+4c09mr0k4jZo3TPjhX4mBgYajCBN+pidRxS4yty46H3mo5uMuEC4Sk1+qijYzUS5CSK+uDAFSal2OGYMtsWv5X4wMqvE9eVR2Q5b0O8gQjNVSaR9amYh+mrNV2Xi/X+dCFEpZHsfgLwvdgmjXzJ7q7akW7UVGvGfJ0ePWRzxu0vZU3SP5kteXfICoHQmcQR/WnaH6ZjzOCUvmS69XRL1HJaVODuWn/Zro+W4SV58vjpVpax+Q3eS6CpBnpD5udaTqrRk3X6zINHwd7EKDkGnDnIht6I/S+m+uw/48S+rkfrEuXSsLW83TScLu3d8qXep/jRCG3j0br5tz2pGnXslThvAQcLssPJWnSj5A3uLQZkkplA5EhQ+tAsPWSxyGukHrOC+OwNPPVZTLC85Vx+oJu/7YF8Jg6ZYcaVtd7hbPDmbN5n53yY83lslFJMHGTOYTh7lLGIxuJQhPfP6+2Blax2+Ib9Goo1+qAZIek6aKA9AaLvOtBrD7ZXneltnzcHq1LBb3Dh9cDvCnCqe+m3Ejyd4bqWuA6FZe6gCAft4VDGwzQD2SZieUSxxRhAz4wzD+lyMFJa87H5VUrWlCWjiqUHCP0xXGJBOgxHeku3Y2OpPn9c+2aCcwg3cMgtljhqEVdlOvQ2iwFE3KdaPVjvew0bq7K33TONVEfaWGRN5iBJVyjzQxC24fCno0kR5aEw1tIogSKtYOjDonoHFa8kO/DXuNLfVsKckb/sw3bRNFaYlLl1yBxEdTYF+alUGdRgkCgKbXMcWkeSfAwNYKGM18xou5Dyb5FxMDiWVzqcUETqHp4lY53I90MSl+b6Z0raSIIP4UHYXyt+ghTKxftWzjsr8m87dOaoz+FBPXG5Hbi20H/RNN6QbhxzzdXhkLWOqUDzAdD00GevpFvKsNi9bVeGNz8IiYaaenKf7i9Le0Wspf0UFNXIFksb2lCtBHMafb7cQSvDtMEQCtbrsccOm1ENbsPdW0eiTgcFJ5PgkPVpi3a157pCasTty0fT1XHPTx+zsVz0RlyKbZnMK6LFrkJSO5rWDdpO3EFyuEwhbyauU88ilB4tZBg5dkXHo6afuNPPyzYbHkscn3dB0o5iF7ZMEAsVtXtmmIbgJkfCIhUJV4JKHLKTBERzExVfpbTcsssyZsyuUyaXs2v6VbQa0uwGH2/47pweWkXcQZBcJhDWkCP8Nz6GcpYlQOgBh7jJCw2VpAxR6vdgD00LsdKbZdrRQ/uONb1Mr5wWmiynpLzErxEyjmxxHS+RFN21XC96nwq9PgyRahNf1Gl1Ho0E++BCiAAYKIaQh4bm8NhIw2lt5TO6oBdmmCNQaelrWa8RKTu1Nh32xfHNyxUnc1MTOUVENz7We4ybC1GCIpgND85h2AKUaMAoEoqM5IA5QlP7YG2lg0Qs5a2HH1ct7wyXZb6z2ilac99kodGdPZShU3eAJ1nSeKiSE3ZhiweBuAcxQhDPyMr5gqcsERsfHJI+5J9WbLi9BMdS8dK0d5Tdcs8uWJxqxkp8/mziuHfkUFn8aerZG6eGssnHqPINhcH/DG0ndNM12NrHq/ITeUdOLJS4394yirb/hq1CdkNTXy2SUm0N2gw2zF8kyjFMr8HjnYMb9JhZWAoSaqDt4gfDgvSlBu3Nqp65XC6Sd5IdZ73huLMsAZpbjTEE1Z7pJW/klajC0kYZQiZdb9EETqccp2PjKfqCvUIwjDWomYNVpwD3WIV/z1Z44hzcBhcS1Xi8M63lLeuPCoBvRpWcdJO7Fqxwl7Q08nCdLuNkQfKNm7z1QaI8g1GcjtDl0tPwyzBEviaawCYWW/zxUbHBk0cmW4B/BxT55iDxWCgDzMwaHEIuZwmhDI2tFK6nqLbdCE9r45+LZoMInon4ECyS7q3rIP+g+euxJQx38/SUxoiRVkTXhWligWRWK8s1deF8XxSrI5XW2nBz9Ekxq9DvNiuvopXuGQnoke7ZeCLdarZyPpqKhsS4PbnfBPB9HteDxkhvHHKMNJqHYA1EHE1qv7ulwWXEH/I2rbgZtlRHZ53UVUz3d3flcxOQOQuf7gs3xISgHToejsGLs3ZdNldaM7Z/Swee65E4ilCVP1frMqZnfupkCR+TsPAeenb4PHdVPzATfu2RYZ5/mV7XX5Uq7rAVp4sdMGphmr3TX8o9x0vJhYMN54x0kx9r6nL7Ghm1XHw6cdP1t7cA2I3GFtVtTvj/SsPAfNnqq+LRl7JKJgP6qtDlYuCpFJPRgdcNztco4jVMVIT+9xzz1+iasNG1FrlbtiJiozDGCIooqYAcVVDsRDhFEuwhOVUzJojZqiRnGe+2JqxQ3R6XOzrqqeSNE3Tn1sqqLW+ObEw7IfVDfjLOSnBlzOn2swxn3TZGxdz+oGbzyKs0OskZjMHoJRom9nUvvTxms4BEhH2bmo1kYZTSezRNLswgNo6PLXZKwe9QM0sOimdx1ackeMx0QpU/XonPquwb1WBYBZXgRI5A5EQe/R3eZHcJNB+OKcROE4Iq/mjoppLRfJmjKxVC2SWaeCCMkIAucAP+q4Tc6XKqfk4CijDJKivZTrwOKQVNvKchPvQECBN+p76CGHEGnopp7kRtrclJT1JrMV1Vx/kzisNIAnxaEVLcrZDJZyYJuDFJC8YZe4CYC7HxkOlWOfte7st4Z9l6kpamcbH6HgfsdTTbZBiUw851X7773dHSUTfMflJa+1ZaU7I7f+vzKfHe1oYPsErLkAghkRprsLNBlVqglxghiVpxxaQrNxNhJIpRSmxDKjuDIjBJPSDiPszfVZ57pKhwx5GKxzot7T4h9sTRfF3MMxzFuPdG930HSwoMjfqipuOnYON5k2SOg5TcgmbwWkF2tZvzBEAxCifHbEECw+7MNGWCOlJqcuWthgxTFGvzf57NrJx3LPQHc4YdX+S/f6QvftlD+4QUsRRxelF1rFkgtUE8GUrAwxe3y4mDcovcakYSZYYLHDkI7qpcflwS7qGLKEkefb7QRC43ih9RLSiS8/AYCdVy9LrN03KEh24wQYEW0fR39m4yiapyELtjMMBQ1wSwQyg4tMF18pTIre8JtUCmGa1MgVcKWqQ/uFaaNZxlsr8O5/UGmdbbWMHVruC8GSwQ3FbjSYmsxrpw0L5yiJxip4U/4Cyt0gkdaEllXUj3xnEHBpfTpdX7q0+aS+v/1uQrbUCn+MK0cto7xcozmhkck0d9Kk/73ijujMKOQG4AyFGXM5XAoKq6m9LtsyPXFMyW5htmXPPPliScm9MgAHzIUZ7IkCI6wF+2EfaN54SDaA4dgAdoLTsEWhcPoQHCGtehQcIEj6Eg4Gi2H4+h4cA226sANnQV3ODFaD6fR+cEDXQJPdBm80JWDReAdbMfBGfCFs0d7wv/QVbgI/4AfbAD/YPuHQHQTLqFbQxC68yAYLld06iIk2PmDsIDr6DG4gR6HCPQE3ERPhnZwCz0NtwvdDPfQc3AfFqPnoX10NzxAL4VY2IleCXHwEL0WHoWK4Ql6M8RHJQcd0fvQCYoLVUIJ+nDojD6BLuhT6Io+O1gK3aKXB6XQA8oqehuWoa+hCpZDT9gCvaLmoQ/6HqrRDwUroC/6uUI/qKnoRw39o38rDAwNGOA5FmAwVoAXWCVBSkzBQ/sE1D6thG2wGxtwASNgHWyErWjggRwbCFGQCdlgDUqYCAwSgAc12MNk4GAs2IAG2sAQGAaREA3SYD6kgQrGQz5MCLkwDvKgLUggBwgSYQwI2CAYBUkwEhSwA3bBJrDFBoMdtMKGhPXYMBgOq7DhjyGCSdjoNzmAGLJgNOyB7dg8WAObYSgUQXpsRGiNLXytAKbDPJgNhTATZsAUmAPTYC7MgqnY2kdYgm19KwD9UUBaceItTi/DJctXpOeLHXfZTQ992PdZO6xW7iATZoGWExBItDPNDEGro0nRkmoN1viULk/cNmZNLVSxkvS5as6ZLya+ptqaymuRcCBasEw2ik1ls9h37AC7zhrYC9YN/wJt2oMPhEASZMNJaOMmPonn8jn8J76YL+dbeAXv5FbNYSweQlwpogIDLuLIdDAq763HkaSMmv3eSd6eNXeZKn3Vr5VkyJorqvZGK666zbzOt4lKdxRe4KLvWx9FZsgYtsUzT9q7ES2pps76215/Y1W6VtzEUQutc9y0jc7e4cLJ7U6GOOKvaYMOGwwBqnkKD0FaWY+t1lHro43Qto8zT8eRQGJpSm/G8vQidDuvvY+bJLSv263vxw4/76TTpzfqN37zT5Gzsk+VfykOSqDypexH2S+ypbL1sj9lZ2RV6i31kfraOSW37PP5utnrflh3w/j49f/qa+xr19elb3DfxITchNkJpQlLE9YkbErYnlCW0PK6lfq/z0I/y01clHg08W5P+sdc+Rz5KXl9T9A72njY5Cn+VNT5DjRNVx5UVvm+Zub+OeSfk+8tv7dSmNUpUAzzYRlcF+9ZZHc3B5sj8fd4B/4T39Reuxxl28s2huSQXLKKnCC1ZhwiRqSQxxkHc9Twm5Au+seXcGZzKhfzhxX/OMGt6vtcL/absC5rVWP31Nbv6l6pldLSy6WWvasckuPy4bmvfwNd8JfsTfYW+zEbf9u4euOOjQc3XvFv8+/2f+ta6hDskL1p4qbcTTM2FWw6utnkuHHLp04hW8q3vBjY6/YP5+HOU7fO3rp/a2Xg8zcMQwKGxGybtq1g24/bPkrP3v7r9qPbq4M6gj+xjLaU7Fiw4+yOxuC/5WWuETsn7SzauX3nuZ1/GyIhgUzgko54koia2ecTrL1Xf9Rvv4fC/3XcYS0ilcZV17qu7h8LjU5XtKd7vaZ92Jf92J+1MLbFJnbEsrEzvSp15mpkYGHn5hMUN+qOBxqs5rurIa1DBmjR6wn9hkza44w1Nk4fGhQ6eLHNrGQ1mz/VcMAx/v39g/yLDq85vOXw/sOnDteMuTOmdYwW+C92/FIoUo1fuBT4zZfMmYKbHwsw0FzAAUtvIRStQRUy6UTg5amlXK6Q3AJ3NEKfQxudrgca2170touxx1teAP5e09jh+/IrbcfSPgXmmF8DHLEbluVH2smWF0TW2wqKZqIjMObjgN2uGDvluN4TeEIu/sFch85u6BqMU1wbiS2sgwr+oe/qr15Z4cjOVquzs65g5RQb0wti2koq7C2TeXmzXGPQG4hLfbjsvxSWm5GrKwrQdn1Tn2MignlJGiYY9fk6baIukBC3F+EHwbsX9478Fs73vXNA0lpvuQzrA7e+Ali99kTQx1KLfgVrvjBitwFvYwNiN2wqDdxFbiUkD901AdPdQ5yYtxls6qY05m1KS9Ybf2PL4ag3iOEVfZK3ccmiMx3EmBeYgHJO08ZImZtYZ4Ez0rQy47u3dlaBwlNvaSuHACjNnmzt6iC+s+9z5saptMf9PL4pASccNzyuwzwQyUf8HaSwqgX1+7GgHAoP/do7ESjpNrGDHdX3PQ9+WdsvXlk73oxGKaqmeoNqj9Mw0HYb2v5uvLDLW/QdtBZDGtKfZYibBRrE+uesboya6RVqcHYjnUUlXm3Rp7SXc6R6FEJsamklaXYlEiLBlZkiml5wrRC2SQuCY79e9KfDokAPtdJtNbDY9/WTd707TsBP+47KwMLWE2E3O8FVMFkrfdZ1rNbCimwA7wsT+aJlRzPQ5vh2Eotc6Uipw5C+oJ2Yj3EjEZnqd9U8S2BfBqyeyyzwdGyQNRkDA6jpXtVpxIUbTkJgY9yv1csRCuikozCWObk2/yI0+kvD5RY0nyRTXVWp/bBi1ed4hD+wIucgy8tpOxvujenWgvyDNRrg+0jfabukh8IJP+i/lvjrTJFUSuDxAqdMXr1svYy5G7cqmLwv5/R9VfL0dx5W8zLpIewp0cW72Elymq2M38RvQ8/8KMd20Dquofpa7m/RmkjQbj8JO/qredKqzzksT1Sa7x2JqqwhgLTR62XHi3zKfHDEK79WKyMUbgnX5osNJkT0G4GC4DcL7LxUssMVBeqjaPW62QCV7Ox5mVOnUnYBP86eDW2LYdD9UZrns6NuhvMz7hg3TsjuLN+p1yyM9wbyjgizRXADe8g5uLcBwzm28ZHhIoIJkRHO2lfNSyNsELqwRloAerdWfl7xtEZgZHn3Dq8+Z+T28Jn2u8+ssltv6LBtbuQu70LfvpViVa5ILQPkD7Y6b3kdDP+/UCNvEbzqu3vLfdvDOm13lXearTty+im7UemSp42GDuckgw/9kDPUh1s7ivDXBw3F8YyRRemDLd736oFTEyb4SoM/6wq1Cd5bKevg87XeATIkvhx/BvQh1xmNKM511Irw8FZFq9r7hjNxHtYHrfescgpo5H3ATRucp75S1LC9X0kYbRw0S54u0QxhS06YYZFjSYH+aOxScGfOwaF1QmsJwfE11f75IP1XyQguvZANuz2FN7M0th+Hg+GO4XeZSWXG2ysCTjxo4mzy6ElD8qZNoTpkewV8CA7+fIVqBpUznHzyW8IOQTH9JmFYoeBs60QGXDq1Ejfh/kq4cisMAh1OHxUtH+yRVbrFln2xz/gzcLZ/jiQ4pyaBmTshx4Qf05eNC4RNP4Uh8dzTZHWlk5pYVZXtEQLZOXCz4oJ1QLuMNzRkbo5Ni50BjD3+qZ9h7g5Lk145GpROaPf7QGvLsALnZOCAdO2paDd2+rUNZCZHrPi/UK/3PsAQyi5EI3cCjZSy8tNnO9sGw0h+TkTfNm9ssED2laj/cSVQJoLg/j/cQVJ2Ah80cYIfzNe0TEBtmIyUGQFVYima/mHTPnIk1njLYMQwARPlBBxN8TNFQhwoAfF4rwLk+068x1caCETaYpXTCJqIp7pxzTKF/e/dctzCNkhesvgyb7t4ebcXt1j04l6A/NDJZCiokBAHuJFeuUh52oRdlV05WT4K8cUu6lM81mSHmEPTtl6H7Xx3gvB33eJaoUegDzYOk94FTi3oWKLVlcscu6eESq7SkuJ3o3hxq8WG5oXrvJ6TsL2PayEx2L9a9xgZ2WXGVV+H37zH9WqBY6ZqhSOnDbg3nK+Un+LqKheI4YaFELb9MP8I7opeQ+j2ehkEHBoy8kyttrZU/u2N7zLqFoWJLrPETiKHR220JFDK4T1ylMLnesua5oj3ljzHcgT6vvMyX7qtV0NL908BnmO3uAkt+K2yjb8ZkAYzsPv5r2PGuEUOOL1lpG+nzfiDEfgNiNamcu+NC4EF5rKcEfARtjfFN+JyHBoJc1dDymHAa6YS5FsPhZd3iPszlCa6r7wJSTI5NA2k+edTxI/1KuWs7o+W5lyRsu4nAipSy1jI4ev0goLmIo3bLKQP3un77kBYk/ZhY3C5HMiC+vx9skVyvHIustdPaiF8MepJ7Whnfyw5jfQQMTjrZm+buO19+HQ3mBfMC6PU+UNDlVn2w8RurJ1c2+3L+hlFn29HmyFPwZAFtXcd4ejQM269+TFUZds2q/LfOmz+TsKyvIiRM2aX7bbxqF3wB/uld8dRcxbscTv001ZaQfLdT35Fliyw9M5egNo3lsXE4o39XjqJaK9f8TkqVY73JHc2giP8hvJkRbhN/yRXvgjy7sY8CBZEuFPDlPKM7Yh0kDcb+H9NaNEvtZSx/OM0S91rFyC8scFeZ9EiF97Z+MgE/Jqrv29OPKShX+jcKUrn4S91fW/WiD1l8Lp0Ead/ElNhwefYoqnDJsb3mr3e9jFU2pPXG7K3pOF8CXvOFfXbk6bZaqNdwh5tdCx+2JZ3mUcnnUX3fPVibtfzSVHL+zUw7hXN4AFLK/cnW2M3NMJyd/wE0NVBGrN3ngKURsu/ZXGWV3feNIG76U9bANx6AuSEvvHOPIbg4WSlHVu0p9TT0VEyzX9wRtpW5/S3X7OLLcm8uYNskS7VMnfzpJTCQmdVf1EHfbIq+JpTFqwbAOc8nqU65RWtuOCzhdBdag4iXOjlGC358UK4gZNAOQ974E7t+a6e45EF88aDA+ebsE03I57D0Q5ywQKwllfznSfF5i8viYkzfJOy6MAEuEMM8IBtFlhn8PbtEBNfi3//VsDk+rP1PXVn5AyaV96JssPs9uzEHeW83TfO0KSK4Vz5Ebp8sEjJTCLKiZ+0/6y2VTR0dV6bHuSUmLbJIfmddo1CHhXX3e1ahU+mbs+A+eXWrv//auhziwN7T+S9qRx1P7PNX46lX8YH/8sbygz20fgnQO7dk62UvGXAjDQyz0OZs/Zdoux0shyYg5BcFmOmG1QnFZMf13f2Khqsj4bis9Fi62KcG6ocvk1zr8wBOBZBZMLDS8Rqng0eLcs9/nhJiUDpqzxffPtyfv/5mz2iBJ9bJE3qoAK1ilBzkamR8pcfHX/VxY8gY/GVKXyXwUu5fPzonaZjA9yzaAZ+TN0paDup+XzFBzDA/CTFII/YNP/EfVZfDg/Wo3FzFDlD3Mx4LMZDPspPrspsdxd+FHks62LQdU1u5vlO6vAnATeqesssMSbJD1515LU7yCG56CX9mqX7RNtkgUavLJN9dGtrtVJaB6Pnq1IVq4NV8mDBTmFQDABZ4ncoY46KxJvVODUUHwYVr461lhu6JVNuKfwuHts3p4UGApovEoALx5Nhq4LKhcCHX8VBt/BBfWOUleSMmMvBsg5nzDdNODi91F+uNMOITF3rVLKMuVPQk75o6SvrrC4y1cLCgsvJsHJtjVrLJyNyLILQXagXNOV1nOfuFCpwegmggBezYoxLNnyMY1xa9480pP0pjt3kaW+LcKiKn9v0t0VRvDKO8R1LmLsQW8dq7+fmL1Zlbjxi5mONdCgwZa2f1KPb8JoFYmQd2w1cQBcGcc17S+ceNcVUMXo/KX6F+eomQyd9ATRcKtI3wKqSHgXD+QUt/TpYuhaiCa72sa1sChqOvtEixC/t0E85Q13zc44i/M0BQ0lc0JxAdfxxNGRvQcMxyZ3S4HsPjNpnaeNvyI67p0aJsTN8c4U8VnpXy3ygk7ALNI0Hxuyjc4N6UfQpr3iTeNtZQTOSbT++W8RftcC8TDA5+DgZx48G9SlPv5WtpW83NEJFCfshcbouhUII4JAtcN2u2qE55MJD5g/TV4rWhds7KaWnbPvU+Pr8n08vXzTUUZDDuVsKEuvOX0NwLRoUn759XqS1swQjFDtl95tnzRoFRfkXnidEhnB2KsLpVwAHg/lihYzHb2PzEvGiIa3SriUsvr2lxaSUjtD8aVZPZV+uezSVa8F166fO741JwitAxNHgMu6I6INcYvFLPama3i8+oSEJbcQkF9RwkbbhcZNqeXXXLRMEDWgHMSTd3v306x/vyHaR0m+YD7RTs74+82f30t3fnn+nZ8wCOYxWhaTH+5/mrghwrOrv2BlrXbAAz09c5ssGZ6QOz3n3VSclXGRBMt+mLxFqf2Wl9apV4+ON3lk9jSXDDFfDZ08fMfGErnYsSdp/Ul+p6dz0fvZpaUZzrpTklZcilsKoD55QygA1ZS/IQznu0EwdrJyZheBQDg9dFyOOOHFk2wh88IYkee4JCCMhbmjznSRFP3WF4IiXea561y58XqzNUuH8Mx4t6R+89G+Yuvx+yV+lLSZzn/E5Ako3pJUhCthiwBdOWRrnd1rI2TYLjOJ9I229feJ03KjLWF+QbTRn4FGPnBYD+FE1PDCraKOtb6D0y4WUiUXhse0JOm9dUeu+l1yKsgy6TYD3rScSaV38mBXrqyzx7HOCNYPMCFV/3p6O4FmCwWFT3+YqL99R0O5O1Itxa7mqyXY0BR4DPrurR+TZPqN8VIFEjvKWMxtSVyXOVMYzohPgxaJWxJeMB6zZHSexu5zlE61DJ1Nd5C4MVRDgdt74NcqetVveVcY6qOG50+jzkSUSaO//3I7hjWWlIzsGxzI/iSnu1ByN7x/+PSOjkRG1AtInIYax51ZTnfk4Iy8ZK1+svXQfekrsJQIHmshA8QwnoeOZPCPvXZbmxLG+W1otc/sQAAd3nTWPQmn/QJx2g+cpfCAMangJP2e9rYFmbBYAHSEWEcAz4uVLU6lEE4LQKv2AcYwmEdHCMIMgtjKYTUJ0fkYomorY2WGUf+GG4cDOmNGuuofQvMGX2Ei60f0s7G5PgzxtP2FBzi96QOss1uGxNOikfrBYtvCJhHJiEL4EF0EarANlzTNRx5yHO2kIO1B9c8QyNQyuXKGc6UzlqtcFHM6pbL0VaMFUpM0kbxRokhKFQdYYDHME3RiHPT7GVes1TzF6DzhqeZSWxOyY0+lnXc4RbooQGs4BOStq8pZXcStzboQipKTWLFLBvtbtiGtWGjcKI0GFURaZgla/n5u2lRiKnDcAl66U5imRo/WkFsoQ+a0q0UjJi9qipcAFmJumjPYkJmlZlJak7KjLyXFOZzQiyQhZHf0TZXG4zErj+dMJCCeOBK3lmBxkamSq+/ISFEiP05WeJLwkmAVOhowgE5k6/jFYbLTRqhxFQd4o5TtuBUJazVIWPYecJ3TockuIRIZLjRthiDpNiPSswDK2EzA/sMhzLGE9D7r9LxKGnsFd0R0emKB9/5Gpq7Hi8ZOGeQNDxx/xnobDecNSZ2NlXtLCTRMobd78DKCo1SCmDSzLvD1KGxIuptkIj55IGSbTarySHR/uiMftHGzgI/aJpu+LdM8j2LrvThjp18bpl3z8rbICcIoRixjAIUYFyomCO6MYTRTdWR53GhG5FAAc4fg3AYxk+BABoCMdB/MAwmPiNYj1BO0mNHn1bOlqpJPkv3fdbKYnjwnHwSyfh7vgTfuPla2+zwqX7gr5XCPYtzWziSkSxmkSdjq0IrJu4XBLStF2t/SbbWYniSX7FOBCBLARhSBXPyHC4xoSES8P9OndcPtBZeWXMJU/kJfB4/BnHAiXDm9++p+grffS5BQ/TbB/C/3ZW/RqcESwY1LuZteM263c/zLC3xEE15i+QY5r0PANM4v227AQKCIggRgQALiB1xYAJddyjzfnYERhgTBkqA4l2l1T19lRMyPAITZ9q2Ps290a9Tv6nV7dNYnl3hQn+yBs8TjZwml+bjpF2emgL3ygOPQIjpuXewJ24WuxqcONJkCVN4lLfkUII4aklL6RrwXmqzI60cv2kvUzM0oNu9zTLr2tzRMe6cMqx2+fqk4eFxBXtX5g3PKnGn0j81Gjd37pqb9vgogoICihmBBhlJC/9+dLkLwQdXgTkKO4QAAZqF2JOsRmbHaOfav7eY2no7NmWoCZyrLSv1RWHfzpj2hEH7T5owoVBODGCEYQoBsr4k4jIpYABgc4LCEYIxg2VoDRgQ5jeRjCYirDgY0qz+qmlWzkGE9kf1fEGHpDXi8B8BgdLPNx5y2z2PYGHrvzoH6CaXALymxl/HXuEFTxASeCz3KSnwoH4K/p9RlI7rVkwnYQW8swcFrYhkIOOU0ChKEdXMM1wUIjAqp7nlVzThuX3ezY1tHT/UYFHLo5is60TXnk5QypjoAvVOnW5rbS+y4x7Hbr+v0jxhtirWWyYdrdX7o55DQJEYY98CJHwEIjAuJ6nOK4Z5PImS/z9m+IZoIIHzqYmfE147t9dQ2ejPmtSGcChy2fAd6GO+3mPf0LAhcYPddpMRPYhYjYX42KEXa3WuUaX4ZxYnf3kodNtUUttxflZp7EQO1H1NPWcfx0y3jC5AxObHGw29Sa5Xigm5EzuV+SsarnlXucDfUKJCgQLrDETU+3fIq4bRNm6tiCOrpS4X5rxuOWuqonraFu1+8annq8An+w9ZEQcCWrXkzNGHalbSovoywVpfTiLY34KC5iy2uAO16kfgFuw/63b5546WxqH9I8vc7iGpW93fOvkEfrztgcAcggBdIALWjVLNpcVk4v3ShOzRgsTt1Uhok3v5rW/KS+m75siHtG6v3m6kj1QWLOUEni2qSQ6frSMvfFjzTSfffZ7Mr76/At+TUS4gNsjS4Sz57NuFx1VmwPWJ01XqMdM6ITG8eJL59G+GNK9eaUihMviDaeh7HvfLmDiHgBcb8qcXeu2ovWY/mQZMS3IZ4tu1foWL4oOPqHErb5ZMxHo4ejGVbLLBAPL0ezTtE0eY2KyDuZPyIAD6G9WU3JDIvJSxWP9u4GiX/icliVnWmVWoATrHKJzFMlxCsvPXWImSrEw1i01/mdawTbhtxeWBw+uaw8Jf26tg8x8D3kmy2e0cUWjmtpSWaa5MPfO2R9P30pn3Zf2Hh/a1+XFMxdkl8rIUPK4dV1gMxXJC+quQe5uSY7NUWtzXhV3R6gHDU+ow0zorO0eFl/5GbjEoRd/M7galrC3qyWkfyKSwUAmbDMEm+foqRSrxe0RNwZqnzIuM/+u8XMxUMfFUkkIA1lBYXT1i68t4tiZQPksvZyR69vrBFPavQ7zJDRuzVSkWMlPl+oZkUtH6VUlS1yOtkIRfn6piFJNODKiuUqwXG3sAI0Sj/AGcYxU4a5OOvl1V1vgJb6ZxyE9R1hPX7aLDzY3YXcQVhydp3XLnzPsLvLeIndftqse9N354LT7ZrSTfjfJ2rgKKDKuULbHl0kft2CatzWv1Z9IeYW1B57VtGGWbXvOXhu1ycYuoY35wpYt6sp16kP7znSxrPeUyEA15LuDxoO0QwVM7FX0LwXgb7aKkZDKZUrdjh91RSdpIJwiqI1YvwSZawtN1u/BJOvwfZeRY4P4lxD6V3HQ+pyp8NIO/lRXZpty8k2GLUqk4bv2R29cgU2bNNGdG9TzJA0FNWevGeGPVRZ4klm4ebFWCLmjt9dGT79uph068uE+p5wr3x7K23X/fDx0XCjfOmQfUYsDnT48dwzkdP2roKBxHlVIkIvxt1FLT8afSJmLKqtqw17raUBW+OJqGVFqGuXk2/PiW/oibTH2AXfTJTP3OX8sKOxpjlYL186bEsoyLUlsyRTxeAch6O7oH+QSsTRQaoVU9eTEUdN2EfZTjCLsZgrGut4YMBr0Dri+1tz4hvPhvvDakv3/UdNkcaLsDTQ5sfzukOnnd35g4nzKkXayeuCvXdEjYWld7TSIV3ih87GSHO4YbYsCbQvndsd7nKkxBudHU1enbpI2JHqpBWIt+GGYD2fZe/t32CvrDQaK1UXjcuEuBypwGlTdVVT05yawMDYrKSga3OaVY7DPHxU6Jhjxiqu7uaIP+HW92QXd9rMVtZrtcUDk13uNMKm072sZdVvHnNd9ZgI4FMCdVEimlik/klQGx3yh1spisGJSSB+jEkw6qr3jiIV1CxUBKiyTH5AoD2cjA8KdZ5y1IJXwJqUyFfoT05ZHrLdJtRq0aOlApXkLKsBQG1BmcnTpr+n0fVruE+/2mvoyV0Vto6QITsfWssjzBMtjO3MyyiQt90GDRwhu2wBlgJa4ihzy225yFUkGNaMxUnITL74QUH8dKEFueAuhOpOydlkoT9Vq8yscfxBh2PXl8Qlo40D0+JOeFx2remOY9GReINNQ+Msc7n+gE2h5BTF6x+Toqr+MnkFuGCPr9DJLhdNT7rmFgRB036dsJJJm3eHQsmI7UwVjdPMWaoHbNhx0xDwQN/3FrTYSfJfUJjkP+JWQ1VOSpcKL2a6cu6bdkqIy69DiEPWs0C633Vopl3Mm3RrKm24uaPRiB1eJy7A21OdUMXVQYomW6rLDPHsJ3hXr8Xs1hI22kS7+U1zTeMamPn5uVEMufbyh7aqc/hcT1QaMSHX7jlL0vDk+2EQs96UR9hgR73rycLEZ3+drF63Z06ZYbSnYvhZrYHHvTt2FYPB1q3PysTJyZfFu86W+Ajn2vQrzuU6PLw26ChVcK7N/7yWw2NSxMT32G+BzFoM52VU0IxAwVKjVffQIBkKCggWDOKd02I610+ghRr1gf0pOBFhWcR+j5BVAOMJkiPhaiicQVmOqmftNkbGQ2pT7tOMyHrUIuoGBNXw4RXAxeOlhwR+RyGMfdtp2CnCxB5sX0uz/oql+nHTuhebDOFWx62tZ9Z1n9kpZy1GmQLpRXzpONBSadbgxguBXjoC8CsOkiEaHwaGD6xGzAUIEdHFcIuFYlmKiobGpyGlfJRxEDnuGAEhbpoGgw5xg+6mYyZDYP7+l8TwNJF1cZ4RgoYZh7gQbrVQrI/+wSChexdQUChDOmyaYDjjz0+wCxTi17+PxtYFNx8jYD6t+qP6XEePIZD+mdGRqvRMfuP15/JfW2rzwwt6SDt8+yymqv/aewDrTTBL3C3j7JmZZVZDIDA3a3RYHm5Qa90T7rHdacHOXuRs3RV2Ad+/EeoODjHs2aLtqVIO19b5KBLUEBrycYhh5pY6rUoxokcfpXBQSG1IUwMrSLtSuqw8dznINGGb+CT1icw44B39VuPD2rqHD+pnDDfTSOyqUOoeAqiPftmMmGzXQjdjX9ImnRShzdZ/l/ZNW949nVCKqAGNhHukR9O84UYmTzsQwFC2b80cRF+tHTh+mdtt6FHd0lNTPexhGdlvnIzUmfd8I7Uafc41e8dUl521clxjk31CcK393GorUSTpTcnNGHWWHpHJedmxi06iFWvn32/Vt5iU7FxVheBFZvT+TQfM/FNmfwBZ+2zA6oM48Df1GoBvPylDemnF1foqCWvhq3fpOi1Knkxme/Y7hwRHvCbN/+rpxgbF98+SDTyOT/1Q4oAPeVYlwkppcoPmqp5Q22y6Jbk/+avdSlf3ZugozD04YT7BPxXEbeKJZgdOlMOHoiER7WgbKjkvqtj1AykUIoXukqgIOUvvoCRxkVwinbrNJk4zl6ISxipN+x9naxmI3BXcaL5PPTo7jzxyFdy/U7gpaRnuBpBnbr9P9FLmdnBlp/NP0d12EnWkC1a+1enxKMK1BenN2M1Ic3EefqjkD+G1owVtF6LwuDWr+Zs1vzRf2zyDfAcTgoZRvMso3BWGm+I3miVOx0FH/WrooVvNOuj6ss4WRDXzaqkEeroRzSjlNSSg3eSHDNSyt+7LZIVmSpQaGWnxgdPogXFeTv02Zrd5PDbHmHuW8OIeE4AX80RJj6J02e3sD5W4fZ5upu5c2K807SnZS7iNdMHONbTA3EBnQdAacuiXcIcI6hK8sw8CfDQ5OKgPGqM35C0kahfXzQgTV66JSA87QaKSAELVKOguBaUlCgRH1kpVnv3fYNOIBZ2RHJ7yWoKYKjXdzyDZ5iytnEbgglYRvUgpa5ZqDYCOoasRCpY1rFP6bjOWdUEd2p9sd0bNCuxx38Auo0c2TEiYC6UaofWfdAbwTQ11vTUOE7ZIhBnOPS9DMqTwRsHaOY0Ty21b7q4t2BtoqA8Z/scmEyfTnV409NqePF9IPANPqr9oYInupq2dJl7h0IoqwGAP8d/ud1ZfwrowgHKdvWGlyoQV3KWRBbHLXxBN6EB5fkN3ZbGClYQRTbeY0PFVeqcybPU4wBtK0u+Xaj6VxZvvmgBf1YwwgP2aCd57kfVAOmlcuGjhsInt+o1jMGkx1mdkTBfl7EifwdF2vb1cmWheesWM78Y/bTnykG9d5sa8PLM5r1w389YOM3EpwDvVR2VlD8xapv3jYpiHd+6Pl/wXFB2w1TPt5I8jbhx+QKJvvaToMecW7ywDgc2po/hy7HI3dGGbi8Q9eK29sq05nRAWlOgcQ/UYHVlxuJnidnn1YU17OUx2RM06YG3l2MwybBb83aIK20kwchWNXCP2nNbj7KgZ0OJJAtFG0huuCu+pn7OTHNBE9GCRFvMrZMaV2YKryhsOWy+LrUoRPZWmal5hwpIfnL2zLN3vwsXKCiDbIBeuwB60LYPfcJ5PCZgxYw2wbapHH1z/ybEtRUOlSmYTWUaypC1SfT269Pmzmmn97KKTNztFv/eWXYwzNUpwLJB1Rg3SBBGAATd69Q8JZaDlzYnvv9xc8T92KHsJArMTTWGzN1Rm9uS1rHW5mOAJyPEUCzFfeolLvUSLJs7/xkWPcJePeFcIRox6pmLM6M+J45tl8vl6Co8tlzlBZwkXXZO7pmhgY+q/QBTu9besufwZfID7pJWFUOBnulydL4yHMTd2IpYfC+PCY4NA0y0QaT9V2c3L0KPcyAaxxg1ai7PT5mg4sTKIBy1d6DYvVWHwXfKFe3li4d0XZP+CsYG6zv2XSOws2SVUtLT/sm5/Aw40nrgigPUB7384ZNRZ9arrlmHMavfD+NdO/Z4bx/hd7C4nl1kHi6KZLQLACruw/i7RfK5Nv2uTg4FBi0VopRlmYZjdM4Cr7hJx+QIx1y74+3MGmC2+DU8zRNFaOdK09zdY1bbb/4aJYLkuAOwDwLztiqSqumV2IdW172EMGDw295FbRtx5jTXkgrOhZO2qhvBcso2pyoGK2oR+kmdgU5kOG6sGHqUNaZY1AoDeERl7wIoeFAkh7WH0uJyVMEjVT5Opdact4Xmd0frE6EqfKIQXrtqnqK5Kk8T61PTm/K7gmFuEo2GRDNgGji85msIPRNDhtQhzt+XlVMvXac2tHYgVHa1rNtVSmJdCJei28LyFJ5BOn6x+gTGKEgiFe6z7saRTVW99gn0QKoooPCUzafTuIjl14uIHbmpOLnPsCt8KNMqhnFIkIhzFSpSqX/XyZ3fdSa4oLePU+d/eNH24ttfmDxO1ULGJDYxmVMcvxHpGobHxQZyr3px3wzA65NGZSSZOoTvkyEAqpO33x2SkQ0AOE2l3zqQUurpvHoPWAhpRyRiiBobtMN+DCxmJS3XJO7Px9xLmTBMxMLOo4mGbZwfUk1P0ymENyIfZbO6zUnU4jRm+BOmhvBcBNLSDk1QUX/TcMblJWd9p6yjMGsyWVndKscf0Yla5w6Co3F1ZQ8aXojTGjl+UvseGcfuUkG+9GVcwpPGAW6mnJvjenmSGrsJrLLThzFe+TphD/HRnrU/OPSnQkMZambS5IpKttEu68rGZJsatrlN2XD0JYJx312Wtdw8phsG+kwWHREsMr9W694y1vZYoddEOobXbsvdtwU7bRGOO+0euGTuS3lQ/+66fdnDEkG05QNKDNm25ImZa/808rfMjdurbRI5Lke3iikudY9dM0EOy7H9r/v8YAJbfuVf4/lzVEKm6nNI9aPIolY2kXSkp9OS1HlVaaUzdqcaEaU56hwzZ8EXAYYJC3Nqf2cwCltNRDx8GIDupWeCHUsBEBMJABTUElqeSwXBG2EEy4V2Wp+CCMnr5OCC21hfdOa2FStlfOfxVylj9yoNbea5ahzVX30UaoPHL2SsuJob3G83o5O/MOAPllClPi/ixUYbDMOKJYf8JMpFEjjmjauzOtWaBvgYtrG3w4eEfnIM95yr9n66a51JuOPg5K9/b9fOYiniu+VA/iDP1jHjfuTKvp7bOQ0aK6XHEerVywyfphqZMMp0jwTk2KGLsE4qRQ/AY44XjP+T7zpEMprmtMVfGU58hvsR69039c5kzanplZXrayvD6m85Cj5a+biLroyg2vtDEsJrGZFox8WkQuyl3/w8Ogm4lk/x/GibYrpswfb3Zhd8aOA8H9Got7tk/2Lon1H9g2r/QO/KWsT84WN7myMB+PNm3Dbi0bdo/oGK41+EXlQVgUoR0kA4M78rXJp8RBW3ckfWQqb/v0feWmxHpTtqFZywUhSCTTBA4ndPIppD6uAen65382wVdvu33ts66Rjg5pFnyuONfOy1bFPTWr34KMssHMY3UwzzQwdr/Hn3jv1eHFnWXP252zeqVmLvPJ+71xpYKd0uLO2SYuU4n6RNd28tIdITM8bUDF+ygBfIEmIab4sqBzVNIAN0H68G23HMB5Wx/ra2NbBZi5IzXdshp5CtcAREQqeyDdIWtUYQoCgJplBAnx37EpI4tSAJtW9s7J6ExmIkkVAcxIVnzpdJxjZ8ONJyFDASk/yyZUJAz9GQxHsAbDKSYpAWRGgZnfnMJyi6UsoR4zplIVzwCusMMpJPeBV50JeLea6vyuMa3XsVfOitQfS5M+oo678nWMgUt5H5E94QHfI+1mE0NcGE03KiYrpXz9EMGc44iZ5ibnohGBfiFcaUdXdVcJhh0+wZCQgcmw8F6Qy62NqU7XQ8DtWq3Q/0k/q3fkkagwREegQaF1dFg6QeXDap8t0gBRJQXMy2fvd2S7300LA3pMsDQp1rf/pMMTOkI/I6TNSGAP616X+uhfKCnM7BGQoXXm4ww+DgaJgNWpXEKo3jzjBF99jFuHhn7MwQXFx3osRiNwdEbtwk9NxwZCnDBhYkZVThWAUt4RvAtyL8cNFnImakMcchbFH4Qws03rcTzSNWKj0n2FwP+u1voAN9sPJgXt1lsKOY5tO6Da8a2ySJTKO0vF0pPr52LQBz7gFrIf3MYYhDPx3YIiR+z6z+gAcI4WpvNcRd0rxLExUKPxvUovumO1gCSi14yAe51Oxm7Gak/e8ELV43nIz9eHC1Cs3Mev89ZTdB6zmLxjikpnoNftQZfIspF4XmAiNlauvurBXfcdk6+aYBgecRr/8Vlq1Q5npPsuQj2yK3cy6isBsmrDdJwttTSACqu/OXCme6cVpyOxF/4d15emJS5HcEaNJ6ne3QZweWBdqrXMuBfeo+c8JqDvKihL4t77o3uDQ/Uo/GzDZfd0xPRLTzoqj8bcSmX5VQ++RoOaMSL7uDLayFVMX/9kSFTNDQ3jAN4mmDQFtOKeW6gTlR3O+t0VM36ukVOoN2EGzj0fC4cXbmNU5cXQqpi+/VHhulKgFX3/LdaQZl1+LiEIchFSa/DvB6xHAEk2F79Dia4Xt3bpDsWhsbiOTdQq1AHx3cIDeMv1nMK+KfxnEK/F/EHZ31bA3HjAlwPjTaEoCoB/rDcodbM9b2Zhrg4AEdiY/CJNgXGyP/nUdRa3vN6tUj64VQv7UBBcfB7jZaNMpKcEXc5WJ/DGWOnCX1/6rvPZ+lZK7TVXmFTreSh0mJ4eOTQjU+3HThw4z9R+z8rUlNDcTR7IL7CROphgOEmyJJnul0eqPHWR1/9jJxMMPCIySkEUMtqdFktbnn7u9zDqmvoVZ+jzYfDihURL1EyFMgknxKuc+A3BnwatkPFJi9M+yxvyTa1FI0v1WxhWW7RvxHHs1AWy9LZaDaX/cqWsdVsE9vJfmeHWC1rYE2sh1mhI43CIPCDMMiASZAH38Ii2Az74U84A7VwHZ5AM7yFmpHH2H/aLB/ELdyPR/AkPoyP45/z2fxb/hNfzNfwrXwfP8SP87P8cqQSLEgdFYobI/iC3QKha5CSLMxTsP13avexkFJYoiglx1aEB9qgzVWvxZLOgWvCPLDPQqgTrstPC9wIHPrZv6tsfmo0NB4T0r2VINn2fuADvbX+z3XxeKS8gyRDLk70Gdy6QcErJ/OJClk7ZTUonJIurz4Hw8xGRcrAP3L1HlJQRKCM3DKikmKD9B6miABeNIOOThNc3TDRa7katOlTo6GWUGhdPXCTUOYzQS0LiIKdYA9LRP8dSBmoemHJEnc6odhs552p0o+YcLvqmxKkDJHpUTJkidc0YUS/orCWICuiVdsrDFJghMarzWjWGhCxSqVB6u1FLCGWYKTgtKknflyhL4qLj5wxpWN6Di2+escXqrbRUmVNStpaEowvegxyPU2ASERMufWqP4/gndYOYRc/Tqky33zCLDBtnejgkpz+ZKUq7xUA3wqumWOO3mFoh7Ksy7mu+o8bTNeErf4sSqCt1teXy7lZzLdDsOTmRV65Z9JMka7om3CS4czIDxi3XIhUrO7PS1YQ+XfmoYj7myjn5o4ogIE3/fqHhjDQ8sbE919vrPgf25EQpM6SfjDVSQc0u1OJxqtwgv6MtDOBpCf0L5MZPeAK2MNzNXAjRb6gInFgOjaem1tRK0ZDqsoWO5xsNUUlqRA71I19XJoZ9UOxJdNifUcSyodAyvCroY9aK93tD0Pd3jO4lvoI3vU3Bs1iLjdDqWpxEdt9ifbL6IWUbWVlNntFJT29jFGM8qauBVpxR2G/qQXtiaNrC9k7Og9lVOnNQ4FOkn7kOO3drk5PSzzzTB2gjZG6xVYA5bt1n6jrvR4IHr6tv3p1RUEroPUKAg2oUGI2HwsgwxanQBOGhO0NbwSZiCpI/0ztyFZ6ZLzx7kv5b63ugl0FPaQNALt1xA0ilBKvoj9LE3r//dIwVJYpQjSFAxVvp/pmurTJnYSUbxF8IrYqIgpHmimD5DdlF8MtVivHUoqvAhuhG8dvnP8n3IvtkJYLMb7BcHyG4zLYBU5w0p6fXt81N3DU1d6ue4UMGbPt7Qo/Cwa8l9+KtOLiCiVh4BfsmlukhevOwGUhMLNAVT8piqiSTXWJVi8p2LVdTOgq0ILgLS27/9TlfKDR/hha4LNjbqlVWQsCaN95J5rsQcmzanKbG3yeb1LorC/EZnq5a6NjX8c+TeB0c0bKL4oYFHPiWWHt/1GEEAwuv8jG+YQisskvfmgxGxvgoli4UTFeq+Bph4zSHQokZWC4qKdkA+D332McLrR0h2iYoYjJS/vPs+ocTJrXMEKSOgq5AyDVd/ZRdwlM2hoNSv8jP0HhM14N6d3GYldj/Yr81GPHzMYa+Niwj4r+fkFWymSmKr2sTFCt3n3KQxwywnTVkWs/YoetQ/HlviKCdzwDa/d+J+z6TihKSzW/8IZdvElJ+tAhVZqqbcXR5lVJBoHoCNfxgxp3GbxMQOG5Xi2zG4zM4GxJ4CTDIIkq9PCYvtpoTfSJaaIRxBwRu1GiypeprDZk4BNuhYAB/lXZZY0qzWt0s6EAuVNS1ySzxOqbueIzd0XcPnbMavNAfyFJCxl2d1jo5VxmABFFzZWIS3n0LG63OJ2pAcjVP4YUWowfupGikKioEVMhloXEiQFxE+IhJFBIsJDQQhKtNdJeSKyQLkJ6COktpL+QoUKSCkmyFCRLSH4hmaIAmVdIFliILBGyQkiRkO1Cdgo5IuRYITnjLHJZyL1KkgceSrFiKVchtWqlUaN88FG++Sa//Mn8jbBMTnUDl1sVL1tV9SPzMT/+PASQGSQbG/pelz5QLf4lOxU6oYBAkkHfxtoLfFvTB5IJ8rFmkHwa20W+iu2Kb0jyTULn7wAtZxBA2KI/MlOh+m7cDegP0NEOMKL6MfgLEq3O5EhsXyUYTjADaqlkjfZkR83AlKWG7W48BAoWqhbaf8Pt9h5662+oJC2CLPkKYF7vT7/ECkW22+mIY91VG/d66hV3U22vsYdq219+78//6z8tb4BCjDjiSQiFToB/gDo1lwPWOhUN3KEL9J6+UkN+B7LvriOYUzRND8i12AV6ZEpAVekuzhuu5Xi/CQFEEcko3OgqsoCtlL3kejEDdkXcjefx2GwSZQK5iPG34UJe+pPgYErG7wbvwf+RT8kBwHrwbkE6tM7j0ksKWmiPNv4tGYuz5ytSIKLx3D+kWPvbd44Ady8AAPdwPJose/Lc2Yjfdh4d4N4+VZf5HPvFeY//Syb+Vw3l8bq84ljb4FBX821spyMJv9sR73NUR/ngeywY+WBOOPWo2+cOugl3NCW++GZi+fpbaLfdBWoeAv6Eys9B/Mrdhd3X68bvv5dw7dMPw1fzL9rXb1na8fEl24sr9P/hfFP3zmTZL8RRG4eS4nInZpOZwAavyV28mB8F0eITWUJBPI4NgyCZTYgzuSz/acxs9kuqxbJ57OfOUrSF8LJMfBXbnAy62f741DvZUXaaXWQ1lPhFdhsvv8MaWXP8NXsDsW+IZtiYnZ0wjDb/cs4wGQMm2MUZV7BMUShwuxCMh0NSQTwBRiTLU2FSeT4UZCrh2zUa4mZYDEEnrI+zG2B3uI+S3Q3HcQyzp+EvexnuIvfgWccVfpEK3sK7I/MDeUT+kD32iD134J/dLJsPFAl3E1/ONVR5AOLB3shuDYknbCyeBk+gdF4VKi2VeIHnn9kTMXuK7AYulODd9aZCw0EfgFcBwoqhBOm0EowCWbhqmQEYB/64VCJuyuxM2syGE3ksKWPQoIDM8R+ciKQ2S+zp8sEBVn6KjBRnS9IucRJm5WlWnqquZJgtPZi2ZwVUwhMRVJ/7kW1AsUG2FEtNGJmSkYDLbcuT3ZOVgB8k/gFf5N5sw/bIqsaLROsrb0cZegcz6VKUq0r+b3NKS14jgwHqMjbDqzxxeSr6PZLjGw4dIg3Fyu+k45StsE5vJN0XBuGQnFUgJ+Vt49trWZNwsmngTGV+C0OKHdgp1XN13zCK2z28RhzUKFfyW+qLWCpACgEbqbzZu261dTbmB/MKbClfANMzfAyKaiyVP/nOpXiZopcBxaH5ZEO99Ax6pqRLzoLNGPS4ftJeqzKqwimzn0v5peaAKvfuSt0K6HmeyouN8D7JHSwGbuHNcnYVdDZPJWdZKO8oNjAll6RTlLa/kco8Kg7UVOCmpG+6KKYczKRlDcqSLUDZlpH4Pylr94FKLh6IdL6vWsIquLnRq0mvBQz57bwe8c0LXkuCxbSRthcd1gyzgeKRDT0K/5KrOEFx2MqYkXKHC/92fPjmP91SCVu+b+fPR9Dhsqv/nKJKrM3OhhfIPhJvT+y+3vuOrv558YZrf757pKs4DDta/9UHit0yMfddn/hX/VGMcPqCX074ddBZw9b995DSqbq1i1/YrX6c8FFabfxvff6BfZz6DF339br61+W+GxKWJ5z3CfmsNPGiT73PTZ8Gn3afd9QC7V82ITYj5FFm+sjOlR+v1dmnyIb/P9guSIJh50U1YjasV8UTP7AC+yjzofs2a2AnHR3p9MDF1PWrtjiCsUWMgEBRjGIt5m+pZQqtcNQ0J5ywyRl/FWl5g/AiHAl4HQlpa4wlWl/jStS3uJP0PV6k/Ygvz34mhF+/E1OM9u0Z33h9M5MaeLaM0U8dQkvgaAUCrZlE2jZHoVf1adbsnbG7vZ2TV3JBxciVxCW70luUglEzlpgNOe4UEa2JKWFxeAIRMQkpGTkFZQLjC8pQecMMlyBxmAxKUZQqTbqMYaasLKJsOXLl5a2mRk2avfPeR5989sXX/b/XGc+ICtIiZy4zH1VDozO6I9aeVQfd1nsiXmRltk7VvOGsWow2jgUOTyAiJiElI6egTODcglKAJB6BwuAIJAqNweLwAaYggUgiU6g0OoPJYnO4PL5AmBiTSGVyhVKl1mh16U0NRpPZYrXZHc4SfDDjlKsayNAoYzLPxCEfyRFWaInhjq1EYiJrosQGkFKZXKFU2aZW1tTSfmfHtM7cEnp6d++90aqr5WgV69EAnZGIRiypqsxnbeyzSqW2KRceXyBU19DUSntzHd3Wu0JcyQS1UVudkcGeja9Z3uuSsziVDoaRiSAmMM3uUtRYV40uMRpzHJ5ARExCSkZOQZnAvSooBSAxCBQGRyBRaAwWhw+QgAQiiUyh0ugMJovN4fL4AqFYIpXJ9QajyWyx2uwOp0u4bTHVU8+UKFVWv+7pb/YYj0RXSIucuWh+qHJpGJ2RCBCbda7dXu0ptSVcHl8gVNfQ1NLW0W29QVHRZAyHJxARk5CSkVNQ9mS8FKRKky5jnemoLJOykSNXXoqT99QzJUqVeatRk2bvvO8fEvURn3z2pX3dY1xD1CdBzpzG/FAlaDmdsU6iUoh0Znabsou9fQ6Wb7RNbOHwBCJiElIycgrKDBU3zHAJEofJwlKIUqVJlzHMlJTloGw5cuUlP2uiSW3yUWMArO8Ph0QJTNKyIW6pbLyokXJCydreUixDUNYKUX6RpOS8Ewn64EFKN6oy+0IgjbyebWxaxNb22JUxcHgCETEJKRk5BWXUC9PQ0jGhZ+DMhStjAvdLQRUrceJ10FEnnXWpruimu17pTzXAQIMMNiRD84YZLkHicIqwAkaiESgMjkCi0BgsDg+ABCKJTKHS6Awmi83h8vgCYY9UYiRSmbwXXCUqtUarqx6DsSbMFqvN7nCWxjczTt3nGsjQKGP9PBOHfCRT2Lcfv/7yzy20xHDHViIxMVzjJYI2gJTKkuMVSpWtWgPt0jLqDnuwvqqBYdO2GWCQfdkP6ICDsxOuZ3hEN0iQX1agI54tzKCVuzQmXYx1hCWKi2XxnqDbYL/FZfvHLrS3kl+ooKiknNoMLo8vEKpraGpp6+jqpT80MGyjJxJ1bSwWKfpqKpvFY3vVKupGaZyWjgk9A2cuXBkTOCwosXhx4nXQUSedddFVN931MiUFMKkIFAZHIFFoDBaHD8BBApFEplBpdAaTxeZweXyBcBhBMZBIZfL0uMFoMlusNrvD6fIV7EuSJEmSJEn+JLmIffkSVv86tClwz51iLSGESCRCdoQbSfZ7ipKOxfRpfId2c+25vIKikrIal8cXCNU1NLW+1H5sU8JjZgH7JK7h57sR8oUub/QWBCRhcbOZ+PVa86qnOJFLaaZ9SD+fRnZXz5czc542S2mHUz9Wcrkh0YDBmX1fNNZ3OMmq1IS8wloNczdiuASJM3ulDCpV0qTLmPmunfQ2dR+ypUpZyVZQgv9S9IF6a5ojyCH7lbawn/JhE6tv7rsf7ecbjMuJuSTImZObn1vpUak46ySQEkkH0+6y1+39LOcyYQtI2y47spOyXXbbY6999jvgYA6RdtgRRx1z3AknnXLafeWzYmulkuXGrGI9yUxKmtmdrFS6f0U1abkLOTYqQwUNM1yCxMOVEMdxHCfYI3Lkyku+ZRNNMrkKQqGpppluhplmmW2OueaZ/z+05Gu1Wq32uvaNMdGvJJGHKklD6YxElGJlV9/QQi8Wi5d4WM6C7k+QzUN8nr5xVDtTBflX0PHHg5W+Z5mm/EVevXkPIEECkUSmUGl0BpPF5nB5fIFQbzCazBarze5wunylTar/MUvpq0SVajVpTFaTZu+899Enn33xtf+a7A+1HweWg9sYRY1EE9AZiRBiZb27reSo1ya54vEFQnUNTa300xsYttGBm97F2R8eJ5RZgbL1FX02eCKDtnfn18mKy8sUdDiv4vPLb14uJDibw+HWcG0nKQIQAwqHafF++RCn1XVY+OgExiMdtaMBhq09eO9U4yabRD7ZTh8gTohVKpr5n6RGQIOEHIUp0XAmnOIwjfGcKCNBzlxuPlpGb8ZjmX7FtEVbOFOP7GchxwElTDgzXI9Dog0Jcuag+eNNuSe5Ukg38wopEJAioWj27zhQhHVM05CiqDtUct75cvpHprEX94CDjg5NmB0c8qa6BTr+P+VYiHCYP34NYf/btumyy+3yps3Jh6qfLbdm1foXLLyeIu3pvHBsWpok3cyn0jb5UCngwU72waapVi/1Btg1iu6MUUqlcin10za1hVz0RoUFxH3lD/zQeBNyIN9BbHjpuzNjH1Xcpjq79V7YlRvbu7Pm9W/NPck85mMyn5JFxlpLINTdtoee7MaQu9xZGnoyLMWlSpMuI1mqsuXIlVcK2o0n/Loa7MfBR8DvKMjQGjKwwQLDXY1fTViUpjP8O7ucc94FF11yz0OPPG5PLpKMUtLN/Dk5rDVMwYg06TKGmaqyPC5bjlx59fb2RlATmr3z3od8HOuTz774mm+Dvvvh5/OikseZ/mIZGp5jnucwzxVv7bUfzYwJhycQEZOQkpFTUEY9SENLx4SegTMXrowJnFZQYkFx4nXQkbQr127cunPv6Ut3+/5c2gtevXkf/gC/NAgUBkcgUWgMFocHQAKRRKZQaXQGk8XmcHl8gTAxXSKVyVNwlCq1RqtLTzMYTWaL1WZ3OIs692Ye1MNcj+SxJyn2rKeeKVGqLLVIdeo1eO6Fl1557c3hXo/jOI7fHy6VSqW0D+twKBCY2k0/TMPPGGBYu+2M+BzV9/JVcEWlpTwvaTQajUaj0WgjaU/X0W29iTdnFghMXumpZDuMCP1wgIB/kdD3vsPhpp7H2Jx9iH5PdVlTREkYDIi5uDnJl0l1ohTALPoEMxcbQyutnM6h5MObhAMJtR4Ycww6Gc2HuJI7V0brradDp4OA+wjIgJrAMUA42mlU6pFck5yixTHH4QlExCSkZOQUlBmK9LkZGJmYD7aqL3chp6NENyl3r0Ztq5tddKXRKxBB4sCREz4BIRHXz7wXAwAARiQkxRgYmZhjQZZsOXT0cuXJVzBvmt0oC6f1L0Gw6Cb9Gf95bwkAAAAAMOKdmkNHjp04debchUtXrt3lGfbi1Zt3H18+2F9lqNetapsi83MVQlFJWY3L4wuE6hqarfWWEh2AjzgKr+MYEdYbl+dkPPUtvNXHYuPQm7swW3qrJ8+SDuUfifWWg4704fD53akvYCGTE0eF46SFhMwBIQbrvaFxvaiI/55HVKDt0STp3ZLdJ5ltMknnDnjZvww1IzIFkoPvFRGP7OFeFuskGYS0v5+xIr9PKZOGz2Y2wdoQM53OHXW8EqEKjrKsIIyT1LUxU/tCAiDaRtP98xPYgdx5+1ahPWpShwSqPMenuI0UwpiKHZL6oSFuopjYPXrsob+v7RyqQbo7LrlUoJatXwPVLnfqpyv4kEflDMISUs0b6lqJbK2ug6uhM9YL4Ao3ZdgapfWYrV/Dz2sZkERoqOrXaFxLNJOXWp1Xp2njgspbilmjX3my2uP5SqTd4j+8hLJ2nVNbvWl7BAy1ji4F8+PKpqG0LbdyVw3rucqd1oXV8BfkGMsprE1VI97o087nHQ/D8nq5oqDpuVPOUZ32/a3av48CxKfGF4KVdZKPNtEwO0G5JoNQArrBXulehRMlFzrQ0j0bUh0ZN9+4qvBt9SW21krjQLo97/HQN18/kfvBlm3Sw2X49iPczulRUC/mJAXpAl/edDXoXwKG0jx8jrvSzWBgOdrDvwiv67LuYHQNYzFNiO30ccIKHZu/32NWNx2eSQWWMB7USF6w6UJPY9QuQ1WPFb8F//RwrchhDstBoFHCFPO+LIKbPsp6ihyQizfVCzru5zGl0aQSfxxQqSJVS1S8PgnybXVhVG1ED2CKKaGCnumq7wN9IF7P3iKrytUjMOREX4lCp+vu8coIgtKpkV0ppMI+w4ktRb4epIbXBdwS6xxA/y7ItFEyFC9tPuIy71Ku5vzirwfaHP54oOtVkdrvSbSgfxjXcT2PaEyqVK5zjKUo1AVvDOxh9BpVO2wji6P0HoY+NLRmrMqa47XDoXUgzvHgMqLqwCJ4kE/iiEuDUqVVDqlwVVppkOa/csWoGWOWUsaxGnLDMaGbnECkG/EiufU+QT0c31DpXnCTyTNPqE71qO1bdKfcZTviLc/F1GPiD3Otm1y2dIQ1CvN6CHNabYiBUkKtKrS0o4MmqSArz8mQyVZN3ye161PNftZBdox6Yz3ZUjas48YBZifNbAgw4KW3n55CeQtcZp41U3sWWaPrltSsD/4RbkFDqV7rfB3mFvs8639995D99IjCMSH0xPniunPGGlFG1RzzjdvAyEGg7lz0NkE7KTIMlmWxhM8Uxvvifv5DbxzT6L0HPvqr+HOHuR4vPheYX0+/SX97kqYMaohmSPuQ9nG1T9syfP7830EtTIEA9rWbP0VOQkFJoKanZcpCK5YcCfLJ4q8L4i1YCC+homhEi6EUqxvSXXeC3vqx0d8QakMlMpdkAmm7ZLZcHlP5JrM2xT6NFJhLbJ75eAtWIbPQYipLhVlW6GGFjXibfqq7ItvobbeDzE4HcQ45zM4RR7l2jzyWu0TmsjuYuzR599yvWg89YfW1jUZ+ghqi3pJuua8UvvnJ0m8TE39E5F9x91c4LRkV5KAICbjkwIVXbxFIcBQhx/aePEuoN3tdyN4MliQ3xFGHHdiBHA6PYVuu5biVl2MsX1VS0ISagRyXjPs5V/hRCnUSzs45UUk0uCibdCIVcrhUfw92vaiJSa/7QISJMSSJAj2mL8uZNQ1ida9MrwDTkVVsyjLWswmbEwvmExQkPtiI9GIF65hnKVkGp/FKkdi/+xW8Rvwx9+PiBx4gEjfLKJUbeNUeyqn1hkQ71rDamvkljxQcpE1w+8KgGBPmYKMOO7EVW7HNtFPpkWNdpkqS3UgH2YId2YEd2YHt2Y5t2Y5t2Z5aZSsxlj7Usge9RhqxdvTrjTeXflte/IZf8At+wQm8iE8lXwwGn+ruwP19YZCPOKlIY3S9Y/RMmZVUw1KJ4aqSXHEpt0UWfcVkDzb/JSM5G4t+M7IJLN+nSUnH2lePG4OiX9fuCdjx9YkjsO8v7Ym4tTg9IhkPIn7KFV7dr1+3G6+WbQ4tmpf/cRs+r+J+8M9V01JH479fK22SXZIe8NIT9fW9cP8XTKvIM5E+6f+OGxQ6EQjOHT4HMzaSwmnl+6lpmTBlzpK1Vuw4cCLCDVlgEYtZwnJ2Zhd2F18iz+NN+hl5csiLC3lLBUCKLFvOlZ+R+Xs2F5PMtfmkpCdmq3w44OHi7bslt1GTD/hL9hRNw2gabaM7ic+rH9r8stEPFz/c+PDSw7KHrx4Z7uLHgx4XPb7y+MXjn/XNolb+KzAj+Sh9yvIKikrKDWm/jhqXxxcI1TU0tfqtraOr115l/dE3MIIjApGIQjRiEIs4xBNkZP3YT//98S9iVvkwcObClVEvgyQoUGiqaaabYaZZZptjriKbbbHVNjuVqFCpSk10HDlxRkZBRUPHkFFSe7vQjT7lM66p/wZkLTkbjryFi9PLMOPlmuEfTE3eE6LDJOQhMCEmWEQ8KROix+bKiyohplyIeVMnxMwEEgpBCTHH4cZHcEIscLnzFUKIJR4pPxpCrPDJ+NMSYk1ALkAohqlWDVSPtBERgJGxwQFIJ8QbAbgnE9ojPZHhd5PlejdeecqprnYoCZnbedXU99rpECFQ4XV9aJkahFdgV4lqohCRJTTvCN/VliLhlFTUggQLqW3taq+u045uxIMSDTLUxQ8ovlnQeDtj5I4ylH+0zEmr82/FAOZ8dZNsnm0uKPMxErKlENmQUpvW4oo60Llu9bSa3pCjm2EA0B8R3w4gY+hHFvqXht7S0K8k9JKE/sQhWhz6EYUoUegthG4h9OJDmA/RXBjnQhQLPgszQzV03F4HqKyX/j8+L0OJtPEna/6BhNdRGsJDLWKJFH6W0D2o+hcX+1HVVyl9qwYfdoPiKmV2zwWCBkDzVcrivvVELgHuXKWsjs0nth6w4yplY3oV3bmIafRStidyT6obYMBVyv7EgIwB4H3B0TOyvgJilBgl3luuMTJaonvlTwAIhtFtuZCHr3gMy8ovXcQWv4Po43Y+x3Aup7/m3a2DNDHRYXTwlceQwdvLoL8MsB9xb6g+n63J7IxPUhFBPqL4JhUsiL7OLKJixpaBO9/tobXJTv/BtmP+LW5ErMQqD2pBhezhTbj2Y1ppI0aH797y+X0MMESCkcZKli77O7jYaWad9kUWW2619Ut3gHCXff6bmDIp748oKCq18qZfWzUujy8Qqmtottam31ttHd3qvfzRNzCsEX5AWz/JghFvFMAWAWG3g0gatAv8tFn/WY51x57PxutjRtrpP4+53+jkKquraH4InGENW1xDWA4ChgREgeguDLX3x0EtrgtWyWU+er5exbsUuBXC52Z9Z6Hepuo0j2ZtFcAXo88EYHs2ANA5fu40i3/uPSjTwHgfpSt2/MR1xyX2fzP3+f//FiM/dXxsJ7AMAPpyxWOHCjsDVY+bTitfR/PbwwLTiMj4CFNot31O58SNJz+RdW1ChS2tRU/8EOfLwrfJUKCmYtSEb/u/s+8LephhB0NGACGkUCIdlhqeYl/MiclHu5wp45NvftnMdnZzo6bSDnrUuz58b0Xz+7P2/wgI2PMVbrO9DjibCxmFANH1KLWlCf+fmTgfiOdEjpqyUeOSVjTtPqODEVbgyZi0BmnizKzrtOPR/9kz5YBHvMM5aR/vucHGeSArM+5Q/cKvIuTwd2ZvxFO4fnI0euf6JL/F96uX16t73pRzjAp1e73Z7juoPbBxyzvrapdxje4jtXZAlcofoPLlD9aWOvFSAFkA2JG3ICH1m8s85jvVEpewlcDu3AVgj+/aHqxkFQAA7F0A6nTdGoAL3CvPiSbF8LpI16HISEGmtvWH8uWaylAH1qdWKr+21P5V5F+JJbpmFU0+ivXGd5gS9t320EvLhOvJXGhZ8sXrNXynKe/V80T0k8D3R5ii4TO+etz7gepgzaykabyfniCYJ6tbEP824AV2nDdf9rwzMyNLzYsgwvDkBFIKOvastGLLlycv3szE6ChOvG46NEUXo40w0ijZeio3Q6Fp5pputnn+sd5Ka6y1zy677bHUJdddcdUd11Lglufq1GvwyX1fiM3EmUpiFo1FTPyf3mJa/2NuGQvLOdjA2ip21nG0kY3VXGzhbDOjbVxt5W6HAAf52c/fAT7dE+SwEEeFOS7CSeFOiHRKlNPaOKedC9o6r72LOrupkxu6u6uPR/p5oq/HBnhqsFKDlBjomQTVhqsyTKUJ3hjrpfFeG+OFcV5J0yzHZ7km+m6ynyb5QWYOpfm6um2IMomIU9OUCeNmLFqwZE6nLj0GDOrToV2/br3+uhHnPa8mrHcivo6mPV73HM1bi0QBbl4+QaRGHgQ/Iwtc6XE1wqgUsX8Y/voPARjM/8kBS+rI33DcGwCqm9ZPxgBUN4vXtfTvqyKufYAIAwAEDhx87rbA6/zIw+cQ+iNf+W8FxX3TagXxk12m6rPX3Kyj+vg1MUYcbUCPu/+Xm8hn4SIXwdRyCnsTOqEMpRCwq5bktOntjfrcYllUc5LjJNTAg3xSuPG32rESfVipUOHiw+E9bsv+7nulutdv6v6obiCr3lE/yWU2zVLJ7jae4XHlD7eR8+w5pcnNEqMTNwDOwknGWbcG9pOcOs1mcLYGF7ONyCuBEGP6H9R1YCjuENEWifYCNvWvuNvVGI8oC+KKahj3UcB7OZaBPwPUDxGchorFYPiDDWuAzZM4rZii0zzI8yv6Sew3SQUon+Q0kOUzyd3c5lJhiQxjZl08zcqW6eSoGRXmAcM0uSoBVWrlC0VTaRa7FNrt45eB04LzmH+2q+e4WL7L4jYUJCWDD0Y7eQjHYn/sgI7YFdthV60NjNp2NpqYlsaKnZtmoi9HrauLo2mqZoWjZ7P1mC5xZrF7zQSmineWBWcTFooEZw3HDP2EuuvfElU7seD/EPuDa/PMLvodCvVhzrxlue6AdcljZj3LB3UpuOXe17Uu6Wu3+k1zqfO8neKZi5nmADupXIBHVCJ8YwhrUGRBeWkbIeZFoIC+OwV/XPs7uZcOar3FjL2tnnlQdH9oLFJg3fOeRbDXrM4c5pvCa+VsV0S/Tj0AR9w6erQXe0HZnkIBdbFdL8/t1GfGHDYMNh1cI/h0c3/gw84OscgzGfsxGtE4BfshhL8aflldp0Go0OgNAhz0DuVX/RrHY+G5U7w3iU13GI53xl6Dsu5Iq9iZFGoKbB2ReaqJOxhE3tf69FW847yXylizCMW8fePpO4/mcSsIGqkXkH+udfCqRKTr3NdIoy8Mw8JYxqie1NwJxcs4qRyKB/iSynl7Tqh71wDPlUGcHZKvuV+M5tE+7oaZ9SMojKb42gsreE4F+EWfjn7eoE7Mryi2xaqYB/RAfwAsEkYAENhByhnI2WFBdwRWKw7CoZoUwCRtnpzExhkno1Li5Ph7cVye6hRYRXaK2OThFBtZF6eESzudUhbdcMqF99ap0G5GpzJVG+9UCb7hTg1Vbcr2WoraggMQEH1XgJNgdq8hM/4P3NwHwF/Pc5mn0fxDBn9eM/u1+HVvdxx62Y/bOT5MOa2Op5AGy4wMDD+6zF6qo5OfWbJkl7QFdptqaFtYtGacSMl7nZ7NaQtnzAhJg5nQ3LaRA1uCjnHHNlSTtk6lZmScbp5E2nqjEQa3v+vRUmVm75Fn/Y/02dmBAsXJrjLNu3h2YVANNEGGN2AzgTnsVRaoCe9QA/u0GHR5go4UkxMQqu5BV9Ux7bGf9C2sWH0OUXVlI+pow4B0W6oeE6ru1INkXWQzZUE10kHoEvMtzwVIREa+NLOqyEOCYwzDl4T6HZpMirkCgASX6EOrUS3vIeysTYRkTXxrzCkCyXVOYQ6KF7ZivNYp6xoOWVd8a2ZciOp36SZmiPC9naKZCa9ft5zEtueaLKI10txN9h1OTSLlUqlT39DWJ3KqjHtFRIqjXZ1N9hsGPZN0tl5vFK6awe+r9EZGGJvOgdJe0KmmbjOY+yBZJc0Msowmu0aptjAnS2/Kjsxjx88SO5msgwc=') format('woff2');
  font-style: normal;
  font-weight: 500;
  font-display: swap;
}


.wtj-original-nav {
  --wtj-nav-lavender: #f0eafc;
  --wtj-nav-purple: #3a1256;
  position: fixed;
  z-index: 100;
  top: 0;
  container-type: inline-size;
  container-name: wtj-nav;
  background: var(--wtj-nav-lavender);
  color: var(--wtj-nav-purple);
  font-family: 'WTJ Nav Satoshi', sans-serif;
  font-size: 16px;
  font-weight: 500;
  line-height: 1.5;
  letter-spacing: 0;
  -webkit-font-smoothing: antialiased;
  transform: translateY(0);
  transition: transform 160ms ease;
}
.wtj-original-nav[data-hidden] { transform: translateY(calc(-100% - 1px)); pointer-events: none; }
.wtj-original-nav *, .wtj-original-nav *::before, .wtj-original-nav *::after { box-sizing: border-box; }
.wtj-original-nav [hidden] { display: none !important; }
.wtj-original-nav button, .wtj-original-nav a {
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  letter-spacing: inherit;
  text-decoration: none;
  text-align: left;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.wtj-original-nav :focus-visible { outline: 2px solid currentColor; outline-offset: 5px; }
.wtj-original-nav .wtj-nav-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 32px;
  max-width: 1440px;
  margin-inline: auto;
  padding: 20px clamp(24px, 4.44cqw, 64px);
}
.wtj-original-nav .wtj-nav-brand { display: flex; align-items: center; flex-shrink: 0; gap: 12px; }
.wtj-original-nav .wtj-nav-symbol {
  position: relative;
  display: block;
  width: 50px;
  height: 40.4412px;
  overflow: hidden;
}
.wtj-original-nav .wtj-nav-symbol img { display: block; width: 251.4706px; height: auto; max-width: none; }
.wtj-original-nav .wtj-nav-wordmark {
  position: relative;
  display: flex;
  align-items: center;
  width: clamp(208px, 19.5cqw, 281px);
  aspect-ratio: 520 / 64;
  font-family: 'WTJ Nav Sentient', serif;
  font-size: clamp(26px, 2.36cqw, 34px);
  font-weight: 500;
  line-height: 1.1;
  letter-spacing: -0.04em;
  white-space: nowrap;
}
.wtj-original-nav .wtj-nav-desktop { display: flex; align-items: center; gap: clamp(20px, 2.22cqw, 32px); font-size: clamp(14px, 1.25cqw, 18px); }
.wtj-original-nav .wtj-nav-folder { position: relative; }
.wtj-original-nav .wtj-nav-folder > button { display: flex; align-items: center; gap: 8px; }
.wtj-original-nav .wtj-nav-chevron { width: 6px; height: 6px; border-right: 1px solid currentColor; border-bottom: 1px solid currentColor; transform: translateY(-2px) rotate(45deg); }
.wtj-original-nav .wtj-nav-dropdown {
  position: absolute;
  top: calc(100% + 12px);
  left: -20px;
  min-width: 208px;
  padding: 12px 20px;
  background: var(--wtj-nav-lavender);
  font-size: 16px;
  font-weight: 500;
}
.wtj-original-nav .wtj-nav-dropdown::before { content: ''; position: absolute; inset: -14px 0 auto; height: 14px; }
.wtj-original-nav .wtj-nav-dropdown a { display: block; padding-block: 8px; white-space: nowrap; }
.wtj-original-nav .wtj-nav-burger { display: none; }
.wtj-original-nav .wtj-nav-mobile {
  position: absolute;
  top: 100%;
  left: 0;
  width: 100%;
  height: calc(100dvh - var(--wtj-nav-height));
  overflow-y: auto;
  overscroll-behavior: contain;
  background: var(--wtj-nav-lavender);
}
.wtj-original-nav .wtj-nav-mobile-inner { padding: 40px 24px 48px; }
.wtj-original-nav .wtj-nav-mobile-main, .wtj-original-nav .wtj-nav-mobile-services { display: flex; flex-direction: column; align-items: flex-start; gap: 24px; font-size: 32px; font-weight: 500; line-height: 1.2; letter-spacing: 0; }
.wtj-original-nav .wtj-nav-mobile-main > button { display: flex; align-items: center; gap: 20px; }
.wtj-original-nav .wtj-nav-mobile-services .wtj-nav-back { margin-bottom: 12px; font-size: 18px; font-weight: 500; }
.wtj-original-nav .wtj-nav-next { font-size: 24px; }
@container wtj-nav (max-width: 800px) {
  .wtj-original-nav .wtj-nav-inner { gap: 12px; padding: 20px 24px; }
  .wtj-original-nav .wtj-nav-brand { gap: 8px; }
  .wtj-original-nav .wtj-nav-symbol { width: 26px; height: 21.0294px; }
  .wtj-original-nav .wtj-nav-symbol img { width: 130.7647px; }
  .wtj-original-nav .wtj-nav-wordmark { width: 208px; font-size: 22px; }
  .wtj-original-nav .wtj-nav-desktop { display: none; }
  .wtj-original-nav .wtj-nav-burger { display: flex; width: 32px; height: 32px; flex: 0 0 32px; flex-direction: column; align-items: center; justify-content: center; gap: 6px; }
  .wtj-original-nav .wtj-nav-burger span { display: block; width: 24px; height: 2px; background: currentColor; }
  .wtj-original-nav .wtj-nav-burger[aria-expanded='true'] span:first-child { transform: translateY(4px) rotate(45deg); }
  .wtj-original-nav .wtj-nav-burger[aria-expanded='true'] span:last-child { transform: translateY(-4px) rotate(-45deg); }
}
@container wtj-nav (max-width: 360px) {
  .wtj-original-nav .wtj-nav-inner { padding-inline: 20px; gap: 8px; }
  .wtj-original-nav .wtj-nav-wordmark { width: 196px; }
  .wtj-original-nav .wtj-nav-mobile-inner { padding-inline: 20px; }
}
@media (prefers-reduced-motion: reduce) { .wtj-original-nav { transition: none; } }

/* The bar entrance is separate from the header's existing scroll hide/show transform. */
.wtj-original-nav .wtj-nav-bar {
  visibility: hidden;
  transform: translateY(-6px);
  transition: transform 650ms cubic-bezier(0.22, 1, 0.36, 1);
}
.wtj-original-nav[data-nav-entered] .wtj-nav-bar { visibility: visible; transform: translateY(0); }
html[data-wtj-after-restoring] .wtj-after-hero,
html[data-wtj-after-restoring] .wtj-after-page { opacity: 0; pointer-events: none; }
@media (prefers-reduced-motion: reduce) { .wtj-original-nav .wtj-nav-bar { transition: none; transform: none; } }
`
