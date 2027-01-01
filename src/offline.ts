export function connectOfflineStatus(
  serviceWorkers: ServiceWorkerContainer,
  onReadyChange: (ready: boolean) => void,
): () => void {
  let connected = true
  const update = () => {
    if (connected) onReadyChange(serviceWorkers.controller !== null)
  }

  serviceWorkers.addEventListener('controllerchange', update)
  update()
  void serviceWorkers.register('/service-worker.js', { scope: '/' }).then(update, () => {
    if (connected) onReadyChange(false)
  })

  return () => {
    connected = false
    serviceWorkers.removeEventListener('controllerchange', update)
  }
}
