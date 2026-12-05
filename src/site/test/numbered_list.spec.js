const { test, expect } = require('@playwright/test');
const utils = require('./utils.js');

const address = 'https://www.yutovo.ru';

test.describe('Numbered list', () =>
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

    //click into the document text below the calculator - the caret of a fresh document sits inside the calculator
    //where the list marker is a no-op; a raw mouse click is used because #scroll-space intercepts canvas clicks
    async function clickIntoText(page)
    {
        const box = await page.locator('#canvas').boundingBox();
        await page.mouse.click(box.x + 400, box.y + 400);
        await page.waitForTimeout(300);
    }

    test('numbered list button is visible and offers both variants', async ({ page }) =>
    {
        await expect(page.locator('#numbered-list-button')).toBeVisible();
        //the button is disabled while the caret sits inside the calculator - click into the text first
        await clickIntoText(page);
        await expect(page.locator('#numbered-list-button')).toBeEnabled();
        await page.locator('#numbered-list-button').first().evaluate((el) => el.click());
        await page.waitForTimeout(300);
        await expect(page.locator('#numbered-list-dot-item')).toBeVisible();
        await expect(page.locator('#numbered-list-paren-item')).toBeVisible();
    });

    test('the button is disabled inside the calculator and enabled in the text', async ({ page }) =>
    {
        //the caret of a new document sits inside the calculator where list markers do not apply
        await page.waitForTimeout(500);
        await expect(page.locator('#numbered-list-button')).toBeDisabled();

        await clickIntoText(page);
        await expect(page.locator('#numbered-list-button')).toBeEnabled();
    });

    test('apply a numbered list variant to a paragraph', async ({ page }) =>
    {
        await clickIntoText(page);
        await utils.writeText(page, 'Item');
        await utils.insertNumberedList(page, 1);
        await page.waitForTimeout(500);
        const html = await page.evaluate(() => window.getHtml());
        expect(html.includes('<ol>')).toBe(true);
        expect(html.includes('<li>')).toBe(true);
        //the numbers are drawn by the editor itself - the html list is numbered by the browser
        expect(html.includes('1.&nbsp;')).toBe(false);
        //the plain text does not contain the numbers
        expect(await utils.documentContains(page, 'Item')).toBe(true);
        const text = await page.evaluate(() => window.getText());
        expect(String(text).includes('1.')).toBe(false);
    });

    test('Enter continues the list and applying the same variant again removes it', async ({ page }) =>
    {
        await clickIntoText(page);
        await utils.writeText(page, 'First');
        await utils.insertNumberedList(page, 1);
        await page.waitForTimeout(500);
        await page.keyboard.press('Enter');
        await page.waitForTimeout(300);
        await utils.writeText(page, 'Second');
        await page.waitForTimeout(500);
        const countListItems =
            (str) => String(str).split('<li>').length - 1;
        let html = await page.evaluate(() => window.getHtml());
        expect(countListItems(html)).toBe(2);
        //one ordered list holds both items
        expect(String(html).split('<ol>').length - 1).toBe(1);

        //applying the same variant again toggles it off - only the current (second) item loses the marker
        await utils.insertNumberedList(page, 1);
        await page.waitForTimeout(500);
        html = await page.evaluate(() => window.getHtml());
        expect(countListItems(html)).toBe(1);
    });

    test('switch the variant of the second item - the numbering restarts in a new list', async ({ page }) =>
    {
        await clickIntoText(page);
        await utils.writeText(page, 'First');
        await utils.insertNumberedList(page, 1);
        await page.waitForTimeout(500);
        await page.keyboard.press('Enter');
        await page.waitForTimeout(300);
        await utils.writeText(page, 'Second');
        await page.waitForTimeout(500);
        await utils.insertNumberedList(page, 2);
        await page.waitForTimeout(500);
        const html = String(await page.evaluate(() => window.getHtml()));
        //the variant change closes the ordered list and starts a new one
        expect(html.includes('</ol><ol>')).toBe(true);
    });
});
