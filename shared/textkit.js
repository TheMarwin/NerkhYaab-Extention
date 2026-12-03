/*!
 * نرخ‌یاب هوشمند — موتور متنی: نرمال‌سازی فارسی، تمیزسازی عنوان،
 * استخراج برند و کد مدل، تشخیص دسته‌بندی، رنگ و امتیازدهی تطابق (Relevance Scorer)
 * سازنده: محمد سیدمحمدی
 */
(function (g) {
  'use strict';
  const NY = (g.NY = g.NY || {});
  const T = (NY.text = {});

  /* ================= نرمال‌سازی ================= */
  const FA = '۰۱۲۳۴۵۶۷۸۹';
  const AR = '٠١٢٣٤٥٦٧٨٩';
  T.toEnDigits = (s) =>
    String(s == null ? '' : s)
      .replace(/[۰-۹]/g, (d) => String(FA.indexOf(d)))
      .replace(/[٠-٩]/g, (d) => String(AR.indexOf(d)));

  T.toFaDigits = (s) => String(s).replace(/[0-9]/g, (d) => FA[+d]);

  T.normalize = function (s) {
    return T.toEnDigits(s)
      .replace(/[يى]/g, 'ی')
      .replace(/ك/g, 'ک')
      .replace(/ة/g, 'ه')
      .replace(/[أإٱآ]/g, 'ا')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ی')
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
      .replace(/[\u200c\u200d\u200e\u200f\u00a0\u2009\u202f]/g, ' ')
      .replace(/[٬,]/g, ' , ')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
  };

  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  /** الگوی «کل کلمه» سازگار با فارسی (\b در JS برای فارسی کار نمی‌کند) */
  T.wordRe = (phrase, flags) =>
    new RegExp('(?<![\\p{L}\\p{N}])' + esc(phrase).replace(/ /g, '\\s+') + '(?![\\p{L}\\p{N}])', (flags == null ? 'g' : flags) + 'u');

  /* ================= برندها ================= */
  // k: کلید کانونیکال، en/fa: نام نمایشی، a: نام‌های جایگزین، lines: خطوط محصولی که برند را مشخص می‌کنند، weak: کلمه رایج (برای جریمه برند متفاوت استفاده نشود)
  T.BRANDS = [
    { k: 'apple', en: 'Apple', fa: 'اپل', a: ['apple'], lines: ['iphone', 'ipad', 'macbook', 'airpods', 'imac', 'applewatch'] },
    { k: 'samsung', en: 'Samsung', fa: 'سامسونگ', a: ['samsung'], lines: ['galaxy'] },
    { k: 'xiaomi', en: 'Xiaomi', fa: 'شیائومی', a: ['شیایومی', 'شیامی', 'xiaomi', 'mi', 'میجیا', 'mijia'], lines: ['redmi', 'poco'] },
    { k: 'huawei', en: 'Huawei', fa: 'هواوی', a: ['huawei'] },
    { k: 'honor', en: 'Honor', fa: 'آنر', a: ['honor', 'انر'] },
    { k: 'nokia', en: 'Nokia', fa: 'نوکیا', a: ['nokia'] },
    { k: 'motorola', en: 'Motorola', fa: 'موتورولا', a: ['motorola'] },
    { k: 'realme', en: 'Realme', fa: 'ریلمی', a: ['realme'] },
    { k: 'oneplus', en: 'OnePlus', fa: 'وان پلاس', a: ['oneplus', 'وانپلاس'] },
    { k: 'google', en: 'Google', fa: 'گوگل', a: ['google'], lines: ['pixel'] },
    { k: 'sony', en: 'Sony', fa: 'سونی', a: ['sony'], lines: ['playstation'] },
    { k: 'lg', en: 'LG', fa: 'ال جی', a: ['lg', 'الجی'] },
    { k: 'asus', en: 'Asus', fa: 'ایسوس', a: ['asus', 'rog'] },
    { k: 'lenovo', en: 'Lenovo', fa: 'لنوو', a: ['lenovo', 'thinkpad', 'ideapad', 'legion'] },
    { k: 'hp', en: 'HP', fa: 'اچ پی', a: ['hp', 'اچپی'] },
    { k: 'dell', en: 'Dell', fa: 'دل', a: ['dell'] },
    { k: 'acer', en: 'Acer', fa: 'ایسر', a: ['acer'] },
    { k: 'msi', en: 'MSI', fa: 'ام اس آی', a: ['msi', 'ام اس ای'] },
    { k: 'microsoft', en: 'Microsoft', fa: 'مایکروسافت', a: ['microsoft'], lines: ['xbox', 'surface'] },
    { k: 'anker', en: 'Anker', fa: 'انکر', a: ['anker', 'انکور', 'soundcore', 'ساندکور', 'ساند کور'] },
    { k: 'jbl', en: 'JBL', fa: 'جی بی ال', a: ['jbl', 'جی بی ای ال'] },
    { k: 'beats', en: 'Beats', fa: 'بیتس', a: ['beats'] },
    { k: 'bose', en: 'Bose', fa: 'بوز', a: ['bose'] },
    { k: 'sennheiser', en: 'Sennheiser', fa: 'سنهایزر', a: ['sennheiser'] },
    { k: 'edifier', en: 'Edifier', fa: 'ادیفایر', a: ['edifier'] },
    { k: 'qcy', en: 'QCY', fa: 'کیو سی وای', a: ['qcy'] },
    { k: 'haylou', en: 'Haylou', fa: 'هایلو', a: ['haylou'] },
    { k: 'baseus', en: 'Baseus', fa: 'باسئوس', a: ['baseus', 'باسیوس', 'بیسوس'] },
    { k: 'ugreen', en: 'Ugreen', fa: 'یوگرین', a: ['ugreen'] },
    { k: 'tsco', en: 'TSCO', fa: 'تسکو', a: ['tsco'] },
    { k: 'xvision', en: 'X.Vision', fa: 'ایکس ویژن', a: ['xvision', 'x.vision'] },
    { k: 'logitech', en: 'Logitech', fa: 'لاجیتک', a: ['logitech'] },
    { k: 'tplink', en: 'TP-Link', fa: 'تی پی لینک', a: ['tplink', 'tp-link'] },
    { k: 'dlink', en: 'D-Link', fa: 'دی لینک', a: ['dlink', 'd-link'] },
    { k: 'canon', en: 'Canon', fa: 'کانن', a: ['canon'] },
    { k: 'nikon', en: 'Nikon', fa: 'نیکون', a: ['nikon'] },
    { k: 'amazfit', en: 'Amazfit', fa: 'امیزفیت', a: ['amazfit', 'امازفیت'] },
    { k: 'garmin', en: 'Garmin', fa: 'گارمین', a: ['garmin'] },
    { k: 'kingston', en: 'Kingston', fa: 'کینگستون', a: ['kingston'] },
    { k: 'sandisk', en: 'SanDisk', fa: 'سن دیسک', a: ['sandisk', 'سندیسک'] },
    { k: 'westerndigital', en: 'WD', fa: 'وسترن دیجیتال', a: ['wd', 'western digital'] },
    { k: 'seagate', en: 'Seagate', fa: 'سیگیت', a: ['seagate'] },
    { k: 'adata', en: 'ADATA', fa: 'ای دیتا', a: ['adata'] },
    { k: 'transcend', en: 'Transcend', fa: 'ترنسند', a: ['transcend'] },
    { k: 'philips', en: 'Philips', fa: 'فیلیپس', a: ['philips'] },
    { k: 'bosch', en: 'Bosch', fa: 'بوش', a: ['bosch'] },
    { k: 'tefal', en: 'Tefal', fa: 'تفال', a: ['tefal'] },
    { k: 'moulinex', en: 'Moulinex', fa: 'مولینکس', a: ['moulinex'] },
    { k: 'braun', en: 'Braun', fa: 'براون', a: ['braun'] },
    { k: 'panasonic', en: 'Panasonic', fa: 'پاناسونیک', a: ['panasonic'] },
    { k: 'delonghi', en: 'DeLonghi', fa: 'دلونگی', a: ['delonghi'] },
    { k: 'kenwood', en: 'Kenwood', fa: 'کنوود', a: ['kenwood'] },
    { k: 'gplus', en: 'G Plus', fa: 'جی پلاس', a: ['gplus', 'g plus'] },
    { k: 'snowa', en: 'Snowa', fa: 'اسنوا', a: ['snowa'] },
    { k: 'pakshoma', en: 'Pakshoma', fa: 'پاکشوما', a: ['pakshoma'] },
    { k: 'nivea', en: 'Nivea', fa: 'نیوا', a: ['nivea', 'نیوآ'] },
    { k: 'loreal', en: "L'Oreal", fa: 'لورال', a: ['loreal', "l'oreal", 'لورآل', 'لوریال'] },
    { k: 'cinere', en: 'Cinere', fa: 'سینره', a: ['cinere'] },
    { k: 'garnier', en: 'Garnier', fa: 'گارنیر', a: ['garnier'] },
    { k: 'neutrogena', en: 'Neutrogena', fa: 'نوتروژنا', a: ['neutrogena'] },
    { k: 'cerave', en: 'CeraVe', fa: 'سراوی', a: ['cerave'] },
    { k: 'larocheposay', en: 'La Roche-Posay', fa: 'لاروش پوزای', a: ['la roche posay', 'la roche-posay', 'لا روش پوزای'] },
    { k: 'bioderma', en: 'Bioderma', fa: 'بایودرما', a: ['bioderma'] },
    { k: 'eucerin', en: 'Eucerin', fa: 'اوسرین', a: ['eucerin'] },
    { k: 'vichy', en: 'Vichy', fa: 'ویشی', a: ['vichy'] },
    { k: 'maybelline', en: 'Maybelline', fa: 'میبلین', a: ['maybelline'] },
    { k: 'essence', en: 'Essence', fa: 'اسنس', a: ['essence'], weak: true },
    { k: 'oralb', en: 'Oral-B', fa: 'اورال بی', a: ['oral-b', 'oralb', 'oral b'] },
    { k: 'colgate', en: 'Colgate', fa: 'کلگیت', a: ['colgate'] },
    { k: 'pril', en: 'Pril', fa: 'پریل', a: ['pril'] },
    { k: 'golrang', en: 'Golrang', fa: 'گلرنگ', a: ['golrang'] },
    { k: 'pakvash', en: 'Pakvash', fa: 'پاکوش', a: ['pakvash'] },
    { k: 'softlan', en: 'Softlan', fa: 'سافتلن', a: ['softlan'] },
    { k: 'dove', en: 'Dove', fa: 'داو', a: ['dove'] },
    { k: 'rexona', en: 'Rexona', fa: 'رکسونا', a: ['rexona'] },
    { k: 'pantene', en: 'Pantene', fa: 'پنتن', a: ['pantene'] },
    { k: 'schwarzkopf', en: 'Schwarzkopf', fa: 'شوارتسکف', a: ['schwarzkopf'] },
    { k: 'eveline', en: 'Eveline', fa: 'اولاین', a: ['eveline'] },
    { k: 'eurhovital', en: 'Eurho Vital', fa: 'یوروویتال', a: ['eurho vital', 'eurhovital', 'یورو ویتال'] },
    { k: 'naturemade', en: 'Nature Made', fa: 'نیچر مید', a: ['nature made'] },
    { k: 'adidas', en: 'Adidas', fa: 'آدیداس', a: ['adidas', 'ادیداس'] },
    { k: 'nike', en: 'Nike', fa: 'نایکی', a: ['nike', 'نایک'] },
    { k: 'puma', en: 'Puma', fa: 'پوما', a: ['puma'] },
    { k: 'reebok', en: 'Reebok', fa: 'ریباک', a: ['reebok'] },
    { k: 'skechers', en: 'Skechers', fa: 'اسکچرز', a: ['skechers'] },
    { k: 'newbalance', en: 'New Balance', fa: 'نیوبالانس', a: ['new balance', 'نیو بالانس'] },
    { k: 'lcwaikiki', en: 'LC Waikiki', fa: 'ال سی وایکیکی', a: ['lc waikiki', 'lcw', 'السی وایکیکی'] },
    { k: 'defacto', en: 'DeFacto', fa: 'دفکتو', a: ['defacto', 'دیفکتو'] },
    { k: 'zara', en: 'Zara', fa: 'زارا', a: ['zara'] },
    { k: 'mango', en: 'Mango', fa: 'مانگو', a: ['mango'] },
    { k: 'casio', en: 'Casio', fa: 'کاسیو', a: ['casio'] },
    { k: 'prime', en: 'Prime', fa: 'پریم', a: [], weak: true }
  ];

  /* ================= مترادف‌ها و واژه‌نامه کانونیکال ================= */
  // عبارات چندکلمه‌ای → یک توکن (پیش از توکن‌سازی اعمال می‌شود)
  const PHRASES = [
    ['بی سیم', 'wireless'], ['هندز فری', 'headphone'], ['هد فون', 'headphone'], ['ایر پاد', 'airpods'], ['ایر پادز', 'airpods'],
    ['تایپ سی', 'typec'], ['type c', 'typec'], ['type-c', 'typec'], ['usb-c', 'typec'], ['usb c', 'typec'],
    ['لپ تاپ', 'laptop'], ['نوت بوک', 'laptop'], ['ساعت هوشمند', 'smartwatch'], ['مچ بند هوشمند', 'smartband'], ['دستبند هوشمند', 'smartband'],
    ['پاور بانک', 'powerbank'], ['شارژر همراه', 'powerbank'], ['شارژر همراه', 'powerbank'], ['تی شرت', 'tshirt'], ['t shirt', 'tshirt'], ['t-shirt', 'tshirt'],
    ['تلفن همراه', 'phone'], ['گوشی موبایل', 'phone'], ['گوشی هوشمند', 'phone'], ['کرم پودر', 'foundation'], ['ضد آفتاب', 'sunscreen'], ['ضد افتاب', 'sunscreen'],
    ['مرطوب کننده', 'moisturizer'], ['آبرسان', 'moisturizer'], ['رز گلد', 'rosegold'], ['ویتامین سی', 'vitamin c'], ['ویتامین دی', 'vitamin d'],
    ['ویتامین ای', 'vitamin e'], ['ویتامین ب', 'vitamin b'], ['ویتامین بی', 'vitamin b'], ['ویتامین کا', 'vitamin k'], ['مولتی ویتامین', 'multivitamin'],
    ['پلی استیشن', 'playstation'], ['ایکس باکس', 'xbox'], ['اپل واچ', 'applewatch'], ['apple watch', 'applewatch'], ['مک بوک', 'macbook'],
    ['حذف نویز', 'anc'], ['نویز کنسلینگ', 'anc'], ['noise cancelling', 'anc'], ['هارد اکسترنال', 'externalhdd'], ['فلش مموری', 'flash'],
    ['کارت حافظه', 'memorycard'], ['مایع دستشویی', 'handwash'], ['مایع ظرفشویی', 'dishwash'], ['ادو پرفیوم', 'edp'], ['ادو تویلت', 'edt'],
    ['eau de parfum', 'edp'], ['eau de toilette', 'edt'], ['اف ای', 'fe'], ['صفحه کلید', 'keyboard']
  ];
  // تک‌کلمه‌ای‌ها (پس از توکن‌سازی)
  const SYN = {
    هدفون: 'headphone', هندزفری: 'headphone', ایرباد: 'headphone', ایربادز: 'headphone', هدست: 'headphone', هندفری: 'headphone',
    earbud: 'headphone', earbuds: 'headphone', earphone: 'headphone', earphones: 'headphone', headphone: 'headphone', headphones: 'headphone', headset: 'headphone', handsfree: 'headphone',
    بلوتوثی: 'wireless', بلوتوث: 'wireless', بیسیم: 'wireless', bluetooth: 'wireless', wireless: 'wireless',
    سی: 'c', مایع: 'wash', شستشو: 'wash', شستشوی: 'wash', شوینده: 'wash', wash: 'wash',
    پریم: 'prime', ویتامین: 'vitamin', vitamins: 'vitamin',
    گوشی: 'phone', موبایل: 'phone', smartphone: 'phone', mobile: 'phone',
    لپتاپ: 'laptop', notebook: 'laptop', تبلت: 'tablet', tab: 'tablet',
    اسپیکر: 'speaker', بلندگو: 'speaker', پاوربانک: 'powerbank', شارژر: 'charger', adapter: 'charger', آداپتور: 'charger',
    تلویزیون: 'tv', television: 'tv', ماوس: 'mouse', موس: 'mouse', کیبورد: 'keyboard',
    عطر: 'perfume', ادکلن: 'perfume', ادوپرفیوم: 'edp', perfume: 'perfume', cologne: 'perfume',
    شامپو: 'shampoo', کرم: 'cream', سرم: 'serum', ماسک: 'mask', تیشرت: 'tshirt', کتانی: 'sneaker', اسنیکر: 'sneaker', sneakers: 'sneaker',
    کتاب: 'book', books: 'book',
    // آوانگاری خطوط محصول و پسوندهای مدل
    گلکسی: 'galaxy', آیفون: 'iphone', ایفون: 'iphone', آیپد: 'ipad', ایپد: 'ipad', ایرپاد: 'airpods', ایرپادز: 'airpods', airpod: 'airpods',
    ردمی: 'redmi', پوکو: 'poco', پیکسل: 'pixel', مکبوک: 'macbook',
    پرو: 'pro', مکس: 'max', پلاس: 'plus', اولترا: 'ultra', الترا: 'ultra', لایت: 'lite', مینی: 'mini', نوت: 'note', اس: 's',
    // رنگ‌ها (برای عدم جریمه)
    مشکی: 'black', سیاه: 'black', سفید: 'white'
  };
  // واحدها/مشخصات پس از عدد → توکن یکپارچه (256 گیگابایت → 256gb)
  const UNIT_RULES = [
    [/(\d+(?:\.\d+)?)\s*(?:گیگابایت|گیگ|گیگا بایت|gb)(?![\p{L}])/giu, '$1gb'],
    [/(\d+(?:\.\d+)?)\s*(?:ترابایت|ترا بایت|tb)(?![\p{L}])/giu, '$1tb'],
    [/(\d+(?:\.\d+)?)\s*(?:میلی\s*لیتر|میلیلیتر|ml)(?![\p{L}])/giu, '$1ml'],
    [/(\d+(?:\.\d+)?)\s*(?:لیتر|lit|l)(?![\p{L}])/giu, '$1l'],
    [/(\d+(?:\.\d+)?)\s*(?:کیلوگرم|کیلو|kg)(?![\p{L}])/giu, '$1kg'],
    [/(\d+(?:\.\d+)?)\s*(?:گرمی|گرم)(?![\p{L}])/giu, '$1g'],
    [/(\d{2,}(?:\.\d+)?|\d+\.\d+)\s*(?:gr|g)(?![\p{L}])/giu, '$1g'],
    [/(\d+(?:\.\d+)?)\s*(?:میلی\s*گرم|mg)(?![\p{L}])/giu, '$1mg'],
    [/(\d+)\s*(?:عددی|عدد|تایی|pcs|pc)(?![\p{L}])/giu, '$1pcs'],
    [/(\d+)\s*(?:میلی\s*آمپر\s*ساعت|میلی\s*امپر\s*ساعت|mah)(?![\p{L}])/giu, '$1mah'],
    [/(\d+)\s*(?:وات|w)(?![\p{L}])/giu, '$1w'],
    [/(\d+(?:\.\d+)?)\s*(?:اینچ|inch|in)(?![\p{L}])/giu, '$1inch'],
    [/(\d+)\s*(?:قرص|کپسول|سافت\s*ژل|tablets?|caps(?:ules)?|softgels?)(?![\p{L}])/giu, '$1caps']
  ];
  const SPEC_KIND = (t) => {
    const m = /^(\d+(?:\.\d+)?)(gb|tb|ml|l|kg|g|mg|pcs|mah|w|inch|caps)$/.exec(t);
    if (!m) return null;
    let kind = m[2];
    let v = parseFloat(m[1]);
    if (kind === 'tb') { kind = 'gb'; v *= 1024; }
    if (kind === 'l') { kind = 'ml'; v *= 1000; }
    if (kind === 'kg') { kind = 'g'; v *= 1000; }
    return { kind, v };
  };

  const STOP = new Set(('مدل model با و به از در برای همراه به‌همراه دارای قابلیت اصل اصلی اورجینال original جدید new ویژه سری series نسخه version edition ' +
    'گارانتی ضمانت ارسال رایگان فوری تخفیف پک بسته عددی عدد مناسب نوع طرح کد code the for and of a an with by ای های ها تا یک مجموعه ست ' +
    'مخصوص جهت اثر نوشته ترجمه انتشارات نشر رنگ color colour سایز size کالا محصول اورجینال‌ ایرانی خارجی وارداتی شرکتی پلمپ hd اینچی ' +
    'گرمی میلی لیتری عددی بسته‌ای فعال درگاه قابل شارژ باتری ساعت تا تا٬ حدود دو تک سیم کارت ظرفیت رم ram').split(/\s+/));

  // لوازم جانبی سخت (همیشه فیلتر می‌شوند اگر در عنوان اصلی نباشند)
  const ACC_HARD = ['قاب', 'کاور', 'گلس', 'محافظ', 'بند', 'کیف', 'استند', 'برچسب', 'اسکین', 'هولدر', 'لایف پروف', 'ضربه گیر', 'جاسوییچی',
    'case', 'cover', 'glass', 'protector', 'strap', 'band', 'skin', 'holder', 'sleeve', 'pouch', 'sticker', 'tempered'];
  // لوازم جانبی نرم (فقط جریمه)
  const ACC_SOFT = ['شارژر', 'charger', 'کابل', 'cable', 'پایه', 'یدکی', 'لوازم جانبی', 'جانبی', 'سری یدک', 'کیس', 'پد', 'replacement', 'tips', 'سری'];

  // پسوندهای تمایز مدل
  const QUALIFIERS = new Set(['pro', 'max', 'plus', 'ultra', 'lite', 'mini', 'fe', 'se', 'nc', 'neo', 'edge', 'air', 'slim', 'turbo', 'prime', 'go', 'ii', 'iii', 'iv', 's', 'x', 'r', 'e', 'anc']);
  const SHORT_CODE_RE = /^[A-Z]{2}$/; // NC، FE، SE (فقط دو حرف بزرگ)
  const REGION_CODES = new Set(['zaa', 'zad', 'zab', 'zp', 'ch', 'll', 'kh', 'ja', 'za', 'hn', 'eu', 'us', 'uk', 'me', 'ds', 'ss', 'dual', 'global', 'vn', 'in']);

  // توکن‌های فنی که کد مدل نیستند
  const STOP_ACR = new Set(['usb', 'anc', 'enc', 'tws', 'led', 'lcd', 'oled', 'amoled', 'hdr', 'hd', 'fhd', 'uhd', 'qhd', 'nfc', 'gps', 'ram', 'rom', 'ssd', 'hdd',
    'lte', 'sim', 'esim', 'rgb', 'ai', 'pd', 'qc', 'aux', 'dc', 'ac', 'mfi', 'ce', 'oem', 'cpu', 'gpu', 'ios', 'android', 'windows', 'dual', 'typec', 'type', 'wifi', 'wi-fi',
    'bluetooth', 'wireless', 'gaming', 'true', 'stereo', 'bass', 'magsafe', 'smart', 'mini', 'original', 'global', 'version', 'rom', 'tv']);
  const SPEC_RES = [
    /^\d+(?:[.,/]\d+)*$/,                                                   // عدد خالص (وزن، حجم، سال...)
    /^\d+(?:\.\d+)?(?:mah|mh|wh|kw|w|v|a|ma|gb|tb|mb|kb|g|gr|kg|mg|mcg|iu|ml|l|lit|cc|mm|cm|m|km|in|inch|hz|khz|mhz|ghz|db|k|p|fps|x|mp|nm|rpm|bar|pcs|pc|ft|oz|lb|caps|tabs?|softgels?|"|t)$/i,
    /^ip[x\d]\d$/i, /^(?:lp)?g?ddr\d+x?$/i, /^[2-6]g$/i, /^bt?\d+(?:\.\d+)?$/i, /^v\d+(?:\.\d+)*$/i, /^\d+(?:\.\d+)?x$/i,
    /^wi-?fi\d+e?$/i, /^h\.?26[45]$/i, /^usb[-]?(?:[a-c]|\d(?:\.\d)?)?$/i, /^type[-]?c$/i, /^\d+-\d+$/, /^pd\d+w?$/i, /^qc\d(?:\.\d)?$/i, /^x\d{2,}$/i
  ];
  T.isSpecToken = (tok) => {
    const t = String(tok).toLowerCase().replace(/[.\-]+$/, '');
    if (!t) return true;
    if (STOP_ACR.has(t)) return true;
    return SPEC_RES.some((r) => r.test(t));
  };
  const hasLetter = (t) => /[a-z]/i.test(t);
  const hasDigit = (t) => /\d/.test(t);
  const isLatinish = (t) => /^[A-Za-z0-9][A-Za-z0-9\-+./]*$/.test(t);
  const isLatinWord = (t) => /^[A-Za-z][A-Za-z\-+]*$/.test(t);
  T.isCodeToken = (t) => isLatinish(t) && hasLetter(t) && hasDigit(t) && !T.isSpecToken(t);

  /* ---------- نقشه‌های جست‌وجوی سریع ---------- */
  const BRAND_BY_ALIAS = new Map();
  const BRAND_BY_KEY = new Map();
  const LINE_TO_BRAND = new Map();
  for (const b of T.BRANDS) {
    BRAND_BY_KEY.set(b.k, b);
    for (const a of [b.k, b.fa, b.en, ...(b.a || [])]) {
      const n = T.normalize(a);
      if (n) BRAND_BY_ALIAS.set(n, b);
    }
    for (const l of b.lines || []) LINE_TO_BRAND.set(l, b);
  }
  // آلیاس‌های چندکلمه‌ای برند → عبارت
  const BRAND_PHRASES = [];
  for (const [alias, b] of BRAND_BY_ALIAS) if (alias.includes(' ') || alias.includes('-') || alias.includes('.') || alias.includes("'")) BRAND_PHRASES.push([alias, b.k]);
  const ALL_PHRASES = PHRASES.map(([p, r]) => [T.normalize(p), r]).concat(BRAND_PHRASES)
    .sort((a, b) => b[0].length - a[0].length)
    .map(([p, r]) => [T.wordRe(p), ' ' + r + ' ']);
  const NORM_SYN = new Map(Object.entries(SYN).map(([k, v]) => [T.normalize(k), v]));
  const ACC_HARD_N = ACC_HARD.map((w) => [T.normalize(w), T.wordRe(T.normalize(w), '')]);
  const ACC_SOFT_N = ACC_SOFT.map((w) => [T.normalize(w), T.wordRe(T.normalize(w), '')]);

  /** متن کانونیکال: نرمال + مترادف + یکپارچه‌سازی واحدها */
  T.canon = function (s) {
    let t = T.normalize(s)
      .replace(/([a-z0-9])([\u0600-\u06FF])/g, '$1 $2')
      .replace(/([\u0600-\u06FF])([a-z0-9])/g, '$1 $2');
    for (const [re, rep] of UNIT_RULES) t = t.replace(re, rep);
    for (const [re, rep] of ALL_PHRASES) t = t.replace(re, rep);
    const toks = t.match(/[a-z0-9]+(?:[.\-+'][a-z0-9]+)*|[\u0600-\u06FF]+/g) || [];
    const out = [];
    for (const tok of toks) {
      const syn = NORM_SYN.get(tok);
      if (syn) { out.push(...syn.split(' ')); continue; }
      const b = BRAND_BY_ALIAS.get(tok);
      if (b) { out.push(b.k); continue; }
      out.push(tok);
    }
    return out.join(' ');
  };
  T.tokens = (s) => T.canon(s).split(' ').filter(Boolean);

  /* ================= برند ================= */
  T.detectBrand = function (text, hint) {
    if (hint) {
      const hb = BRAND_BY_ALIAS.get(T.normalize(hint));
      if (hb) return hb;
    }
    const toks = T.tokens(text);
    for (const t of toks) { const b = BRAND_BY_KEY.get(t); if (b && !b.weak) return b; }
    for (const t of toks) { const b = LINE_TO_BRAND.get(t); if (b) return b; }
    if (hint) return { k: T.normalize(hint).replace(/\s+/g, ''), en: hint, fa: hint, a: [], custom: true };
    return null;
  };
  const isBrandWord = (t) => BRAND_BY_ALIAS.has(T.normalize(t));

  /* ================= توکن‌سازی خام (حفظ حروف بزرگ برای نمایش) ================= */
  T.rawTokens = (s) =>
    T.toEnDigits(s)
      .replace(/[\u200c\u00a0]/g, ' ')
      .replace(/([A-Za-z0-9])([\u0600-\u06FF])/g, '$1 $2')
      .replace(/([\u0600-\u06FF])([A-Za-z0-9])/g, '$1 $2')
      .split(/[\s,،؛;:|()[\]{}«»"“”'’!؟?*]+/)
      .map((t) => t.replace(/^[.\-+/]+|[.\-+/]+$/g, ''))
      .filter(Boolean);

  /* ================= استخراج کد مدل ================= */
  function modelFromRun(run) {
    // ترکیب «کلمه لاتین + عدد» (iPhone 15، Note 13) به یک کد
    const r = [];
    for (let i = 0; i < run.length; i++) {
      const t = run[i];
      if (isLatinWord(t) && !QUALIFIERS.has(t.toLowerCase()) && !STOP_ACR.has(t.toLowerCase()) && !isBrandWord(t) &&
          /^\d{1,4}$/.test(run[i + 1] || '') && !T.isSpecToken(t + run[i + 1])) {
        r.push({ t: t + ' ' + run[i + 1], code: true });
        i++;
        continue;
      }
      r.push({ t, code: T.isCodeToken(t) });
    }
    const ci = r.findIndex((x) => x.code);
    if (ci < 0) return null;
    const core = [r[ci].t];
    const quals = [];
    let line = null;
    // کلمه خط محصول قبل از کد (Galaxy S24 → line=Galaxy)
    if (ci > 0 && isLatinWord(r[ci - 1].t) && !isBrandWord(r[ci - 1].t) && !T.isSpecToken(r[ci - 1].t)) line = r[ci - 1].t;
    for (let j = ci + 1; j < r.length && core.length < 4; j++) {
      const t = r[j].t;
      const lc = t.toLowerCase();
      if (r[j].code) break; // کد دوم → کد جایگزین
      if (REGION_CODES.has(lc)) break;
      if (QUALIFIERS.has(lc) || (SHORT_CODE_RE.test(t) && !STOP_ACR.has(lc))) { core.push(t); quals.push(lc); continue; }
      break;
    }
    return { core, quals, line, codeIndex: ci, all: r };
  }

  /**
   * استخراج برند + کد مدل دقیق از عنوان طولانی تبلیغاتی.
   * @returns {{text:string, code:string, tokens:string[], quals:string[], line:?string, alt:string[]}|null}
   */
  const TRANSLIT = { 'ردمی': 'Redmi', 'نوت': 'Note', 'پرو': 'Pro', 'گلکسی': 'Galaxy', 'آیفون': 'iPhone', 'ایفون': 'iPhone', 'اولترا': 'Ultra', 'الترا': 'Ultra',
    'پلاس': 'Plus', 'مکس': 'Max', 'لایت': 'Lite', 'مینی': 'Mini', 'پوکو': 'Poco', 'پیکسل': 'Pixel', 'آیپد': 'iPad', 'ایرپاد': 'AirPods', 'ایرپادز': 'AirPods', 'تب': 'Tab' };
  const translit = (toks) => {
    const out = toks.map((t) => TRANSLIT[t] || t);
    // «اس ۲۴» → «S24» فقط وقتی پس از آن عدد بیاید
    for (let i = 0; i < out.length - 1; i++) if ((out[i] === 'اس' || out[i] === 'ای' || out[i] === 'ام') && /^\d{1,3}$/.test(out[i + 1])) { out[i] = { 'اس': 'S', 'ای': 'A', 'ام': 'M' }[out[i]] + out[i + 1]; out.splice(i + 1, 1); }
    return out;
  };
  T.extractModel = function (title, extra) {
    const toks = translit(T.rawTokens(title));
    let run = null;
    // ۱) پس از «مدل» / model
    const mi = toks.findIndex((t) => /^(مدل|model|سری|series|کد)$/i.test(t));
    if (mi >= 0) {
      run = [];
      for (let i = mi + 1; i < toks.length && run.length < 8; i++) {
        if (isLatinish(toks[i])) { if (!isBrandWord(toks[i])) run.push(toks[i]); } else break;
      }
    }
    let res = run && run.length ? modelFromRun(run) : null;
    // ۲) اجراهای متوالی لاتین در عنوان
    if (!res) {
      const runs = [];
      let cur = [];
      for (const t of toks) {
        if (isLatinish(t)) { if (!isBrandWord(t)) cur.push(t); } else if (cur.length) { runs.push(cur); cur = []; }
      }
      if (cur.length) runs.push(cur);
      for (const rr of runs) { res = modelFromRun(rr); if (res) break; }
    }
    // ۳) عنوان انگلیسی (مثلاً title_en دیجی‌کالا)
    if (!res && extra) return T.extractModel(extra);
    if (!res) return null;
    const alt = [];
    const seen = new Set(res.core.map((x) => x.toLowerCase()));
    for (const t of toks) {
      if (T.isCodeToken(t) && !seen.has(t.toLowerCase()) && !res.core.join(' ').toLowerCase().includes(t.toLowerCase())) { alt.push(t); seen.add(t.toLowerCase()); }
    }
    if (extra) for (const t of T.rawTokens(extra)) if (T.isCodeToken(t) && !seen.has(t.toLowerCase())) { alt.push(t); seen.add(t.toLowerCase()); }
    const text = res.core.join(' ');
    return {
      text,
      code: res.core[0],
      tokens: T.canon(text).split(' '),
      quals: res.quals,
      line: res.line,
      alt: alt.slice(0, 4)
    };
  };

  /** الگوی تطابق مدل با جداکننده‌های اختیاری و مرز عددی/حرفی */
  T.modelRegex = function (text) {
    const parts = T.canon(text).split(' ').filter(Boolean).map((p) => p.split(/[-.+]|(?<=[a-z])(?=\d)|(?<=\d)(?=[a-z])/).filter(Boolean).map(esc).join('[\\s\\-_/.]*'));
    if (!parts.length) return null;
    return new RegExp('(?<![a-z0-9])' + parts.join('[\\s\\-_/.]*') + '(?![a-z0-9])');
  };

  /* ================= تمیزسازی عنوان ================= */
  const CUT_RE = /\s*(?:[،,|؛;]|\s[-–—]\s|\(|\s(?:با|همراه|به همراه|دارای|مجهز به|مناسب|قابلیت|ظرفیت|دو سیم|تک سیم|اثر|نوشته|ترجمه|نشر|انتشارات|به قلم|with|for)\s|\s\+\s)/;
  T.cleanTitle = function (title) {
    let t = T.toEnDigits(String(title || '')).replace(/[\u200c]/g, '\u200c').replace(/\s+/g, ' ').trim();
    t = t.replace(/^(?:خرید(?:\s+و\s+قیمت)?|قیمت(?:\s+و\s+خرید)?|مشخصات(?:\s+و\s+قیمت)?)\s+/, '');
    t = t.replace(/\s*[|\-–]\s*(?:دیجی ?کالا|digikala|ترب|torob|فروشگاه.*)$/i, '');
    let head = t;
    for (let guard = 0; guard < 3; guard++) {
      const m = CUT_RE.exec(head.slice(1));
      if (!m) break;
      const cand = head.slice(0, m.index + 1).trim();
      if (cand.split(/\s+/).length >= 2) { head = cand; break; }
      head = head.slice(0, m.index + 1) + ' ' + head.slice(m.index + 1 + m[0].length);
    }
    head = head.replace(/^کتاب\s+/, '').replace(/\s+/g, ' ').trim();
    return head.length > 3 ? head : t;
  };

  /* ================= رنگ ================= */
  const COLOR_INDEX = [];
  for (const c of NY.COLORS || []) for (const a of c.alias) COLOR_INDEX.push([T.wordRe(T.normalize(a), ''), c]);
  COLOR_INDEX.sort((a, b) => b[0].source.length - a[0].source.length);
  T.colorInfo = function (name, hex) {
    const n = T.normalize(name || '');
    if (n) for (const [re, c] of COLOR_INDEX) if (re.test(n)) return { name: String(name).trim() || c.fa, key: c.fa, hex: hex || c.hex };
    if (name || hex) return { name: String(name || hex).trim(), key: String(name || hex).trim(), hex: hex || '#9aa0a6' };
    return null;
  };
  T.colorsInText = function (text) {
    const n = T.normalize(text || '');
    const out = [];
    for (const [re, c] of COLOR_INDEX) if (re.test(n) && !out.some((x) => x.key === c.fa)) out.push({ name: c.fa, key: c.fa, hex: c.hex });
    return out;
  };

  /* ================= دسته‌بندی ================= */
  const CAT_KW = {
    electronics: ['phone', 'laptop', 'tablet', 'headphone', 'speaker', 'charger', 'powerbank', 'smartwatch', 'smartband', 'tv', 'mouse', 'keyboard', 'airpods', 'iphone', 'galaxy', 'ipad', 'macbook', 'redmi', 'poco', 'pixel', 'xbox', '5g', 'gb', 'tb',
      'مانیتور', 'monitor', 'کامپیوتر', 'computer', 'کنسول', 'playstation', 'xbox', 'دوربین', 'camera', 'هارد', 'ssd', 'flash', 'memorycard', 'رم', 'پردازنده', 'گرافیک', 'مادربرد',
      'روتر', 'مودم', 'router', 'modem', 'پرینتر', 'printer', 'پروژکتور', 'کابل', 'cable', 'usb', 'typec', 'گیمینگ', 'gaming', 'هوشمند', 'دیجیتال', 'الکترونیک', 'باتری', 'هندزفری', 'کارت', 'externalhdd', 'anc', 'wireless'],
    beauty: ['cream', 'serum', 'shampoo', 'perfume', 'edp', 'edt', 'mask', 'foundation', 'sunscreen', 'moisturizer', 'vitamin', 'multivitamin', 'handwash',
      'رژ', 'ریمل', 'لوسیون', 'تونر', 'میسلار', 'آرایشی', 'ارایشی', 'بهداشتی', 'مکمل', 'قرص', 'کپسول', 'پروتئین', 'کراتین', 'امگا', 'دئودورانت', 'خمیردندان', 'خمیر', 'مسواک', 'ژل', 'نرم', 'لاک',
      'پوست', 'مو', 'صورت', 'بدن', 'ناخن', 'اسپری', 'رنگ مو', 'دارو', 'سلامت', 'پزشکی', 'فشارسنج', 'تب سنج', 'سشوار', 'اتو مو', 'ریش تراش', 'اپیلاتور', 'آبرسان', 'پودر', 'کانسیلر', 'سایه', 'خط چشم', 'بادی اسپلش', 'caps'],
    fashion: ['tshirt', 'sneaker', 'پیراهن', 'شلوار', 'جین', 'کت', 'شلوارک', 'دامن', 'مانتو', 'کفش', 'بوت', 'صندل', 'دمپایی', 'شال', 'روسری', 'کلاه', 'جوراب', 'لباس', 'هودی', 'سویشرت', 'ژاکت',
      'پلیور', 'کاپشن', 'پالتو', 'شومیز', 'تونیک', 'کمربند', 'عینک', 'ساعت مچی', 'مردانه', 'زنانه', 'بچگانه', 'دخترانه', 'پسرانه', 'آستین', 'یقه', 'پوشاک', 'نخی', 'کتان', 'shirt', 'jeans', 'dress', 'shoe', 'shoes', 'hoodie', 'jacket', 'کیف دستی', 'کوله'],
    books: ['book', 'رمان', 'داستان', 'نویسنده', 'مترجم', 'انتشارات', 'نشر', 'چاپ', 'گالینگور', 'شابک', 'isbn', 'دیوان', 'اشعار', 'شعر', 'novel', 'جلد', 'کتاب صوتی', 'مجله', 'لوازم التحریر', 'دفتر', 'خودکار', 'فرهنگ لغت'],
    general: ['یخچال', 'لباسشویی', 'ظرفشویی', 'جاروبرقی', 'جارو', 'اتو', 'مایکروویو', 'سرخ کن', 'چای ساز', 'قهوه ساز', 'همزن', 'مخلوط کن', 'آبمیوه گیری', 'بخاری', 'کولر', 'پنکه', 'قابلمه', 'ماهیتابه',
      'سرویس', 'قاشق', 'چنگال', 'مبل', 'فرش', 'پرده', 'لوستر', 'wash', 'dishwash', 'شوینده', 'دستمال', 'خوراکی', 'برنج', 'روغن', 'چای', 'قهوه', 'اسباب بازی', 'ابزار', 'دریل', 'باغبانی', 'خودرو', 'آشپزخانه', 'خانه', 'دکوری', 'ظروف']
  };
  const CAT_RE = {};
  for (const [cat, list] of Object.entries(CAT_KW)) CAT_RE[cat] = list.map((w) => [T.wordRe(T.normalize(w), ''), w.includes(' ') ? 2 : 1]);

  T.detectCategory = function (info) {
    const scores = { general: 0, electronics: 0, beauty: 0, fashion: 0, books: 0 };
    const add = (text, weight) => {
      if (!text) return;
      const c = T.canon(text);
      const n = T.normalize(text);
      for (const [cat, list] of Object.entries(CAT_RE)) for (const [re, w] of list) if (re.test(c) || re.test(n)) scores[cat] += w * weight;
    };
    add(info.title, 2);
    add((info.breadcrumbs || []).join(' '), 3);
    add(info.category, 3);
    add(info.titleEn, 1);
    if (info.hostCats && info.hostCats.length && !info.hostCats.includes('*')) for (const c of info.hostCats) scores[c] = (scores[c] || 0) + 2;
    let best = 'general';
    let bestScore = 0;
    for (const [k, v] of Object.entries(scores)) if (v > bestScore) { best = k; bestScore = v; }
    // «ساعت هوشمند» دیجیتال است نه پوشاک
    if (best === 'fashion' && /smartwatch|smartband/.test(T.canon(info.title || ''))) best = 'electronics';
    const total = Object.values(scores).reduce((a, b) => a + b, 0) || 1;
    return { id: best, confidence: Math.round((bestScore / total) * 100), scores };
  };

  /* ================= پروفایل محصول + ساخت کوئری ================= */
  T.buildProfile = function (p) {
    const title = p.title || '';
    const clean = T.cleanTitle(title);
    const brand = T.detectBrand(title + ' ' + (p.titleEn || ''), p.brand);
    const model = T.extractModel(clean, p.titleEn) || T.extractModel(title, p.titleEn);
    const canonClean = T.canon(clean);
    const canonFull = T.canon(title + ' ' + (p.titleEn || ''));
    const modelToks = new Set(model ? model.tokens : []);
    const brandToks = new Set(brand ? [brand.k] : []);
    const core = [];
    for (const t of canonClean.split(' ')) {
      if (!t || STOP.has(t) || modelToks.has(t) || brandToks.has(t) || core.includes(t)) continue;
      if (/^\d+$/.test(t) || SPEC_KIND(t) || T.isCodeToken(t) || T.isSpecToken(t) && /\d/.test(t)) continue;
      if (brand && t === T.normalize(brand.fa)) continue;
      core.push(t);
    }
    const specs = {};
    for (const t of canonFull.split(' ')) { const s = SPEC_KIND(t); if (s) (specs[s.kind] = specs[s.kind] || []).push(s.v); }
    const accPresent = new Set(ACC_HARD_N.concat(ACC_SOFT_N).filter(([w, re]) => re.test(canonFull) || re.test(T.normalize(title))).map(([w]) => w));
    const prof = {
      title, clean, brand, model, core: core.slice(0, 10), specs, accPresent,
      canonFull,
      modelRe: model ? T.modelRegex(model.text) : null,
      codeRe: model ? T.modelRegex(model.code) : null,
      altRes: model ? model.alt.map(T.modelRegex).filter(Boolean) : [],
      quals: new Set(model ? model.quals : []),
      fullToks: new Set(canonFull.split(' '))
    };
    prof.queries = T.buildQueries(prof);
    return prof;
  };

  const SPEC_PHRASE_RE = /(?:وزن|حجم|ظرفیت|به\s*وزن|به\s*حجم)?\s*\d+(?:[.,]\d+)?\s*(?:گیگابایت|گیگ|ترابایت|میلی\s*لیتر|میلیلیتر|لیتر|کیلوگرم|کیلو|گرمی|گرم|میلی\s*گرم|عددی|عدد|تایی|وات|اینچ|میلی\s*آمپر(?:\s*ساعت)?|قرص|کپسول|ml|gb|tb|mah|w|kg|pcs)(?![\p{L}])/giu;
  T.buildQueries = function (prof) {
    const q = [];
    const b = prof.brand;
    const m = prof.model;
    const stripped = T.toEnDigits(prof.clean).replace(SPEC_PHRASE_RE, ' ');
    const rt = T.rawTokens(stripped);
    const keep = [];
    for (let i = 0; i < rt.length; i++) {
      const t = rt[i];
      if (/^(مدل|model|وزن|حجم|ظرفیت|کد)$/i.test(t)) continue;
      if (/^\d+([.,]\d+)?$/.test(t)) { if (i > 0 && isLatinWord(rt[i - 1])) keep.push(t); continue; }
      if (T.isCodeToken(t) || !T.isSpecToken(t) || isLatinWord(t)) keep.push(t);
    }
    const shortTitle = keep.slice(0, 7).join(' ');
    if (m) {
      const mt = m.text;
      const withLine = m.line && !T.normalize(mt).includes(T.normalize(m.line)) ? `${m.line} ${mt}` : mt;
      if (b && !b.custom) q.push(`${b.fa} ${/^\d|^[a-z]{1,3}\s\d/i.test(mt) || m.code.includes(' ') ? withLine : mt}`);
      else if (b) q.push(`${b.en} ${mt}`);
      if (m.line) q.push(`${m.line} ${mt}`);
      q.push(mt);
      if (b && b.en && !b.custom) q.push(`${b.en} ${mt}`);
      for (const a of m.alt.slice(0, 1)) q.push(a);
    }
    q.push(shortTitle);
    const words = keep.filter((t) => !/^\d/.test(t) && !T.isCodeToken(t));
    if (words.length > 3) q.push(words.slice(0, 3).join(' '));
    const seen = new Set();
    return q.map((s) => s.replace(/\s+/g, ' ').trim()).filter((s) => s.length >= 2 && !seen.has(s.toLowerCase()) && seen.add(s.toLowerCase())).slice(0, 5);
  };

  /* ================= امتیازدهی تطابق (Relevance Scorer) ================= */
  const QUAL_AFTER = (code) => new RegExp('(?<![a-z0-9])' + code + '((?:[\\s\\-]*(?:pro|max|plus|ultra|lite|mini|fe|se|nc|neo|edge|air|slim|turbo|prime|go|s|x|r|e|anc)(?![a-z0-9]))*)');

  T.score = function (prof, candTitle, candExtra) {
    const raw = String(candTitle || '') + ' ' + String(candExtra || '');
    const c = T.canon(raw);
    const n = T.normalize(raw);
    const cTok = new Set(c.split(' '));
    const reasons = [];
    // ۱) لوازم جانبی نامرتبط
    for (const [w, re] of ACC_HARD_N) if ((re.test(c) || re.test(n)) && !prof.accPresent.has(w)) return { score: 4, match: 'accessory', reasons: ['accessory:' + w] };
    let s = 0;
    let max = 0;
    let modelState = 'none';
    let extraQual = 0;
    if (prof.model) {
      max += 55;
      if (prof.modelRe && prof.modelRe.test(c)) { s += 55; modelState = 'full'; }
      else if (prof.altRes.some((r) => r.test(c))) { s += 50; modelState = 'alt'; }
      else if (prof.codeRe && prof.codeRe.test(c)) { s += 28; modelState = prof.quals.size ? 'variant-miss' : 'code'; }
      else modelState = 'miss';
      // پسوندهای اضافی کنار کد (S24 → S24 Ultra)
      if (modelState === 'full' || modelState === 'code' || modelState === 'variant-miss') {
        const codeCanon = T.canon(prof.model.code).split(' ').map(esc).join('[\\s\\-_/.]*');
        const m = QUAL_AFTER(codeCanon).exec(c);
        if (m && m[1]) {
          const found = m[1].trim().split(/[\s\-]+/).filter(Boolean);
          for (const qq of found) if (!prof.quals.has(qq) && !prof.fullToks.has(qq)) extraQual++;
        }
      }
      if (extraQual) { s -= 12 * Math.min(extraQual, 2); reasons.push('extra-qualifier'); }
    }
    if (prof.brand) {
      max += 15;
      const bk = prof.brand.k;
      const lines = (BRAND_BY_KEY.get(bk) || {}).lines || [];
      if (cTok.has(bk) || lines.some((l) => cTok.has(l)) || (prof.brand.custom && n.includes(T.normalize(prof.brand.en)))) s += 15;
      else {
        for (const t of cTok) { const ob = BRAND_BY_KEY.get(t) || LINE_TO_BRAND.get(t); if (ob && !ob.weak && ob.k !== bk) { s -= 30; reasons.push('other-brand:' + ob.k); break; } }
      }
    }
    // ۲) هم‌پوشانی واژه‌های اصلی — کلمات کوتاه‌تر از ۴ حرف فقط تطابق کامل کلمه
    const core = prof.core;
    const coreW = prof.model ? 30 : 70;
    max += coreW;
    if (core.length) {
      let hit = 0;
      for (const t of core) {
        const ok = t.length < 4 ? cTok.has(t) : (cTok.has(t) || c.includes(t));
        if (ok) hit++;
      }
      s += coreW * (hit / core.length);
    } else s += coreW * 0.6;
    // ۳) لوازم جانبی نرم
    for (const [w, re] of ACC_SOFT_N) if ((re.test(c) || re.test(n)) && !prof.accPresent.has(w)) { s -= 18; reasons.push('soft-accessory:' + w); break; }
    // ۴) ناسازگاری مشخصات (ظرفیت، حجم، وزن، تعداد)
    let specMismatch = false;
    for (const t of cTok) {
      const sp = SPEC_KIND(t);
      if (sp && prof.specs[sp.kind] && !prof.specs[sp.kind].includes(sp.v)) {
        // فقط اگر هیچ مقدار مشابهی در کاندید نباشد
        const candVals = [...cTok].map(SPEC_KIND).filter((x) => x && x.kind === sp.kind).map((x) => x.v);
        if (!candVals.some((v) => prof.specs[sp.kind].includes(v))) { specMismatch = true; break; }
      }
    }
    if (specMismatch) { s -= 15; reasons.push('spec-mismatch'); }
    let score = Math.round((100 * Math.max(0, Math.min(s, max))) / (max || 1));
    let match;
    if (prof.model && (modelState === 'miss' || modelState === 'variant-miss')) { score = Math.min(score, 44); match = 'weak'; reasons.push('model-' + modelState); }
    else if (score >= 80 && !extraQual && !specMismatch) match = 'exact';
    else if (score >= 50) match = 'similar';
    else match = 'weak';
    return { score, match, reasons, modelState };
  };

  /* ================= قیمت ================= */
  T.parseNumber = function (v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number') return isFinite(v) ? v : null;
    const s = T.toEnDigits(String(v)).replace(/[٬,،\s]/g, '').replace(/[^\d.]/g, '');
    if (!s) return null;
    const x = parseFloat(s);
    return isFinite(x) ? x : null;
  };
  /** تشخیص واحد قیمت از متن («۱۲٬۰۰۰ تومان» یا «۱۲۰٬۰۰۰ ریال») */
  T.priceFromText = function (text) {
    const t = T.toEnDigits(String(text || ''));
    const m = t.match(/(\d{1,3}(?:[٬,،]\d{3})+|\d{4,})(?:\.\d+)?\s*(تومان|ریال|toman|rial|irr|irt|ت)?/i);
    if (!m) return null;
    const value = T.parseNumber(m[1]);
    let unit = null;
    if (m[2]) unit = /ریال|rial|irr/i.test(m[2]) ? 'rial' : 'toman';
    else if (/ریال/.test(t)) unit = 'rial';
    else if (/تومان|toman/i.test(t)) unit = 'toman';
    return { value, unit };
  };
  T.toToman = (value, unit) => (value == null ? null : unit === 'rial' ? Math.round(value / 10) : Math.round(value));
  T.formatPrice = function (toman, currency) {
    if (toman == null || !isFinite(toman)) return '—';
    const v = currency === 'rial' ? toman * 10 : toman;
    return Math.round(v).toLocaleString('fa-IR') + (currency === 'rial' ? ' ریال' : ' تومان');
  };
  T.formatNum = (v) => (v == null ? '—' : Math.round(v).toLocaleString('fa-IR'));
  T.hash = function (s) {
    let h = 5381;
    s = String(s || '');
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  };
  /** کلید پایدار محصول برای تاریخچه قیمت */
  T.productKey = function (prof) {
    const base = prof.model ? (prof.brand ? prof.brand.k + ' ' : '') + T.canon(prof.model.text) : T.canon(prof.clean).split(' ').filter((t) => !STOP.has(t)).slice(0, 6).join(' ');
    return 'p_' + T.hash(base);
  };
})(typeof globalThis !== 'undefined' ? globalThis : self);
