import './style.css'
import { mount } from './ui/mount.ts'

mount()

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
      // The shot calculator still runs if the phone refuses a service worker.
    })
  })
}
