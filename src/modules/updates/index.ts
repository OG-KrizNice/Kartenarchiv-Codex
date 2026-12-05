export const repositoryPattern = /^[a-zA-Z0-9][a-zA-Z0-9-]{0,38}\/[a-zA-Z0-9_.-]{1,100}$/

function versionParts(tag: string) {
  const match = /^v?(\d+)\.(\d+)\.(\d+)(?:-beta\.(\d+))?$/.exec(tag)
  if (!match) return undefined
  return match.slice(1).map(part => part === undefined ? Infinity : Number(part))
}

function compare(a: number[], b: number[]) {
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return a[i] > b[i] ? 1 : -1
  }
  return 0
}

type Release = {
  draft?: boolean; prerelease?: boolean; tag_name?: string
  assets?: { name?: string; browser_download_url?: string }[]
}

export function selectUpdate(repository: string, version: string, releases: Release[]) {
  if (!repositoryPattern.test(repository)) throw new Error('Gib das öffentliche Repository als Besitzer/Repository ein.')
  const installed = versionParts(version)
  if (!installed) throw new Error('Die installierte Version konnte nicht ermittelt werden.')
  let update: { version: string; url: string; windowsUrl?: string; checksumsUrl?: string; parts: number[] } | undefined
  for (const release of releases) {
    if (!release || release.draft || (!version.includes('-beta.') && release.prerelease)) continue
    const tag = release.tag_name ?? ''
    const parts = versionParts(tag)
    if (!parts || (!version.includes('-beta.') && Number.isFinite(parts[3])) ||
        compare(parts, installed) <= 0 || (update && compare(parts, update.parts) <= 0)) continue
    const releaseVersion = tag.replace(/^v/, '')
    const releaseBase = 'https://github.com/' + repository + '/releases/download/' + tag + '/'
    function verifiedAsset(name: string) {
      const url = releaseBase + name
      return release.assets?.find(asset => asset.name === name && asset.browser_download_url?.toLowerCase() === url.toLowerCase()) ? url : undefined
    }
    const url = verifiedAsset('Mein-Kartenarchiv-' + releaseVersion + '.zip')
    if (!url) continue
    const checksumsUrl = verifiedAsset('SHA256SUMS.txt')
    const windowsUrl = checksumsUrl ? verifiedAsset('Mein-Kartenarchiv-' + releaseVersion + '-Windows-x64.exe') : undefined
    update = { version: releaseVersion, url, windowsUrl, checksumsUrl, parts }
  }
  return update
}

export async function checkForUpdate(repository: string, version: string) {
  if (!repositoryPattern.test(repository)) throw new Error('Gib das öffentliche Repository als Besitzer/Repository ein.')
  const response = await fetch(`https://api.github.com/repos/${repository}/releases?per_page=30`, {
    headers: { Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(10000),
  })
  if (!response.ok) throw new Error(`GitHub-Updateprüfung fehlgeschlagen (HTTP ${response.status}).`)
  const releases = await response.json() as Release[]
  if (!Array.isArray(releases)) throw new Error('GitHub hat keine Release-Liste geliefert.')
  return selectUpdate(repository, version, releases)
}
