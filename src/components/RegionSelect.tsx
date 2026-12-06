import { regions } from '../data/regions'

type RegionSelectProps = {
  activeId: string | null
  onSelect: (regionId: string) => void
}

export function RegionSelect({ activeId, onSelect }: RegionSelectProps) {
  return (
    <div className="region-select-bar">
      <label htmlFor="region-select">地區選單</label>
      <select
        id="region-select"
        value={activeId ?? ''}
        onChange={(event) => {
          if (event.target.value) {
            onSelect(event.target.value)
          }
        }}
      >
        <option value="" disabled>
          選擇縣市
        </option>
        {regions.map((region) => (
          <option key={region.regionId} value={region.regionId}>
            {region.nameZh}
          </option>
        ))}
      </select>
    </div>
  )
}
