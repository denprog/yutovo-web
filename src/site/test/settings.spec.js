const { test, expect } = require('@playwright/test');
const utils = require('./utils.js');

const address = 'https://www.yutovo.ru';

//Types the fraction numerator/denominator and solves it: the caret is inside the denominator, so it leaves
//the fraction before "="
async function solveFraction(page, numerator, denominator)
{
    await utils.writeText(page, numerator + '/' + denominator);
    await page.keyboard.press('ArrowRight');
    await utils.writeText(page, '=');
    await page.waitForTimeout(3000);
    return await page.evaluate(() => window.getText());
}

//Inserts a long link at the start of the document, the calls of window.open are collected instead of opening tabs
async function insertLink(page)
{
    await page.evaluate(() =>
    {
        window.opened = [];
        window.open = (url) =>
        {
            window.opened.push(String(url));
            return { focus() {} };
        };
    });
    const box = await page.locator('#canvas').boundingBox();
    await page.mouse.click(box.x + 350, box.y + 600);
    await page.waitForTimeout(500);
    await page.locator('#link-button').evaluate((el) => el.click());
    await page.waitForTimeout(1000);
    await page.locator('.q-dialog input').nth(0).fill('linklinklinklinklinklink');
    await page.locator('.q-dialog input').nth(1).fill('https://example.com/');
    await page.waitForTimeout(300);
    await page.locator('.q-dialog button[type=submit]').first().evaluate((el) => el.click());
    await page.waitForTimeout(1000);
    return box;
}

//Clicks the link of insertLink with or without Ctrl and returns the urls opened by the click
async function clickLink(page, box, ctrl)
{
    if (ctrl)
        await page.keyboard.down('Control');
    await page.mouse.click(box.x + 90, box.y + 17);
    if (ctrl)
        await page.keyboard.up('Control');
    await page.waitForTimeout(800);
    return await page.evaluate(() =>
    {
        const opened = window.opened;
        window.opened = [];
        return opened;
    });
}

const result_types = ['Real', 'Integer', 'Rational', 'Complex', 'Array of real', 'Vector of real', 'Vector of rational', 'Vector of complex',
    'Symbolic real', 'Symbolic rational', 'Symbolic complex'];

test.describe('Settings', () =>
{
    let conn;

    test.beforeEach(async ({ page, context }) =>
    {
        conn = await utils.getDbConnection();
        await utils.clearTestUser(conn);
        await context.clearCookies();
        await context.addCookies([
            { name: 'app_initialized', value: 'true', path: '/', domain: 'www.yutovo.ru' },
            { name: 'language', value: 'en_EN', path: '/', domain: 'www.yutovo.ru' },
        ]);
        await page.goto(address);
        await page.waitForTimeout(6000);
        await page.evaluate(() =>
        {
            localStorage.clear();
            sessionStorage.clear();
        });
    });

    test.afterEach(async () =>
    {
        if (conn)
            await conn.end();
    });

    test('the dialog has the pages of the desktop settings dialog and shows the current settings', async ({ page }) =>
    {
        await page.waitForSelector('#canvas', { timeout: 10000 });
        await utils.openSettings(page);

        //the pages are grouped like in the desktop
        for (const name of ['basic', 'system', 'documents', 'interface', 'formula', 'fonts', 'colors', 'calculator', 'computation', 'result'])
            expect(await page.locator('#settings-page-' + name).count(), name).toBe(1);
        expect(await page.locator('[data-settings-page="system"]').isVisible()).toBe(true);
        expect(await page.locator('[data-settings-page="colors"]').isVisible()).toBe(false);

        //the default settings
        expect(await utils.getSettingsSelect(page, 'settings-language')).toBe('English');
        expect(await utils.getSettingsSelect(page, 'settings-log-level')).toBe('Info');

        await utils.settingsPage(page, 'documents');
        expect(await utils.getSettingsSelect(page, 'settings-click-link')).toBe('Click');
        expect(await utils.getSettingsNumber(page, 'settings-undo-size')).toBe('100');
        expect(await utils.isSettingsChecked(page, 'settings-auto-prompt')).toBe(true);

        await utils.settingsPage(page, 'interface');
        for (const toolbar of ['standard', 'format', 'algebra', 'functions', 'greek', 'currency', 'graphs', 'matrix', 'logical', 'calculus'])
            expect(await utils.isSettingsChecked(page, 'settings-toolbar-' + toolbar), toolbar).toBe(true);

        await utils.settingsPage(page, 'fonts');
        expect(await utils.isSettingsChecked(page, 'settings-use-numbers-gaps')).toBe(true);
        expect(await utils.getSettingsNumber(page, 'settings-binary_gap')).toBe('4');
        expect(await utils.getSettingsNumber(page, 'settings-octal_gap')).toBe('3');
        expect(await utils.getSettingsNumber(page, 'settings-decimal_gap')).toBe('3');
        expect(await utils.getSettingsNumber(page, 'settings-hexadecimal_gap')).toBe('4');

        await utils.settingsPage(page, 'computation');
        expect(await utils.getSettingsNumber(page, 'settings-solve-delay')).toBe('2');
        expect(await utils.getSettingsNumber(page, 'settings-service-timeout')).toBe('10');

        await utils.settingsPage(page, 'result');
        expect(await utils.isSettingsChecked(page, 'settings-result-auto-advance')).toBe(true);
        expect(await page.locator('#settings-result-order .q-item__section--main').allTextContents()).toEqual(result_types);
        expect(await utils.getSettingsNumber(page, 'settings-real-precision')).toBe('3');
        expect(await utils.getSettingsNumber(page, 'settings-real-exp')).toBe('10');
        expect(await utils.getSettingsSelect(page, 'settings-real-default-angle-measure')).toBe('Radian');
        expect(await utils.getSettingsSelect(page, 'settings-real-result-angle-measure')).toBe('Radian');
        await utils.settingsResultTab(page, 'integer');
        expect(await utils.getSettingsSelect(page, 'settings-integer-default-notation')).toBe('Decimal');
        expect(await utils.getSettingsSelect(page, 'settings-integer-result-notation')).toBe('Decimal');
        await utils.settingsResultTab(page, 'rational');
        expect(await utils.getSettingsSelect(page, 'settings-rational-fraction-form')).toBe('Proper');
        await utils.settingsResultTab(page, 'complex');
        expect(await utils.getSettingsNumber(page, 'settings-complex-precision')).toBe('3');
        expect(await utils.getSettingsSelect(page, 'settings-complex-form')).toBe('Arithmetic');
        expect(await utils.getSettingsNumber(page, 'settings-complex-max-count')).toBe('10');

        await utils.settingsPage(page, 'colors');
        expect(await page.locator('#settings-color-numbers_color').getAttribute('style')).toContain('rgb(0, 0, 255)');
        expect(await page.locator('#settings-color-page_color').getAttribute('style')).toContain('rgb(255, 255, 255)');

        //a group of the tree shows its first page
        await utils.settingsPage(page, 'formula');
        expect(await page.locator('[data-settings-page="fonts"]').isVisible()).toBe(true);
        await utils.settingsPage(page, 'calculator');
        expect(await page.locator('[data-settings-page="computation"]').isVisible()).toBe(true);

        //Cancel closes the dialog and discards the changes
        await utils.settingsPage(page, 'documents');
        await utils.setSettingsNumber(page, 'settings-undo-size', 250);
        await utils.settingsClick(page, 'Cancel');
        expect(await page.locator('#settings-dialog').isVisible()).toBe(false);
        expect(await utils.getStoredSettings(page)).toBeNull();
        await utils.openSettings(page, 'documents');
        expect(await utils.getSettingsNumber(page, 'settings-undo-size')).toBe('100');
    });

    test('the settings are stored in the browser and restored', async ({ page }) =>
    {
        await page.waitForSelector('#canvas', { timeout: 10000 });
        await utils.openSettings(page, 'documents');
        await utils.setSettingsSelect(page, 'settings-click-link', 'Ctrl+Click');
        await utils.setSettingsNumber(page, 'settings-undo-size', 250);
        await page.locator('#settings-auto-prompt').evaluate((el) => el.click());
        await utils.settingsPage(page, 'fonts');
        await page.locator('#settings-use-numbers-gaps').evaluate((el) => el.click());
        await utils.setSettingsNumber(page, 'settings-decimal_gap', 2);
        await utils.setSettingsNumber(page, 'settings-hexadecimal_gap', 5);
        await utils.settingsPage(page, 'computation');
        await utils.setSettingsNumber(page, 'settings-solve-delay', 3);
        await utils.setSettingsNumber(page, 'settings-service-timeout', 20);
        await utils.settingsPage(page, 'system');
        await utils.setSettingsSelect(page, 'settings-log-level', 'Debug');
        await utils.settingsClick(page, 'OK');

        //the delays are stored in milliseconds like the editor config
        const stored = await utils.getStoredSettings(page);
        expect(stored.click_link).toBe(1);
        expect(stored.undo_size).toBe(250);
        expect(stored.auto_prompt).toBe(false);
        expect(stored.use_numbers_gaps).toBe(false);
        expect(stored.decimal_gap).toBe(2);
        expect(stored.hexadecimal_gap).toBe(5);
        expect(stored.solve_delay).toBe(3000);
        expect(stored.service_timeout).toBe(20000);
        expect(stored.log_level).toBe(1);

        //the dialog shows the stored settings
        await utils.openSettings(page, 'documents');
        expect(await utils.getSettingsSelect(page, 'settings-click-link')).toBe('Ctrl+Click');
        expect(await utils.getSettingsNumber(page, 'settings-undo-size')).toBe('250');
        expect(await utils.isSettingsChecked(page, 'settings-auto-prompt')).toBe(false);
        await utils.settingsPage(page, 'fonts');
        expect(await utils.isSettingsChecked(page, 'settings-use-numbers-gaps')).toBe(false);
        expect(await utils.getSettingsNumber(page, 'settings-decimal_gap')).toBe('2');
        expect(await utils.getSettingsNumber(page, 'settings-hexadecimal_gap')).toBe('5');
        await utils.settingsClick(page, 'Cancel');

        //they survive the reload of the page
        await page.reload();
        await page.waitForTimeout(6000);
        await utils.openSettings(page, 'computation');
        expect(await utils.getSettingsNumber(page, 'settings-solve-delay')).toBe('3');
        expect(await utils.getSettingsNumber(page, 'settings-service-timeout')).toBe('20');
        await utils.settingsPage(page, 'system');
        expect(await utils.getSettingsSelect(page, 'settings-log-level')).toBe('Debug');
        await utils.settingsPage(page, 'documents');
        expect(await utils.getSettingsSelect(page, 'settings-click-link')).toBe('Ctrl+Click');
        expect(await utils.getSettingsNumber(page, 'settings-undo-size')).toBe('250');
    });

    test('an out of range value keeps the dialog open', async ({ page }) =>
    {
        await page.waitForSelector('#canvas', { timeout: 10000 });
        await utils.openSettings(page, 'documents');
        await utils.setSettingsNumber(page, 'settings-undo-size', 5);
        await utils.settingsClick(page, 'OK');
        await page.waitForTimeout(500);
        expect(await page.locator('#settings-dialog').isVisible()).toBe(true);
        expect(await page.locator('#settings-dialog .q-field--error [data-testid="settings-undo-size"]').count()).toBe(1);
        expect(await page.locator('#settings-dialog .q-field__messages').first().textContent()).toBe('The field must be inside 10 and 1000');
        expect(await utils.getStoredSettings(page)).toBeNull();

        //the upper bound is checked as well
        await utils.setSettingsNumber(page, 'settings-undo-size', 1001);
        await utils.settingsClick(page, 'OK');
        await page.waitForTimeout(500);
        expect(await page.locator('#settings-dialog').isVisible()).toBe(true);
        await utils.setSettingsNumber(page, 'settings-undo-size', 1000);
        await utils.settingsClick(page, 'OK');
        await page.waitForTimeout(500);
        expect(await page.locator('#settings-dialog').isVisible()).toBe(false);
        expect((await utils.getStoredSettings(page)).undo_size).toBe(1000);

        //the page with the invalid field of another page is shown
        await utils.openSettings(page, 'fonts');
        await utils.setSettingsNumber(page, 'settings-decimal_gap', 11);
        await utils.settingsPage(page, 'system');
        await utils.settingsClick(page, 'OK');
        await page.waitForTimeout(500);
        expect(await page.locator('#settings-dialog').isVisible()).toBe(true);
        expect(await page.locator('[data-settings-page="fonts"]').isVisible()).toBe(true);
        expect(await page.locator('[data-settings-page="system"]').isVisible()).toBe(false);
        await utils.settingsClick(page, 'Cancel');

        //the same for the tab of the result settings
        await utils.openSettings(page, 'result');
        await utils.settingsResultTab(page, 'real');
        await utils.setSettingsNumber(page, 'settings-real-precision', 0);
        await utils.settingsResultTab(page, 'integer');
        await utils.settingsClick(page, 'OK');
        await page.waitForTimeout(500);
        expect(await page.locator('#settings-dialog').isVisible()).toBe(true);
        expect(await page.locator('[data-result-tab="real"]').isVisible()).toBe(true);
        expect(await page.locator('#settings-dialog .q-field--error [data-testid="settings-real-precision"]').count()).toBe(1);
        //the result settings are stored only once they are changed
        expect((await utils.getStoredSettings(page)).real_result).toBeUndefined();

        await utils.setSettingsNumber(page, 'settings-real-precision', 5);
        await utils.settingsClick(page, 'OK');
        await page.waitForTimeout(500);
        expect(await page.locator('#settings-dialog').isVisible()).toBe(false);
        expect((await utils.getStoredSettings(page)).real_result.precision).toBe(5);
    });

    test('the toolbars are shown and hidden from the interface page', async ({ page }) =>
    {
        await page.waitForSelector('#canvas', { timeout: 10000 });
        expect(await page.locator('#greek-toolbar').isVisible()).toBe(true);
        expect(await page.locator('#graphs-toolbar').isVisible()).toBe(true);

        await utils.openSettings(page, 'interface');
        await page.locator('#settings-toolbar-greek').evaluate((el) => el.click());
        await page.locator('#settings-toolbar-graphs').evaluate((el) => el.click());
        await utils.settingsClick(page, 'OK');
        await page.waitForTimeout(500);
        expect(await page.locator('#greek-toolbar').isVisible()).toBe(false);
        expect(await page.locator('#graphs-toolbar').isVisible()).toBe(false);
        expect(await page.locator('#standard-toolbar').isVisible()).toBe(true);
        const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('yutovo-toolbar-visibility')));
        expect(stored.greek).toBe(false);
        expect(stored.graphs).toBe(false);
        expect(stored.standard).toBe(true);

        //the hidden toolbars stay hidden after the reload and the dialog shows them unchecked
        await page.reload();
        await page.waitForTimeout(6000);
        expect(await page.locator('#greek-toolbar').isVisible()).toBe(false);
        await utils.openSettings(page, 'interface');
        expect(await utils.isSettingsChecked(page, 'settings-toolbar-greek')).toBe(false);
        expect(await utils.isSettingsChecked(page, 'settings-toolbar-graphs')).toBe(false);
        expect(await utils.isSettingsChecked(page, 'settings-toolbar-standard')).toBe(true);
        await utils.settingsClick(page, 'Cancel');

        //a toolbar shown back by the context menu of the toolbars is checked in the dialog
        await page.locator('#toolbars').click({ button: 'right' });
        await page.waitForTimeout(800);
        await page.locator('#greek-toolbar-item').evaluate((el) => el.click());
        await page.waitForTimeout(800);
        expect(await page.locator('#greek-toolbar').isVisible()).toBe(true);
        await utils.openSettings(page, 'interface');
        expect(await utils.isSettingsChecked(page, 'settings-toolbar-greek')).toBe(true);

        //the toolbars are shown back from the dialog
        await page.locator('#settings-toolbar-graphs').evaluate((el) => el.click());
        await utils.settingsClick(page, 'OK');
        await page.waitForTimeout(500);
        expect(await page.locator('#graphs-toolbar').isVisible()).toBe(true);
    });

    test('the result settings apply to the open document', async ({ page }) =>
    {
        await page.waitForSelector('#canvas', { timeout: 10000 });
        expect(await page.locator('#undo-button').isDisabled()).toBe(true);
        expect(await solveFraction(page, '1', '3')).toBe('(1)/(3)=0.333');

        await utils.openSettings(page, 'result');
        await utils.setSettingsNumber(page, 'settings-real-precision', 7);
        await utils.settingsClick(page, 'OK');
        await page.waitForTimeout(500);
        expect((await utils.getStoredSettings(page)).real_result.precision).toBe(7);

        //Enter starts a new code row after the result, its precision follows the new setting
        await page.keyboard.press('Enter');
        await page.waitForTimeout(300);
        expect(await solveFraction(page, '2', '3')).toBe('(1)/(3)=0.333\n(2)/(3)=0.6666667');
    });

    test('the result settings are applied without an undo entry', async ({ page }) =>
    {
        await page.waitForSelector('#canvas', { timeout: 10000 });
        await utils.openSettings(page, 'result');
        await utils.setSettingsNumber(page, 'settings-real-precision', 7);
        await utils.settingsClick(page, 'OK');
        await page.waitForTimeout(500);
        expect(await page.locator('#undo-button').isDisabled()).toBe(true);

        //the other settings do not add undo entries either
        await utils.openSettings(page, 'fonts');
        await utils.setSettingsNumber(page, 'settings-decimal_gap', 2);
        await utils.settingsClick(page, 'OK');
        await page.waitForTimeout(500);
        expect(await page.locator('#undo-button').isDisabled()).toBe(true);
    });

    test('the result advance order', async ({ page }) =>
    {
        await page.waitForSelector('#canvas', { timeout: 10000 });
        await utils.openSettings(page, 'result');

        //at least one result type stays enabled
        for (let i = 0; i < result_types.length; i++)
            await page.locator('#settings-result-enabled-' + i).evaluate((el) => el.click());
        for (let i = 0; i < result_types.length; i++)
            expect(await utils.isSettingsChecked(page, 'settings-result-enabled-' + i), 'result type ' + i).toBe(i === result_types.length - 1);
        await utils.settingsClick(page, 'Cancel');

        //the real type is disabled and the rational one goes before the integer one
        await utils.openSettings(page, 'result');
        await page.locator('#settings-result-enabled-0').evaluate((el) => el.click());
        expect(await utils.isSettingsChecked(page, 'settings-result-enabled-0')).toBe(false);
        await page.locator('#settings-result-order .q-item').nth(1).evaluate((el) => el.click());
        await page.locator('#settings-result-order-down').evaluate((el) => el.click());
        expect(await page.locator('#settings-result-order .q-item__section--main').allTextContents()).toEqual(
            ['Real', 'Rational', 'Integer'].concat(result_types.slice(3)));

        //Up moves the type back
        await page.locator('#settings-result-order .q-item').nth(2).evaluate((el) => el.click());
        await page.locator('#settings-result-order-up').evaluate((el) => el.click());
        expect(await page.locator('#settings-result-order .q-item__section--main').allTextContents()).toEqual(result_types);
        await page.locator('#settings-result-order .q-item').nth(1).evaluate((el) => el.click());
        await page.locator('#settings-result-order-down').evaluate((el) => el.click());
        await utils.settingsClick(page, 'OK');

        const auto_result = (await utils.getStoredSettings(page)).auto_result;
        expect(auto_result.results_order.slice(0, 3)).toEqual([1, 3, 2]);
        expect(auto_result.results_enabled.slice(0, 3)).toEqual([false, true, true]);

        //the rational result is taken, the real one is disabled
        expect(await solveFraction(page, '1', '3')).toBe('(1)/(3)=(1)/(3)');
    });

    test('the prompt window setting', async ({ page }) =>
    {
        await page.waitForSelector('#canvas', { timeout: 10000 });

        //the prompt is shown by default
        await utils.writeText(page, 's');
        await page.waitForTimeout(1500);
        expect(await page.locator('.prompt-container').isVisible()).toBe(true);
        await page.keyboard.press('Escape');
        await page.keyboard.press('Backspace');
        await page.waitForTimeout(300);

        await utils.openSettings(page, 'documents');
        await page.locator('#settings-auto-prompt').evaluate((el) => el.click());
        await utils.settingsClick(page, 'OK');
        expect((await utils.getStoredSettings(page)).auto_prompt).toBe(false);

        await utils.writeText(page, 's');
        await page.waitForTimeout(1500);
        expect(await page.locator('.prompt-container').count()).toBe(0);
        await page.keyboard.press('Backspace');
        await page.waitForTimeout(300);

        //the prompt is shown again
        await utils.openSettings(page, 'documents');
        await page.locator('#settings-auto-prompt').evaluate((el) => el.click());
        await utils.settingsClick(page, 'OK');
        expect((await utils.getStoredSettings(page)).auto_prompt).toBe(true);
        await utils.writeText(page, 's');
        await page.waitForTimeout(1500);
        expect(await page.locator('.prompt-container').isVisible()).toBe(true);
    });

    test('the link click setting', async ({ page }) =>
    {
        await page.waitForSelector('#canvas', { timeout: 10000 });
        const box = await insertLink(page);
        expect(await utils.documentContains(page, 'linklinklink')).toBe(true);

        //by default a click follows the link, Ctrl+click does not
        expect(await clickLink(page, box, false)).toEqual(['https://example.com/']);
        expect(await clickLink(page, box, true)).toEqual([]);

        await utils.openSettings(page, 'documents');
        await utils.setSettingsSelect(page, 'settings-click-link', 'Ctrl+Click');
        await utils.settingsClick(page, 'OK');
        expect((await utils.getStoredSettings(page)).click_link).toBe(1);

        //now only Ctrl+click follows the link
        expect(await clickLink(page, box, false)).toEqual([]);
        expect(await clickLink(page, box, true)).toEqual(['https://example.com/']);
    });

    test('the interface language setting', async ({ page, context }) =>
    {
        await page.waitForSelector('#canvas', { timeout: 10000 });
        await utils.openSettings(page, 'system');
        await utils.setSettingsSelect(page, 'settings-language', 'Русский');
        await utils.setSettingsSelect(page, 'settings-log-level', 'Debug');
        await utils.settingsClick(page, 'OK');
        await page.waitForTimeout(1000);

        expect(await utils.getLanguage(page)).toBe('Русский');
        expect((await utils.getCookie(context, 'language')).value).toBe('ru_RU');
        expect((await utils.getStoredSettings(page)).log_level).toBe(1);

        //the dialog follows the interface language and shows the stored settings
        await utils.openSettings(page, 'system');
        expect(await utils.getSettingsSelect(page, 'settings-language')).toBe('Русский');
        expect(await utils.getSettingsSelect(page, 'settings-log-level')).toBe('Отладка');

        //the seconds suffix of the delay fields is translated too
        expect(await utils.getSettingsSuffix(page, 'settings-solve-delay')).toBe('с');
        expect(await utils.getSettingsSuffix(page, 'settings-service-timeout')).toBe('с');

        //the language survives the reload
        await utils.settingsClick(page, 'Cancel');
        await page.reload();
        await page.waitForTimeout(6000);
        expect(await utils.getLanguage(page)).toBe('Русский');

        await utils.openSettings(page, 'system');
        await utils.setSettingsSelect(page, 'settings-language', 'English');
        await utils.settingsClick(page, 'OK');
        await page.waitForTimeout(1000);
        expect(await utils.getLanguage(page)).toBe('English');
        expect((await utils.getCookie(context, 'language')).value).toBe('en_EN');

        await utils.openSettings(page, 'system');
        expect(await utils.getSettingsSuffix(page, 'settings-solve-delay')).toBe('s');
    });

    test('a color setting', async ({ page }) =>
    {
        await page.waitForSelector('#canvas', { timeout: 10000 });
        await utils.openSettings(page, 'colors');
        const swatch = page.locator('#settings-color-numbers_color');
        expect(await swatch.getAttribute('style')).toContain('rgb(0, 0, 255)');

        //the color is chosen in the color picker dialog
        await swatch.evaluate((el) => el.click());
        const picker = page.locator('.q-dialog', { has: page.locator('input.fit') });
        await picker.waitFor({ state: 'visible', timeout: 5000 });
        await picker.locator('input.fit').fill('#00ff00');
        await page.waitForTimeout(300);
        await picker.locator('button', { hasText: 'OK' }).evaluate((el) => el.click());
        await page.waitForTimeout(800);
        expect(await swatch.getAttribute('style')).toContain('rgb(0, 255, 0)');

        //the color is stored as the 0xAARRGGBB value of the editor config, the other colors stay
        await utils.settingsClick(page, 'OK');
        const stored = await utils.getStoredSettings(page);
        expect(stored.numbers_color).toBe(0xff00ff00);
        expect(stored.variables_color).toBe(0xff00193e);
        await utils.openSettings(page, 'colors');
        expect(await swatch.getAttribute('style')).toContain('rgb(0, 255, 0)');
    });

    test('the settings of a logged in user are stored on the server', async ({ page, context }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        await utils.setLanguage(page, 'English');

        await utils.openSettings(page, 'documents');
        await utils.setSettingsNumber(page, 'settings-undo-size', 333);
        await utils.settingsPage(page, 'result');
        await utils.setSettingsNumber(page, 'settings-real-precision', 7);
        await utils.settingsClick(page, 'OK');
        await page.waitForTimeout(1500);

        const res = await conn.query("select settings->'undo_size' as undo_size, settings->'real_result'->'precision' as precision from users where login='test1'");
        expect(Number(res.rows[0].undo_size)).toBe(333);
        expect(Number(res.rows[0].precision)).toBe(7);

        //the settings are read from the server after the reload of the page
        await page.reload();
        await page.waitForTimeout(7000);
        await utils.openSettings(page, 'documents');
        expect(await utils.getSettingsNumber(page, 'settings-undo-size')).toBe('333');
        await utils.settingsPage(page, 'result');
        expect(await utils.getSettingsNumber(page, 'settings-real-precision')).toBe('7');
        await utils.settingsClick(page, 'Cancel');

        //a new document takes the result settings of the user
        await utils.newDoc(page);
        await page.waitForTimeout(2000);
        expect(await solveFraction(page, '1', '3')).toBe('(1)/(3)=0.3333333');
        await utils.save(page);
        await page.waitForTimeout(2000);

        //the result settings are the defaults of new documents, a saved document keeps its own ones
        await utils.openSettings(page, 'result');
        await utils.setSettingsNumber(page, 'settings-real-precision', 2);
        await utils.settingsClick(page, 'OK');
        await page.waitForTimeout(1000);
        await utils.newDoc(page);
        await page.waitForTimeout(2000);
        expect(await solveFraction(page, '1', '3')).toBe('(1)/(3)=0.33');
        await utils.save(page);
        await page.waitForTimeout(2000);

        await utils.clickDocument(page, 'document_2');
        await page.waitForTimeout(3000);
        expect(await utils.documentContains(page, '0.3333333')).toBe(true);

        //a new result of the reopened document follows the precision the document was saved with
        await page.keyboard.press('Enter');
        await page.waitForTimeout(300);
        expect(await solveFraction(page, '2', '3')).toBe('(1)/(3)=0.3333333\n(2)/(3)=0.6666667');
    });
});
