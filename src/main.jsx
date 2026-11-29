import { render } from 'preact'
import './index.css'
import App from './app/App.jsx'
import { appStore } from './store/index.js'

// The state is initialized once, outside the components.
appStore.init()

render(<App />, document.getElementById('root'))
