import { test, expect } from '@playwright/test';

test('homepage and key pages visual captures and 3D anchor', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: 'test-results/home-desktop.png',
    fullPage: true,
    animations: 'disabled',
  });
  await page.getByRole('link', { name: 'Explore in 3D' }).click();
  await expect(page).toHaveURL(/custom-build#explorer/);
  await expect(page.locator('#explorer')).toBeInViewport();
  await page.screenshot({
    path: 'test-results/custom-build-desktop.png',
    fullPage: true,
    animations: 'disabled',
  });

  await page.goto('/3d-printing');
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: 'test-results/3d-printing-desktop.png',
    fullPage: true,
    animations: 'disabled',
  });

  await page.goto('/drone-labs');
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: 'test-results/drone-labs-desktop.png',
    fullPage: true,
    animations: 'disabled',
  });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.screenshot({
    path: 'test-results/home-mobile.png',
    fullPage: true,
    animations: 'disabled',
  });
});

test('desktop navigation, filters, 3D and enquiry prefill', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Built for your');
  await page.getByRole('navigation').getByText('Explore FPV').click();
  await page.getByRole('button', { name: 'Components', exact: true }).click();
  await expect(page.locator('.category-card')).toHaveCount(1);
  await expect(page.locator('.category-card')).toContainText('Parts & electronics');
  await page.getByRole('navigation').getByText('Custom builds').click();
  await expect(page.locator('.canvas-host canvas')).toBeVisible();
  await page.getByRole('button', { name: 'Cinematic', exact: true }).click();
  await page.getByRole('link', { name: 'Enquire about this build' }).click();
  await expect(page.locator('textarea')).toHaveValue(/cinematic/);
  await expect(page.locator('select')).toHaveValue('Custom drone build');
  expect(errors).toEqual([]);
});

test('predefined drone and 3D presets auto-fill quote forms in one click', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.preset-card')).toHaveCount(5);
  await page.getByRole('tab', { name: /3D Design & Print Presets/i }).click();
  await expect(page.locator('.preset-card')).toHaveCount(4);
  await page.getByRole('tab', { name: /Custom Drone Packages/i }).click();

  await page
    .locator('.preset-card', { hasText: '5" FPV Freestyle Pro' })
    .getByRole('link', { name: 'Select & Request Quote' })
    .click();

  await expect(page).toHaveURL(/custom-build\?preset=freestyle-5#quote/);
  await expect(page.locator('.preset-applied-bar')).toContainText('5" FPV Freestyle Pro');
  await page.getByRole('button', { name: /Skip to Step 3: Send Quote/i }).click();
  await expect(page.locator('.summary-tags')).toContainText('5" FPV Freestyle Pro');
});

test('quick 3-step drone quote wizard submits structured specs', async ({ page }) => {
  let postedBody = null;
  await page.route('**/api/contact', async (route) => {
    postedBody = route.request().postDataJSON();
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true }),
    });
  });

  await page.goto('/custom-build#quote');
  await page.getByRole('button', { name: /Long-Range \(7"\+\)/i }).click();
  await page.getByRole('button', { name: /Next: Specs & Budget/i }).click();
  await page.getByRole('button', { name: 'Walksnail Avatar', exact: true }).click();
  await page.getByRole('button', { name: /Next: Contact & Send/i }).click();

  await page.getByLabel(/Your name/i).fill('Aarav Verma');
  await page.getByLabel(/Email address/i).fill('aarav@example.com');
  await page.getByLabel(/Extra notes/i).fill('Need GPS rescue tuned for mountain cruising.');
  await page.locator('#quote [type=checkbox]').check();
  await page.getByRole('button', { name: /Send & Get Quote/i }).click();

  await expect(page.locator('#quote [role=status]')).toContainText('Quote request received');
  expect(postedBody.interest).toBe('Custom drone build');
  expect(postedBody.specs.Platform).toBe('Long-Range (7"+)');
  expect(postedBody.specs['Video System']).toBe('Walksnail Avatar');
});

test('3D design and print studio supports both photo and STL upload', async ({ page }) => {
  let postedBody = null;
  await page.route('**/api/contact', async (route) => {
    postedBody = route.request().postDataJSON();
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true }),
    });
  });

  await page.goto('/3d-printing');
  // Option 1 (Photo) is active by default; switch to Option 2 (3D File)
  await page.getByRole('tab', { name: /Option 2: Upload Your 3D File/i }).click();

  const asciiStl = Buffer.from(
    'solid cube\nfacet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 10 0 0\nvertex 0 10 0\nendloop\nendfacet\nendsolid cube\n',
  );
  await page.locator('.print-studio-form input[type=file]').setInputFiles({
    name: 'camera-mount.stl',
    mimeType: 'model/stl',
    buffer: asciiStl,
  });

  await expect(page.locator('.stl-preview-box')).toBeVisible();
  await page.getByLabel(/Describe your design/i).fill('Please print in TPU for a 5-inch action cam mount.');
  await page.getByLabel(/Your name/i).fill('Rohan Kulkarni');
  await page.getByLabel(/Email address/i).fill('rohan@example.com');
  await page.locator('.print-studio-form [type=checkbox]').check();
  await page.getByRole('button', { name: /Request 3D Quote/i }).click();

  await expect(page.locator('.print-studio-form [role=status]')).toContainText(
    '3D print & design request sent',
  );
  expect(postedBody.interest).toBe('3D design & print');
  expect(postedBody.attachments.length).toBe(1);
  expect(postedBody.attachments[0].name).toBe('camera-mount.stl');
});

test('contact form success and delivery failure feedback', async ({ page }) => {
  await page.goto('/contact');
  async function fill() {
    await page.getByLabel('Your name').fill('Test Pilot');
    await page.getByLabel('Email address').fill('pilot@example.com');
    await page
      .getByLabel('Tell us about your idea')
      .fill('Please help me plan my first freestyle drone build.');
    await page.locator('[name=consent]').check();
  }
  await page.route('**/api/contact', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true }),
    }),
  );
  await fill();
  await page.getByRole('button', { name: 'Send your message' }).click();
  await expect(page.getByRole('status')).toContainText('Message sent');

  await page.route('**/api/contact', (route) =>
    route.fulfill({
      status: 503,
      contentType: 'application/json',
      body: JSON.stringify({ error: 'Our contact form is temporarily unavailable.' }),
    }),
  );
  await fill();
  await page.getByRole('button', { name: 'Send your message' }).click();
  await expect(page.getByRole('alert')).toContainText('temporarily unavailable');
  await expect(page.getByLabel('Your name')).toHaveValue('Test Pilot');
});

test('mobile navigation and layouts fit the screen across all routes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of [
    '/',
    '/drones',
    '/drone-labs',
    '/bytelab',
    '/custom-build',
    '/3d-printing',
    '/about',
    '/contact',
    '/privacy',
  ]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  }
  await page.getByRole('button', { name: 'Toggle navigation' }).click();
  await page.getByRole('navigation').getByText('Home', { exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Built for your');
});

test('ByteLab has its own project, examples and distance calculation', async ({ page }) => {
  await page.goto('/drone-labs');
  await expect(page.locator('main')).not.toContainText('ByteLab');
  await page.getByRole('navigation').getByText('ByteLab').click();
  await expect(page).toHaveURL(/bytelab$/);
  await expect(page.locator('h1')).toHaveText('ByteLab');
  await expect(page.getByRole('link', { name: 'Start designing' })).toHaveAttribute('href', 'https://www.bytelab.in.net/');
  await expect(page.locator('.byte-columns figure')).toHaveCount(3);
  await expect(page.locator('output')).toHaveText('60.0 cm');
  await page.getByRole('slider').press('ArrowRight');
  await expect(page.locator('output')).toHaveText('61.0 cm');
  await page.goto('/');
  await page.getByRole('link', { name: 'Explore ByteLab' }).click();
  await expect(page).toHaveURL(/bytelab$/);
});

test('3D explorer switches models and resets rotation', async ({ page }) => {
  await page.goto('/custom-build#explorer');
  const scene = page.locator('.drone-scene');
  for (const [style, slug] of [
    ['Freestyle', 'racing-fpv-drone'],
    ['Cinematic', 'cinewhoop-fpv-drone'],
    ['Long-range', 'quadcopter-drone'],
  ]) {
    const response = style === 'Freestyle' ? null : page.waitForResponse(r => r.url().endsWith(slug + '.glb'));
    await page.locator('.style-options').getByText(style).click();
    if (response) expect((await response).ok()).toBeTruthy();
    await expect(scene).toHaveAttribute('data-model', slug);
    await expect(scene).toHaveAttribute('data-status', 'ready', { timeout: 15000 });
  }
  await scene.getByRole('button', { name: 'Zoom in' }).click();
  await scene.getByRole('button', { name: 'Rotate view' }).click();
  await expect(scene.getByText('Pause rotation')).toBeVisible();
  await scene.getByRole('button', { name: 'Reset view' }).click();
  await expect(scene.getByText('Rotate view')).toBeVisible();
});

test('3D explorer shows the matching image when a model cannot load', async ({ page }) => {
  await page.route('**/models/*.glb', route => route.abort());
  await page.goto('/custom-build#explorer');
  const preview = page.locator('.scene-fallback img');
  await expect(preview).toHaveAttribute('src', '/models/racing-fpv-drone.jpg');
  await preview.evaluate(image => image.decode());
});
