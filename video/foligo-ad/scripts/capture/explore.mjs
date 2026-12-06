// Screenshots the main dashboard routes as the demo user, for planning captures.
import { login, open, APP } from './lib.mjs';
const out = process.argv[2];
const token = await login();
const { page, close } = await open({ token });
for (const r of process.argv.slice(3)) {
  await page.goto(`${APP}${r}`, { waitUntil: 'networkidle' }).catch(() => {});
  await page.waitForTimeout(1500);
  const name = r.replace(/\W+/g, '_') || 'root';
  await page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 60, scale: 'css' });
  console.log(name, '→', page.url());
}
await close();
