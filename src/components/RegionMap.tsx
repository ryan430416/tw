import { useMemo, useState } from 'react'
import type { FocusEvent, KeyboardEvent, MouseEvent } from 'react'
import mapData from '../data/taiwan-map.json'
import { regionById } from '../data/regions'

type RegionMapProps = {
  activeId: string | null
  hoverId: string | null
  onHover: (regionId: string | null) => void
  onSelect: (regionId: string) => void
}

type LabelPos = {
  left: number
  top: number
}

export function RegionMap({ activeId, hoverId, onHover, onSelect }: RegionMapProps) {
  const [labelPos, setLabelPos] = useState<LabelPos | null>(null)

  const hoverName = useMemo(() => {
    if (!hoverId) {
      return null
    }
    return regionById[hoverId]?.nameZh ?? null
  }, [hoverId])

  function handleEnter(
    regionId: string,
    event: MouseEvent<SVGGElement> | FocusEvent<SVGGElement>,
  ) {
    onHover(regionId)
    const svg = event.currentTarget.ownerSVGElement
    if (!svg) {
      return
    }
    const mapBox = svg.getBoundingClientRect()
    if ('clientX' in event) {
      setLabelPos({
        left: event.clientX - mapBox.left,
        top: event.clientY - mapBox.top,
      })
      return
    }
    const regionBox = event.currentTarget.getBoundingClientRect()
    setLabelPos({
      left: regionBox.left + regionBox.width / 2 - mapBox.left,
      top: regionBox.top - mapBox.top,
    })
  }

  function handleMove(event: MouseEvent<SVGGElement>) {
    const svg = event.currentTarget.ownerSVGElement
    if (!svg) {
      return
    }
    const mapBox = svg.getBoundingClientRect()
    setLabelPos({
      left: event.clientX - mapBox.left,
      top: event.clientY - mapBox.top,
    })
  }

  function handleLeave() {
    onHover(null)
    setLabelPos(null)
  }

  function handleKey(regionId: string, event: KeyboardEvent<SVGGElement>) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onSelect(regionId)
    }
  }

  return (
    <div className="region-map">
      <svg
        className="region-map-svg"
        viewBox={mapData.viewBox}
        role="group"
        aria-label="台灣縣市互動地圖"
      >
        <g className="map-geography" aria-hidden="true">
          <path className="map-north-line" d="M600 125V60m-9 13 9-13 9 13" />
          <text className="map-north-label" x="600" y="45" textAnchor="middle">N</text>
          <text className="map-ocean-label" x="865" y="670">太平洋</text>
          <text className="map-strait-label" x="160" y="950">台灣海峽</text>
        </g>
        {mapData.insetFrames.map((frame) => (
          <g key={`frame-${frame.regionId}`} className="map-inset" data-region={frame.regionId} aria-hidden="true">
            <rect
              className="map-inset-frame"
              x={frame.x}
              y={frame.y}
              width={frame.width}
              height={frame.height}
            />
            <text className="map-inset-label" x={frame.x + 12} y={frame.y + 28}>
              {frame.label}
            </text>
          </g>
        ))}

        {mapData.paths.map((region) => {
          const isSelected = activeId === region.regionId
          const isHovered = hoverId === region.regionId
          return (
            <g
              key={region.regionId}
              className={[
                'region-group',
                isSelected ? 'is-selected' : '',
                isHovered ? 'is-hovered' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              data-region={region.regionId}
              tabIndex={0}
              role="button"
              aria-pressed={isSelected}
              aria-label={region.nameZh}
              onMouseEnter={(event) => handleEnter(region.regionId, event)}
              onMouseMove={handleMove}
              onMouseLeave={handleLeave}
              onFocus={(event) => handleEnter(region.regionId, event)}
              onBlur={handleLeave}
              onClick={() => onSelect(region.regionId)}
              onKeyDown={(event) => handleKey(region.regionId, event)}
            >
              <path className="region-hit" d={region.pathD} />
              <path className="region-shape" d={region.pathD} />
            </g>
          )
        })}

        {mapData.islandMarkers.map((marker) => {
          const isSelected = activeId === marker.regionId
          return (
            <g
              key={marker.id}
              className={['island-marker', isSelected ? 'is-selected' : '']
                .filter(Boolean)
                .join(' ')}
              tabIndex={0}
              role="button"
              aria-pressed={isSelected}
              aria-label={`${marker.label}（${regionById[marker.regionId]?.nameZh ?? ''}）`}
              onMouseEnter={(event) => handleEnter(marker.regionId, event)}
              onMouseMove={handleMove}
              onMouseLeave={handleLeave}
              onFocus={(event) => handleEnter(marker.regionId, event)}
              onBlur={handleLeave}
              onClick={() => onSelect(marker.regionId)}
              onKeyDown={(event) => handleKey(marker.regionId, event)}
            >
              <circle className="island-marker-hit" cx={marker.cx} cy={marker.cy} r={18} />
              <circle className="island-marker-dot" cx={marker.cx} cy={marker.cy} r={6} />
              <text
                className="island-marker-label"
                x={marker.cx + 12}
                y={marker.cy + 5}
              >
                {marker.label}
              </text>
            </g>
          )
        })}
      </svg>

      {hoverName && labelPos ? (
        <div
          className="map-hover-label"
          style={{ left: labelPos.left, top: labelPos.top }}
        >
          {hoverName}
        </div>
      ) : null}

      <div className="map-caption">
        <span>輕觸板塊，探索地方風景</span>
        <details className="map-source-note">
          <summary>地圖來源與位置說明</summary>
          <p>
            地圖資料：{mapData.source.agency} {mapData.source.file}／
            {mapData.source.license}／衍生自 {mapData.source.derivedFrom}。
            {mapData.source.note}
          </p>
        </details>
      </div>
    </div>
  )
}
