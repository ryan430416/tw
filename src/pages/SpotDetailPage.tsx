import { Link, useParams } from 'react-router-dom'
import { spotRepo } from '../repos/SpotRepo'

export function SpotDetailPage() {
  const { spotId = '' } = useParams()
  const spot = spotRepo.getById(spotId)

  if (!spot) {
    return (
      <section className="page-not-found">
        <div className="not-found-box">
          <h1>找不到這個景點</h1>
          <p>網址中的景點不存在，或尚未發布。</p>
          <p className="spot-actions">
            <Link className="btn btn-primary" to="/">
              回首頁
            </Link>
          </p>
        </div>
      </section>
    )
  }

  const backPath = `/?region=${encodeURIComponent(spot.regionId)}`
  const hasCoords = typeof spot.latitude === 'number' && typeof spot.longitude === 'number'
  const mapUrl = hasCoords
    ? `https://www.openstreetmap.org/?mlat=${spot.latitude}&mlon=${spot.longitude}#map=16/${spot.latitude}/${spot.longitude}`
    : null
  const photo = spot.photos[0]

  return (
    <article className="page-spot">
      <header className="spot-detail-header">
        <div>
          <h1 className="spot-detail-title">{spot.nameZh}</h1>
          <p className="spot-detail-place">
            {spot.regionName} · {spot.townName}
          </p>
        </div>
        <Link className="btn" to={backPath}>
          返回這個縣市
        </Link>
      </header>

      <div className="spot-detail-grid">
        <div>
          {photo ? (
            <figure className="spot-photo-frame">
              <img src={photo.imagePath} alt={photo.altText} />
              <figcaption>
                攝影：{photo.credit}｜授權：{photo.license}
              </figcaption>
            </figure>
          ) : null}

          <section className="spot-section">
            <h2>簡介</h2>
            <p>{spot.shortIntro}</p>
          </section>
        </div>

        <div>
          <section className="spot-section">
            <h2>這裡值得看什麼</h2>
            <p>{spot.viewHighlight}</p>
          </section>

          <section className="spot-section">
            <h2>當地人會提醒你的事</h2>
            <p>{spot.visitTip}</p>
          </section>

          <div className="spot-actions">
            {mapUrl ? (
              <a className="btn btn-primary" href={mapUrl} target="_blank" rel="noreferrer">
                查看地圖位置
              </a>
            ) : null}
            <Link className="btn" to={backPath}>
              返回這個縣市
            </Link>
          </div>

          <p className="spot-meta">
            資料來源：{spot.sourceNote}
            <br />
            最後確認：{spot.lastVerifiedOn}
          </p>
        </div>
      </div>
    </article>
  )
}
