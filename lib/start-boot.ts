import { STORAGE_KEY } from './presentations'
import { SHARE_PREFIX } from './share'

export const RESUME_KEY = 'kiosk-talk-resume'

export function startBootScript() {
  const config = JSON.stringify({ key: STORAGE_KEY, share: SHARE_PREFIX, resume: RESUME_KEY })
  return `(()=>{const c=${config};try{if(location.hash.startsWith(c.share))return;const l=JSON.parse(localStorage.getItem(c.key)||'null');if(l&&l.items&&l.items.length&&sessionStorage.getItem(c.resume)!=='1')return}catch{}document.documentElement.dataset.start=''})()`
}
