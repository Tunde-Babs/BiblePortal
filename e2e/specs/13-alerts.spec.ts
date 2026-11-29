import { test, expect } from '../fixtures/app';
import { stageScripture } from '../fixtures/seed';

test('operator can publish, update and hide the top audience alert', async ({ app }, testInfo) => {
  await stageScripture(app, 'John 3:16');
  await app.console.locator('.pp-take-btn').click();
  const audience = await app.openDisplay('output');
  await app.console.getByRole('button', { name: 'Audience alert', exact: false }).click();
  await app.console.getByLabel('Message', { exact: true }).fill('Parents of child 24, please come to the nursery.');
  await expect(audience.locator('.alert-banner')).toHaveCount(0);
  await app.console.getByRole('button', { name: 'Show alert', exact: true }).click();
  await expect(audience.locator('.alert-banner-text')).toHaveText('Parents of child 24, please come to the nursery.');
  await expect(app.console.locator('.pp-deck.program .alert-banner')).toBeVisible();
  await expect(app.console.locator('.pp-deck.preview .alert-banner')).toHaveCount(0);

  const layout = await audience.locator('.alert-banner').evaluate((el) => {
    const root = el.parentElement!.getBoundingClientRect();
    const rect = el.getBoundingClientRect();
    return { top: rect.top - root.top, height: rect.height / root.height, background: getComputedStyle(el).backgroundColor };
  });
  expect(layout.top).toBe(0);
  expect(layout.height).toBeCloseTo(0.06, 2);
  expect(layout.background).toContain('0.68');
  await expect.poll(() => audience.locator('.alert-banner-text').evaluate((el) => {
    const animation = el.getAnimations()[0];
    if (!animation) return false;
    const frames = (animation.effect as KeyframeEffect).getKeyframes();
    return parseFloat(String(frames[0].transform).slice(11)) < parseFloat(String(frames[1].transform).slice(11));
  })).toBe(true);

  await app.console.getByLabel('Message', { exact: true }).fill('Service begins in five minutes.');
  await app.console.getByLabel('Style', { exact: true }).selectOption('urgent');
  await app.console.getByRole('button', { name: 'Update alert', exact: true }).click();
  await expect(audience.locator('.alert-banner')).toHaveClass(/urgent/);
  await expect(audience.locator('.alert-banner-text')).toHaveText('Service begins in five minutes.');
  await app.console.screenshot({ path: testInfo.outputPath('alert-console.png') });
  await audience.screenshot({ path: testInfo.outputPath('alert-output.png') });

  await app.bp(() => window.bp.live.blackout());
  await expect(audience.locator('.alert-banner')).toHaveCount(0);
  await app.bp(() => window.bp.live.restore());
  await expect(audience.locator('.alert-banner')).toBeVisible();
  await app.console.getByRole('button', { name: 'Hide alert', exact: true }).click();
  await expect(audience.locator('.alert-banner')).toHaveCount(0);
});

test('composer counts Unicode characters and prevents overlong or empty alerts', async ({ app }) => {
  await app.console.getByRole('button', { name: 'Audience alert', exact: false }).click();
  const message = app.console.getByLabel('Message', { exact: true });
  const show = app.console.getByRole('button', { name: 'Show alert', exact: true });
  await message.fill('   ');
  await expect(show).toBeDisabled();
  await message.fill('🙏'.repeat(1000));
  await expect(app.console.locator('#audience-alert-count')).toHaveText('1,000 / 1,000');
  await expect(show).toBeEnabled();
  await message.fill('🙏'.repeat(1001));
  await expect(message).toHaveAttribute('aria-invalid', 'true');
  await expect(show).toBeDisabled();
});

test('reduced motion shows every page without scrolling or pulsing', async ({ app }) => {
  const audience = await app.openDisplay('output');
  await audience.emulateMedia({ reducedMotion: 'reduce' });
  await audience.clock.install();
  const message = Array.from({ length: 16 }, (_, i) => `Notice ${i + 1}: Please collect your children after the service.`).join(' ');
  await app.bp((text) => window.bp.live.alert(text, 'urgent'), message);
  const text = audience.locator('.alert-banner-text');
  await expect(text).toBeVisible();
  const pages: string[] = [];
  for (let i = 0; i < 30; i++) {
    const page = await text.innerText();
    if (pages.length && page === pages[0]) break;
    pages.push(page);
    await audience.clock.fastForward(30000);
  }
  expect(pages.length).toBeGreaterThan(1);
  expect(pages.join(' ')).toBe(message);
  expect(await text.evaluate((el) => el.getAnimations().length)).toBe(0);
  await expect(audience.locator('.alert-banner-dot')).toHaveCSS('animation-name', 'none');
});
