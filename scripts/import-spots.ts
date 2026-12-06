/**
 * 將學生填寫的 UTF-8 CSV 驗證後轉成 src/data/spots.json。
 * 驗證失敗時保留原 JSON，不覆寫。
 *
 * 用法：npm run import:spots -- data/spot-collect-template.csv
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { regionIds } from '../src/data/regions'
import type { Spot, SpotBundle, SpotPhoto, PublishStatus } from '../src/types/Spot'

type CsvRow = Record<string, string>

const needHeaders = [
  '景點ID',
  '地區ID',
  '鄉鎮市區',
  '景點名稱',
  '短介紹',
  '觀景特色',
  '到訪提醒',
  '緯度',
  '經度',
  '資料來源',
  '最後確認日期',
  '發布狀態',
  '照片路徑',
  '照片替代文字',
  '攝影署名',
  '照片授權',
] as const

const csvArg = process.argv[2]
if (!csvArg) {
  console.error('請提供 CSV 路徑，例如：npm run import:spots -- data/spot-collect-template.csv')
  process.exit(1)
}

const csvFile = resolve(csvArg)
const jsonFile = resolve('src/data/spots.json')

if (!existsSync(csvFile)) {
  console.error(`找不到 CSV：${csvFile}`)
  process.exit(1)
}

if (!existsSync(jsonFile)) {
  console.error(`找不到既有 JSON：${jsonFile}`)
  process.exit(1)
}

function parseCsv(text: string): CsvRow[] {
  const clean = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n')
  const lines = clean.split('\n').filter((line) => line.trim().length > 0)
  if (lines.length === 0) {
    throw new Error('CSV 是空的')
  }

  const headers = splitLine(lines[0])
  for (const header of needHeaders) {
    if (!headers.includes(header)) {
      throw new Error(`缺少欄位「${header}」`)
    }
  }

  return lines.slice(1).map((line) => {
    const cells = splitLine(line)
    const row: CsvRow = {}
    headers.forEach((header, index) => {
      row[header] = (cells[index] ?? '').trim()
    })
    return row
  })
}

function splitLine(line: string): string[] {
  const cells: string[] = []
  let cell = ''
  let isQuoted = false

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index]
    const next = line[index + 1]

    if (char === '"' && isQuoted && next === '"') {
      cell += '"'
      index += 1
      continue
    }

    if (char === '"') {
      isQuoted = !isQuoted
      continue
    }

    if (char === ',' && !isQuoted) {
      cells.push(cell)
      cell = ''
      continue
    }

    cell += char
  }

  cells.push(cell)
  return cells
}

function isValidDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
}

function parseNum(value: string): number | undefined {
  if (value === '') {
    return undefined
  }
  const num = Number(value)
  return Number.isFinite(num) ? num : Number.NaN
}

const oldData = JSON.parse(readFileSync(jsonFile, 'utf8')) as SpotBundle
const errors: string[] = []

let rows: CsvRow[]
try {
  rows = parseCsv(readFileSync(csvFile, 'utf8'))
} catch (error) {
  const message = error instanceof Error ? error.message : String(error)
  console.error(`CSV 解析失敗：${message}`)
  console.error('已保留原本的 spots.json，未覆寫。')
  process.exit(1)
}

const spots: Spot[] = []
const photos: SpotPhoto[] = []
const spotIds = new Set<string>()
const photoIds = new Set<string>()

rows.forEach((row, index) => {
  const rowNum = index + 2
  const spotId = row['景點ID']
  const regionId = row['地區ID']
  const townName = row['鄉鎮市區']
  const nameZh = row['景點名稱']
  const shortIntro = row['短介紹']
  const viewHighlight = row['觀景特色']
  const visitTip = row['到訪提醒']
  const sourceNote = row['資料來源']
  const lastVerifiedOn = row['最後確認日期']
  const statusText = row['發布狀態']
  const latText = row['緯度']
  const lngText = row['經度']
  const imagePath = row['照片路徑']
  const altText = row['照片替代文字']
  const credit = row['攝影署名']
  const license = row['照片授權']

  const needFields: Array<[string, string]> = [
    ['景點ID', spotId],
    ['地區ID', regionId],
    ['鄉鎮市區', townName],
    ['景點名稱', nameZh],
    ['短介紹', shortIntro],
    ['觀景特色', viewHighlight],
    ['到訪提醒', visitTip],
    ['資料來源', sourceNote],
    ['最後確認日期', lastVerifiedOn],
    ['發布狀態', statusText],
  ]

  needFields.forEach(([label, value]) => {
    if (!value) {
      errors.push(`第 ${rowNum} 列：欄位「${label}」必填`)
    }
  })

  if (spotId) {
    if (spotIds.has(spotId)) {
      errors.push(`第 ${rowNum} 列：欄位「景點ID」重複（${spotId}）`)
    }
    spotIds.add(spotId)
  }

  if (regionId && !regionIds.has(regionId)) {
    errors.push(`第 ${rowNum} 列：欄位「地區ID」不是有效縣市（${regionId}）`)
  }

  if (lastVerifiedOn && !isValidDate(lastVerifiedOn)) {
    errors.push(`第 ${rowNum} 列：欄位「最後確認日期」須為 YYYY-MM-DD`)
  }

  if (statusText && statusText !== 'draft' && statusText !== 'published') {
    errors.push(`第 ${rowNum} 列：欄位「發布狀態」只能是 draft 或 published`)
  }

  const latitude = parseNum(latText)
  const longitude = parseNum(lngText)
  const hasLat = latText !== ''
  const hasLng = lngText !== ''

  if (hasLat !== hasLng) {
    errors.push(`第 ${rowNum} 列：緯度與經度必須成對填寫或同時留空`)
  }

  if (hasLat && Number.isNaN(latitude)) {
    errors.push(`第 ${rowNum} 列：欄位「緯度」不是有效數字`)
  }

  if (hasLng && Number.isNaN(longitude)) {
    errors.push(`第 ${rowNum} 列：欄位「經度」不是有效數字`)
  }

  if (typeof latitude === 'number' && !Number.isNaN(latitude) && (latitude < -90 || latitude > 90)) {
    errors.push(`第 ${rowNum} 列：欄位「緯度」超出範圍（-90～90）`)
  }

  if (
    typeof longitude === 'number' &&
    !Number.isNaN(longitude) &&
    (longitude < -180 || longitude > 180)
  ) {
    errors.push(`第 ${rowNum} 列：欄位「經度」超出範圍（-180～180）`)
  }

  const hasPhoto = Boolean(imagePath || altText || credit || license)
  if (hasPhoto) {
    if (!imagePath) {
      errors.push(`第 ${rowNum} 列：有填照片相關欄位時，「照片路徑」必填`)
    }
    if (!altText) {
      errors.push(`第 ${rowNum} 列：有填照片相關欄位時，「照片替代文字」必填`)
    }
    if (!credit) {
      errors.push(`第 ${rowNum} 列：有填照片相關欄位時，「攝影署名」必填`)
    }
    if (!license) {
      errors.push(`第 ${rowNum} 列：有填照片相關欄位時，「照片授權」必填`)
    }
  }

  if (errors.some((message) => message.startsWith(`第 ${rowNum} 列`))) {
    return
  }

  const spot: Spot = {
    spotId,
    regionId,
    townName,
    nameZh,
    shortIntro,
    viewHighlight,
    visitTip,
    sourceNote,
    lastVerifiedOn,
    status: statusText as PublishStatus,
  }

  if (hasLat && hasLng) {
    spot.latitude = latitude
    spot.longitude = longitude
  }

  spots.push(spot)

  if (imagePath) {
    const photoId = `photo-${spotId}-1`
    if (photoIds.has(photoId)) {
      errors.push(`第 ${rowNum} 列：產生的照片 ID 重複（${photoId}）`)
      return
    }
    photoIds.add(photoId)
    photos.push({
      photoId,
      spotId,
      imagePath,
      altText,
      credit,
      license,
    })
  }
})

if (errors.length > 0) {
  console.error('驗證失敗，已保留原本的 spots.json：')
  errors.forEach((message) => console.error(`- ${message}`))
  process.exit(1)
}

const newData: SpotBundle = {
  regions: oldData.regions,
  spots,
  photos,
}

writeFileSync(jsonFile, `${JSON.stringify(newData, null, 2)}\n`, 'utf8')
console.log(`已匯入 ${spots.length} 筆景點、${photos.length} 筆照片 → ${jsonFile}`)
