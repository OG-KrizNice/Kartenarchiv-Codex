import { test } from 'node:test'
import assert from 'node:assert/strict'
import { selectUpdate } from '../../src/modules/updates/index.ts'

test('prüft Versionskanal und akzeptiert nur passende GitHub-ZIP-Dateien', () => {
  const repo = 'kriz/kartenarchiv'
  const release = (tag: string, prerelease = false) => ({
    tag_name: 'v' + tag, prerelease, assets: [{
      name: `Mein-Kartenarchiv-${tag}.zip`,
      browser_download_url: `https://github.com/${repo}/releases/download/v${tag}/Mein-Kartenarchiv-${tag}.zip`,
    }],
  })
  const releases = [release('0.4.0-beta.2', true), release('0.3.9'), release('0.3.8')]
  assert.equal(selectUpdate(repo, '0.3.8', releases)?.version, '0.3.9')
  assert.equal(selectUpdate(repo, '0.3.9-beta.1', releases)?.version, '0.4.0-beta.2')
  assert.equal(selectUpdate(repo, '0.4.0', releases), undefined)
  assert.equal(selectUpdate(repo, '0.3.8', [{ ...release('0.3.9'), assets: [{
    name: 'Mein-Kartenarchiv-0.3.9.zip', browser_download_url: 'https://example.test/unknown.zip',
  }] }]), undefined)
})

test('Windows-EXE nur mit verifizierbarem Prüfsummenlink anbieten', () => {
  const repository = 'kriz/kartenarchiv'
  const asset = (name: string, browser_download_url = 'https://github.com/' + repository + '/releases/download/v1.0.3/' + name) =>
    ({ name, browser_download_url })
  const zip = asset('Mein-Kartenarchiv-1.0.3.zip')
  const exe = asset('Mein-Kartenarchiv-1.0.3-Windows-x64.exe')
  const sha = asset('SHA256SUMS.txt')
  const select = (...assets: ReturnType<typeof asset>[]) => selectUpdate(repository, '1.0.2', [{ tag_name: 'v1.0.3', assets }])
  assert.equal(select(zip, exe, sha)?.windowsUrl, exe.browser_download_url)
  assert.equal(select(zip, exe, sha)?.checksumsUrl, sha.browser_download_url)
  assert.equal(select(zip, exe)?.windowsUrl, undefined)
  assert.equal(select(zip, exe, asset(sha.name, 'https://example.test/SHA256SUMS.txt'))?.windowsUrl, undefined)
  assert.equal(select(zip, asset(exe.name, 'https://example.test/download.exe'), sha)?.windowsUrl, undefined)
})
