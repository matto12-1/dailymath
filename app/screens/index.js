export { welcome } from './welcome.js?v=2c9a6e9c00';
import { home as homeScreen } from './home.js?v=2c9a6e9c00';
import { offerPromotion } from './grade.js?v=2c9a6e9c00';
export function home(ctx, args) {
  const root = homeScreen(ctx, args);
  const cleanup = ctx.cleanup;
  let close;
  const ask = () => {
    if (root.isConnected && document.visibilityState === 'visible') close = offerPromotion(ctx, root) ?? close;
  };
  queueMicrotask(ask);
  document.addEventListener('visibilitychange', ask);
  ctx.cleanup = () => { document.removeEventListener('visibilitychange', ask); close?.(); cleanup?.(); };
  return root;
}
export { grade } from './grade.js?v=2c9a6e9c00';
export { play } from './play.js?v=2c9a6e9c00';
export { result } from './result.js?v=2c9a6e9c00';
export { mastery } from './mastery.js?v=2c9a6e9c00';
export { record } from './record.js?v=2c9a6e9c00';
export { pick } from './pick.js?v=2c9a6e9c00';
export { drill, drillEnd } from './drill.js?v=2c9a6e9c00';
export { village } from './village.js?v=2c9a6e9c00';
export { house } from './house.js?v=2c9a6e9c00';
export { residentsScreen as residents } from './residents.js?v=2c9a6e9c00';
