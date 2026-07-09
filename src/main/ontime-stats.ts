import fs from 'node:fs'
import path from 'node:path'
import { app } from 'electron'
import type { OnTimeStats } from '../shared/types'

type OnTimeDataset = Record<string, OnTimeStats>

let dataset: OnTimeDataset | null = null

function resolvePath(): string {
  const devPath = path.join(__dirname, '../../data/uk-caa-ontime.json')
  const prodPath = path.join(process.resourcesPath, 'data/uk-caa-ontime.json')
  return app.isPackaged ? prodPath : devPath
}

function loadDataset(): OnTimeDataset {
  if (!dataset) {
    const p = resolvePath()
    dataset = fs.existsSync(p) ? (JSON.parse(fs.readFileSync(p, 'utf-8')) as OnTimeDataset) : {}
  }
  return dataset
}

// UK CAA data only — source is a single UK reporting-airport data source, so this only returns
// results when one end of the route is one of the ~25 UK airports it covers.
export function getOnTimeStats(sourceIcao: string, destIcao: string): OnTimeStats | null {
  const data = loadDataset()
  const key = [sourceIcao, destIcao].sort().join('-')
  return data[key] ?? null
}
