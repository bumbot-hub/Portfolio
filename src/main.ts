import '@fontsource-variable/geist'
import '@fontsource-variable/geist-mono'
import './style.css'
import './styles/app.css'
import { start } from './app'

start().catch((err: unknown) => {
  console.error(err)
  document.getElementById('boot')?.classList.add('off')
})
