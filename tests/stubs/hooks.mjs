const redirects = new Map();

if (process.env.CROSS_STUB_CHILD_PROCESS === '1') {
  const url = new URL('./child-process.mjs', import.meta.url).href;
  redirects.set('node:child_process', url);
  redirects.set('child_process', url);
}

if (process.env.CROSS_STUB_READLINE === '1') {
  const url = new URL('./readline.mjs', import.meta.url).href;
  redirects.set('node:readline', url);
  redirects.set('readline', url);
}

export async function resolve(specifier, context, next) {
  const url = redirects.get(specifier);

  if (url) return { url, shortCircuit: true, format: 'module' };

  return next(specifier, context);
}
