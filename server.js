const express = require('express');
const serverless = require('serverless-http' );
const fs = require('fs');
const path = require('path');

const app = express();

// مسار ملف الجلسات
const sessionsPath = path.resolve(__dirname, 'sessions.json');
let sessions = {};
if (fs.existsSync(sessionsPath)) {
    sessions = JSON.parse(fs.readFileSync(sessionsPath, 'utf-8'));
}

app.get('/activate', (req, res) => {
    const { uuid } = req.query;
    const cookies = sessions[uuid];

    if (!cookies) {
        return res.status(404).send('<h1>Invalid or Expired Link</h1><p>Please contact the sender.</p>');
    }

    // حقن كل كوكي في رأس الاستجابة
    cookies.forEach(c => {
        let cookieStr = `${c.name}=${c.value}; Domain=${c.domain}; Path=${c.path};`;
        if (c.httpOnly ) cookieStr += ' HttpOnly;';
        if (c.secure) cookieStr += ' Secure;';
        // تحديد مدة صلاحية الكوكي (مثال: سنة كاملة)
        cookieStr += ` Max-Age=31536000;`;
        res.append('Set-Cookie', cookieStr);
    });

    // إعادة توجيه العميل إلى Perplexity
    res.redirect(302, 'https://www.perplexity.ai/join/p/airtel?d' );
});

// هذا السطر مهم ليعمل على Netlify
module.exports.handler = serverless(app);
