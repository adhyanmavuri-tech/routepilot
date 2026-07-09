import { contextBridge, ipcRenderer } from 'electron'
import type { AppSettings, NewAircraft, NewLogbookEntry, RouteFilters } from '../shared/types'

const api = {
  aircraft: {
    list: () => ipcRenderer.invoke('aircraft:list'),
    add: (input: NewAircraft) => ipcRenderer.invoke('aircraft:add', input),
    delete: (id: number) => ipcRenderer.invoke('aircraft:delete', id),
    photoByRegistration: (registration: string) =>
      ipcRenderer.invoke('aircraft:photoByRegistration', registration)
  },
  routes: {
    query: (filters: RouteFilters) => ipcRenderer.invoke('routes:query', filters),
    get: (id: number) => ipcRenderer.invoke('routes:get', id),
    continents: () => ipcRenderer.invoke('routes:continents'),
    liveEnrichment: (sourceIcao: string, destIcao: string) =>
      ipcRenderer.invoke('routes:liveEnrichment', sourceIcao, destIcao),
    onTimeStats: (sourceIcao: string, destIcao: string) =>
      ipcRenderer.invoke('routes:onTimeStats', sourceIcao, destIcao)
  },
  settings: {
    get: () => ipcRenderer.invoke('settings:get'),
    update: (input: Partial<AppSettings>) => ipcRenderer.invoke('settings:update', input)
  },
  airport: {
    atis: (icao: string) => ipcRenderer.invoke('airport:atis', icao)
  },
  simconnect: {
    status: () => ipcRenderer.invoke('simconnect:status')
  },
  logbook: {
    list: () => ipcRenderer.invoke('logbook:list'),
    add: (input: NewLogbookEntry) => ipcRenderer.invoke('logbook:add', input),
    update: (id: number, patch: Partial<NewLogbookEntry>) => ipcRenderer.invoke('logbook:update', id, patch),
    delete: (id: number) => ipcRenderer.invoke('logbook:delete', id)
  },
  scenery: {
    list: () => ipcRenderer.invoke('scenery:list'),
    detectCommunityFolder: () => ipcRenderer.invoke('scenery:detectCommunityFolder')
  }
}

contextBridge.exposeInMainWorld('api', api)

export type Api = typeof api
