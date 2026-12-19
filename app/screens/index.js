export { welcome } from './welcome.js?v=a428cdc251';
import { home as homeScreen } from './home.js?v=a428cdc251';
import { offerPromotion } from './grade.js?v=a428cdc251';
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
export { grade } from './grade.js?v=a428cdc251';
export { play } from './play.js?v=a428cdc251';
export { result } from './result.js?v=a428cdc251';
export { mastery } from './mastery.js?v=a428cdc251';
export { record } from './record.js?v=a428cdc251';
export { pick } from './pick.js?v=a428cdc251';
export { drill, drillEnd } from './drill.js?v=a428cdc251';
export { village } from './village.js?v=a428cdc251';
export { house } from './house.js?v=a428cdc251';
export { residentsScreen as residents } from './residents.js?v=a428cdc251';
