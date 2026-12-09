import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { applyBrand } from './brand'
import { STORAGE_KEY, STORAGE_NAME, loadInitial, setDataset } from './store-bridge'
import './styles.css'

applyBrand()
const root = createRoot(document.getElementById('root')!)

async function start() {
  const res = await loadInitial()
  if (res.errors) {
    const reset = () => { try { sessionStorage.removeItem(STORAGE_KEY); sessionStorage.removeItem(STORAGE_NAME) } catch { /* ignore */ } window.location.search = '?mock' }
    root.render(
      <div className="data-error">
        <h1>The data file could not be used / Datafilen kunde inte användas</h1>
        <ul>{res.errors.map((e) => <li key={e}>{e}</li>)}</ul>
        <p className="muted">See README → "Data contract".</p>
        <button type="button" className="btn btn-primary" onClick={reset}>Use mock data / Använd exempeldata</button>
      </div>,
    )
    return
  }
  setDataset(res.ds)
  // App (and everything that reads the data) is imported only now, after the dataset exists.
  const { default: App } = await import('./App')
  root.render(<StrictMode><App /></StrictMode>)
}
void start()
