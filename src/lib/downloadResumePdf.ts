import { createElement } from 'react'
import { pdf } from '@react-pdf/renderer'
import { ResumeDocument } from '@/lib/resumePdf'

export async function downloadResumePdf() {
  const blob = await pdf(createElement(ResumeDocument)).toBlob()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'Trika-Dance-Resume.pdf'
  document.body.appendChild(link)
  link.click()
  link.remove()
  // Give the browser a moment to start the download before revoking the URL.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
