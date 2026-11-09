export default () => async (ctx: { set: (key: string, value: string) => void }, next: () => Promise<void>) => {
  try { await next(); } finally { ctx.set('X-Robots-Tag', 'noindex, nofollow'); }
};
