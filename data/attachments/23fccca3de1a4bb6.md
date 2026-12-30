# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 04-songs.spec.ts >> pasted stanza spacing survives editing, saving, preview and live output
- Location: e2e/specs/04-songs.spec.ts:168:1

# Error details

```
TimeoutError: locator.click: Timeout 30000ms exceeded.
Call log:
  - waiting for getByRole('button', { name: 'Save', exact: true })
    - locator resolved to <button class="btn primary">Save</button>
  - attempting click action
    2 × waiting for element to be visible, enabled and stable
      - element is visible, enabled and stable
      - scrolling into view if needed
      - done scrolling
      - <div class="pp-controls">…</div> from <section class="pp" aria-label="Preview and program">…</section> subtree intercepts pointer events
    - retrying click action
    - waiting 20ms
    2 × waiting for element to be visible, enabled and stable
      - element is visible, enabled and stable
      - scrolling into view if needed
      - done scrolling
      - <div class="pp-controls">…</div> from <section class="pp" aria-label="Preview and program">…</section> subtree intercepts pointer events
    - retrying click action
      - waiting 100ms
    47 × waiting for element to be visible, enabled and stable
       - element is visible, enabled and stable
       - scrolling into view if needed
       - done scrolling
       - <div class="pp-controls">…</div> from <section class="pp" aria-label="Preview and program">…</section> subtree intercepts pointer events
     - retrying click action
       - waiting 500ms
    - waiting for element to be visible, enabled and stable

```

# Test source

```ts
  87  | });
  88  | 
  89  | test('a search with no matches says so', async ({ app }) => {
  90  |   await seedSongs(app, ['Blessed Assurance']);
  91  |   await app.console.reload();
  92  |   await app.gotoPanel('Songs');
  93  | 
  94  |   await app.console.getByPlaceholder(/Search titles/).fill('zzzznothing');
  95  |   await expect(app.console.locator('.empty-title')).toHaveText('No matches');
  96  | });
  97  | 
  98  | test('a song stages into preview and then takes live', async ({ app }) => {
  99  |   await seedSongs(app, ['Blessed Assurance']);
  100 |   await app.console.reload();
  101 |   await app.gotoPanel('Songs');
  102 | 
  103 |   await app.console.locator('.list-row', { hasText: 'Blessed Assurance' }).click();
  104 | 
  105 |   // The detail pane's Preview stages without touching the audience screen.
  106 |   await app.console.locator('.panel-pad').getByRole('button', { name: 'Preview' }).click();
  107 |   await expect.poll(async () => (await app.live()).preview.title).toContain('Blessed Assurance');
  108 |   expect((await app.live()).program.slides).toHaveLength(0);
  109 | 
  110 |   await app.console.locator('.panel-pad').getByRole('button', { name: 'Take' }).click();
  111 |   await expect.poll(async () => (await app.live()).program.title).toContain('Blessed Assurance');
  112 | });
  113 | 
  114 | test('full stanza shows every lyric line in the editor, preview, on air and audience output', async ({ app }) => {
  115 |   const lines = Array.from({ length: 12 }, (_, i) => `Alpha stanza line ${i + 1}`);
  116 |   await app.bp(async (input) => {
  117 |     await window.bp.songs.upsert(input);
  118 |   }, songInput('Full Stanza Sample', {
  119 |     sections: [{ type: 'verse', number: 1, label: 'Verse 1', body: lines.join('\n') }],
  120 |   }));
  121 |   await app.console.reload();
  122 |   await app.gotoPanel('Songs');
  123 | 
  124 |   const row = app.console.locator('.list-row', { hasText: 'Full Stanza Sample' });
  125 |   await row.getByRole('button', { name: 'Edit', exact: true }).click();
  126 |   await app.console.getByRole('combobox', { name: 'Lyric lines per slide' }).selectOption('0');
  127 |   await expect(app.console.locator('.stanza-surface .slide-line')).toHaveText(lines);
  128 |   await app.console.getByRole('button', { name: 'Save', exact: true }).click();
  129 |   await expect(app.console.getByRole('combobox', { name: 'Lyric lines per slide' })).toHaveValue('0');
  130 |   await app.console.locator('.panel-pad').getByRole('button', { name: 'Preview', exact: true }).click();
  131 | 
  132 |   const preview = app.console.locator('.pp-deck.preview');
  133 |   await expect(preview.locator('.slide-line')).toHaveText(lines);
  134 |   expect((await app.live()).preview.slides).toHaveLength(1);
  135 |   await app.console.locator('.pp-take-btn').click();
  136 |   await expect(app.console.locator('.pp-deck.program .slide-line')).toHaveText(lines);
  137 | 
  138 |   const audience = await app.openDisplay('output');
  139 |   await expect(audience.locator('.slide-line')).toHaveText(lines);
  140 | 
  141 |   // Check real geometry: a line in the DOM can still be clipped off screen.
  142 |   for (const surface of [
  143 |     preview, app.console.locator('.pp-deck.program'), audience.locator('.slide-host'),
  144 |   ]) {
  145 |     await expect.poll(async () => surface.locator('.slide-frame').evaluate((frame) => {
  146 |       const bounds = frame.getBoundingClientRect();
  147 |       return Array.from(frame.querySelectorAll('.slide-line')).every((line) => {
  148 |         const rect = line.getBoundingClientRect();
  149 |         return rect.top >= bounds.top - 1 && rect.bottom <= bounds.bottom + 1
  150 |           && rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1;
  151 |       });
  152 |     })).toBe(true);
  153 |   }
  154 | 
  155 |   // The saved preference survives reload; fixed-line pagination remains available.
  156 |   await app.console.reload();
  157 |   await app.gotoPanel('Songs');
  158 |   await expect(app.console.getByRole('combobox', { name: 'Lyric lines per slide' })).toHaveValue('0');
  159 |   await app.console.getByRole('combobox', { name: 'Lyric lines per slide' }).selectOption('4');
  160 |   await app.console.locator('.list-row', { hasText: 'Full Stanza Sample' })
  161 |     .getByRole('button', { name: 'Preview', exact: true }).click();
  162 |   await expect(preview.locator('.slide-line')).toHaveText(lines.slice(0, 4));
  163 |   expect((await app.live()).preview.slides).toHaveLength(3);
  164 |   // Staging a different layout does not change the live stanza until Take.
  165 |   await expect(app.console.locator('.pp-deck.program .slide-line')).toHaveText(lines);
  166 | });
  167 | 
  168 | test('pasted stanza spacing survives editing, saving, preview and live output', async ({ app }, testInfo) => {
  169 |   const lines = [
  170 |     '  Lesson heading', 'TOPIC: Sample', '', 'MEMORY VERSE: Alpha  beta', '', '',
  171 |     'BIBLE PASSAGE: Gamma', 'INTRODUCTION: Delta', 'Conclusion after every blank line',
  172 |   ];
  173 |   await app.bp((input) => window.bp.songs.upsert(input), songInput('Stanza Spacing Sample', {
  174 |     sections: [{ id: 'spacing_v1', type: 'verse', number: 1, label: 'Verse 1', body: 'Original words' }],
  175 |   }));
  176 |   await app.console.reload();
  177 |   await app.gotoPanel('Songs');
  178 |   await app.console.locator('.list-row', { hasText: 'Stanza Spacing Sample' })
  179 |     .getByRole('button', { name: 'Edit', exact: true }).click();
  180 |   await app.console.getByRole('combobox', { name: 'Lyric lines per slide' }).selectOption('0');
  181 |   const editor = app.console.getByRole('textbox', { name: 'Stanza lyrics' });
  182 |   await editor.fill(lines.join('\n'));
  183 |   await expect(editor).toHaveValue(lines.join('\n'));
  184 |   await expect.poll(() => app.console.locator('.stanza-surface .slide-line')
  185 |     .evaluateAll((nodes) => nodes.map((node) => node.textContent))).toEqual(lines);
  186 |   await app.console.screenshot({ path: testInfo.outputPath('editor-spacing.png') });
> 187 |   await app.console.getByRole('button', { name: 'Save', exact: true }).click();
      |                                                                        ^ TimeoutError: locator.click: Timeout 30000ms exceeded.
  188 |   expect(await app.bp(async () => (await window.bp.songs.all()).songs
  189 |     .find((song: any) => song.title === 'Stanza Spacing Sample').sections[0].body)).toBe(lines.join('\n'));
  190 |   await app.console.locator('.panel-pad').getByRole('button', { name: 'Preview', exact: true }).click();
  191 |   expect((await app.live()).preview.slides).toHaveLength(1);
  192 |   await app.console.locator('.pp-take-btn').click();
  193 |   const audience = await app.openDisplay('output');
  194 |   for (const surface of [
  195 |     app.console.locator('.pp-deck.preview'), app.console.locator('.pp-deck.program'), audience.locator('.slide-host'),
  196 |   ]) {
  197 |     await expect.poll(() => surface.locator('.slide-line').evaluateAll((nodes) => nodes.map((node) => node.textContent))).toEqual(lines);
  198 |     await expect.poll(() => surface.locator('.slide-frame').evaluate((frame) => {
  199 |       const bounds = frame.getBoundingClientRect();
  200 |       return Array.from(frame.querySelectorAll('.slide-line')).every((line) => {
  201 |         const rect = line.getBoundingClientRect();
  202 |         return rect.height > 0 && rect.top >= bounds.top - 1 && rect.bottom <= bounds.bottom + 1;
  203 |       });
  204 |     })).toBe(true);
  205 |   }
  206 |   await expect(audience.locator('.slide-line').first()).toHaveCSS('white-space', 'pre-wrap');
  207 |   await audience.screenshot({ path: testInfo.outputPath('audience-spacing.png') });
  208 | 
  209 |   // Reopening the editor must not discard spacing saved to the library.
  210 |   await app.console.locator('.panel-pad').getByRole('button', { name: 'Edit', exact: true }).click();
  211 |   await expect(app.console.getByRole('textbox', { name: 'Stanza lyrics' })).toHaveValue(lines.join('\n'));
  212 | });
  213 | 
  214 | test('the editor can preview every numbered page including lines after blank rows', async ({ app }) => {
  215 |   const lines = ['Heading', '', 'Alpha', 'Beta', '', 'Gamma', 'Delta', 'End'];
  216 |   await app.bp((input) => window.bp.songs.upsert(input), songInput('Paged Spacing Sample', {
  217 |     sections: [{ id: 'pages_v1', type: 'verse', number: 1, label: 'Verse 1', body: lines.join('\n') }],
  218 |   }));
  219 |   await app.console.reload();
  220 |   await app.gotoPanel('Songs');
  221 |   await app.console.locator('.list-row', { hasText: 'Paged Spacing Sample' })
  222 |     .getByRole('button', { name: 'Edit', exact: true }).click();
  223 |   await app.console.getByRole('combobox', { name: 'Lyric lines per slide' }).selectOption('4');
  224 |   const previewLines = app.console.locator('.stanza-surface .slide-line');
  225 |   await expect(previewLines).toHaveText(lines.slice(0, 4));
  226 |   await app.console.getByRole('button', { name: 'Next stanza slide' }).click();
  227 |   await expect(previewLines).toHaveText(lines.slice(4));
  228 |   await expect(app.console.getByRole('button', { name: 'Next stanza slide' })).toBeDisabled();
  229 |   await app.console.getByRole('button', { name: 'Previous stanza slide' }).click();
  230 |   await expect(previewLines).toHaveText(lines.slice(0, 4));
  231 |   await app.console.getByRole('combobox', { name: 'Lyric lines per slide' }).selectOption('0');
  232 |   await expect(previewLines).toHaveText(lines);
  233 |   await expect(app.console.getByRole('button', { name: 'Next stanza slide' })).toHaveCount(0);
  234 |   expect((await app.live()).program.slides).toHaveLength(0);
  235 | });
  236 | 
  237 | test('a song is removed from the library', async ({ app }) => {
  238 |   await seedSongs(app, ['Temporary Song']);
  239 |   await app.console.reload();
  240 |   await app.gotoPanel('Songs');
  241 | 
  242 |   const row = app.console.locator('.list-row', { hasText: 'Temporary Song' });
  243 |   await expect(row).toBeVisible();
  244 | 
  245 |   // Removal is destructive, so the app confirms first.
  246 |   await app.stubMessageBox(1);
  247 |   await row.getByTitle('Remove from library').click();
  248 | 
  249 |   await expect(app.console.locator('.list-row', { hasText: 'Temporary Song' })).toHaveCount(0);
  250 | });
  251 | 
  252 | test('transposition offers a new performance key', async ({ app }) => {
  253 |   await seedSongs(app, ['Key Test Song']);
  254 |   await app.console.reload();
  255 |   await app.gotoPanel('Songs');
  256 | 
  257 |   await app.console.locator('.list-row', { hasText: 'Key Test Song' }).click();
  258 | 
  259 |   const keySelect = app.console.getByTitle('Transpose for performance');
  260 |   await expect(keySelect).toBeVisible();
  261 |   await keySelect.selectOption('A');
  262 |   await expect(keySelect).toHaveValue('A');
  263 | });
  264 | 
```