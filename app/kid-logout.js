// 아이의 나가기. 반으로 들어온 아이는 서버에 기록을 보낸 뒤 이 기기의 로그인만 비운다.
// 반 없이 하던 아이는 기록을 이 기기 한쪽(SOLO_KEY)에 넣어 두고 처음 화면으로 간다. 처음 화면에서 이어 할 수 있다.
import { h } from './ui.js?v=a428cdc251';
import { openSheet } from './sheet.js?v=a428cdc251';
import { lockSheet } from './sheet-lock.js?v=a428cdc251';
import { call } from './net.js?v=a428cdc251';
import { icon } from './icons.js?v=a428cdc251';
import { recoverRound } from '../src/game/active-round.js?v=a428cdc251';
import { loadLink, loadLost, clearLink, clearLost, leavePending } from '../src/game/link.js?v=a428cdc251';
import { migrate } from '../src/game/state.js?v=a428cdc251';

const SOLO_KEY = 'dailymath.solo';
export function loadSolo(storage) {
  try { const raw = storage?.getItem(SOLO_KEY); return raw ? migrate(JSON.parse(raw)) : null; } catch { return null; }
}
export function clearSolo(storage) {
  try { storage?.removeItem(SOLO_KEY); } catch { /* 저장을 막은 기기 */ }
}

const linked = (ctx) => Boolean(ctx.api && ctx.state?.student && (loadLink(ctx.linkStorage) || loadLost(ctx.linkStorage)));
// 반 없이: 서버 연결이 없는 기록. 학생 정보는 남았는데 반 연결만 지워진 기록도 여기로 와야 나가기 단추가 뜬다
// (2026-12-15 Matto 컴퓨터에서 나가기 없음). 견본(demo)에서는 내보내지 않는다.
const solo = (ctx) => Boolean(!ctx.demo && ctx.state && !loadLink(ctx.linkStorage) && !loadLost(ctx.linkStorage));
const canLeave = (ctx) => linked(ctx) || solo(ctx);

export function kidLogoutButton(ctx) {
  if (!canLeave(ctx)) return null;
  return h('button', { type: 'button', class: 'pill kid-logout', onclick: () => openKidLogout(ctx) }, '나가기');
}

// 지도 화면 오른쪽 아래 구석의 둥근 나가기(마을 · 기록과 같은 꼴).
export function kidLogoutRound(ctx) {
  if (!canLeave(ctx)) return null;
  return h('button', { type: 'button', class: 'round leave', onclick: () => openKidLogout(ctx) },
    icon('door'), h('span', { class: 'round-name' }, '나가기'));
}

// 하던 판은 답한 문제까지로 마감한다(나간 뒤 그 판이 다시 열리지 않게).
function endRound(ctx) {
  if (ctx.finishForLogout) ctx.finishForLogout();
  else if (ctx.state.activeRound) {
    // 다른 탭의 저장으로 지도에 돌아온 경우도, 답한 문제의 요약으로 판을 마감한다.
    delete ctx.state.activeRound;
    recoverRound(ctx.state, ctx.templates, ctx.today);
    ctx.save();
  }
}

function openKidLogout(ctx) {
  if (!linked(ctx)) return openSoloLeave(ctx);
  const root = document.getElementById('app');
  if (root.querySelector('.kid-logout-sheet')) return;
  let busy = false, ended = false, done = false;
  const message = h('p', { class: 'kid-logout-message', role: 'status' });
  const go = h('button', { type: 'button', class: 'primary', onclick: leave }, '나가기');
  const cancel = h('button', { type: 'button', onclick: () => close() }, '취소');
  const close = openSheet(root, { label: '이 기기에서 나갈까요?', className: 'kid-logout-sheet',
    onClose: () => { if (ended && !done) ctx.go('home'); },
  }, h('h2', {}, '이 기기에서 나갈까요?'),
  h('p', {}, '다시 들어올 때 반 코드와 내 번호를 넣어요.'),
  h('p', { class: 'sub' }, '공부 기록과 마을은 그대로 있어요.'),
  message, h('div', { class: 'kid-logout-actions' }, cancel, go));
  // 실수로 Enter를 눌러도 바로 나가지 않도록 취소에서 시작한다.
  cancel.focus({ preventScroll: true });

  async function leave() {
    if (busy) return;
    busy = true;
    go.textContent = '기록을 보내는 중…';
    const unlock = lockSheet(go.closest('.sheet'));
    try {
      if (!ended) { endRound(ctx); ended = true; }
      await ctx.sync?.now();
      if (!go.isConnected) return;
      const link = loadLink(ctx.linkStorage);
      // 보내지 못한 기록을 지우는 선택은 없다. 취소하거나 다시 보낼 수 있다.
      if (leavePending(ctx.state, link ?? loadLost(ctx.linkStorage))) {
        message.textContent = '아직 기록을 보내지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.';
        return;
      }
      if (link) {
        const res = await call(ctx.api, '/v1/kid/leave', { token: link.token, timeoutMs: 3000 });
        if (!res.ok && res.status !== 401) {
          message.textContent = '지금은 나가지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.';
          return;
        }
      }
      done = true;
      clearLink(ctx.linkStorage);
      clearLost(ctx.linkStorage); // 앞 아이의 연결 정보를 남기지 않는다
      try { sessionStorage.removeItem('dailymath.welcome'); } catch { /* 저장을 막은 기기 */ }
      close();
      ctx.signOut();
    } finally {
      unlock();
      busy = false;
      go.textContent = '나가기';
    }
  }
}

function openSoloLeave(ctx) {
  const root = document.getElementById('app');
  if (root.querySelector('.kid-logout-sheet')) return;
  const message = h('p', { class: 'kid-logout-message', role: 'status' });
  const go = h('button', { type: 'button', class: 'primary', onclick: leave }, '처음 화면으로');
  const cancel = h('button', { type: 'button', onclick: () => close() }, '취소');
  const close = openSheet(root, { label: '처음 화면으로 갈까요?', className: 'kid-logout-sheet' },
    h('h2', {}, '처음 화면으로 갈까요?'),
    h('p', {}, '반 코드를 넣고 반으로 들어갈 수 있어요.'),
    h('p', { class: 'sub' }, '반 없이 하던 마을은 이 기기에 남아요. 처음 화면에서 「반 없이 하던 마을 이어 하기」를 누르면 다시 해요.'),
    message, h('div', { class: 'kid-logout-actions' }, cancel, go));
  cancel.focus({ preventScroll: true });
  function leave() {
    endRound(ctx);
    try { ctx.linkStorage.setItem(SOLO_KEY, JSON.stringify(ctx.state)); } catch {
      message.textContent = '이 기기에 저장할 수 없어서 나가면 지금 마을이 없어져요. 그래도 나가려면 한 번 더 눌러 주세요.';
      if (!go.dataset.again) { go.dataset.again = '1'; return; }
    }
    try { sessionStorage.removeItem('dailymath.welcome'); } catch { /* 저장을 막은 기기 */ }
    close();
    ctx.signOut();
  }
}
