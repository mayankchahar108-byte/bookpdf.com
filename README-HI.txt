BOOKS — Website Starter (Hindi Setup Guide)
=================================================

इस ZIP में क्या है?
- index.html        : Public Digital Library website
- styles.css        : Dark navy + gold responsive design
- app.js            : Supabase से books, PDF और Admin panel जोड़ता है
- config.js         : Supabase Project URL और anon key डालने की जगह
- supabase-setup.sql: Database tables, security policies और private PDF storage
- netlify.toml      : Netlify static hosting config

महत्वपूर्ण:
यह starter project है, अपने आप live backend नहीं बनाता। Supabase project बनाकर नीचे के steps पूरे करने होंगे।
किसी भी student/professor registration की सुविधा नहीं है। केवल Admin login है।
केवल वे PDF अपलोड करें जिनका उपयोग/वितरण करने का कानूनी अधिकार आपके पास है।

STEP 1 — Supabase project बनाएं
1. https://supabase.com खोलें और GitHub से sign in कर सकते हैं।
2. New project दबाएँ।
3. Project name: BOOKS
4. मजबूत Database password खुद सेट करें और सुरक्षित जगह रखें।
5. Region में India के नज़दीक उपलब्ध region चुनें।
6. Project बनने तक इंतज़ार करें।

STEP 2 — Database और security बनाएं
1. Supabase project में SQL Editor खोलें।
2. New query चुनें।
3. इस ZIP की supabase-setup.sql फाइल का पूरा SQL copy करके editor में paste करें।
4. Run दबाएँ।
5. SQL सफल होने पर Tables में admins, books और site_settings दिखेंगी।
6. Storage में book-pdfs नाम का private bucket बनेगा।

STEP 3 — पहला Admin account बनाएं
1. Supabase > Authentication > Users खोलें।
2. Add user / Invite user से अपना Admin email जोड़ें।
3. Email वही रखें जिसे आप Admin login में इस्तेमाल करेंगे।
4. Authentication user बन जाने के बाद SQL Editor में यह query चलाएं (अपना email डालें):

   insert into public.admins(user_id)
   select id from auth.users where email = 'YOUR-ADMIN-EMAIL'
   on conflict do nothing;

5. अब सिर्फ इस email वाले Auth account को Admin table में जोड़ा गया है।
6. वेबसाइट में Admin बटन से उसी email/password से login करें।

STEP 4 — Supabase keys जोड़ें
1. Supabase > Project Settings > API खोलें।
2. Project URL और anon/public key copy करें।
3. GitHub में config.js खोलें और Edit दबाएँ।
4. SUPABASE_URL और SUPABASE_ANON_KEY में अपनी values डालें।
5. Commit changes करें।

सुरक्षा:
- केवल anon/public key frontend config.js में जाती है; यह RLS policies के साथ ही इस्तेमाल करें।
- service_role / secret key कभी भी index.html, app.js, config.js या GitHub में न डालें।
- Admin access का असली नियंत्रण Supabase Auth + admins table + RLS policies करती हैं।
- Admin password किसी source file में न लिखें।
- अपना Admin email/password किसी के साथ साझा न करें।

STEP 5 — Netlify पर deploy
1. https://app.netlify.com खोलें।
2. Add new project > Import an existing project चुनें।
3. GitHub चुनें और BOOKS repository select करें।
4. Build command खाली रखें।
5. Publish directory में . (dot) लिखें।
6. Deploy दबाएँ।
7. GitHub में बदलाव commit करने पर Netlify site अपने आप update हो सकती है।

यदि repository में ZIP upload किया है:
पहले ZIP को extract करें और उसके अंदर की files repository के root में upload करें।
ZIP को सिर्फ repository में रख देने से website deploy नहीं होगी।

STEP 6 — Test
1. Website खोलें। Public visitors बिना login किताबें देख सकते हैं।
2. Admin button दबाएँ और Admin credentials से login करें।
3. Add a book में title, license details और PDF भरें।
4. Save book करें।
5. Logout करके public library में book देखें और PDF खोलें।

PDF सीमाएँ:
- अभी अधिकतम PDF size 30 MB है।
- PDF private storage में रखी जाती है और पढ़ने के लिए 1 घंटे का signed URL बनता है।
- इस starter में PDF reader browser के built-in viewer में खुलता है; advanced in-page PDF.js reader बाद में जोड़ा जा सकता है।
- Book delete करने पर uploaded storage file अपने आप delete नहीं होती; storage cleanup बाद के version में जोड़ा जा सकता है।

वर्तमान starter में शामिल:
- Public book listing, search, language/category filter
- Admin login, admin-only dashboard
- Books add/edit/delete/publish-hide
- PDF upload and signed reading link
- Homepage name/tagline/contact/social links settings
- Hindi/English interface switch

अभी शामिल नहीं:
- Advanced PDF.js controls
- Admin-managed homepage section builder / banner image uploader
- Analytics dashboard, audit logs, database backups automation
- Password reset UI
इन सुविधाओं को अगले चरणों में जोड़ा जा सकता है।

Footer credit: Made by MAYANK CHAHAR
