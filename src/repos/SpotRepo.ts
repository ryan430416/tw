import spotData from '../data/spots.json'
import { regionById, regions } from '../data/regions'
import type { Region, Spot, SpotBundle, SpotDetail, SpotPhoto } from '../types/Spot'

/**
 * 景點資料層：畫面只透過這裡讀資料，之後可替換成正式資料庫。
 * 公開網站只回傳 published 狀態。
 */
export class SpotRepo {
  private readonly regions: Region[]
  private readonly spots: Spot[]
  private readonly photos: SpotPhoto[]

  constructor(bundle: SpotBundle = spotData as SpotBundle) {
    this.regions = bundle.regions.length > 0 ? bundle.regions : regions
    this.spots = bundle.spots.filter((spot) => spot.status === 'published')
    this.photos = bundle.photos.filter((photo) =>
      this.spots.some((spot) => spot.spotId === photo.spotId),
    )
  }

  listRegions(): Region[] {
    return this.regions
  }

  getRegion(regionId: string): Region | undefined {
    return this.regions.find((region) => region.regionId === regionId) ?? regionById[regionId]
  }

  listByRegion(regionId: string): Spot[] {
    return this.spots.filter((spot) => spot.regionId === regionId)
  }

  countByRegion(regionId: string): number {
    return this.listByRegion(regionId).length
  }

  getById(spotId: string): SpotDetail | undefined {
    const spot = this.spots.find((item) => item.spotId === spotId)
    if (!spot) {
      return undefined
    }

    const region = this.getRegion(spot.regionId)
    return {
      ...spot,
      regionName: region?.nameZh ?? spot.regionId,
      photos: this.listPhotos(spot.spotId),
    }
  }

  listPhotos(spotId: string): SpotPhoto[] {
    return this.photos.filter((photo) => photo.spotId === spotId)
  }
}

export const spotRepo = new SpotRepo()
