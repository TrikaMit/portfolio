import { useCallback, useRef, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { Link } from 'react-router-dom'
import { workout, type Chapter } from '@/data/workout'
import Stone from '@/components/resume/Stone'
import WorkoutMock from '@/components/workout-mock/WorkoutMock'
import ContactLinks from '@/components/ContactLinks'
import StillSignature from '@/components/StillSignature'
import { MobileMenu, PageLinks, PdfAction } from '@/components/SiteNav'
import RiverPath from '@/components/resume/RiverPath'
import { seedFrom } from '@/lib/seed'
import { cn } from '@/lib/cn'
import rs from './Resume.module.css'
import styles from './Projects.module.css'
import { useMetaDescription } from '@/lib/useMetaDescription'
import meta from '@/data/meta.json'

function Phone({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn(styles.phone, className)}>{children}</div>
}

function Media({ chapter }: { chapter: Chapter }) {
  const { screens, mock, caption } = chapter
  if (!screens && !mock) return null
  return (
    <figure className={styles.media} data-text>
      <div className={cn(styles.phones, screens && screens.length > 1 && styles.pair)}>
        {mock && (
          <Phone>
            <WorkoutMock />
          </Phone>
        )}
        {screens?.map((s) => (
          <Phone key={s.src}>
            <img
              className={styles.screen}
              src={s.src}
              alt={s.alt}
              width={690}
              height={1500}
              loading="lazy"
              decoding="async"
            />
          </Phone>
        ))}
      </div>
      {caption && <figcaption className={styles.caption}>{caption}</figcaption>}
    </figure>
  )
}

function ChapterView({
  chapter,
  index,
  next,
  active,
  register,
}: {
  chapter: Chapter
  index: number
  next?: Chapter
  active: boolean
  register: (id: string) => (el: HTMLElement | null) => void
}) {
  const seed = seedFrom(`workout-${chapter.id}`)
  const w = 104 + (seed % 4) * 12
  const h = Math.round(w * (0.6 + ((seed >> 5) % 4) * 0.05))
  const hasMedia = Boolean(chapter.screens || chapter.mock)
  const side = !hasMedia ? 'solo' : index % 2 === 0 ? 'mediaLeft' : 'mediaRight'
  const titleId = `${chapter.id}-title`

  return (
    <section
      id={chapter.id}
      aria-labelledby={titleId}
      className={cn(styles.chapter, styles[side])}
      data-active={active || undefined}
    >
      <Media chapter={chapter} />
      <div className={styles.stoneCell} ref={register(chapter.id)}>
        <Stone seed={seed} width={w} height={h} style={{ ['--w' as string]: `${w}px` }} />
      </div>
      <div className={styles.text} data-text>
        <h2 id={titleId} className={styles.heading}>
          {chapter.title}
        </h2>
        {chapter.body.map((p, i) => (
          <p key={i} className={styles.body}>
            {p}
          </p>
        ))}
        {chapter.lists && (
          <div className={styles.lists}>
            {chapter.lists.map((l) => (
              <div key={l.heading}>
                <h3 className={styles.listHeading}>{l.heading}</h3>
                <ul className={styles.list}>
                  {l.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
        {chapter.code && (
          <figure className={styles.code}>
            <figcaption className={styles.codeLabel}>{chapter.code.label}</figcaption>
            <pre tabIndex={0}>
              <code>{chapter.code.source}</code>
            </pre>
          </figure>
        )}
        <p className={styles.next}>
          {next ? (
            <a className={styles.nextLink} href={`#${next.id}`}>
              Next: {next.title}
            </a>
          ) : (
            <span className={styles.closingLine}>
              <Link className={styles.nextLink} to="/">
                Read the resume
              </Link>
              <span className={styles.closingContacts}>
                <span>Or get in touch:</span>
                <ul>
                  <ContactLinks />
                </ul>
              </span>
            </span>
          )}
        </p>
      </div>
      {chapter.figure && (
        <figure className={styles.wide} data-text>
          <div
            className={styles.diagram}
            tabIndex={0}
            role="region"
            aria-label="Architecture diagram, scrolls sideways"
          >
            <img
              src={chapter.figure.src}
              alt={chapter.figure.alt}
              width={chapter.figure.width}
              height={chapter.figure.height}
              loading="lazy"
              decoding="async"
            />
          </div>
          <figcaption className={styles.scrollHint}>
            Swipe sideways to see the whole diagram.
          </figcaption>
        </figure>
      )}
      {chapter.decisions && (
        <div className={styles.wide} data-text>
          <table className={styles.decisions}>
            <caption className={styles.listHeading}>Decisions, and what they cost</caption>
            <thead className={rs.srOnly}>
              <tr>
                <th scope="col">Decision</th>
                <th scope="col">Tradeoff</th>
              </tr>
            </thead>
            <tbody>
              {chapter.decisions.map((d) => (
                <tr key={d.decision}>
                  <th scope="row">{d.decision}</th>
                  <td>{d.tradeoff}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

export default function Projects() {
  const riverRef = useRef<HTMLDivElement>(null)
  const startRef = useRef<HTMLSpanElement>(null)
  const stones = useRef(new Map<string, HTMLElement>())
  const [active, setActive] = useState(workout.chapters[0].id)
  useMetaDescription(meta.pages.projects.description)

  const register = useCallback(
    (id: string) => (el: HTMLElement | null) => {
      if (el) stones.current.set(id, el)
      else stones.current.delete(id)
    },
    []
  )

  const chapters = workout.chapters

  return (
    <div className={rs.page}>
      <Helmet>
        <title>{meta.pages.projects.title}</title>
        <body className="resume-body" />
      </Helmet>

      <a href={`#${chapters[0].id}`} className={rs.skip}>
        Skip to the case study
      </a>

      <header className={styles.siteBar}>
        <div className={cn(rs.barInner, styles.topInner)}>
          <Link to="/" className={rs.barName}>
            <span className={rs.srOnly}>Trika Dance, resume</span>
            <StillSignature className={rs.barSignature} />
          </Link>
          <div className={rs.siteNav}>
            <nav aria-label="Site">
              <PageLinks page="projects" />
            </nav>
            <PdfAction className={rs.barPdf} printable={false} />
          </div>
          <MobileMenu
            sections={chapters.map((c) => ({ id: c.id, label: c.title }))}
            activeId={active}
            sectionsLabel="Chapters"
            page="projects"
          />
        </div>
      </header>

      <div ref={riverRef} className={rs.river}>
        <RiverPath
          containerRef={riverRef}
          startRef={startRef}
          stones={stones}
          onActive={setActive}
        />

        <header className={styles.hero}>
          <div className={styles.heroText}>
            <h1 className={styles.title} data-text>
              {workout.name}
            </h1>
            <p className={styles.headline} data-text>
              {workout.headline}
            </p>
            <p className={styles.facts} data-text>
              <span className={styles.factsStrong}>{workout.platforms}</span> ·{' '}
              {workout.stack.join(', ')}
              <br />
              {workout.status} {workout.dataNote}
            </p>
            <nav aria-label="Chapters" className={styles.contents} data-text>
              <ol>
                {chapters.map((c) => (
                  <li key={c.id}>
                    <a href={`#${c.id}`} aria-current={active === c.id ? 'location' : undefined}>
                      {c.title}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
            <span ref={startRef} className={styles.start} aria-hidden="true" />
          </div>
        </header>

        <main className={styles.chapters}>
          {chapters.map((c, i) => (
            <ChapterView
              key={c.id}
              chapter={c}
              index={i}
              next={chapters[i + 1]}
              active={active === c.id}
              register={register}
            />
          ))}
        </main>
      </div>

      <footer className={rs.footer}>
        <Link to="/" className={rs.link}>
          Resume
        </Link>
        <a
          href="#top"
          className={rs.link}
          onClick={(e) => {
            e.preventDefault()
            window.scrollTo({ top: 0 })
          }}
        >
          Back to top
        </a>
      </footer>
    </div>
  )
}
