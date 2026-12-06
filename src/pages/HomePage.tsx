import { useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { RegionMap } from '../components/RegionMap'
import { RegionSelect } from '../components/RegionSelect'
import { SpotList } from '../components/SpotList'
import { regionIds } from '../data/regions'

export function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [hoverId, setHoverId] = useState<string | null>(null)

  const activeId = useMemo(() => {
    const urlId = searchParams.get('region')
    if (urlId && regionIds.has(urlId)) {
      return urlId
    }
    return null
  }, [searchParams])

  const selectRegion = useCallback(
    (regionId: string) => {
      setSearchParams({ region: regionId }, { replace: false })
    },
    [setSearchParams],
  )

  return (
    <section className="home-layout" aria-label="私房景點探索">
      <div className="home-map-pane">
        <div className="map-toolbar">
          <p className="map-heading">本島與離島</p>
          <RegionSelect activeId={activeId} onSelect={selectRegion} />
        </div>
        <RegionMap
          activeId={activeId}
          hoverId={hoverId}
          onHover={setHoverId}
          onSelect={selectRegion}
        />
      </div>
      <aside className="home-list-pane" aria-live="polite">
        <SpotList activeId={activeId} />
      </aside>
    </section>
  )
}
