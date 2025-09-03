const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

// --- إعدادات البروكسي من IPRoyal (مع كلمة المرور الجديدة) ---
const PROXY_HOST = "geo.iproyal.com";
const PROXY_PORT = "11211";
const PROXY_USER = "Wa73vxGXdSBL6nZt";
const PROXY_PASS = "vxq6GCXPv6xizTHU_country-in_session-TyOHgKHh_lifetime-50m"; // <-- تم التحديث هنا

// --- قائمة الأكواد ---
const codes = ["AIRTA18Z56SS5KMZ", "AIRT3POYUM4CCTM6", "AIRTX75V16RKK4IB", "AIRT0OD8ZXCMGYVV", "AIRTYR69XQ5NKY30"];

puppeteer.use(StealthPlugin());

async function collectSession(code) {
    let browser;
    try {
        console.log(`--- [Stealth Mode] تفعيل الكود: ${code} ---`);
        browser = await puppeteer.launch({ 
            headless: false, // اجعلها true ليعمل في الخلفية بعد التأكد من نجاحه
            args: [`--proxy-server=http://${PROXY_HOST}:${PROXY_PORT}`, '--no-sandbox'] 
        } );
        const page = await browser.newPage();
        await page.authenticate({ username: PROXY_USER, password: PROXY_PASS });
        await page.goto("https://www.perplexity.ai/join/p/airtel?d", { waitUntil: 'networkidle2' } );

        await page.waitForSelector("input[type='text']", { timeout: 10000 });
        const input = await page.$("input[type='text']");
        await input.click({ clickCount: 3 });
        await input.type(code, { delay: 50 });
        await page.click("button[type='submit']");

        // شرط التحقق الدقيق بالبحث عن حقل الإيميل
        console.log("... انتظار صفحة الإيميل للظهور ...");
        await page.waitForSelector("input[type='email']", { timeout: 15000 });
        
        console.log(`✔ [نجاح مؤكد!] تم قبول الكود ${code}. جاري جمع الكوكيز...`);
        const cookies = await page.cookies('https://www.perplexity.ai' );
        return { success: true, code: code, cookies: cookies };

    } catch (e) {
        console.log(`❌ خطأ في تفعيل الكود ${code}: ${e.message.split('\n')[0]}`);
        return { success: false, code: code, error: e.message.split('\n')[0] };
    } finally {
        if (browser) {
            await browser.close();
        }
    }
}

(async function main() {
    console.log("--- بدء عملية جمع الكوكيز (النسخة النهائية) ---");
    const sessions = {};
    for (const code of codes) {
        const result = await collectSession(code);
        if (result.success && result.cookies.length > 0) {
            const uuid = uuidv4();
            sessions[uuid] = result.cookies;
            console.log(`   -> تم حفظ الجلسة بالمعرف: ${uuid}`);
        }
        await new Promise(resolve => setTimeout(resolve, 2000)); // راحة قصيرة بين الأكواد
    }

    if (Object.keys(sessions).length > 0) {
        fs.writeFileSync('sessions.json', JSON.stringify(sessions, null, 2));
        console.log(`\n✔✔✔ تم حفظ ${Object.keys(sessions).length} جلسة ناجحة في sessions.json`);
    } else {
        console.log("\n❌ لم تنجح أي عملية، لم يتم إنشاء ملف sessions.json");
    }
})();
