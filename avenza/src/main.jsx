import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { MotionConfig } from 'framer-motion'
import { createAppStore } from './store/store.js'
import './styles/tokens.css'
import './index.css'
import './components/ui/ui.css'
import App from './App.jsx'

const root = createRoot(document.getElementById('root'))
createAppStore().then((store) => root.render(
  <StrictMode>
    <Provider store={store}>
      <MotionConfig reducedMotion="user">
        <App />
      </MotionConfig>
    </Provider>
  </StrictMode>,
))
