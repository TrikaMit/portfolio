import { BrowserRouter, Navigate, Routes, Route, useLocation } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import Projects from '@/pages/Projects'
import Resume from '@/pages/Resume'
import ScrollManager from '@/components/ScrollManager'

// Old or alternate addresses of a page land on it, hash kept.
function MovedTo({ pathname }: { pathname: string }) {
  const { hash } = useLocation()
  return <Navigate to={{ pathname, hash }} replace />
}

export default function App() {
  return (
    <HelmetProvider>
      <BrowserRouter>
        <ScrollManager />
        <Routes>
          <Route path="/" element={<Resume />} />
          <Route path="/projects" element={<Projects />} />
          {/* The resume is the home page now. */}
          <Route path="/resume" element={<MovedTo pathname="/" />} />
          {/* GitHub Pages also answers to the files' own names. */}
          <Route path="/index.html" element={<MovedTo pathname="/" />} />
          <Route path="/projects.html" element={<MovedTo pathname="/projects" />} />
          {/* Anything else (typos, old links) lands on the resume. */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </HelmetProvider>
  )
}
