import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { MotionConfig } from 'framer-motion'
import { createAppStore } from './store/store.js'
import { bootstrapSession } from './store/appSlice.js'
import './styles/tokens.css'
import './index.css'
import './components/ui/ui.css'
import './styles/catalog-pages.css'
import App from './App.jsx'

const root = createRoot(document.getElementById('root'))
const store = createAppStore()

// Resolve the httpOnly-cookie session before the first render so protected
// routes do not flash a login redirect for an already signed-in user.
await store.dispatch(bootstrapSession())

root.render(
  <StrictMode>
    <Provider store={store}>
      <MotionConfig reducedMotion="user">
        <App />
      </MotionConfig>
    </Provider>
  </StrictMode>,
)
