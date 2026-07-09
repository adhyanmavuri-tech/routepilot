import { app, shell, BrowserWindow, ipcMain } from 'electron'
import { join } from 'path'
import { addAircraft, deleteAircraft, listAircraft } from './aircraft'
import { getRouteDetail, listContinents, queryRoutes } from './routes'
import { getSettings, updateSettings } from './settings'
import { getLiveEnrichment } from './enrichment'
import { getPhotoByRegistration } from './aircraft-photos'
import { getAtis } from './atis'
import { getSimConnectStatus, startSimConnectMonitor } from './simconnect'
import { addLogbookEntry, deleteLogbookEntry, listLogbook, updateLogbookEntry } from './logbook'
import { detectCommunityFolder, getInstalledPackages } from './scenery-scan'
import { getOnTimeStats } from './ontime-stats'
import type { AppSettings, NewAircraft, NewLogbookEntry, RouteFilters } from '../shared/types'

function createWindow(): void {
  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    show: false,
    autoHideMenuBar: true,
    icon: join(__dirname, '../../resources/icon.png'),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => mainWindow.show())

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

function registerIpcHandlers(): void {
  ipcMain.handle('aircraft:list', () => listAircraft())
  ipcMain.handle('aircraft:add', (_event, input: NewAircraft) => addAircraft(input))
  ipcMain.handle('aircraft:delete', (_event, id: number) => deleteAircraft(id))
  ipcMain.handle('routes:query', (_event, filters: RouteFilters) => queryRoutes(filters))
  ipcMain.handle('routes:get', (_event, id: number) => getRouteDetail(id))
  ipcMain.handle('routes:continents', () => listContinents())
  ipcMain.handle('settings:get', () => getSettings())
  ipcMain.handle('settings:update', (_event, input: Partial<AppSettings>) => updateSettings(input))
  ipcMain.handle('routes:liveEnrichment', (_event, sourceIcao: string, destIcao: string) =>
    getLiveEnrichment(sourceIcao, destIcao)
  )
  ipcMain.handle('aircraft:photoByRegistration', (_event, registration: string) =>
    getPhotoByRegistration(registration)
  )
  ipcMain.handle('airport:atis', (_event, icao: string) => getAtis(icao))
  ipcMain.handle('simconnect:status', () => getSimConnectStatus())
  ipcMain.handle('logbook:list', () => listLogbook())
  ipcMain.handle('logbook:add', (_event, input: NewLogbookEntry) => addLogbookEntry(input))
  ipcMain.handle('logbook:update', (_event, id: number, patch: Partial<NewLogbookEntry>) =>
    updateLogbookEntry(id, patch)
  )
  ipcMain.handle('logbook:delete', (_event, id: number) => deleteLogbookEntry(id))
  ipcMain.handle('scenery:list', () => getInstalledPackages())
  ipcMain.handle('scenery:detectCommunityFolder', () => detectCommunityFolder())
  ipcMain.handle('routes:onTimeStats', (_event, sourceIcao: string, destIcao: string) =>
    getOnTimeStats(sourceIcao, destIcao)
  )
}

app.whenReady().then(() => {
  registerIpcHandlers()
  startSimConnectMonitor()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
