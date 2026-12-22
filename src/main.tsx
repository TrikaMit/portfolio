import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// Restore path after GitHub Pages 404 redirect
const params = new URLSearchParams(window.location.search)
const redirect = params.get('redirect')
// Only same-site paths: "//host" and "/\host" are read as other origins, and
// replaceState throws on those, which would stop the app from starting.
if (redirect && /^\/(?![/\\])/.test(redirect)) {
  try {
    window.history.replaceState(null, '', redirect + window.location.hash)
  } catch {
    // Leave the URL as it is; the app still starts.
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
)
