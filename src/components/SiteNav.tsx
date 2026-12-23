import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/cn'
import styles from '@/pages/Resume.module.css'

// The site's two pages share one menu: on wide screens a row of page links
// (the current page underlined, the other in moss with an arrow), on phones a
// single "Menu" control that opens a panel of the page's sections and the
// page links.

export type Page = 'resume' | 'projects'
export type Section = { id: string; label: string }

const PAGES: { page: Page; to: string; label: string }[] = [
  { page: 'resume', to: '/', label: 'Resume' },
  { page: 'projects', to: '/projects', label: 'Case study' },
]

export function DownloadIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
      <path
        d="M8 2.5v8m0 0L4.75 7.25M8 10.5l3.25-3.25M3 13.5h10"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

// Builds a résumé file from the page content. It is the same file on every
// page, so the case study offers it too.
export function PdfAction({ className }: { className?: string }) {
  const [pending, setPending] = useState(false)
  const onClick = () => {
    if (pending) return
    setPending(true)
    void import('@/lib/downloadResumePdf')
      .then((mod) => mod.downloadResumePdf())
      .finally(() => setPending(false))
  }
  return (
    <button type="button" className={cn(styles.pdf, className)} onClick={onClick} disabled={pending} aria-busy={pending || undefined}>
      <DownloadIcon />
      Download PDF
    </button>
  )
}

export function ArrowIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
      <path
        d="M2.5 8h10m0 0L9 4.5M12.5 8 9 11.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function PageLinks({ page, className }: { page: Page; className?: string }) {
  return (
    <ul className={cn(styles.jumpList, styles.pageLinks, className)}>
      {PAGES.map((p) =>
        p.page === page ? (
          <li key={p.page}>
            <Link to={p.to} className={styles.jumpLink} aria-current="page">
              {p.label}
            </Link>
          </li>
        ) : (
          <li key={p.page}>
            <Link to={p.to} className={cn(styles.jumpLink, styles.caseStudyLink)}>
              {p.label}
              <ArrowIcon />
            </Link>
          </li>
        ),
      )}
    </ul>
  )
}

// Phones get one quiet "Menu" control instead of a wrapped or clipped row of
// section labels. It opens a panel that drops from the top of the screen.
export function MobileMenu({
  sections,
  activeId,
  sectionsLabel,
  page,
  id = 'site-menu',
}: {
  sections: Section[]
  activeId: string | null
  sectionsLabel: string
  page: Page
  id?: string
}) {
  const [open, setOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    panelRef.current?.querySelector('a')?.focus()
    // The panel is position:fixed, but a fixed layer cannot climb out of the
    // hero's stacking context. Once the sections scroll up they paint over it.
    // Lift the host for as long as the menu is open.
    const host = buttonRef.current?.closest(`.${styles.hero}, .${styles.bar}`)
    host?.setAttribute('data-menu-open', '')
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      host?.removeAttribute('data-menu-open')
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const close = () => setOpen(false)

  return (
    <div className={styles.menu}>
      <button
        ref={buttonRef}
        type="button"
        className={styles.menuButton}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? 'Close' : 'Menu'}
      </button>
      <div className={cn(styles.menuScrim, open && styles.menuOpen)} onClick={close} aria-hidden="true" />
      <div
        ref={panelRef}
        id={id}
        className={cn(styles.menuPanel, open && styles.menuOpen)}
        inert={!open}
      >
        {sections.length > 0 && (
          <nav aria-label={sectionsLabel}>
            <ul className={styles.menuList}>
              {sections.map((sec) => (
                <li key={sec.id}>
                  <a
                    href={`#${sec.id}`}
                    className={styles.menuLink}
                    aria-current={activeId === sec.id ? 'location' : undefined}
                    onClick={close}
                  >
                    {sec.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <div className={styles.menuFoot}>
          <nav aria-label="Site">
            <PageLinks page={page} />
          </nav>
        </div>
      </div>
    </div>
  )
}
