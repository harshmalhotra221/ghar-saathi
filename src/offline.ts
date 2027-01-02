export function connectOfflineStatus(
  serviceWorkers: ServiceWorkerContainer,
  onReadyChange: (ready: boolean) => void,
  baseUrl = import.meta.env.BASE_URL,
): () => void {
  let connected = true
  const scope = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`
  const update = () => {
    if (connected) onReadyChange(serviceWorkers.controller !== null)
  }

  serviceWorkers.addEventListener('controllerchange', update)
  update()
  void serviceWorkers.register(`${scope}service-worker.js`, { scope }).then(update, () => {
    if (connected) onReadyChange(false)
  })

  return () => {
    connected = false
    serviceWorkers.removeEventListener('controllerchange', update)
  }
}
