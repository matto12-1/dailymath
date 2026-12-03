// 새 판 알아채기. 공개 사이트의 쪽마다 묶기가 <meta name="dm-version">을 단다(tools/build-site.mjs).
// 브라우저가 탭을 되살리거나 오래 켜 둔 탭이면 저장해 둔 옛 쪽을 그대로 돌린다(2026-12-03 「나가기 없는 옛 화면」).
// 그래서 쪽을 열 때와 화면에 다시 돌아올 때 지금 쪽을 저장 없이 받아 판번호를 비교하고, 다르면 새로 고친다.
// 판번호가 없는 쪽(로컬 개발 · 시험)에서는 아무것도 하지 않는다.

const LOOP_KEY = 'dailymath.update-tried';
const META = /<meta name="dm-version" content="([^"]+)"/;

export function versionIn(html) {
  const m = META.exec(String(html ?? ''));
  return m ? m[1] : null;
}

// 지금 판과 받은 판이 다르고, 이 판으로 이미 한 번 새로 고친 적이 없으면 새로 고친다(학교 망이 옛 쪽을 계속 줘도 되풀이하지 않게).
export function shouldReload(current, latest, tried) {
  return Boolean(current && latest && current !== latest && tried !== latest);
}

// canReload(): 지금 새로 고쳐도 되는지(문제를 푸는 중이면 false). 쪽을 처음 열 때는 묻지 않는다.
export function watchForUpdate({ canReload = () => true } = {}) {
  const current = document.querySelector('meta[name="dm-version"]')?.content;
  if (!current) return;
  let busy = false;
  const check = async (first) => {
    if (busy || (!first && !canReload())) return;
    busy = true;
    try {
      const url = `${location.pathname}?update-check=${Date.now()}`;
      const res = await fetch(url, { cache: 'no-store', credentials: 'same-origin' });
      if (!res.ok) return;
      const latest = versionIn(await res.text());
      let tried = null;
      try { tried = sessionStorage.getItem(LOOP_KEY); } catch { /* 저장을 막은 기기 */ }
      if (!shouldReload(current, latest, tried)) return;
      if (!first && !canReload()) return;
      try { sessionStorage.setItem(LOOP_KEY, latest); } catch { /* 저장을 막은 기기 */ }
      location.reload();
    } catch { /* 인터넷이 끊겼으면 다음에 다시 본다 */ } finally { busy = false; }
  };
  check(true);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(false); });
  addEventListener('pageshow', (event) => { if (event.persisted) check(false); });
}
