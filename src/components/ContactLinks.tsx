import { useEffect, useState } from 'react'
import { resume } from '@/data/resume'
import styles from '@/pages/Resume.module.css'

const decodeEmail = (encoded: string) => atob(encoded).split('').reverse().join('')

export default function ContactLinks({ className }: { className?: string }) {
  const { emailEncoded, linkedin, github } = resume.contact
  // Decoded only after mount, so the address never sits in the served HTML
  // or as a plain string in the bundle.
  const [email, setEmail] = useState<string | null>(null)
  useEffect(() => {
    if (emailEncoded) setEmail(decodeEmail(emailEncoded))
  }, [emailEncoded])
  const items = [
    ...(emailEncoded
      ? [{ label: 'Email', href: email ? `mailto:${email}` : '#contact' }]
      : []),
    { label: 'LinkedIn', href: linkedin },
    { label: 'GitHub', href: github },
  ]
  return (
    <>
      {items.map((item) => (
        <li key={item.label} className={className}>
          {item.href ? (
            <a
              className={styles.link}
              href={item.href}
              rel="me noopener"
              // A new tab for mailto: leaves an empty tab behind in some browsers.
              target={item.href.startsWith('mailto:') || item.href.startsWith('#') ? undefined : '_blank'}
            >
              {item.label}
            </a>
          ) : (
            <span className={styles.pending} title={`${item.label} not added yet`}>
              [{item.label}] <span className={styles.srOnly}>(not added yet)</span>
            </span>
          )}
        </li>
      ))}
    </>
  )
}
