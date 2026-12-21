/*!
 * Swift IT Software – website chatbot
 *
 * Works out of the box with a built-in knowledge base (no server needed).
 * To switch on full AI answers, deploy the worker in /chatbot-worker and put
 * its URL in aiEndpoint below. If the AI endpoint fails, the bot falls back
 * to the built-in answers automatically.
 */
(function () {
    'use strict';
    if (window.__swiftChatbot) { return; }
    window.__swiftChatbot = true;

    var CONFIG = {
        aiEndpoint: '',            // e.g. 'https://swift-chatbot.<your-account>.workers.dev'
        // Google Sheet that stores every chat (see /enquiry-sheet/README.md):
        saveEndpoint: '',          // e.g. 'https://script.google.com/macros/s/XXXX/exec'
        saveDelayMs: 20000,        // save after the visitor has been quiet this long
        botName: 'Swift Assistant',
        phone: '+91 9667182539',
        phoneLink: 'tel:+919667182539',
        email: 'Swiftitsoftware@gmail.com',
        whatsapp: '919667182539',
        address: 'Chandervardai Nagar, Ajmer, Rajasthan',
        logo: 'img/logo.png',
        storageKey: 'swiftChatHistory'
    };

    var WA = 'https://wa.me/' + CONFIG.whatsapp;
    function waLink(text, label) {
        return '<a href="' + WA + '?text=' + encodeURIComponent(text) + '" target="_blank" rel="noopener">' + (label || 'WhatsApp us') + '</a>';
    }
    var CONTACT_LINE = 'Call <a href="' + CONFIG.phoneLink + '">' + CONFIG.phone + '</a>, ' +
        waLink('Hi Swift IT Software, I have a query.') +
        ' or email <a href="mailto:' + CONFIG.email + '">' + CONFIG.email + '</a>.';
    var CALLBACK_LINE = '\n\n📲 Or just type your phone number here and our team will call you back.';

    /* ---------------- Built-in knowledge base ---------------- */
    var INTENTS = [
        {
            id: 'greet',
            keys: ['hi', 'hello', 'hey', 'hii', 'namaste', 'good morning', 'good evening', 'good afternoon', 'start'],
            answer: 'Hello! 👋 I\'m the ' + CONFIG.botName + '. I can tell you about our Hospital Management System, Laboratory Information System, lab machine interfacing and custom software. What would you like to know?',
            quick: ['Hospital software (HMS)', 'Lab software (LIS)', 'Machine interfacing', 'Book a free demo', 'Request a call back']
        },
        {
            id: 'hms',
            keys: ['hms', 'hospital', 'clinic', 'opd', 'ipd', 'ward', 'tpa', 'nursing', 'emergency', 'patient registration', 'ehr', 'emr', 'appointment', 'doctor'],
            answer: '<b>Hospital Management System (HMS)</b> – one platform to run your whole hospital:<ul>' +
                '<li>Patient registration & appointment scheduling</li>' +
                '<li>OPD, IPD, ward & emergency modules</li>' +
                '<li>EHR / clinical records</li>' +
                '<li>Pharmacy, billing, TPA & inventory</li>' +
                '<li>Pathology & radiology integration</li>' +
                '<li>Dashboards & analytics</li></ul>' +
                'Want to see it live? I can set up a free demo.',
            quick: ['Book a free demo', 'Pricing', 'Lab software (LIS)']
        },
        {
            id: 'lis',
            keys: ['lis', 'lab', 'laboratory', 'pathology', 'diagnostic', 'report', 'sample', 'test report', 'collection center', 'patient portal'],
            answer: '<b>Laboratory Information System (LIS)</b> automates your lab:<ul>' +
                '<li>Bidirectional machine interfacing (no manual entry)</li>' +
                '<li>Sample tracking & lab investigations</li>' +
                '<li>Lab reports on an online patient portal</li>' +
                '<li>Multi-location / collection-centre support</li></ul>' +
                'Ask me which analysers we can connect!',
            quick: ['Machine interfacing', 'Book a free demo', 'Pricing']
        },
        {
            id: 'machines',
            keys: ['machine', 'interface', 'interfacing', 'integration', 'analyser', 'analyzer', 'bidirectional', 'roche', 'cobas', 'cobass', 'sysmex', 'sysmax', 'erba', 'siemens', 'semens', 'abbott', 'architect', 'randox', 'mindray', 'beckman', 'coulter', 'equipment', 'hl7', 'astm'],
            answer: 'We do <b>bidirectional lab machine integration</b> with:<ul>' +
                '<li>Roche Cobas – e411, c311, c111</li>' +
                '<li>Sysmex – XP-100, XN-100, XN-350, XN-550</li>' +
                '<li>ERBA – EM 200, EM 350</li>' +
                '<li>Siemens – RXL Max</li>' +
                '<li>Abbott Architect – i1000, i800</li>' +
                '<li>Randox – RX Imola</li>' +
                '<li>Mindray – BS-230, BS-430</li>' +
                '<li>Beckman Coulter – Access 2</li></ul>' +
                'Have a different machine? Tell us the model – we can usually integrate it. ' + waLink('Hi, I want to interface my lab machine. Model: ', 'Send your model on WhatsApp'),
            quick: ['Book a free demo', 'Lab software (LIS)', 'Contact']
        },
        {
            id: 'custom',
            keys: ['custom', 'software development', 'website', 'web app', 'web design', 'mobile app', 'android', 'ios', 'app development', 'ecommerce', 'e-commerce', 'online store', 'shop', 'erp', 'crm', 'develop', 'build'],
            answer: '<b>Custom Software Development</b> – we build around your business:<ul>' +
                '<li>Websites & web applications</li>' +
                '<li>Mobile-friendly, responsive design</li>' +
                '<li>E-commerce stores</li>' +
                '<li>Enterprise systems (ERP, CRM, dashboards)</li></ul>' +
                'Tell us your idea and we\'ll share a plan and quote. ' + waLink('Hi, I need custom software. My requirement: ', 'Share your requirement') + CALLBACK_LINE,
            quick: ['Pricing', 'Contact', 'Book a free demo']
        },
        {
            id: 'price',
            keys: ['price', 'pricing', 'cost', 'charges', 'fees', 'rate', 'quote', 'quotation', 'budget', 'kitna', 'kimat', 'keemat', 'paisa', 'plan', 'subscription', 'how much'],
            answer: 'Pricing depends on your setup – number of users/locations, modules, and machines to interface. We offer affordable yearly plans for HMS and LIS, and fixed quotes for custom projects.\n\nGet an exact quote: ' + CONTACT_LINE +
                '\n\nYou can also see our <a href="price.html">pricing page</a>.' + CALLBACK_LINE,
            quick: ['Book a free demo', 'Contact']
        },
        {
            id: 'demo',
            keys: ['demo', 'trial', 'try', 'see it', 'presentation', 'meeting', 'book', 'schedule a call', 'callback', 'call back'],
            answer: 'Great! 🎉 We\'d love to show you a live demo.\n\nThe quickest way: ' + waLink('Hi Swift IT Software, I would like a free demo. Name: , Organisation: , Product (HMS/LIS/Custom): ', 'Book on WhatsApp') +
                '\nOr call <a href="' + CONFIG.phoneLink + '">' + CONFIG.phone + '</a> / use our <a href="contact.html">contact page</a>.' + CALLBACK_LINE,
            quick: ['Hospital software (HMS)', 'Lab software (LIS)']
        },
        {
            id: 'contact',
            keys: ['contact', 'phone', 'call', 'number', 'mobile', 'email', 'mail', 'whatsapp', 'address', 'location', 'office', 'where', 'reach', 'human', 'agent', 'person', 'talk', 'sampark'],
            answer: '📞 <a href="' + CONFIG.phoneLink + '">' + CONFIG.phone + '</a>\n' +
                '💬 ' + waLink('Hi Swift IT Software, I have a query.', 'Chat on WhatsApp') + '\n' +
                '✉️ <a href="mailto:' + CONFIG.email + '">' + CONFIG.email + '</a>\n' +
                '📍 ' + CONFIG.address,
            quick: ['Book a free demo', 'Pricing']
        },
        {
            id: 'support',
            keys: ['support', 'help desk', 'helpdesk', 'issue', 'problem', 'error', 'not working', 'bug', 'training', 'install', 'installation', 'setup', 'maintenance', '24/7', 'service'],
            answer: 'We provide <b>24/7 support</b> for our customers, plus installation, staff training and ongoing maintenance.\n\nExisting customer with an issue? ' + waLink('Hi, I need support. Issue: ', 'Message support on WhatsApp') + ' or call <a href="' + CONFIG.phoneLink + '">' + CONFIG.phone + '</a>.',
            quick: ['Contact']
        },
        {
            id: 'about',
            keys: ['about', 'company', 'who are you', 'swift', 'experience', 'clients', 'projects', 'team', 'why choose', 'reliable', 'trust'],
            answer: '<b>Swift IT Software</b> (Ajmer, Rajasthan) builds hospital and laboratory software and custom applications.\n• 150+ projects delivered\n• 99.9% system reliability focus\n• 24/7 support\n\nRead more on our <a href="about.html">About page</a>.',
            quick: ['Hospital software (HMS)', 'Lab software (LIS)', 'Contact']
        },
        {
            id: 'cloud',
            keys: ['cloud', 'online', 'offline', 'server', 'data', 'security', 'backup', 'secure', 'internet'],
            answer: 'Our HMS and LIS are web-based, with secure access, role-based permissions and regular backups. We can discuss cloud or on-premise deployment for your setup – ' + CONTACT_LINE,
            quick: ['Book a free demo', 'Contact']
        },
        {
            id: 'thanks',
            keys: ['thanks', 'thank you', 'thank', 'thx', 'dhanyavad', 'shukriya', 'ok', 'okay', 'great', 'nice', 'bye', 'goodbye'],
            answer: 'You\'re welcome! 😊 If you need anything else, I\'m right here. You can also reach us anytime on ' + waLink('Hi Swift IT Software!', 'WhatsApp') + '.',
            quick: ['Book a free demo']
        }
    ];

    var QUICK_MAP = {
        'hospital software (hms)': 'hms',
        'lab software (lis)': 'lis',
        'machine interfacing': 'machines',
        'book a free demo': 'demo',
        'pricing': 'price',
        'contact': 'contact',
        'custom software': 'custom',
        'request a call back': 'contact'
    };

    var FALLBACK = {
        answer: 'I\'m not fully sure about that one. 🤔 Our team can help directly: ' + CONTACT_LINE + CALLBACK_LINE,
        quick: ['Hospital software (HMS)', 'Lab software (LIS)', 'Custom software', 'Contact']
    };

    function normalise(text) {
        return ' ' + text.toLowerCase().replace(/[^a-z0-9\/\s-]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
    }

    function findIntent(text) {
        var q = QUICK_MAP[text.trim().toLowerCase()];
        if (q) { return INTENTS.filter(function (i) { return i.id === q; })[0]; }

        var t = normalise(text);
        var best = null, bestScore = 0;
        INTENTS.forEach(function (intent) {
            var score = 0;
            intent.keys.forEach(function (k) {
                var key = k.toLowerCase();
                if (key.indexOf(' ') > -1 || key.length > 4) {
                    if (t.indexOf(key) > -1) { score += key.length > 6 ? 3 : 2; }
                } else if (t.indexOf(' ' + key + ' ') > -1) {
                    score += 2;
                }
            });
            // small words like "ok"/"hi" shouldn't beat a real topic
            if (intent.id === 'thanks' || intent.id === 'greet') { score -= 0.5; }
            // "HMS price?" is a pricing question, not a product question
            if (score > 0 && (intent.id === 'price' || intent.id === 'demo')) { score += 1; }
            if (score > bestScore) { bestScore = score; best = intent; }
        });
        return bestScore > 0 ? best : null;
    }

    /* ---------------- Helpers ---------------- */
    function escapeHtml(s) {
        return String(s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }
    function formatAi(text) {
        var html = escapeHtml(text)
            .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
            .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
        return html;
    }
    function el(tag, cls, html) {
        var e = document.createElement(tag);
        if (cls) { e.className = cls; }
        if (html != null) { e.innerHTML = html; }
        return e;
    }

    /* ---------------- Lead details typed into the chat ---------------- */
    var PHONE_RE = /(?:\+?\d[\d\s-]{8,14}\d)/;
    var EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
    function findContact(text) {
        var phone = text.match(PHONE_RE), email = text.match(EMAIL_RE);
        if (phone && phone[0].replace(/\D/g, '').length < 10) { phone = null; }
        return phone || email ? { phone: phone ? phone[0].trim() : '', email: email ? email[0] : '' } : null;
    }

    /* ---------------- UI ---------------- */
    var history = [];        // [{role:'user'|'assistant', content:'...'}] for the AI endpoint
    var log = [];            // full transcript saved to the Google Sheet
    var chat = { id: '', started: '' };
    var saveTimer = null, unsaved = false;
    var lead = { name: '', phone: '', email: '', purpose: '' };   // details the visitor typed in the chat
    var leadStep = '';       // 'name' | 'phone' | 'purpose' – what the bot just asked for
    var leadAsked = false;   // the bot asks for details only once per chat (unless the visitor taps "Request a call back")
    var busy = false;
    var launcher, win, body, input, sendBtn;

    function build() {
        launcher = el('button', 'sc-launcher', '<i class="fas fa-comment-dots"></i><span class="sc-dot"></span>');
        launcher.setAttribute('aria-label', 'Open chat');

        win = el('div', 'sc-window');
        win.setAttribute('role', 'dialog');
        win.setAttribute('aria-label', CONFIG.botName);
        win.innerHTML =
            '<div class="sc-header">' +
            '  <div class="sc-avatar"><img src="' + CONFIG.logo + '" alt=""></div>' +
            '  <div class="sc-title"><strong>' + CONFIG.botName + '</strong><span>Online – replies instantly</span></div>' +
            '  <button class="sc-close" aria-label="Close chat">&times;</button>' +
            '</div>' +
            '<div class="sc-body" aria-live="polite"></div>' +
            '<form class="sc-form" autocomplete="off">' +
            '  <input type="text" maxlength="500" placeholder="Type your question…" aria-label="Message">' +
            '  <button type="submit" aria-label="Send"><i class="fas fa-paper-plane"></i></button>' +
            '</form>' +
            '<div class="sc-footer">' + (CONFIG.aiEndpoint ? 'AI assistant · answers may need confirmation' : 'Swift IT Software assistant') +
            (CONFIG.saveEndpoint ? ' · chats are saved so our team can follow up' : '') + '</div>';

        document.body.appendChild(launcher);
        document.body.appendChild(win);

        body = win.querySelector('.sc-body');
        input = win.querySelector('input');
        sendBtn = win.querySelector('.sc-form button');

        launcher.addEventListener('click', toggle);
        win.querySelector('.sc-close').addEventListener('click', toggle);
        win.querySelector('form').addEventListener('submit', function (e) {
            e.preventDefault();
            send(input.value);
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && win.classList.contains('sc-visible')) { toggle(); }
        });
        // visitor leaves the page or switches tab: save whatever is not saved yet
        window.addEventListener('pagehide', function () { saveChat(true); });
        document.addEventListener('visibilitychange', function () {
            if (document.visibilityState === 'hidden') { saveChat(true); }
        });

        restore();
    }

    function toggle() {
        var open = !win.classList.contains('sc-visible');
        win.classList.toggle('sc-visible', open);
        launcher.classList.toggle('sc-open', open);
        launcher.innerHTML = open ? '<i class="fas fa-times"></i>' : '<i class="fas fa-comment-dots"></i>';
        if (open) {
            if (!body.children.length) { greet(); }
            setTimeout(function () { input.focus(); }, 200);
        } else {
            saveChat(false);   // chat closed: save now
        }
    }

    function greet() {
        var g = INTENTS[0];
        addBot(g.answer, g.quick);
    }

    function scroll() { body.scrollTop = body.scrollHeight; }

    function addUser(text) {
        body.appendChild(el('div', 'sc-msg sc-user', escapeHtml(text)));
        scroll();
    }

    function addBot(html, quick) {
        body.appendChild(el('div', 'sc-msg sc-bot', html));
        if (quick && quick.length) {
            var wrap = el('div', 'sc-quick');
            quick.forEach(function (q) {
                var b = el('button', null, escapeHtml(q));
                b.type = 'button';
                b.addEventListener('click', function () { wrap.remove(); send(q); });
                wrap.appendChild(b);
            });
            body.appendChild(wrap);
        }
        scroll();
        save();
    }

    function showTyping() {
        var t = el('div', 'sc-msg sc-bot sc-typing', '<span></span><span></span><span></span>');
        body.appendChild(t);
        scroll();
        return t;
    }

    /* ---------------- Collecting name, mobile number and purpose ---------------- */
    var PURPOSES = ['HMS – Hospital software', 'LIS – Lab software', 'Lab machine interfacing',
        'Custom software / website', 'Support for existing software', 'Other'];
    var LEAD_ASK = {
        name: function () {
            return { html: 'May I know your <b>name</b>?', plain: 'May I know your name?' };
        },
        phone: function () {
            var hi = lead.name ? 'Thanks, ' + lead.name + '! ' : '';
            return { html: escapeHtml(hi) + 'What is your <b>mobile number</b>? Our team will call you.',
                plain: hi + 'What is your mobile number? Our team will call you.' };
        },
        purpose: function () {
            return { html: 'What is the <b>purpose of your enquiry</b>?', plain: 'What is the purpose of your enquiry?', quick: PURPOSES };
        }
    };
    function nextMissing() {
        return !lead.name ? 'name' : !(lead.phone || lead.email) ? 'phone' : !lead.purpose ? 'purpose' : '';
    }

    function botSay(html, quick, plain) {
        history.push({ role: 'assistant', content: plain });
        logMsg('Bot', plain);
        addBot(html, quick);
        scheduleSave();
    }

    function localAnswer(text) {
        var intent = findIntent(text);
        return intent ? { html: intent.answer, quick: intent.quick } : { html: FALLBACK.answer, quick: FALLBACK.quick };
    }

    function send(raw) {
        var text = (raw || '').trim();
        if (!text || busy) { return; }
        input.value = '';
        body.querySelectorAll('.sc-quick').forEach(function (q) { q.remove(); });
        addUser(text);
        history.push({ role: 'user', content: text });
        logMsg('Visitor', text);
        busy = true;
        sendBtn.disabled = true;
        var typing = showTyping();

        function finish(html, quick, plain) {
            typing.remove();
            history.push({ role: 'assistant', content: plain });
            logMsg('Bot', plain);
            addBot(html, quick);
            busy = false;
            sendBtn.disabled = false;
            input.focus();
            scheduleSave();
        }

        function reply(html, quick, plain, saveNow) {
            setTimeout(function () {
                finish(html, quick, plain);
                if (saveNow) { saveChat(false); }
            }, 450);
        }

        // Ask for the next missing detail (name → mobile → purpose), or thank the visitor once all are in.
        function leadReply(preHtml, prePlain) {
            var step = nextMissing();
            leadStep = step;
            if (step) {
                var q = LEAD_ASK[step]();
                reply((preHtml ? preHtml + ' ' : '') + q.html, q.quick, (prePlain ? prePlain + ' ' : '') + q.plain);
            } else {
                var who = lead.name ? ', ' + lead.name : '';
                reply('Thank you' + escapeHtml(who) + '! ✅ Our team will call you on <b>' + escapeHtml(lead.phone || lead.email) +
                    '</b> shortly about <b>' + escapeHtml(lead.purpose) + '</b>. Anything else I can help you with?',
                    ['Hospital software (HMS)', 'Lab software (LIS)', 'Machine interfacing'],
                    'Thank you' + who + '! Our team will call you shortly.', true);
            }
        }

        // Visitor tapped "Request a call back"
        if (text.toLowerCase() === 'request a call back') {
            leadAsked = true;
            leadReply('Sure! 📞', 'Sure!');
            return;
        }

        // "My name is ..." anywhere in the chat
        var named = text.match(/(?:my name is|mera naam|name\s*[:-])\s*([A-Za-z][A-Za-z .']{1,40})/i);
        if (named && !lead.name) { lead.name = named[1].replace(/\s+(hai|he|and|from)\b.*$/i, '').trim(); }

        // Phone number or email typed anywhere
        var contact = findContact(text);
        if (contact) {
            if (contact.phone) { lead.phone = contact.phone; }
            if (contact.email) { lead.email = contact.email; }
        }

        // Answers to the bot's questions
        var isAnswer = text.length <= 150 && text.indexOf('?') === -1 && !QUICK_MAP[text.toLowerCase()];
        var captured = !!contact || (named && leadStep === 'name');
        if (!captured && leadStep === 'name' && isAnswer && text.length <= 50 &&
            text.split(/\s+/).length <= 5 && !/\d/.test(text) && !findIntent(text)) {
            lead.name = text.replace(/^(?:i am|i'm|this is|myself)\s+/i, '').replace(/\s+(hai|he|here)$/i, '').trim();
            captured = true;
        } else if (!captured && leadStep === 'phone' && isAnswer && /\d/.test(text)) {
            reply('That number looks incomplete. Please type your 10-digit <b>mobile number</b>.', null,
                'That number looks incomplete. Please type your 10-digit mobile number.');
            return;
        } else if (!captured && leadStep === 'purpose' && isAnswer) {
            lead.purpose = text.slice(0, 200);
            captured = true;
        }
        if (captured) {
            leadAsked = true;
            leadReply(contact ? 'We\'ve noted your ' + (contact.phone ? 'number <b>' + escapeHtml(contact.phone) + '</b>' : 'email <b>' + escapeHtml(contact.email) + '</b>') + ' 🙏' : '',
                contact ? 'We have noted your contact details.' : '');
            return;
        }

        // After answering, ask for the visitor's details (once), or re-ask the pending question.
        function followUp() {
            var step = nextMissing();
            if (!step) { leadStep = ''; return; }
            var reask = !!leadStep;
            if (!reask) {
                if (leadAsked) { return; }
                var it = findIntent(text);
                if (it && (it.id === 'greet' || it.id === 'thanks')) { return; }
            }
            leadAsked = true;
            leadStep = step;
            var q = LEAD_ASK[step]();
            busy = true;
            setTimeout(function () {
                botSay((reask ? '' : 'To help you better – ') + q.html, q.quick, (reask ? '' : 'To help you better – ') + q.plain);
                busy = false;
            }, 700);
        }

        function useLocal() {
            var a = localAnswer(text);
            setTimeout(function () {
                finish(a.html, a.quick, el('div', null, a.html.replace(/<li>/g, '\n• ').replace(/<\/ul>/g, '\n')).textContent.trim());
                followUp();
            }, 450);
        }

        // Quick-reply buttons and greetings are answered locally even in AI mode.
        if (!CONFIG.aiEndpoint || QUICK_MAP[text.toLowerCase()]) { useLocal(); return; }

        var controller = window.AbortController ? new AbortController() : null;
        var timer = setTimeout(function () { if (controller) { controller.abort(); } }, 25000);

        fetch(CONFIG.aiEndpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ messages: history.slice(-12) }),
            signal: controller ? controller.signal : undefined
        })
            .then(function (r) { if (!r.ok) { throw new Error('HTTP ' + r.status); } return r.json(); })
            .then(function (data) {
                clearTimeout(timer);
                if (!data || !data.reply) { throw new Error('empty'); }
                finish(formatAi(data.reply), null, data.reply);
                followUp();
            })
            .catch(function () { clearTimeout(timer); useLocal(); });
    }

    /* ---------------- Save chats to the Google Sheet ---------------- */
    function logMsg(who, text) {
        if (!chat.id) {
            chat.id = 'C' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();
            chat.started = new Date().toISOString();
        }
        log.push({ who: who, text: String(text).slice(0, 1500), at: new Date().toISOString() });
        if (log.length > 100) { log = log.slice(-100); }
        unsaved = true;
        save();
    }

    function scheduleSave() {
        clearTimeout(saveTimer);
        // while the visitor is answering name / mobile / purpose, wait longer so the saved row (and email) has all of it
        saveTimer = setTimeout(function () { saveChat(false); }, leadStep ? 90000 : CONFIG.saveDelayMs);
    }

    function saveChat(leaving) {
        clearTimeout(saveTimer);
        if (!CONFIG.saveEndpoint || !unsaved || !log.some(function (m) { return m.who === 'Visitor'; })) { return; }
        var payload = JSON.stringify({
            chatId: chat.id,
            started: chat.started,
            page: location.href,
            referrer: document.referrer || '',
            device: /Mobi|Android|iPhone/i.test(navigator.userAgent) ? 'Mobile' : 'Desktop',
            lead: lead,
            messages: log
        });
        unsaved = false;
        save();
        try {
            if (leaving && navigator.sendBeacon) {
                navigator.sendBeacon(CONFIG.saveEndpoint, new Blob([payload], { type: 'text/plain;charset=utf-8' }));
            } else {
                fetch(CONFIG.saveEndpoint, {
                    method: 'POST',
                    mode: 'no-cors',
                    keepalive: payload.length < 60000,
                    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                    body: payload
                }).catch(function () { unsaved = true; save(); });
            }
        } catch (e) { unsaved = true; save(); }
    }

    /* keep the chat when visitors move between pages */
    function save() {
        try {
            var copy = body.cloneNode(true);
            copy.querySelectorAll('.sc-quick, .sc-typing').forEach(function (n) { n.remove(); });
            sessionStorage.setItem(CONFIG.storageKey, JSON.stringify({
                html: copy.innerHTML,
                history: history.slice(-20),
                log: log,
                chat: chat,
                unsaved: unsaved,
                lead: lead,
                leadStep: leadStep,
                leadAsked: leadAsked
            }));
        } catch (e) { /* storage unavailable */ }
    }
    function restore() {
        try {
            var s = JSON.parse(sessionStorage.getItem(CONFIG.storageKey) || 'null');
            if (s && s.html) {
                body.innerHTML = s.html;
                history = s.history || [];
                log = s.log || [];
                chat = s.chat || chat;
                unsaved = !!s.unsaved;
                lead = s.lead || lead;
                leadStep = s.leadStep || '';
                leadAsked = !!s.leadAsked;
                if (unsaved) { scheduleSave(); }
            }
        } catch (e) { /* ignore */ }
    }

    // lets the page (or a test) change settings, e.g. SwiftChatbot.config.saveEndpoint = '...'
    window.SwiftChatbot = { config: CONFIG, saveNow: function () { saveChat(false); } };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', build);
    } else {
        build();
    }
})();
