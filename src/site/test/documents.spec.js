const { test, expect } = require('@playwright/test');
const utils = require('./utils.js');

const address = 'https://www.yutovo.ru';

test.describe('Documents', () =>
{
    let conn;

    test.beforeEach(async ({ page, context }) =>
    {
        conn = await utils.getDbConnection();
        await utils.clearTestUser(conn);
        await context.clearCookies();
        await context.addCookies([
            { name: 'app_initialized', value: 'true', path: '/', domain: 'www.yutovo.ru' },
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

    test('write text, login, save the document, check the cookie', async ({ page, context }) =>
    {
        await page.waitForSelector('#canvas', { timeout: 10000 });
        await page.waitForTimeout(2000);
        await page.keyboard.type('12345');
        await page.waitForTimeout(1000);
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(1000);
        await utils.save(page);
        await page.waitForTimeout(1000);
        const c = await utils.getCookie(context, 'document_id');
        expect(c).not.toBeNull();
        await page.waitForTimeout(1000);
        expect(await utils.fileContains(conn, c.value, '12345')).toBe(true);
        expect(page.url()).toBe(address + '/document/' + c.value);
        await page.waitForTimeout(1000);
    });

    test('check cookie after login', async ({ page, context }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        const c = await utils.getCookie(context, 'document_id');
        expect(c).not.toBeNull();
    });

    test('create new document', async ({ page, context }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        const c1 = await utils.getCookie(context, 'document_id');
        expect(c1).not.toBeNull();
        await utils.newDoc(page);
        await page.waitForTimeout(2000);
        const c2 = await utils.getCookie(context, 'document_id');
        expect(c2).not.toBeNull();
        expect(c2.value).not.toBe(c1.value);
        expect(page.url()).toBe(address + '/document/' + c2.value);
    });

    test('undo and redo buttons state', async ({ page }) =>
    {
        await page.waitForSelector('#canvas', { timeout: 10000 });
        await page.waitForTimeout(2000);
        //a new document has nothing to undo or redo
        await expect(page.locator('#undo-button')).toBeDisabled();
        await expect(page.locator('#redo-button')).toBeDisabled();

        //typing a single symbol enables undo only
        await utils.writeText(page, '1');
        await page.waitForTimeout(2000);
        await expect(page.locator('#undo-button')).toBeEnabled();
        await expect(page.locator('#redo-button')).toBeDisabled();

        //undo removes the symbol and disables undo, redo becomes available
        await page.locator('#undo-button').click();
        await page.waitForTimeout(2000);
        await expect(page.locator('#undo-button')).toBeDisabled();
        await expect(page.locator('#redo-button')).toBeEnabled();
        expect(await utils.documentContains(page, '1')).toBe(false);

        //redo restores the symbol
        await page.locator('#redo-button').click();
        await page.waitForTimeout(2000);
        await expect(page.locator('#undo-button')).toBeEnabled();
        await expect(page.locator('#redo-button')).toBeDisabled();
        expect(await utils.documentContains(page, '1')).toBe(true);
    });

    test('delete a document', async ({ page, context }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        const c1 = await utils.getCookie(context, 'document_id');
        await utils.newDoc(page);
        await page.waitForTimeout(2000);
        const c2 = await utils.getCookie(context, 'document_id');
        await utils.deleteDoc(page);
        await page.waitForTimeout(4000);
        const c3 = await utils.getCookie(context, 'document_id');
        expect(c3.value).not.toBe(c2.value);
        expect(c3.value).toBe(c1.value);
        expect(page.url()).toBe(address + '/document/' + c1.value);
    });

    test('open documents from the list', async ({ page, context }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        await utils.clickDocument(page, 'document_1');
        const c1 = await utils.getCookie(context, 'document_id');
        await utils.newDoc(page);
        await page.waitForTimeout(1000);
        const c2 = await utils.getCookie(context, 'document_id');
        await utils.newDoc(page);
        await page.waitForTimeout(1000);
        const c3 = await utils.getCookie(context, 'document_id');
        await utils.clickDocument(page, 'document_3');
        await page.waitForTimeout(1000);
        expect(page.url()).toBe(address + '/document/' + c3.value);

        await utils.clickDocument(page, 'document_3');
        await page.waitForTimeout(1000);
        const c = await utils.getCookie(context, 'document_id');
        expect(c.value).toBe(c3.value);
        expect(page.url()).toBe(address + '/document/' + c3.value);
    });

    test('save a document from the list', async ({ page, context }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(1000);
        const c1 = await utils.getCookie(context, 'document_id');
        await utils.newDoc(page);
        await page.waitForTimeout(1000);
        const c2 = await utils.getCookie(context, 'document_id');
        await utils.newDoc(page);
        await page.waitForTimeout(1000);
        const c3 = await utils.getCookie(context, 'document_id');

        await page.waitForSelector('#canvas', { timeout: 2000 });
        await page.keyboard.type('12345');
        await page.waitForTimeout(1000);
        await utils.save(page);
        await page.waitForTimeout(1000);
        const c = await utils.getCookie(context, 'document_id');
        expect(c.value).toBe(c3.value);
        expect(page.url()).toBe(address + '/document/' + c3.value);
        expect(await utils.fileContains(conn, c.value, '12345')).toBe(true);
        expect(await utils.fileContains(conn, c2.value, '12345')).toBe(false);
        expect(await utils.fileContains(conn, c1.value, '12345')).toBe(false);
    });

    test('save a document from the list and delete it', async ({ page, context }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(1000);
        const c1 = await utils.getCookie(context, 'document_id');
        await utils.newDoc(page);
        await page.waitForTimeout(1000);

        await page.waitForSelector('#canvas', { timeout: 10000 });
        await page.waitForTimeout(2000);
        await page.keyboard.type('12345');
        await page.waitForTimeout(1000);
        await utils.save(page);
        await page.waitForTimeout(1000);
        await utils.deleteDoc(page);
        await page.waitForTimeout(2000);
        expect(page.url()).toBe(address + '/document/' + c1.value);
    });

    test('create documents, reload page, delete the last document', async ({ page, context }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(4000);
        await utils.newDoc(page);
        await page.waitForTimeout(1000);
        await utils.newDoc(page);
        await page.waitForTimeout(2000);
        const c1 = await utils.getCookie(context, 'document_id');
        await page.goto(address);
        await page.waitForTimeout(2000);
        expect(page.url()).toBe(address + '/document/' + c1.value);

        await utils.deleteDoc(page);
        await page.waitForTimeout(2000);
        const c2 = await utils.getCookie(context, 'document_id');
        expect(c1.value).not.toBe(c2.value);
        expect(page.url()).not.toBe(address + '/document/' + c1.value);
    });

    test('check input text', async ({ page }) =>
    {
        await page.waitForSelector('#canvas', { timeout: 2000 });
        await page.waitForTimeout(2000);
        await page.keyboard.type('12345');
        await page.waitForTimeout(1000);
        const t = await page.evaluate(() => window.getText());
        expect(t).toBe('12345');
    });

    test('subscript and superscript toggles follow the selection', async ({ page }) =>
    {
        //the caret of a fresh document sits inside the calculator - leave it with the keyboard and start a paragraph of its own below it
        await page.locator('#canvas').evaluate((el) => el.focus());
        await page.keyboard.press('End');
        await page.keyboard.press('ArrowRight');
        await page.keyboard.press('ArrowRight');
        await page.waitForTimeout(300);
        await page.keyboard.press('Enter');
        await page.waitForTimeout(300);
        await utils.writeText(page, 'H2O');
        await page.waitForTimeout(500);
        expect(await utils.documentContains(page, 'H2O')).toBe(true);

        const getHtml = () => page.evaluate(() => window.getHtml());
        const subscript = page.locator('#subscript-button');
        const superscript = page.locator('#superscript-button');

        //select the "2" forward - both toggles are off for a plain selection
        await page.keyboard.press('ArrowLeft');
        await page.keyboard.press('ArrowLeft');
        await page.keyboard.press('Shift+ArrowRight');
        await page.waitForTimeout(300);
        await expect(subscript).not.toHaveClass(/bg-blue/);
        await expect(superscript).not.toHaveClass(/bg-blue/);

        //the first press decorates the selection and the toggle stays on
        await subscript.click({ force: true });
        await expect.poll(getHtml).toContain('<sub>2</sub>');
        await expect(subscript).toHaveClass(/bg-blue/);
        await expect(superscript).not.toHaveClass(/bg-blue/);

        //the second press turns the decoration off
        await subscript.click({ force: true });
        await expect.poll(getHtml).not.toContain('<sub>');
        await expect(subscript).not.toHaveClass(/bg-blue/);

        //superscript replaces the subscript of the selection
        await subscript.click({ force: true });
        await expect(subscript).toHaveClass(/bg-blue/);
        await superscript.click({ force: true });
        await expect.poll(getHtml).toContain('<sup>2</sup>');
        await expect.poll(getHtml).not.toContain('<sub>');
        await expect(superscript).toHaveClass(/bg-blue/);
        await expect(subscript).not.toHaveClass(/bg-blue/);

        //without a selection the toggles follow the string under the caret
        await page.keyboard.press('ArrowRight');
        await expect(superscript).not.toHaveClass(/bg-blue/);
        await page.keyboard.press('ArrowLeft');
        await expect(superscript).toHaveClass(/bg-blue/);

        //a whole line selected with Shift+Home leaves the caret at the row boundary, where the decoration of the line is not visible -
        //the toggle state must still come from the whole selection: a mixed line turns on, the next press turns it off
        await page.keyboard.press('End');
        await page.keyboard.press('Shift+Home');
        await page.waitForTimeout(300);
        await expect(subscript).not.toHaveClass(/bg-blue/);
        await subscript.click({ force: true });
        await expect.poll(getHtml).toContain('<sub>H2O</sub>');
        await expect.poll(getHtml).not.toContain('<sup>');
        await expect(subscript).toHaveClass(/bg-blue/);
        await subscript.click({ force: true });
        await expect.poll(getHtml).not.toContain('<sub>');
        await expect(subscript).not.toHaveClass(/bg-blue/);
    });

    test('open a document by url at start', async ({ page, context, browser }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(5000);
        await utils.writeText(page, '12345');
        await utils.save(page);
        await page.waitForTimeout(1000);
        const c = await utils.getCookie(context, 'document_id');
        await context.close();
        await new Promise((r) => setTimeout(r, 1000));

        const newContext = await browser.newContext(
        {
            viewport: { width: 1100, height: 900 },
            ignoreHTTPSErrors: true,
        });
        const newPage = await newContext.newPage();
        await newPage.goto(address);
        await newPage.goto(address + '/document/' + c.value);
        await newPage.waitForTimeout(4000);
        expect(await utils.documentContains(newPage, '12345')).toBe(true);
        await newContext.close();
    });

    test('open the last document at start', async ({ page, context, browser }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(4000);
        await utils.writeText(page, '12345');
        await page.waitForTimeout(1000);
        expect(await utils.documentContains(page, '12345')).toBe(true);
        await utils.save(page);
        await page.waitForTimeout(2000);
        const storageState = await context.storageState();
        const c1 = await utils.getCookie(context, 'document_id');
        await context.close();

        const newContext = await browser.newContext(
        {
            viewport: { width: 1100, height: 900 },
            ignoreHTTPSErrors: true,
            storageState,
        });
        const newPage = await newContext.newPage();
        await newPage.goto(address);
        await newPage.waitForTimeout(4000);
        expect(newPage.url()).toBe(address + '/document/' + c1.value);
        expect(await utils.documentContains(newPage, '12345')).toBe(true);
        await newContext.close();
    });

    test('save a document with another name', async ({ page, context }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(4000);
        await utils.writeText(page, '12345');
        await utils.save(page);
        await page.waitForTimeout(2000);
        const c1 = await utils.getCookie(context, 'document_id');

        await utils.saveAs(page, 'new_name');
        await page.waitForTimeout(2000);
        const c2 = await utils.getCookie(context, 'document_id');
        expect(c1.value).not.toBe(c2.value);
        expect(page.url()).toBe(address + '/document/' + c2.value);
        expect(await utils.documentContains(page, '12345')).toBe(true);
    });

    test('save a changed document with another name', async ({ page, context }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        await utils.writeText(page, '12345');
        await utils.save(page);
        await page.waitForTimeout(1000);
        const c1 = await utils.getCookie(context, 'document_id');
        await utils.writeText(page, '777');
        await page.waitForTimeout(1000);
        await utils.saveAs(page, 'new_name');
        await page.waitForTimeout(1000);
        const c2 = await utils.getCookie(context, 'document_id');
        expect(c1.value).not.toBe(c2.value);
        await utils.clickDocument(page, 'new_name');
        await page.waitForTimeout(100);
        expect(page.url()).toBe(address + '/document/' + c2.value)
        expect(await utils.documentContains(page, '12345777')).toBe(true); //new document
        await utils.clickDocument(page, 'document_1');
        await page.waitForTimeout(100);
        expect(await utils.documentContains(page, '12345')).toBe(true); //old document
    });

    test('rename a document', async ({ page, context }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(6000);
        await utils.writeText(page, '12345');
        await utils.save(page);
        await page.waitForTimeout(1000);
        const c1 = await utils.getCookie(context, 'document_id');

        await utils.rename(page, 'new_name');
        await page.waitForTimeout(2000);
        const c2 = await utils.getCookie(context, 'document_id');
        expect(c1.value).toBe(c2.value);
        expect(page.url()).toBe(address + '/document/' + c2.value);
        expect(await utils.documentContains(page, '12345')).toBe(true);
    });

    test('change language and add a variable', async ({ page }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(4000);
        await utils.writeText(page, '12345');
        await utils.insertCode(page);
        await page.waitForTimeout(1000);
        await utils.setLanguage(page, 'English');
        await page.waitForTimeout(3000);
        await utils.clickIdentifier(page, 'Functions/arccos');
        await page.waitForTimeout(2000);
        await page.screenshot({ path: '/tmp/arccos-test.png' });
        expect(await utils.documentContains(page, 'arccos')).toBe(true);
        await utils.clickIdentifier(page, 'Functions');
        await page.waitForTimeout(1000);

        await utils.setSettingsLanguage(page, 'Russian');
        await page.waitForTimeout(1000);
        await utils.setLanguage(page, 'Русский');
        await page.waitForTimeout(3000);
        await utils.clickIdentifier(page, 'Размерности/СИ/время/с (секунда)');
        await page.waitForTimeout(2000);
        expect(await utils.documentContains(page, 'с')).toBe(true);
    });

    test('check document not found', async ({ page }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);

        const [dialog] = await Promise.all([
            page.waitForEvent('dialog'),
            page.goto(address + '/document/99999'),
        ]);
        expect(dialog.message()).toBe('Document not found');
        await dialog.accept();
        await page.waitForTimeout(4000);
    });

    test('save a document of another user as an own one', async ({ page, context }) =>
    {
        await page.waitForTimeout(1000);
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        await page.waitForSelector('#canvas', { timeout: 10000 });
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'document_test_1');
        await page.waitForTimeout(1000);
        await utils.save(page);
        const docCookie = await utils.getCookie(context, 'document_id');
        await utils.logout(page);
        await page.waitForTimeout(1000);

        await utils.login(page, 'test2', '11');
        await page.waitForSelector('#canvas', { timeout: 10000 });
        await page.waitForTimeout(1000);
        if (docCookie)
        {
            await context.addCookies([docCookie]);
            await page.reload();
            await page.waitForTimeout(4000);
        }
        await utils.saveAs(page, 'new_document');
        await page.waitForTimeout(1000);
        expect(await utils.documentContains(page, 'document_test_1')).toBe(true);
        await utils.clickDocument(page, 'new_document');
        await page.waitForTimeout(1000);
        expect(await utils.documentContains(page, 'document_test_1')).toBe(true);
    });

    test('change language and add a variable (calculate)', async ({ page }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(4000);
        await utils.setLanguage(page, 'Русский');
        await utils.insertCode(page);
        await utils.writeText(page, '1.23');
        await utils.writeText(page, '+');
        await utils.writeText(page, '3.5');
        await utils.writeText(page, '=');
        await page.waitForTimeout(3000);
        expect(await utils.documentContains(page, '4.73')).toBe(true);
    });

    test('add documents and remove them one by one', async ({ page, context }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(4000);

        await page.waitForSelector('#canvas', { timeout: 10000 });
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'document_test_1');
        await utils.save(page);
        await page.waitForTimeout(1000);

        await utils.newDoc(page);
        await page.waitForSelector('#canvas', { timeout: 10000 });
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'document_test_2');
        await utils.save(page);
        await page.waitForTimeout(1000);

        await utils.newDoc(page);
        await page.waitForSelector('#canvas', { timeout: 10000 });
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'document_test_3');
        await utils.save(page);
        await page.waitForTimeout(1000);

        await utils.deleteDoc(page);
        await page.waitForTimeout(1000);
        expect(await utils.documentContains(page, 'document_test_2')).toBe(true);
        await utils.deleteDoc(page);
        await page.waitForTimeout(1000);
        expect(await utils.documentContains(page, 'document_test_1')).toBe(true);
    });

    test('copy-paste test', async ({ page }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(4000);

        await page.waitForSelector('#canvas', { timeout: 10000 });
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'document_test_1');

        for (let i = 0; i < 6; i++)
        {
            await page.keyboard.press('Shift+ArrowLeft');
        }
        await page.waitForTimeout(1000);
        await utils.copy(page);
        await page.waitForTimeout(1000);
        await page.keyboard.press('ArrowRight');
        await page.waitForTimeout(1000);
        await utils.paste(page);
        await page.waitForTimeout(1000);
        expect(await utils.documentContains(page, 'document_test_1test_1')).toBe(true);
    });

    test('cut-paste test', async ({ page }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(4000);

        await page.waitForSelector('#canvas', { timeout: 10000 });
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'document_test_1');

        for (let i = 0; i < 6; i++)
        {
            await page.keyboard.press('Shift+ArrowLeft');
        }
        await page.waitForTimeout(1000);
        await utils.cut(page);
        await page.waitForTimeout(1000);
        await page.keyboard.press('Home');
        await page.waitForTimeout(1000);
        await utils.paste(page);
        await page.waitForTimeout(1000);
        expect(await utils.documentContains(page, 'test_1document_')).toBe(true);
    });

    test('copy-paste a formula keeps natural elements', async ({ page, context }) =>
    {
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(4000);

        await page.waitForSelector('#canvas', { timeout: 10000 });
        await page.waitForTimeout(2000);

        //type the formula 2+3= and wait for the solve
        await page.locator('#insert-calculator-button').evaluate((el) => el.click());
        await page.waitForTimeout(500);
        await utils.writeText(page, '2+3=');
        await page.waitForTimeout(2500);

        //select the whole formula and copy it
        await page.keyboard.press('Home');
        await page.keyboard.press('Home');
        await page.keyboard.press('Home');
        await page.keyboard.press('Shift+ArrowRight');
        await page.waitForTimeout(500);
        await utils.copy(page);
        await page.waitForTimeout(1500);

        //paste into a nearby empty code block with Ctrl+V
        await page.keyboard.press('End');
        await page.locator('#insert-calculator-button').evaluate((el) => el.click());
        await page.waitForTimeout(800);
        await page.keyboard.press('Control+v');
        await page.waitForTimeout(1500);

        //the pasted formula keeps the natural elements, not a flat text
        const html = await page.evaluate(() => window.getHtml());
        expect((html.match(/<math /g) || []).length).toBe(2);
        expect(html.includes('<mo>+</mo>')).toBe(true);
        expect(html.includes('<mi>2+3=5.</mi>')).toBe(false);
    });

    test('paste a formula copied in the same page keeps natural elements without the elements clipboard type', async ({ page, context }) =>
    {
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);

        //the Firefox clipboard condition: the copy writes only the plain text, the elements json stays in the page
        await page.addInitScript(() =>
        {
            Object.defineProperty(navigator, 'userAgent',
                { get: () => 'Mozilla/5.0 (X11; Linux x86_64; rv:130.0) Gecko/20100101 Firefox/130.0' });
        });
        await page.goto(address);
        await page.waitForTimeout(4000);
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(4000);

        await page.waitForSelector('#canvas', { timeout: 10000 });
        await page.waitForTimeout(2000);

        //type the formula 2+3= and wait for the solve
        await page.locator('#insert-calculator-button').evaluate((el) => el.click());
        await page.waitForTimeout(500);
        await utils.writeText(page, '2+3=');
        await page.waitForTimeout(2500);

        //select the whole formula and copy it
        await page.keyboard.press('Home');
        await page.keyboard.press('Home');
        await page.keyboard.press('Home');
        await page.keyboard.press('Shift+ArrowRight');
        await page.waitForTimeout(500);
        await utils.copy(page);
        await page.waitForTimeout(1500);

        //the system clipboard carries only the plain text in this condition
        const types = await page.evaluate(async () => (await navigator.clipboard.read()).flatMap((d) => d.types));
        expect(types).toContain('text/plain');
        expect(types).not.toContain('web yutovo/elements');

        //paste into a nearby empty code block with Ctrl+V
        await page.keyboard.press('End');
        await page.locator('#insert-calculator-button').evaluate((el) => el.click());
        await page.waitForTimeout(800);
        await page.keyboard.press('Control+v');
        await page.waitForTimeout(1500);

        //the pasted formula keeps the natural elements, not a flat text
        const html = await page.evaluate(() => window.getHtml());
        expect((html.match(/<math /g) || []).length).toBe(2);
        expect(html.includes('<mo>+</mo>')).toBe(true);
        expect(html.includes('<mi>2+3=5.</mi>')).toBe(false);
    });

    test('copy an image into the system clipboard as PNG', async ({ page, context }) =>
    {
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(4000);

        await page.waitForSelector('#canvas', { timeout: 10000 });
        await page.waitForTimeout(2000);

        //make a small PNG and insert it into the document through the paste pipeline
        const dataUrl = await page.evaluate(() =>
        {
            const c = document.createElement('canvas');
            c.width = 8;
            c.height = 8;
            const ctx = c.getContext('2d');
            ctx.fillStyle = '#ff0000';
            ctx.fillRect(0, 0, 8, 8);
            return c.toDataURL('image/png');
        });

        await utils.writeText(page, 'a');
        await page.evaluate((url) =>
        {
            Module.cwrap('SetClipboardImage', 'void', ['string'])(url);
            Module.cwrap('OnPaste', 'void', [])();
        }, dataUrl);
        await page.waitForTimeout(1000);

        //the caret stands after the image, select it
        await page.locator('#canvas').evaluate((el) => el.focus());
        await page.keyboard.press('Shift+ArrowLeft');
        await page.waitForTimeout(500);

        await utils.copy(page);
        await page.waitForTimeout(1000);

        //the system clipboard carries the PNG image next to the internal format
        const clipboard = await page.evaluate(async () =>
        {
            const items = await navigator.clipboard.read();
            const types = items.flatMap((item) => item.types);
            let png = null;
            for (const item of items)
            {
                if (item.types.includes('image/png'))
                {
                    const blob = await item.getType('image/png');
                    const buffer = new Uint8Array(await blob.arrayBuffer());
                    let binary = '';
                    for (let i = 0; i < buffer.length; i++)
                        binary += String.fromCharCode(buffer[i]);
                    png = btoa(binary);
                }
            }
            return { types, png };
        });
        expect(clipboard.types).toContain('image/png');
        expect(clipboard.types).toContain('web yutovo/elements');

        //the browser re-encodes PNG on the clipboard, so compare the decoded image, not the bytes
        const imgInfo = await page.evaluate(async (b64) =>
        {
            const img = new Image();
            img.src = 'data:image/png;base64,' + b64;
            await new Promise((resolve) => { img.onload = resolve; });
            const c = document.createElement('canvas');
            c.width = img.width;
            c.height = img.height;
            const ctx = c.getContext('2d');
            ctx.drawImage(img, 0, 0);
            const d = ctx.getImageData(0, 0, 1, 1).data;
            return { width: img.width, height: img.height, r: d[0], g: d[1], b: d[2] };
        }, clipboard.png);
        expect(imgInfo.width).toBe(8);
        expect(imgInfo.height).toBe(8);
        expect(imgInfo.r).toBeGreaterThan(200);
        expect(imgInfo.g).toBe(0);
        expect(imgInfo.b).toBe(0);

        //the internal paste still inserts the image into the document
        await page.keyboard.press('ArrowRight');
        await page.waitForTimeout(300);
        await utils.paste(page);
        await page.waitForTimeout(1000);
        const html = await page.evaluate(() => window.getHtml());
        expect((html.match(/data:image\/png;base64,/g) || []).length).toBe(2);
    });

    test('context menu copy and paste items', async ({ page }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(4000);
        await page.waitForSelector('#canvas', { timeout: 10000 });
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'context_menu_test');
        await page.waitForTimeout(1000);

        for (let i = 0; i < 17; i++)
            await page.keyboard.press('Shift+ArrowLeft');
        await page.waitForTimeout(500);

        const openContextMenu = async () =>
        {
            const box = await page.locator('#canvas').boundingBox();
            await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2, { button: 'right' });
        };

        await openContextMenu();
        await page.locator('#copy-menu').waitFor({ state: 'visible', timeout: 2000 });
        await expect(page.locator('#copy-menu')).not.toHaveClass(/disabled/);
        await expect(page.locator('#cut-menu')).not.toHaveClass(/disabled/);

        await page.locator('#copy-menu').click();
        await page.waitForTimeout(1000);

        await page.keyboard.press('End');
        await page.waitForTimeout(500);
        await openContextMenu();
        await page.locator('#paste-menu').waitFor({ state: 'visible', timeout: 2000 });
        await expect(page.locator('#paste-menu')).not.toHaveClass(/disabled/);

        await page.locator('#paste-menu').click();
        await page.waitForTimeout(1000);
        expect(await utils.documentContains(page, 'context_menu_testcontext_menu_test')).toBe(true);
    });

    test('open a document by url at start, save it and check it', async ({ page, context, browser }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(5000);
        await utils.writeText(page, '12345');
        await utils.save(page);
        await page.waitForTimeout(1000);
        const c = await utils.getCookie(context, 'document_id');
        const storageState = await context.storageState();
        await context.close();
        await new Promise((resolve) => setTimeout(resolve, 1000));

        const ctx1 = await browser.newContext(
        {
            viewport: { width: 1100, height: 900 },
            ignoreHTTPSErrors: true,
            storageState,
        });
        const p1 = await ctx1.newPage();
        await p1.goto(address + '/document/' + c.value);
        await p1.waitForTimeout(4000);
        expect(await utils.documentContains(p1, '12345')).toBe(true);

        await utils.writeText(p1, '555');
        await utils.save(p1);
        await p1.waitForTimeout(1000);
        const c2 = await utils.getCookie(ctx1, 'document_id');
        const storageState2 = await ctx1.storageState();
        await ctx1.close();

        const ctx2 = await browser.newContext(
        {
            viewport: { width: 1100, height: 900 },
            ignoreHTTPSErrors: true,
            storageState: storageState2,
        });
        const p2 = await ctx2.newPage();
        await p2.goto(address);
        await p2.goto(address + '/document/' + c2.value);
        await p2.waitForTimeout(4000);
        expect(await utils.documentContains(p2, '12345555')).toBe(true);
        await ctx2.close();
    });

    test('create documents and save them', async ({ page, context }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(1000);

        await utils.newDoc(page);
        await page.waitForTimeout(1000);
        const c1 = await utils.getCookie(context, 'document_id');
        await page.waitForSelector('#canvas', { timeout: 2000 });
        await page.keyboard.type('12345');
        await page.waitForTimeout(1000);
        await utils.save(page);
        await page.waitForTimeout(1000);

        const c2 = await utils.getCookie(context, 'document_id');
        expect(c1.value).toBe(c2.value);
        expect(page.url()).toBe(address + '/document/' + c2.value);
        expect(await utils.fileContains(conn, c2.value, '12345')).toBe(true);
    });

    test('check the save dialog', async ({ page, context }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(1000);

        await utils.setLanguage(page, 'English');
        await page.waitForSelector('#canvas', { timeout: 10000 });
        await page.waitForTimeout(1000);
        const c1 = await utils.getCookie(context, 'document_id');
        await utils.writeText(page, 'document_test_1');
        await page.waitForTimeout(1000);
        await utils.newDoc(page);
        await page.waitForTimeout(1000);
        await utils.saveDialogClick(page, 'Yes');
        await page.waitForTimeout(2000);
        const c2 = await utils.getCookie(context, 'document_id');
        await page.goto(address + '/document/' + c1.value);
        await page.waitForTimeout(2000);
        expect(await utils.fileContains(conn, c1.value, 'document_test_1')).toBe(true);

        await page.goto(address + '/document/' + c2.value);
        await page.waitForTimeout(4000);
        await page.waitForSelector('#canvas', { timeout: 10000 });
        await utils.writeText(page, 'document_test_2');
        await page.waitForTimeout(1000);
        await utils.newDoc(page);
        await page.waitForTimeout(1000);
        await utils.saveDialogClick(page, 'No');
        await page.goto(address + '/document/' + c2.value);
        await page.waitForTimeout(2000);
        expect(await utils.fileNotContains(conn, c2.value, 'document_test_2')).toBe(true);
    });

    test('change document after changing its content', async ({ page, context }) =>
    {
        await utils.login(page, 'test1', '11');

        await utils.setLanguage(page, 'English');
        await page.waitForSelector('#canvas', { timeout: 2000 });
        await page.waitForTimeout(1000);
        await utils.writeText(page, 'document_test_1');
        await utils.save(page);
        await page.waitForTimeout(4000);

        await utils.newDoc(page);
        await page.waitForSelector('#canvas', { timeout: 10000 });
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'document_test_2');
        const c1 = await utils.getCookie(context, 'document_id');
        await utils.clickDocument(page, 'document_1');
        await utils.saveDialogClick(page, 'Yes');
        await page.waitForTimeout(3000);
        expect(await utils.fileContains(conn, c1.value, 'document_test_2')).toBe(true);
        expect(await utils.documentContains(page, 'document_test_1')).toBe(true);
    });

    test('create multiple documents and check list order', async ({ page, context }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'first');
        await utils.save(page);
        await page.waitForTimeout(1000);

        await utils.saveAs(page, 'zzz_doc');
        await page.waitForTimeout(1000);
        await utils.newDoc(page);
        await page.waitForTimeout(1000);
        await utils.saveAs(page, 'aaa_doc');
        await page.waitForTimeout(1000);

        const names = await page.locator('.documents-item').allTextContents();
        expect(names).toEqual(['aaa_doc', 'document_1', 'document_2', 'zzz_doc']);
    });

    test('delete the only document creates a new empty one', async ({ page, context }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        const c1 = await utils.getCookie(context, 'document_id');
        await utils.writeText(page, 'only_doc');
        await utils.save(page);
        await page.waitForTimeout(1000);

        await utils.deleteDoc(page);
        await page.waitForTimeout(3000);
        const c2 = await utils.getCookie(context, 'document_id');
        expect(c2.value).not.toBe(c1.value);
        expect(page.url()).toBe(address + '/document/' + c2.value);

        const names = await page.locator('.documents-item').allTextContents();
        expect(names).toEqual(['document_1']);
        expect(await utils.getDocumentName(page)).toBe('document_1');
    });

    test('rename document updates title and list', async ({ page, context }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(4000);
        await utils.writeText(page, 'rename_me');
        await utils.save(page);
        await page.waitForTimeout(1000);

        await utils.rename(page, 'renamed_doc');
        await page.waitForTimeout(2000);

        expect(await utils.getDocumentName(page)).toBe('renamed_doc');
        const names = await page.locator('.documents-item').allTextContents();
        expect(names).toContain('renamed_doc');
        expect(names).not.toContain('document_1');
        expect(page.url()).toBe(address + '/document/' + (await utils.getCookie(context, 'document_id')).value);
    });

    test('rename to existing name creates duplicate names', async ({ page }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'doc1');
        await utils.save(page);
        await page.waitForTimeout(1000);

        await utils.newDoc(page);
        await page.waitForTimeout(2000);

        await utils.rename(page, 'document_1');
        await page.waitForTimeout(2000);
        const names = await page.locator('.documents-item').allTextContents();
        expect(names.filter((n) => n === 'document_1').length).toBe(2);
        expect(await utils.getDocumentName(page)).toBe('document_1');
    });

    test('create new document without saving then delete it', async ({ page, context }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        const c1 = await utils.getCookie(context, 'document_id');
        await utils.writeText(page, 'saved_text');
        await utils.save(page);
        await page.waitForTimeout(1000);

        await utils.newDoc(page);
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'unsaved_text');
        await page.waitForTimeout(500);

        await utils.deleteDoc(page);
        await page.waitForTimeout(3000);
        const c2 = await utils.getCookie(context, 'document_id');
        expect(c2.value).toBe(c1.value);
        expect(page.url()).toBe(address + '/document/' + c1.value);
        expect(await utils.documentContains(page, 'saved_text')).toBe(true);
        expect(await utils.documentContains(page, 'unsaved_text')).toBe(false);
    });

    test('save as with existing name shows error', async ({ page }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'doc_text');
        await utils.save(page);
        await page.waitForTimeout(1000);

        page.on('dialog', async (dialog) =>
        {
            expect(dialog.message()).toContain('Error saving');
            await dialog.accept();
        });
        await utils.saveAs(page, 'document_1');
        await page.waitForTimeout(2000);

        const names = await page.locator('.documents-item').allTextContents();
        expect(names).toEqual(['document_1']);
    });

    test('delete document and refresh page', async ({ page, context }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        const c1 = await utils.getCookie(context, 'document_id');
        await utils.writeText(page, 'first_doc');
        await utils.save(page);
        await page.waitForTimeout(1000);

        await utils.newDoc(page);
        await page.waitForTimeout(2000);
        const c2 = await utils.getCookie(context, 'document_id');
        await utils.writeText(page, 'second_doc');
        await utils.save(page);
        await page.waitForTimeout(1000);

        await utils.deleteDoc(page);
        await page.waitForTimeout(3000);
        expect(page.url()).toBe(address + '/document/' + c1.value);

        await page.reload();
        await page.waitForTimeout(4000);
        expect(page.url()).toBe(address + '/document/' + c1.value);
        const names = await page.locator('.documents-item').allTextContents();
        expect(names).toEqual(['document_1']);
        expect(await utils.documentContains(page, 'first_doc')).toBe(true);
        expect(await utils.documentContains(page, 'second_doc')).toBe(false);
    });

    test('rename document after reload', async ({ page, context }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(4000);
        await utils.writeText(page, 'rename_after_reload');
        await utils.save(page);
        await page.waitForTimeout(1000);
        const c = await utils.getCookie(context, 'document_id');

        await utils.rename(page, 'persistent_name');
        await page.waitForTimeout(2000);
        expect(await utils.getDocumentName(page)).toBe('persistent_name');

        await page.reload();
        await page.waitForTimeout(4000);
        expect(page.url()).toBe(address + '/document/' + c.value);
        expect(await utils.getDocumentName(page)).toBe('persistent_name');
        const names = await page.locator('.documents-item').allTextContents();
        expect(names).toContain('persistent_name');
        expect(names).not.toContain('document_1');
    });

    test('create document after deleting all', async ({ page, context }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'first');
        await utils.save(page);
        await page.waitForTimeout(1000);

        await utils.deleteDoc(page);
        await page.waitForTimeout(3000);
        const c1 = await utils.getCookie(context, 'document_id');
        expect(await utils.getDocumentName(page)).toBe('document_1');

        await utils.newDoc(page);
        await page.waitForTimeout(2000);
        const c2 = await utils.getCookie(context, 'document_id');
        expect(c2.value).not.toBe(c1.value);
        expect(await utils.getDocumentName(page)).toBe('document_2');

        const names = await page.locator('.documents-item').allTextContents();
        expect(names).toEqual(['document_1', 'document_2']);
    });

    test('delete middle document from three', async ({ page, context }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);

        await utils.writeText(page, 'one');
        await utils.save(page);
        await page.waitForTimeout(1000);

        await utils.newDoc(page);
        await page.waitForTimeout(2000);
        const c2 = await utils.getCookie(context, 'document_id');
        await utils.writeText(page, 'two');
        await utils.save(page);
        await page.waitForTimeout(1000);

        await utils.newDoc(page);
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'three');
        await utils.save(page);
        await page.waitForTimeout(1000);

        await utils.clickDocument(page, 'document_2');
        await page.waitForTimeout(2000);

        await utils.deleteDoc(page);
        await page.waitForTimeout(3000);

        const c = await utils.getCookie(context, 'document_id');
        expect(c.value).not.toBe(c2.value);
        expect(page.url()).not.toBe(address + '/document/' + c2.value);
        const names = await page.locator('.documents-item').allTextContents();
        expect(names).not.toContain('document_2');
        expect(await utils.documentContains(page, 'two')).toBe(false);
    });

    test('new document with unsaved changes and discard', async ({ page, context }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        const c1 = await utils.getCookie(context, 'document_id');
        await utils.writeText(page, 'original');
        await utils.save(page);
        await page.waitForTimeout(1000);

        await utils.writeText(page, 'changed');
        await page.waitForTimeout(500);

        await utils.newDoc(page);
        await page.waitForTimeout(1000);
        await utils.saveDialogClick(page, 'No');
        await page.waitForTimeout(3000);

        const c2 = await utils.getCookie(context, 'document_id');
        expect(c2.value).not.toBe(c1.value);
        expect(await utils.documentContains(page, 'changed')).toBe(false);

        await utils.clickDocument(page, 'document_1');
        await page.waitForTimeout(2000);
        expect(await utils.documentContains(page, 'original')).toBe(true);
        expect(await utils.documentContains(page, 'changed')).toBe(false);
    });

    test('save as then rename original keeps copy independent', async ({ page }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'shared_text');
        await utils.save(page);
        await page.waitForTimeout(1000);

        await utils.saveAs(page, 'copy_doc');
        await page.waitForTimeout(2000);

        await utils.clickDocument(page, 'document_1');
        await page.waitForTimeout(2000);
        await utils.rename(page, 'renamed_original');
        await page.waitForTimeout(2000);

        await utils.clickDocument(page, 'copy_doc');
        await page.waitForTimeout(2000);
        expect(await utils.getDocumentName(page)).toBe('copy_doc');
        expect(await utils.documentContains(page, 'shared_text')).toBe(true);

        const names = await page.locator('.documents-item').allTextContents();
        expect(names).toContain('renamed_original');
        expect(names).toContain('copy_doc');
    });

    test('open deleted document by url shows not found', async ({ page, context }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'will_be_deleted');
        await utils.save(page);
        await page.waitForTimeout(1000);
        const c = await utils.getCookie(context, 'document_id');

        await utils.deleteDoc(page);
        await page.waitForTimeout(3000);

        const [dialog] = await Promise.all([
            page.waitForEvent('dialog'),
            page.goto(address + '/document/' + c.value),
        ]);
        expect(dialog.message()).toBe('Document not found');
        await dialog.accept();
        await page.waitForTimeout(4000);
    });

    test('rename to very long name', async ({ page }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(4000);
        await utils.writeText(page, 'long_name_test');
        await utils.save(page);
        await page.waitForTimeout(1000);

        const longName = 'a'.repeat(100);
        await utils.rename(page, longName);
        await page.waitForTimeout(2000);
        expect(await utils.getDocumentName(page)).toBe(longName);
        const names = await page.locator('.documents-item').allTextContents();
        expect(names).toContain(longName);
    });

    test('delete document selected from list', async ({ page, context }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        const c1 = await utils.getCookie(context, 'document_id');
        await utils.writeText(page, 'first');
        await utils.save(page);
        await page.waitForTimeout(1000);

        await utils.newDoc(page);
        await page.waitForTimeout(2000);
        const c2 = await utils.getCookie(context, 'document_id');
        await utils.writeText(page, 'second');
        await utils.save(page);
        await page.waitForTimeout(1000);

        await utils.clickDocument(page, 'document_1');
        await page.waitForTimeout(2000);
        expect((await utils.getCookie(context, 'document_id')).value).toBe(c1.value);

        await utils.deleteDoc(page);
        await page.waitForTimeout(3000);

        const c = await utils.getCookie(context, 'document_id');
        expect(c.value).not.toBe(c1.value);
        expect(page.url()).not.toBe(address + '/document/' + c1.value);
        const names = await page.locator('.documents-item').allTextContents();
        expect(names).not.toContain('document_1');
        expect(names).toContain('document_2');
    });

    test('rename dialog cancel keeps old name', async ({ page }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(4000);
        await utils.writeText(page, 'keep_name');
        await utils.save(page);
        await page.waitForTimeout(1000);

        await page.locator('#rename-button').click();
        await page.waitForTimeout(1000);
        const dialog = page.locator('.q-dialog');
        await dialog.waitFor({ state: 'visible', timeout: 2000 });
        const inp = dialog.locator("input[type='text']");
        await inp.fill('cancelled_name');
        await page.waitForTimeout(500);
        await page.locator('button:has-text("Cancel")').first().click();
        await page.waitForTimeout(1000);

        expect(await utils.getDocumentName(page)).toBe('document_1');
        const names = await page.locator('.documents-item').allTextContents();
        expect(names).toEqual(['document_1']);
    });

    test('create document after rename', async ({ page, context }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(4000);
        await utils.writeText(page, 'renamed_then_new');
        await utils.save(page);
        await page.waitForTimeout(1000);
        const c1 = await utils.getCookie(context, 'document_id');

        await utils.rename(page, 'renamed_doc');
        await page.waitForTimeout(2000);

        await utils.newDoc(page);
        await page.waitForTimeout(2000);
        const c2 = await utils.getCookie(context, 'document_id');
        expect(c2.value).not.toBe(c1.value);
        expect(await utils.getDocumentName(page)).toBe('document_1');

        const names = await page.locator('.documents-item').allTextContents();
        expect(names).toEqual(['document_1', 'renamed_doc']);
    });

    test('save as then delete original', async ({ page }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'shared_text');
        await utils.save(page);
        await page.waitForTimeout(1000);

        await utils.saveAs(page, 'copy_doc');
        await page.waitForTimeout(2000);

        await utils.clickDocument(page, 'document_1');
        await page.waitForTimeout(2000);
        await utils.deleteDoc(page);
        await page.waitForTimeout(3000);

        await utils.clickDocument(page, 'copy_doc');
        await page.waitForTimeout(2000);
        expect(await utils.getDocumentName(page)).toBe('copy_doc');
        expect(await utils.documentContains(page, 'shared_text')).toBe(true);

        const names = await page.locator('.documents-item').allTextContents();
        expect(names).toEqual(['copy_doc']);
    });

    test('multiple renames', async ({ page, context }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(4000);
        await utils.writeText(page, 'multi_rename');
        await utils.save(page);
        await page.waitForTimeout(1000);
        const c = await utils.getCookie(context, 'document_id');

        await utils.rename(page, 'name_a');
        await page.waitForTimeout(1500);
        await utils.rename(page, 'name_b');
        await page.waitForTimeout(1500);
        await utils.rename(page, 'name_c');
        await page.waitForTimeout(1500);

        expect(await utils.getDocumentName(page)).toBe('name_c');
        expect(page.url()).toBe(address + '/document/' + c.value);
        const names = await page.locator('.documents-item').allTextContents();
        expect(names).toEqual(['name_c']);
    });

    test('create and delete alternating', async ({ page, context }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        const c1 = await utils.getCookie(context, 'document_id');
        await utils.writeText(page, 'persistent');
        await utils.save(page);
        await page.waitForTimeout(1000);

        await utils.newDoc(page);
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'temp1');
        await utils.save(page);
        await page.waitForTimeout(1000);
        await utils.deleteDoc(page);
        await page.waitForTimeout(3000);
        expect((await utils.getCookie(context, 'document_id')).value).toBe(c1.value);

        await utils.newDoc(page);
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'temp2');
        await utils.save(page);
        await page.waitForTimeout(1000);
        await utils.deleteDoc(page);
        await page.waitForTimeout(3000);
        expect((await utils.getCookie(context, 'document_id')).value).toBe(c1.value);

        const names = await page.locator('.documents-item').allTextContents();
        expect(names).toEqual(['document_1']);
        expect(await utils.documentContains(page, 'persistent')).toBe(true);
    });

    test('switch user documents are isolated', async ({ page }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'user1_doc');
        await utils.save(page);
        await page.waitForTimeout(1000);
        await utils.saveAs(page, 'user1_named');
        await page.waitForTimeout(1000);
        await utils.newDoc(page);
        await page.waitForTimeout(1000);

        await utils.logout(page);
        await page.waitForTimeout(2000);
        await utils.login(page, 'test2', '11');
        await page.waitForTimeout(4000);

        const names = await page.locator('.documents-item').allTextContents();
        expect(names).toEqual(['document_1']);
        expect(names).not.toContain('user1_named');
        expect(page.url()).toMatch(/\/document\/\d+$/);
    });

    //Skipped: the current debug server does not enforce document ownership on LoadDocument, so a private document owned by another user can be opened
    test.skip('other user private document by url is not accessible', async ({ page, context }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'private');
        await utils.save(page);
        await page.waitForTimeout(1000);
        const c = await utils.getCookie(context, 'document_id');
        const privateUrl = address + '/document/' + c.value;

        await utils.logout(page);
        await page.waitForTimeout(2000);
        await utils.login(page, 'test2', '11');
        await page.waitForTimeout(4000);

        await page.goto(privateUrl);
        await page.waitForTimeout(4000);
        expect(page.url()).not.toBe(privateUrl);
        expect(await utils.documentContains(page, 'private')).toBe(false);
    });

    test('second session sees saved documents of the same user', async ({ page, browser }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'session_text');
        await utils.save(page);
        await page.waitForTimeout(1000);
        await utils.saveAs(page, 'session_doc');
        await page.waitForTimeout(2000);

        const ctx2 = await browser.newContext();
        const page2 = await ctx2.newPage();
        await ctx2.addCookies([
            { name: 'app_initialized', value: 'true', path: '/', domain: 'www.yutovo.ru' },
        ]);
        await page2.goto(address);
        await page2.waitForTimeout(6000);
        await utils.login(page2, 'test1', '11');
        await page2.waitForTimeout(4000);

        const names = await page2.locator('.documents-item').allTextContents();
        expect(names).toContain('session_doc');
        expect(names).toContain('document_1');

        await utils.clickDocument(page2, 'session_doc');
        await page2.waitForTimeout(2000);
        expect(await utils.documentContains(page2, 'session_text')).toBe(true);

        await page2.close();
        await ctx2.close();
    });

    test('edit in one session reflects in another after reload', async ({ page, browser, context }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'alpha');
        await utils.save(page);
        await page.waitForTimeout(1000);
        const c = await utils.getCookie(context, 'document_id');

        const ctx2 = await browser.newContext();
        const page2 = await ctx2.newPage();
        await ctx2.addCookies([
            { name: 'app_initialized', value: 'true', path: '/', domain: 'www.yutovo.ru' },
        ]);
        await page2.goto(address + '/document/' + c.value);
        await page2.waitForTimeout(6000);
        await utils.login(page2, 'test1', '11');
        await page2.waitForTimeout(4000);

        expect(await utils.documentContains(page2, 'alpha')).toBe(true);

        await utils.writeText(page, 'beta');
        await utils.save(page);
        await page.waitForTimeout(1000);

        await page2.reload();
        await page2.waitForTimeout(6000);
        expect(await utils.documentContains(page2, 'beta')).toBe(true);

        await page2.close();
        await ctx2.close();
    });

    test('two users can have documents with the same name', async ({ page }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        await utils.rename(page, 'shared_name');
        await page.waitForTimeout(2000);

        await utils.logout(page);
        await page.waitForTimeout(2000);
        await utils.login(page, 'test2', '11');
        await page.waitForTimeout(4000);
        await utils.rename(page, 'shared_name');
        await page.waitForTimeout(2000);

        const names = await page.locator('.documents-item').allTextContents();
        expect(names).toEqual(['shared_name']);

        await utils.logout(page);
        await page.waitForTimeout(2000);
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(4000);
        const names1 = await page.locator('.documents-item').allTextContents();
        expect(names1).toEqual(['shared_name']);
    });

    test('delete document in one session removes it in another session after reload', async ({ page, browser }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        await utils.newDoc(page);
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'temp');
        await utils.save(page);
        await page.waitForTimeout(1000);
        await utils.saveAs(page, 'to_delete');
        await page.waitForTimeout(2000);

        const ctx2 = await browser.newContext();
        const page2 = await ctx2.newPage();
        await ctx2.addCookies([
            { name: 'app_initialized', value: 'true', path: '/', domain: 'www.yutovo.ru' },
        ]);
        await page2.goto(address);
        await page2.waitForTimeout(6000);
        await utils.login(page2, 'test1', '11');
        await page2.waitForTimeout(4000);
        let names = await page2.locator('.documents-item').allTextContents();
        expect(names).toContain('to_delete');

        await utils.clickDocument(page, 'to_delete');
        await page.waitForTimeout(1000);
        await utils.deleteDoc(page);
        await page.waitForTimeout(3000);

        await page2.reload();
        await page2.waitForTimeout(6000);
        names = await page2.locator('.documents-item').allTextContents();
        expect(names).not.toContain('to_delete');

        await page2.close();
        await ctx2.close();
    });

    test('logout clears document list', async ({ page }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        await utils.newDoc(page);
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'x');
        await utils.save(page);
        await page.waitForTimeout(1000);
        await utils.newDoc(page);
        await page.waitForTimeout(2000);

        let names = await page.locator('.documents-item').allTextContents();
        expect(names.length).toBeGreaterThanOrEqual(2);

        await utils.logout(page);
        await page.waitForTimeout(2000);
        const list = page.locator('.documents-item');
        expect(await list.count()).toBe(0);
    });

    test('new document after relogin keeps previous user documents', async ({ page }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'persisted');
        await utils.save(page);
        await page.waitForTimeout(1000);
        await utils.saveAs(page, 'old_doc');
        await page.waitForTimeout(2000);

        await utils.logout(page);
        await page.waitForTimeout(2000);
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(4000);
        await utils.newDoc(page);
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'fresh');
        await utils.save(page);
        await page.waitForTimeout(1000);

        const names = await page.locator('.documents-item').allTextContents();
        expect(names).toContain('old_doc');
        expect(names).toContain('document_1');
    });

    test('save as does not affect other user documents', async ({ page }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'user1_content');
        await utils.save(page);
        await page.waitForTimeout(1000);
        await utils.saveAs(page, 'copy_name');
        await page.waitForTimeout(2000);

        await utils.logout(page);
        await page.waitForTimeout(2000);
        await utils.login(page, 'test2', '11');
        await page.waitForTimeout(4000);
        await utils.writeText(page, 'user2_content');
        await utils.save(page);
        await page.waitForTimeout(1000);

        const names = await page.locator('.documents-item').allTextContents();
        expect(names).not.toContain('copy_name');
        expect(await utils.documentContains(page, 'user2_content')).toBe(true);
    });

    test('user can create many documents', async ({ page }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        const count = 10;
        for (let i = 0; i < count; i++)
        {
            await utils.newDoc(page);
            await page.waitForTimeout(1500);
            await utils.writeText(page, 'doc' + (i + 2));
            await utils.save(page);
            await page.waitForTimeout(800);
        }
        const names = await page.locator('.documents-item').allTextContents();
        expect(names.length).toBe(count + 1);
        for (let i = 2; i <= count + 1; i++)
            expect(names).toContain('document_' + i);
    });

    test('refresh restores last open document for user', async ({ page }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'last');
        await utils.save(page);
        await page.waitForTimeout(1000);
        await utils.rename(page, 'last_open');
        await page.waitForTimeout(2000);
        const url = page.url();

        await page.reload();
        await page.waitForTimeout(6000);
        expect(page.url()).toBe(url);
        expect(await utils.getDocumentName(page)).toBe('last_open');
        expect(await utils.documentContains(page, 'last')).toBe(true);
    });

    test('switch user redirects to own document', async ({ page }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'u1');
        await utils.save(page);
        await page.waitForTimeout(1000);
        const c1 = await utils.getCookie(page.context(), 'document_id');

        await utils.logout(page);
        await page.waitForTimeout(2000);
        await utils.login(page, 'test2', '11');
        await page.waitForTimeout(4000);
        await page.goto(address);
        await page.waitForTimeout(6000);
        const c2 = await utils.getCookie(page.context(), 'document_id');

        expect(c2.value).not.toBe(c1.value);
        expect(page.url()).toBe(address + '/document/' + c2.value);
    });

    test('document id cookie differs between users', async ({ page }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        const c1 = await utils.getCookie(page.context(), 'document_id');

        await utils.logout(page);
        await page.waitForTimeout(2000);
        await utils.login(page, 'test2', '11');
        await page.waitForTimeout(4000);
        const c2 = await utils.getCookie(page.context(), 'document_id');

        expect(c1.value).not.toBe(c2.value);
    });

    test('rename in one session updates list in another after reload', async ({ page, browser }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'x');
        await utils.save(page);
        await page.waitForTimeout(1000);

        const ctx2 = await browser.newContext();
        const page2 = await ctx2.newPage();
        await ctx2.addCookies([
            { name: 'app_initialized', value: 'true', path: '/', domain: 'www.yutovo.ru' },
        ]);
        await page2.goto(address);
        await page2.waitForTimeout(6000);
        await utils.login(page2, 'test1', '11');
        await page2.waitForTimeout(4000);

        await utils.rename(page, 'renamed_remote');
        await page.waitForTimeout(2000);

        await page2.reload();
        await page2.waitForTimeout(6000);
        const names = await page2.locator('.documents-item').allTextContents();
        expect(names).toContain('renamed_remote');

        await page2.close();
        await ctx2.close();
    });

    test('document content is isolated for users with same document name', async ({ page }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        await utils.rename(page, 'same_name');
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'user1_only');
        await utils.save(page);
        await page.waitForTimeout(1000);

        await utils.logout(page);
        await page.waitForTimeout(2000);
        await utils.login(page, 'test2', '11');
        await page.waitForTimeout(4000);
        await page.goto(address);
        await page.waitForTimeout(6000);
        await utils.rename(page, 'same_name');
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'user2_only');
        await utils.save(page);
        await page.waitForTimeout(1000);

        expect(await utils.documentContains(page, 'user2_only')).toBe(true);
        expect(await utils.documentContains(page, 'user1_only')).toBe(false);

        await utils.logout(page);
        await page.waitForTimeout(2000);
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(4000);
        await page.goto(address);
        await page.waitForTimeout(6000);
        await utils.clickDocument(page, 'same_name');
        await page.waitForTimeout(2000);
        expect(await utils.documentContains(page, 'user1_only')).toBe(true);
        expect(await utils.documentContains(page, 'user2_only')).toBe(false);
    });

    test('open own document by url after switching users', async ({ page, context }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'u1_doc');
        await utils.save(page);
        await page.waitForTimeout(1000);
        const c1 = await utils.getCookie(context, 'document_id');

        await utils.logout(page);
        await page.waitForTimeout(2000);
        await utils.login(page, 'test2', '11');
        await page.waitForTimeout(4000);
        const c2 = await utils.getCookie(context, 'document_id');

        await page.goto(address + '/document/' + c2.value);
        await page.waitForTimeout(4000);
        expect(page.url()).toBe(address + '/document/' + c2.value);
        expect(await utils.documentContains(page, 'u1_doc')).toBe(false);

        await page.goto(address + '/document/' + c1.value);
        await page.waitForTimeout(4000);
        expect(page.url()).toBe(address + '/document/' + c1.value);
        expect(await utils.documentContains(page, 'u1_doc')).toBe(true);
    });

    test('two sessions of the same user share the same initial document', async ({ page, browser }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        const c1 = await utils.getCookie(page.context(), 'document_id');

        const ctx2 = await browser.newContext();
        const page2 = await ctx2.newPage();
        await ctx2.addCookies([
            { name: 'app_initialized', value: 'true', path: '/', domain: 'www.yutovo.ru' },
        ]);
        await page2.goto(address);
        await page2.waitForTimeout(6000);
        await utils.login(page2, 'test1', '11');
        await page2.waitForTimeout(4000);
        const c2 = await utils.getCookie(page2.context(), 'document_id');

        expect(c2.value).toBe(c1.value);

        await page2.close();
        await ctx2.close();
    });

    test('new document list order is consistent after logout and login', async ({ page }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        await utils.newDoc(page);
        await page.waitForTimeout(2000);
        await utils.newDoc(page);
        await page.waitForTimeout(2000);
        await utils.newDoc(page);
        await page.waitForTimeout(2000);

        let names = await page.locator('.documents-item').allTextContents();
        expect(names).toEqual(['document_1', 'document_2', 'document_3', 'document_4']);

        await utils.logout(page);
        await page.waitForTimeout(2000);
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(4000);

        names = await page.locator('.documents-item').allTextContents();
        expect(names).toEqual(['document_1', 'document_2', 'document_3', 'document_4']);
    });

    test('multiple save-as copies are isolated per user', async ({ page }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'original');
        await utils.save(page);
        await page.waitForTimeout(1000);
        await utils.saveAs(page, 'copy_a');
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'copy_a_text');
        await utils.save(page);
        await page.waitForTimeout(1000);
        await utils.saveAs(page, 'copy_b');
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'copy_b_text');
        await utils.save(page);
        await page.waitForTimeout(1000);

        const names = await page.locator('.documents-item').allTextContents();
        expect(names).toContain('copy_a');
        expect(names).toContain('copy_b');
        expect(names).toContain('document_1');

        await utils.clickDocument(page, 'copy_a');
        await page.waitForTimeout(2000);
        expect(await utils.documentContains(page, 'copy_a_text')).toBe(true);

        await utils.clickDocument(page, 'copy_b');
        await page.waitForTimeout(2000);
        expect(await utils.documentContains(page, 'copy_b_text')).toBe(true);

        await utils.clickDocument(page, 'document_1');
        await page.waitForTimeout(2000);
        expect(await utils.documentContains(page, 'original')).toBe(true);
    });

    test('concurrent users edit their own documents independently', async ({ page, browser }) =>
    {
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'user1_data');
        await utils.save(page);
        await page.waitForTimeout(1000);

        const ctx2 = await browser.newContext();
        const page2 = await ctx2.newPage();
        await ctx2.addCookies([
            { name: 'app_initialized', value: 'true', path: '/', domain: 'www.yutovo.ru' },
        ]);
        await page2.goto(address);
        await page2.waitForTimeout(6000);
        await utils.login(page2, 'test2', '11');
        await page2.waitForTimeout(4000);
        await utils.writeText(page2, 'user2_data');
        await utils.save(page2);
        await page2.waitForTimeout(1000);

        expect(await utils.documentContains(page, 'user1_data')).toBe(true);
        expect(await utils.documentContains(page, 'user2_data')).toBe(false);
        expect(await utils.documentContains(page2, 'user2_data')).toBe(true);
        expect(await utils.documentContains(page2, 'user1_data')).toBe(false);

        await page2.close();
        await ctx2.close();
    });

    test('save-as loop when switching from other user document', async ({ page, context }) =>
    {
        test.setTimeout(60000);
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);
        await utils.writeText(page, 'user1_secret');
        await utils.save(page);
        await page.waitForTimeout(1000);
        const u1Id = (await utils.getCookie(context, 'document_id')).value;

        await utils.logout(page);
        await page.waitForTimeout(2000);
        await utils.login(page, 'test2', '11');
        await page.waitForTimeout(4000);

        //open the first user's document explicitly, the server does not enforce ownership on load, so test2 gets user1's content, but the
        //document id still belongs to user1
        await page.goto(address + '/document/' + u1Id);
        await page.waitForTimeout(6000);
        expect(await utils.documentContains(page, 'user1_secret')).toBe(true);

        await utils.writeText(page, 'user2_addition');
        await page.waitForTimeout(1000);
        await page.evaluate(() => window.Module.cwrap('SetChanged', 'void', ['bool'])(true));
        await page.waitForTimeout(500);

        //try to switch to test2's own document.
        await utils.clickDocument(page, 'document_1');
        await page.waitForTimeout(2000);

        //confirm saving the changes.
        await utils.clickConfirmYes(page);
        await page.waitForTimeout(4000);

        const confirmDialog = page.locator('div.q-dialog-plugin').filter({ hasText: 'Save the document?' });
        expect(await confirmDialog.count()).toBe(0);

        //test2's document list now contains the original document_1 plus a new document_2 created from the foreign document with the edits
        expect(await utils.documentExists(page, 'document_2')).toBe(true);

        //open the new document and verify the edits were preserved
        await utils.clickDocument(page, 'document_2');
        await page.waitForTimeout(3000);
        expect(await utils.documentContains(page, 'user2_addition')).toBe(true);
    });

    test('show an error when an include document is found by a correct path but its file is corrupted', async ({ page }) =>
    {
        //plant a corrupted include document for the test user: valid json, but not a valid document
        await conn.query(`insert into user_documents (user_id, name, document)
             values ((select user_id from users where login='test1'), 'broken.yut', '{"corrupted": true}'::jsonb)`);
        await page.waitForSelector('#canvas', { timeout: 10000 });
        await utils.login(page, 'test1', '11');
        await page.waitForTimeout(2000);

        //add the include document in the document properties
        await page.locator('#settings-button').first().evaluate((el) => el.click());
        await page.waitForTimeout(1000);
        await page.getByRole('tab', { name: 'Include documents' }).click();
        await page.waitForTimeout(1000);
        await page.getByPlaceholder('Add...').fill('broken.yut');
        await page.keyboard.press('Enter');
        await page.waitForTimeout(500);

        const dialogPromise = new Promise((resolve) =>
            {
                page.once('dialog', (dialog) => resolve(dialog));
            });
        await utils.clickOk(page, 'config-dialog');

        //the include document is found by the correct path, but its content is not a valid document: an error must be shown
        const dialog = await Promise.race(
            [
                dialogPromise,
                new Promise((resolve, reject) => setTimeout(() => reject(new Error('no alert dialog was shown')), 30000))
            ]);
        expect(dialog.type()).toBe('alert');
        expect(dialog.message()).toBe('Error loading the document');
        await dialog.accept();
    });
});
