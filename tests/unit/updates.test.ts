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
