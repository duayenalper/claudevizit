const obsoleteExample='https://claude.ai/artifact/5aZ3uLS5ZtFxYkCj8Cqnzi'
export function artifactUrl(value: string) {
  try {
    const url = new URL(value)
    if (!['https://claude.ai', 'https://claude.com'].includes(url.origin) ||
      url.username || url.password || url.hash) return undefined
    const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
    const parts = url.pathname.split('/').filter(Boolean)
    const id = parts.length === 3 && parts[0] === 'code' && parts[1] === 'artifact' ? parts[2] :
      parts.length === 2 && parts[0] === 'chat' && uuid.test(parts[1]) ? url.searchParams.get('artifact') : null
    if (id && uuid.test(id)) return 'https://claude.ai/code/artifact/' + id
    if (!url.search && /^\/(artifact|artifacts|public\/artifacts)\/[A-Za-z0-9_-]+\/?$/.test(url.pathname) &&
      url.href.replace(/\/$/,'') !== obsoleteExample) return url.href
  } catch {
    return undefined
  }
}

export function claudeCapabilities(link:string,online:boolean){return {link:artifactUrl(link)?'configured':link.trim()?'invalid':'missing',network:online?'online':'offline',access:'unverified',vision:'unverified',personalStorage:'unverified',manualJson:true} as const}
