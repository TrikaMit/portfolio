import { resume } from '@/data/resume'
import styles from '@/pages/Resume.module.css'

export default function ContactLinks({ className }: { className?: string }) {
  const { linkedin, github } = resume.contact
  const items = [
    { label: 'LinkedIn', href: linkedin },
    { label: 'GitHub', href: github },
  ]
  return (
    <>
      {items.map((item) => (
        <li key={item.label} className={className}>
          {item.href ? (
            <a className={styles.link} href={item.href} rel="me noopener" target="_blank">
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
