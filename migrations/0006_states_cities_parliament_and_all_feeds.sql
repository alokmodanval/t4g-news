-- T4G News — All 27 Category Feeds, All 36 Indian States/UTs + Cities, and Parliament (Lok Sabha / Rajya Sabha / Bills) Tracker (Migration 0006)
PRAGMA foreign_keys = ON;

-- 1. Add geo & parliament tagging columns to articles
ALTER TABLE articles ADD COLUMN state_slug TEXT;
ALTER TABLE articles ADD COLUMN city_slug TEXT;
ALTER TABLE articles ADD COLUMN parliament_house TEXT;

CREATE INDEX IF NOT EXISTS idx_articles_state ON articles(state_slug, workflow_status, language, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_city ON articles(city_slug, workflow_status, language, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_parliament ON articles(parliament_house, workflow_status, language, published_at DESC);

-- 2. Indian States & Union Territories Registry (28 States + 8 UTs = 36)
CREATE TABLE IF NOT EXISTS states (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_hi TEXT NOT NULL,
  state_type TEXT NOT NULL DEFAULT 'state' CHECK (state_type IN ('state', 'ut')),
  region TEXT NOT NULL,
  capital_en TEXT NOT NULL,
  capital_hi TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  last_fetched_at TEXT,
  is_active INTEGER NOT NULL DEFAULT 1
);

-- 3. Cities Registry per State/UT
CREATE TABLE IF NOT EXISTS cities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  state_id INTEGER NOT NULL REFERENCES states(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  name_en TEXT NOT NULL,
  name_hi TEXT NOT NULL,
  is_capital INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  UNIQUE(state_id, slug)
);
CREATE INDEX IF NOT EXISTS idx_cities_state ON cities(state_id, is_active);

-- 4. Parliament Bills / Vidheyak Tracker
CREATE TABLE IF NOT EXISTS parliament_bills (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title_en TEXT NOT NULL,
  title_hi TEXT NOT NULL DEFAULT '',
  house TEXT NOT NULL DEFAULT 'Lok Sabha',
  bill_stage TEXT NOT NULL DEFAULT 'Under Discussion',
  ministry TEXT NOT NULL DEFAULT '',
  summary_en TEXT NOT NULL,
  summary_hi TEXT NOT NULL DEFAULT '',
  source_name TEXT NOT NULL DEFAULT 'Parliament / PIB / News Wire',
  source_url TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_bills_updated ON parliament_bills(updated_at DESC);

-- 5. Seed All 28 States + 8 Union Territories
INSERT OR IGNORE INTO states (slug, name_en, name_hi, state_type, region, capital_en, capital_hi, display_order) VALUES
  ('andhra-pradesh', 'Andhra Pradesh', 'आंध्र प्रदेश', 'state', 'South', 'Amaravati', 'अमरावती', 1),
  ('arunachal-pradesh', 'Arunachal Pradesh', 'अरुणाचल प्रदेश', 'state', 'Northeast', 'Itanagar', 'ईटानगर', 2),
  ('assam', 'Assam', 'असम', 'state', 'Northeast', 'Dispur', 'दिसपुर', 3),
  ('bihar', 'Bihar', 'बिहार', 'state', 'East', 'Patna', 'पटना', 4),
  ('chhattisgarh', 'Chhattisgarh', 'छत्तीसगढ़', 'state', 'Central', 'Raipur', 'रायपुर', 5),
  ('goa', 'Goa', 'गोवा', 'state', 'West', 'Panaji', 'पणजी', 6),
  ('gujarat', 'Gujarat', 'गुजरात', 'state', 'West', 'Gandhinagar', 'गांधीनगर', 7),
  ('haryana', 'Haryana', 'हरियाणा', 'state', 'North', 'Chandigarh', 'चंडीगढ़', 8),
  ('himachal-pradesh', 'Himachal Pradesh', 'हिमाचल प्रदेश', 'state', 'North', 'Shimla', 'शिमला', 9),
  ('jharkhand', 'Jharkhand', 'झारखंड', 'state', 'East', 'Ranchi', 'रांची', 10),
  ('karnataka', 'Karnataka', 'कर्नाटक', 'state', 'South', 'Bengaluru', 'बेंगलुरु', 11),
  ('kerala', 'Kerala', 'केरल', 'state', 'South', 'Thiruvananthapuram', 'तिरुवनंतपुरम', 12),
  ('madhya-pradesh', 'Madhya Pradesh', 'मध्य प्रदेश', 'state', 'Central', 'Bhopal', 'भोपाल', 13),
  ('maharashtra', 'Maharashtra', 'महाराष्ट्र', 'state', 'West', 'Mumbai', 'मुंबई', 14),
  ('manipur', 'Manipur', 'मणिपुर', 'state', 'Northeast', 'Imphal', 'इंफाल', 15),
  ('meghalaya', 'Meghalaya', 'मेघालय', 'state', 'Northeast', 'Shillong', 'शिलांग', 16),
  ('mizoram', 'Mizoram', 'मिज़ोरम', 'state', 'Northeast', 'Aizawl', 'आइजोल', 17),
  ('nagaland', 'Nagaland', 'नागालैंड', 'state', 'Northeast', 'Kohima', 'कोहिमा', 18),
  ('odisha', 'Odisha', 'ओडिशा', 'state', 'East', 'Bhubaneswar', 'भुवनेश्वर', 19),
  ('punjab', 'Punjab', 'पंजाब', 'state', 'North', 'Chandigarh', 'चंडीगढ़', 20),
  ('rajasthan', 'Rajasthan', 'राजस्थान', 'state', 'North', 'Jaipur', 'जयपुर', 21),
  ('sikkim', 'Sikkim', 'सिक्किम', 'state', 'Northeast', 'Gangtok', 'गंगटोक', 22),
  ('tamil-nadu', 'Tamil Nadu', 'तमिलनाडु', 'state', 'South', 'Chennai', 'चेन्नई', 23),
  ('telangana', 'Telangana', 'तेलंगाना', 'state', 'South', 'Hyderabad', 'हैदराबाद', 24),
  ('tripura', 'Tripura', 'त्रिपुरा', 'state', 'Northeast', 'Agartala', 'अगरतला', 25),
  ('uttar-pradesh', 'Uttar Pradesh', 'उत्तर प्रदेश', 'state', 'North', 'Lucknow', 'लखनऊ', 26),
  ('uttarakhand', 'Uttarakhand', 'उत्तराखंड', 'state', 'North', 'Dehradun', 'देहरादून', 27),
  ('west-bengal', 'West Bengal', 'पश्चिम बंगाल', 'state', 'East', 'Kolkata', 'कोलकाता', 28),
  ('delhi', 'Delhi (NCT)', 'दिल्ली (एनसीटी)', 'ut', 'North', 'New Delhi', 'नई दिल्ली', 29),
  ('jammu-and-kashmir', 'Jammu & Kashmir', 'जम्मू और कश्मीर', 'ut', 'North', 'Srinagar', 'श्रीनगर', 30),
  ('ladakh', 'Ladakh', 'लद्दाख', 'ut', 'North', 'Leh', 'लेह', 31),
  ('chandigarh', 'Chandigarh', 'चंडीगढ़', 'ut', 'North', 'Chandigarh', 'चंडीगढ़', 32),
  ('puducherry', 'Puducherry', 'पुडुचेरी', 'ut', 'South', 'Puducherry', 'पुडुचेरी', 33),
  ('andaman-and-nicobar', 'Andaman & Nicobar Islands', 'अंडमान और निकोबार द्वीप समूह', 'ut', 'Islands', 'Sri Vijaya Puram', 'श्री विजय पुरम', 34),
  ('dadra-nagar-haveli-daman-diu', 'Dadra & Nagar Haveli and Daman & Diu', 'दादरा और नगर हवेली एवं दमन और दीव', 'ut', 'West', 'Daman', 'दमन', 35),
  ('lakshadweep', 'Lakshadweep', 'लक्षद्वीप', 'ut', 'Islands', 'Kavaratti', 'कवरत्ती', 36);

-- 6. Seed Major Cities across ALL 36 States & UTs
INSERT OR IGNORE INTO cities (state_id, slug, name_en, name_hi, is_capital) VALUES
  ((SELECT id FROM states WHERE slug='andhra-pradesh'), 'amaravati', 'Amaravati', 'अमरावती', 1),
  ((SELECT id FROM states WHERE slug='andhra-pradesh'), 'visakhapatnam', 'Visakhapatnam', 'विशाखापत्तनम', 0),
  ((SELECT id FROM states WHERE slug='andhra-pradesh'), 'vijayawada', 'Vijayawada', 'विजयवाड़ा', 0),
  ((SELECT id FROM states WHERE slug='andhra-pradesh'), 'tirupati', 'Tirupati', 'तिरुपति', 0),
  ((SELECT id FROM states WHERE slug='andhra-pradesh'), 'guntur', 'Guntur', 'गुंटूर', 0),
  ((SELECT id FROM states WHERE slug='andhra-pradesh'), 'kakinada', 'Kakinada', 'काकीनाडा', 0),

  ((SELECT id FROM states WHERE slug='arunachal-pradesh'), 'itanagar', 'Itanagar', 'ईटानगर', 1),
  ((SELECT id FROM states WHERE slug='arunachal-pradesh'), 'tawang', 'Tawang', 'तवांग', 0),
  ((SELECT id FROM states WHERE slug='arunachal-pradesh'), 'pasighat', 'Pasighat', 'पासीघाट', 0),
  ((SELECT id FROM states WHERE slug='arunachal-pradesh'), 'ziro', 'Ziro', 'ज़ीरो', 0),

  ((SELECT id FROM states WHERE slug='assam'), 'guwahati', 'Guwahati', 'गुवाहाटी', 0),
  ((SELECT id FROM states WHERE slug='assam'), 'dispur', 'Dispur', 'दिसपुर', 1),
  ((SELECT id FROM states WHERE slug='assam'), 'dibrugarh', 'Dibrugarh', 'डिब्रूगढ़', 0),
  ((SELECT id FROM states WHERE slug='assam'), 'silchar', 'Silchar', 'सिलचर', 0),
  ((SELECT id FROM states WHERE slug='assam'), 'jorhat', 'Jorhat', 'जोरहाट', 0),
  ((SELECT id FROM states WHERE slug='assam'), 'tezpur', 'Tezpur', 'तेजपुर', 0),

  ((SELECT id FROM states WHERE slug='bihar'), 'patna', 'Patna', 'पटना', 1),
  ((SELECT id FROM states WHERE slug='bihar'), 'gaya', 'Gaya', 'गया', 0),
  ((SELECT id FROM states WHERE slug='bihar'), 'muzaffarpur', 'Muzaffarpur', 'मुजफ्फरपुर', 0),
  ((SELECT id FROM states WHERE slug='bihar'), 'bhagalpur', 'Bhagalpur', 'भागलपुर', 0),
  ((SELECT id FROM states WHERE slug='bihar'), 'darbhanga', 'Darbhanga', 'दरभंगा', 0),
  ((SELECT id FROM states WHERE slug='bihar'), 'purnia', 'Purnia', 'पूर्णिया', 0),

  ((SELECT id FROM states WHERE slug='chhattisgarh'), 'raipur', 'Raipur', 'रायपुर', 1),
  ((SELECT id FROM states WHERE slug='chhattisgarh'), 'bilaspur', 'Bilaspur', 'बिलासपुर', 0),
  ((SELECT id FROM states WHERE slug='chhattisgarh'), 'bhilai', 'Bhilai', 'भिलाई', 0),
  ((SELECT id FROM states WHERE slug='chhattisgarh'), 'korba', 'Korba', 'कोरबा', 0),
  ((SELECT id FROM states WHERE slug='chhattisgarh'), 'jagdalpur', 'Jagdalpur', 'जगदलपुर', 0),

  ((SELECT id FROM states WHERE slug='goa'), 'panaji', 'Panaji', 'पणजी', 1),
  ((SELECT id FROM states WHERE slug='goa'), 'margao', 'Margao', 'मडगांव', 0),
  ((SELECT id FROM states WHERE slug='goa'), 'vasco-da-gama', 'Vasco da Gama', 'वास्को द गामा', 0),
  ((SELECT id FROM states WHERE slug='goa'), 'mapusa', 'Mapusa', 'मापुसा', 0),

  ((SELECT id FROM states WHERE slug='gujarat'), 'ahmedabad', 'Ahmedabad', 'अहमदाबाद', 0),
  ((SELECT id FROM states WHERE slug='gujarat'), 'surat', 'Surat', 'सूरत', 0),
  ((SELECT id FROM states WHERE slug='gujarat'), 'vadodara', 'Vadodara', 'वडोदरा', 0),
  ((SELECT id FROM states WHERE slug='gujarat'), 'rajkot', 'Rajkot', 'राजकोट', 0),
  ((SELECT id FROM states WHERE slug='gujarat'), 'gandhinagar', 'Gandhinagar', 'गांधीनगर', 1),
  ((SELECT id FROM states WHERE slug='gujarat'), 'bhavnagar', 'Bhavnagar', 'भावनगर', 0),
  ((SELECT id FROM states WHERE slug='gujarat'), 'jamnagar', 'Jamnagar', 'जामनगर', 0),
  ((SELECT id FROM states WHERE slug='gujarat'), 'junagadh', 'Junagadh', 'जूनागढ़', 0),
  ((SELECT id FROM states WHERE slug='gujarat'), 'vapi', 'Vapi', 'वापी', 0),

  ((SELECT id FROM states WHERE slug='haryana'), 'gurugram', 'Gurugram', 'गुरुग्राम', 0),
  ((SELECT id FROM states WHERE slug='haryana'), 'faridabad', 'Faridabad', 'फरीदाबाद', 0),
  ((SELECT id FROM states WHERE slug='haryana'), 'panipat', 'Panipat', 'पानीपत', 0),
  ((SELECT id FROM states WHERE slug='haryana'), 'ambala', 'Ambala', 'अंबाला', 0),
  ((SELECT id FROM states WHERE slug='haryana'), 'hisar', 'Hisar', 'हिसार', 0),
  ((SELECT id FROM states WHERE slug='haryana'), 'rohtak', 'Rohtak', 'रोहतक', 0),
  ((SELECT id FROM states WHERE slug='haryana'), 'karnal', 'Karnal', 'करनाल', 0),

  ((SELECT id FROM states WHERE slug='himachal-pradesh'), 'shimla', 'Shimla', 'शिमला', 1),
  ((SELECT id FROM states WHERE slug='himachal-pradesh'), 'dharamshala', 'Dharamshala', 'धर्मशाला', 0),
  ((SELECT id FROM states WHERE slug='himachal-pradesh'), 'manali', 'Manali', 'मनाली', 0),
  ((SELECT id FROM states WHERE slug='himachal-pradesh'), 'solan', 'Solan', 'सोलन', 0),
  ((SELECT id FROM states WHERE slug='himachal-pradesh'), 'mandi', 'Mandi', 'मंडी', 0),

  ((SELECT id FROM states WHERE slug='jharkhand'), 'ranchi', 'Ranchi', 'रांची', 1),
  ((SELECT id FROM states WHERE slug='jharkhand'), 'jamshedpur', 'Jamshedpur', 'जमशेदपुर', 0),
  ((SELECT id FROM states WHERE slug='jharkhand'), 'dhanbad', 'Dhanbad', 'धनबाद', 0),
  ((SELECT id FROM states WHERE slug='jharkhand'), 'bokaro', 'Bokaro', 'बोकारो', 0),
  ((SELECT id FROM states WHERE slug='jharkhand'), 'deoghar', 'Deoghar', 'देवघर', 0),

  ((SELECT id FROM states WHERE slug='karnataka'), 'bengaluru', 'Bengaluru', 'बेंगलुरु', 1),
  ((SELECT id FROM states WHERE slug='karnataka'), 'mysuru', 'Mysuru', 'मैसूर', 0),
  ((SELECT id FROM states WHERE slug='karnataka'), 'hubballi', 'Hubballi', 'हुबली', 0),
  ((SELECT id FROM states WHERE slug='karnataka'), 'mangaluru', 'Mangaluru', 'मंगलुरु', 0),
  ((SELECT id FROM states WHERE slug='karnataka'), 'belagavi', 'Belagavi', 'बेलगावी', 0),
  ((SELECT id FROM states WHERE slug='karnataka'), 'kalaburagi', 'Kalaburagi', 'कलबुर्गी', 0),

  ((SELECT id FROM states WHERE slug='kerala'), 'thiruvananthapuram', 'Thiruvananthapuram', 'तिरुवनंतपुरम', 1),
  ((SELECT id FROM states WHERE slug='kerala'), 'kochi', 'Kochi', 'कोच्चि', 0),
  ((SELECT id FROM states WHERE slug='kerala'), 'kozhikode', 'Kozhikode', 'कोझीकोड', 0),
  ((SELECT id FROM states WHERE slug='kerala'), 'thrissur', 'Thrissur', 'त्रिशूर', 0),
  ((SELECT id FROM states WHERE slug='kerala'), 'kollam', 'Kollam', 'कोल्लम', 0),

  ((SELECT id FROM states WHERE slug='madhya-pradesh'), 'bhopal', 'Bhopal', 'भोपाल', 1),
  ((SELECT id FROM states WHERE slug='madhya-pradesh'), 'indore', 'Indore', 'इंदौर', 0),
  ((SELECT id FROM states WHERE slug='madhya-pradesh'), 'jabalpur', 'Jabalpur', 'जबलपुर', 0),
  ((SELECT id FROM states WHERE slug='madhya-pradesh'), 'gwalior', 'Gwalior', 'ग्वालियर', 0),
  ((SELECT id FROM states WHERE slug='madhya-pradesh'), 'ujjain', 'Ujjain', 'उज्जैन', 0),
  ((SELECT id FROM states WHERE slug='madhya-pradesh'), 'rewa', 'Rewa', 'रीवा', 0),

  ((SELECT id FROM states WHERE slug='maharashtra'), 'mumbai', 'Mumbai', 'मुंबई', 1),
  ((SELECT id FROM states WHERE slug='maharashtra'), 'pune', 'Pune', 'पुणे', 0),
  ((SELECT id FROM states WHERE slug='maharashtra'), 'nagpur', 'Nagpur', 'नागपुर', 0),
  ((SELECT id FROM states WHERE slug='maharashtra'), 'nashik', 'Nashik', 'नासिक', 0),
  ((SELECT id FROM states WHERE slug='maharashtra'), 'thane', 'Thane', 'ठाणे', 0),
  ((SELECT id FROM states WHERE slug='maharashtra'), 'aurangabad', 'Chhatrapati Sambhajinagar', 'छत्रपति संभाजीनगर', 0),
  ((SELECT id FROM states WHERE slug='maharashtra'), 'kolhapur', 'Kolhapur', 'कोल्हापुर', 0);

INSERT OR IGNORE INTO cities (state_id, slug, name_en, name_hi, is_capital) VALUES
  ((SELECT id FROM states WHERE slug='manipur'), 'imphal', 'Imphal', 'इंफाल', 1),
  ((SELECT id FROM states WHERE slug='manipur'), 'thoubal', 'Thoubal', 'थौबल', 0),
  ((SELECT id FROM states WHERE slug='manipur'), 'churachandpur', 'Churachandpur', 'चूड़ाचांदपुर', 0),

  ((SELECT id FROM states WHERE slug='meghalaya'), 'shillong', 'Shillong', 'शिलांग', 1),
  ((SELECT id FROM states WHERE slug='meghalaya'), 'tura', 'Tura', 'तुरा', 0),
  ((SELECT id FROM states WHERE slug='meghalaya'), 'jowai', 'Jowai', 'जोवाई', 0),

  ((SELECT id FROM states WHERE slug='mizoram'), 'aizawl', 'Aizawl', 'आइजोल', 1),
  ((SELECT id FROM states WHERE slug='mizoram'), 'lunglei', 'Lunglei', 'लुंगलेई', 0),
  ((SELECT id FROM states WHERE slug='mizoram'), 'champhai', 'Champhai', 'चम्फाई', 0),

  ((SELECT id FROM states WHERE slug='nagaland'), 'kohima', 'Kohima', 'कोहिमा', 1),
  ((SELECT id FROM states WHERE slug='nagaland'), 'dimapur', 'Dimapur', 'दीमापुर', 0),
  ((SELECT id FROM states WHERE slug='nagaland'), 'mokokchung', 'Mokokchung', 'मोकोकचुंग', 0),

  ((SELECT id FROM states WHERE slug='odisha'), 'bhubaneswar', 'Bhubaneswar', 'भुवनेश्वर', 1),
  ((SELECT id FROM states WHERE slug='odisha'), 'cuttack', 'Cuttack', 'कटक', 0),
  ((SELECT id FROM states WHERE slug='odisha'), 'rourkela', 'Rourkela', 'राउरकेला', 0),
  ((SELECT id FROM states WHERE slug='odisha'), 'puri', 'Puri', 'पुरी', 0),
  ((SELECT id FROM states WHERE slug='odisha'), 'sambalpur', 'Sambalpur', 'संबलपुर', 0),

  ((SELECT id FROM states WHERE slug='punjab'), 'ludhiana', 'Ludhiana', 'लुधियाना', 0),
  ((SELECT id FROM states WHERE slug='punjab'), 'amritsar', 'Amritsar', 'अमृतसर', 0),
  ((SELECT id FROM states WHERE slug='punjab'), 'jalandhar', 'Jalandhar', 'जालंधर', 0),
  ((SELECT id FROM states WHERE slug='punjab'), 'patiala', 'Patiala', 'पटियाला', 0),
  ((SELECT id FROM states WHERE slug='punjab'), 'mohali', 'Mohali', 'मोहाली', 0),
  ((SELECT id FROM states WHERE slug='punjab'), 'bathinda', 'Bathinda', 'बठिंडा', 0),

  ((SELECT id FROM states WHERE slug='rajasthan'), 'jaipur', 'Jaipur', 'जयपुर', 1),
  ((SELECT id FROM states WHERE slug='rajasthan'), 'jodhpur', 'Jodhpur', 'जोधपुर', 0),
  ((SELECT id FROM states WHERE slug='rajasthan'), 'udaipur', 'Udaipur', 'उदयपुर', 0),
  ((SELECT id FROM states WHERE slug='rajasthan'), 'kota', 'Kota', 'कोटा', 0),
  ((SELECT id FROM states WHERE slug='rajasthan'), 'ajmer', 'Ajmer', 'अजमेर', 0),
  ((SELECT id FROM states WHERE slug='rajasthan'), 'bikaner', 'Bikaner', 'बीकानेर', 0),

  ((SELECT id FROM states WHERE slug='sikkim'), 'gangtok', 'Gangtok', 'गंगटोक', 1),
  ((SELECT id FROM states WHERE slug='sikkim'), 'namchi', 'Namchi', 'नामची', 0),
  ((SELECT id FROM states WHERE slug='sikkim'), 'gyalshing', 'Gyalshing', 'ग्यालशिंग', 0),

  ((SELECT id FROM states WHERE slug='tamil-nadu'), 'chennai', 'Chennai', 'चेन्नई', 1),
  ((SELECT id FROM states WHERE slug='tamil-nadu'), 'coimbatore', 'Coimbatore', 'कोयंबटूर', 0),
  ((SELECT id FROM states WHERE slug='tamil-nadu'), 'madurai', 'Madurai', 'मदुरै', 0),
  ((SELECT id FROM states WHERE slug='tamil-nadu'), 'tiruchirappalli', 'Tiruchirappalli', 'तिरुचिरापल्ली', 0),
  ((SELECT id FROM states WHERE slug='tamil-nadu'), 'salem', 'Salem', 'सेलम', 0),
  ((SELECT id FROM states WHERE slug='tamil-nadu'), 'vellore', 'Vellore', 'वेल्लोर', 0),

  ((SELECT id FROM states WHERE slug='telangana'), 'hyderabad', 'Hyderabad', 'हैदराबाद', 1),
  ((SELECT id FROM states WHERE slug='telangana'), 'warangal', 'Warangal', 'वारंगल', 0),
  ((SELECT id FROM states WHERE slug='telangana'), 'nizamabad', 'Nizamabad', 'निजामाबाद', 0),
  ((SELECT id FROM states WHERE slug='telangana'), 'karimnagar', 'Karimnagar', 'करीमनगर', 0),
  ((SELECT id FROM states WHERE slug='telangana'), 'khammam', 'Khammam', 'खम्मम', 0),

  ((SELECT id FROM states WHERE slug='tripura'), 'agartala', 'Agartala', 'अगरतला', 1),
  ((SELECT id FROM states WHERE slug='tripura'), 'udaipur-tripura', 'Udaipur (Tripura)', 'उदयपुर (त्रिपुरा)', 0),
  ((SELECT id FROM states WHERE slug='tripura'), 'dharmanagar', 'Dharmanagar', 'धर्मनगर', 0),

  ((SELECT id FROM states WHERE slug='uttar-pradesh'), 'lucknow', 'Lucknow', 'लखनऊ', 1),
  ((SELECT id FROM states WHERE slug='uttar-pradesh'), 'kanpur', 'Kanpur', 'कानपुर', 0),
  ((SELECT id FROM states WHERE slug='uttar-pradesh'), 'varanasi', 'Varanasi', 'वाराणसी', 0),
  ((SELECT id FROM states WHERE slug='uttar-pradesh'), 'agra', 'Agra', 'आगरा', 0),
  ((SELECT id FROM states WHERE slug='uttar-pradesh'), 'prayagraj', 'Prayagraj', 'प्रयागराज', 0),
  ((SELECT id FROM states WHERE slug='uttar-pradesh'), 'noida', 'Noida', 'नोएडा', 0),
  ((SELECT id FROM states WHERE slug='uttar-pradesh'), 'ghaziabad', 'Ghaziabad', 'गाजियाबाद', 0),
  ((SELECT id FROM states WHERE slug='uttar-pradesh'), 'meerut', 'Meerut', 'मेरठ', 0),
  ((SELECT id FROM states WHERE slug='uttar-pradesh'), 'gorakhpur', 'Gorakhpur', 'गोरखपुर', 0),
  ((SELECT id FROM states WHERE slug='uttar-pradesh'), 'ayodhya', 'Ayodhya', 'अयोध्या', 0),

  ((SELECT id FROM states WHERE slug='uttarakhand'), 'dehradun', 'Dehradun', 'देहरादून', 1),
  ((SELECT id FROM states WHERE slug='uttarakhand'), 'haridwar', 'Haridwar', 'हरिद्वार', 0),
  ((SELECT id FROM states WHERE slug='uttarakhand'), 'haldwani', 'Haldwani', 'हल्द्वानी', 0),
  ((SELECT id FROM states WHERE slug='uttarakhand'), 'rishikesh', 'Rishikesh', 'ऋषिकेश', 0),
  ((SELECT id FROM states WHERE slug='uttarakhand'), 'nainital', 'Nainital', 'नैनीताल', 0),

  ((SELECT id FROM states WHERE slug='west-bengal'), 'kolkata', 'Kolkata', 'कोलकाता', 1),
  ((SELECT id FROM states WHERE slug='west-bengal'), 'howrah', 'Howrah', 'हावड़ा', 0),
  ((SELECT id FROM states WHERE slug='west-bengal'), 'siliguri', 'Siliguri', 'सिलीगुड़ी', 0),
  ((SELECT id FROM states WHERE slug='west-bengal'), 'durgapur', 'Durgapur', 'दुर्गापुर', 0),
  ((SELECT id FROM states WHERE slug='west-bengal'), 'asansol', 'Asansol', 'आसनसोल', 0),

  ((SELECT id FROM states WHERE slug='delhi'), 'new-delhi', 'New Delhi', 'नई दिल्ली', 1),
  ((SELECT id FROM states WHERE slug='delhi'), 'dwarka', 'Dwarka', 'द्वारका', 0),
  ((SELECT id FROM states WHERE slug='delhi'), 'rohini', 'Rohini', 'रोहिणी', 0),
  ((SELECT id FROM states WHERE slug='delhi'), 'south-delhi', 'South Delhi', 'दक्षिण दिल्ली', 0),

  ((SELECT id FROM states WHERE slug='jammu-and-kashmir'), 'srinagar', 'Srinagar', 'श्रीनगर', 1),
  ((SELECT id FROM states WHERE slug='jammu-and-kashmir'), 'jammu', 'Jammu', 'जम्मू', 0),
  ((SELECT id FROM states WHERE slug='jammu-and-kashmir'), 'anantnag', 'Anantnag', 'अनंतनाग', 0),
  ((SELECT id FROM states WHERE slug='jammu-and-kashmir'), 'baramulla', 'Baramulla', 'बारामूला', 0),

  ((SELECT id FROM states WHERE slug='ladakh'), 'leh', 'Leh', 'लेह', 1),
  ((SELECT id FROM states WHERE slug='ladakh'), 'kargil', 'Kargil', 'करगिल', 0),

  ((SELECT id FROM states WHERE slug='chandigarh'), 'chandigarh', 'Chandigarh', 'चंडीगढ़', 1),
  ((SELECT id FROM states WHERE slug='puducherry'), 'puducherry', 'Puducherry', 'पुडुचेरी', 1),
  ((SELECT id FROM states WHERE slug='puducherry'), 'karaikal', 'Karaikal', 'कराइकल', 0),
  ((SELECT id FROM states WHERE slug='andaman-and-nicobar'), 'port-blair', 'Sri Vijaya Puram (Port Blair)', 'श्री विजय पुरम (पोर्ट ब्लेयर)', 1),
  ((SELECT id FROM states WHERE slug='dadra-nagar-haveli-daman-diu'), 'daman', 'Daman', 'दमन', 1),
  ((SELECT id FROM states WHERE slug='dadra-nagar-haveli-daman-diu'), 'silvassa', 'Silvassa', 'सिलवासा', 0),
  ((SELECT id FROM states WHERE slug='dadra-nagar-haveli-daman-diu'), 'diu', 'Diu', 'दीव', 0),
  ((SELECT id FROM states WHERE slug='lakshadweep'), 'kavaratti', 'Kavaratti', 'कवरत्ती', 1);

-- 7. Seed Working Feeds for ALL Remaining Empty Categories + Parliament (Lok Sabha, Rajya Sabha, Bills)
INSERT OR IGNORE INTO news_sources (
  id, name, source_url, feed_url, source_type, language, region,
  default_category_slug, reliability_tier, license_notes, attribution_required,
  rate_limit_minutes, requires_manual_review, is_active
) VALUES
  ('src-parliament-en', 'Parliament of India — Lok Sabha & Rajya Sabha Wire', 'https://sansad.in', 'https://news.google.com/rss/search?q=%22Lok+Sabha%22+OR+%22Rajya+Sabha%22+OR+%22Parliament+bill%22+India+when:3d&hl=en-IN&gl=IN&ceid=IN:en', 'rss', 'en', 'IN', 'politics', 'official', 'Indian Parliamentary proceedings, Lok Sabha, Rajya Sabha, and Bills coverage with primary attribution.', 1, 30, 0, 1),
  ('src-bills-prs', 'India Bills, Vidheyak & Legislative Wire', 'https://prsindia.org', 'https://news.google.com/rss/search?q=site:prsindia.org+OR+%22Lok+Sabha+passed%22+OR+%22Rajya+Sabha+passed%22+OR+%22Bill+introduced%22+when:7d&hl=en-IN&gl=IN&ceid=IN:en', 'rss', 'en', 'IN', 'politics', 'high', 'Legislative bill status and acts coverage with primary attribution.', 1, 60, 0, 1),
  ('src-cat-business', 'India Business & Markets Wire', 'https://news.google.com', 'https://news.google.com/rss/search?q=India+business+corporate+Sensex+Nifty+when:2d&hl=en-IN&gl=IN&ceid=IN:en', 'rss', 'en', 'IN', 'business', 'high', 'Indian corporate and market developments with attribution.', 1, 30, 0, 1),
  ('src-cat-politics', 'India Governance & Cabinet Wire', 'https://news.google.com', 'https://news.google.com/rss/search?q=India+politics+OR+Cabinet+decision+when:2d&hl=en-IN&gl=IN&ceid=IN:en', 'rss', 'en', 'IN', 'politics', 'high', 'Indian governance, cabinet, and policy coverage with attribution.', 1, 30, 0, 1),
  ('src-cat-education', 'India Education, NEP & Universities Wire', 'https://news.google.com', 'https://news.google.com/rss/search?q=India+education+NEP+IIT+when:3d&hl=en-IN&gl=IN&ceid=IN:en', 'rss', 'en', 'IN', 'education', 'high', 'Indian education policy and university announcements with attribution.', 1, 45, 0, 1),
  ('src-cat-jobs', 'Career, UPSC, SSC & Hiring Wire', 'https://news.google.com', 'https://news.google.com/rss/search?q=UPSC+OR+SSC+OR+sarkari+jobs+OR+hiring+India+when:2d&hl=en-IN&gl=IN&ceid=IN:en', 'rss', 'en', 'IN', 'career-and-jobs', 'high', 'Employment, recruitment, and career updates with official attribution.', 1, 45, 0, 1),
  ('src-cat-students', 'Student News, Exams & Results Wire', 'https://news.google.com', 'https://news.google.com/rss/search?q=CBSE+OR+NEET+OR+JEE+OR+university+results+India+when:2d&hl=en-IN&gl=IN&ceid=IN:en', 'rss', 'en', 'IN', 'student-news', 'high', 'Exam schedules, scholarships, and student updates with attribution.', 1, 45, 0, 1),
  ('src-cat-schemes', 'Government Schemes & Yojana Wire', 'https://news.google.com', 'https://news.google.com/rss/search?q=government+scheme+OR+yojana+India+PIB+when:4d&hl=en-IN&gl=IN&ceid=IN:en', 'rss', 'en', 'IN', 'government-schemes', 'official', 'Public welfare schemes and official announcements with attribution.', 1, 60, 0, 1),
  ('src-cat-environment', 'India Climate, Solar & Environment Wire', 'https://news.google.com', 'https://news.google.com/rss/search?q=India+climate+OR+environment+solar+clean+energy+when:3d&hl=en-IN&gl=IN&ceid=IN:en', 'rss', 'en', 'IN', 'environment', 'high', 'Clean energy, climate, and sustainability reporting with attribution.', 1, 60, 0, 1),
  ('src-cat-entertainment', 'India Cinema, OTT & Culture Wire', 'https://news.google.com', 'https://news.google.com/rss/search?q=India+cinema+OR+Bollywood+OR+OTT+entertainment+when:2d&hl=en-IN&gl=IN&ceid=IN:en', 'rss', 'en', 'IN', 'entertainment', 'high', 'Cinema, OTT, and cultural announcements with attribution.', 1, 45, 0, 1),
  ('src-cat-gaming', 'Gaming, Esports & Hardware Wire', 'https://news.google.com', 'https://news.google.com/rss/search?q=India+gaming+OR+esports+OR+PS5+OR+GTA+when:3d&hl=en-IN&gl=IN&ceid=IN:en', 'rss', 'en', 'IN', 'gaming', 'high', 'Gaming, esports, and console news with primary attribution.', 1, 45, 0, 1),
  ('src-cat-lifestyle', 'Lifestyle, Travel & Wellness Wire', 'https://news.google.com', 'https://news.google.com/rss/search?q=India+lifestyle+travel+wellness+culture+when:3d&hl=en-IN&gl=IN&ceid=IN:en', 'rss', 'en', 'IN', 'lifestyle', 'high', 'Travel, culture, and lifestyle features with attribution.', 1, 60, 0, 1),
  ('src-cat-automobile', 'India EV & Automobile Launches Wire', 'https://news.google.com', 'https://news.google.com/rss/search?q=India+EV+OR+automobile+car+bike+launch+when:3d&hl=en-IN&gl=IN&ceid=IN:en', 'rss', 'en', 'IN', 'automobile', 'high', 'EV, car, and two-wheeler launches in India with attribution.', 1, 45, 0, 1),
  ('src-cat-social', 'Social Media & Creator Economy Wire', 'https://news.google.com', 'https://news.google.com/rss/search?q=social+media+OR+Instagram+OR+YouTube+creator+India+when:3d&hl=en-IN&gl=IN&ceid=IN:en', 'rss', 'en', 'IN', 'social-media', 'high', 'Social platforms and creator economy updates with attribution.', 1, 45, 0, 1),
  ('src-cat-trends', 'Digital & Internet Trends Wire', 'https://news.google.com', 'https://news.google.com/rss/search?q=viral+internet+trend+India+when:3d&hl=en-IN&gl=IN&ceid=IN:en', 'rss', 'en', 'IN', 'internet-trends', 'high', 'Verified digital and web trends with attribution.', 1, 45, 0, 1),
  ('src-india-states', 'India States & Cities Regional Rotator', 'https://news.google.com', 'https://news.google.com/rss/search?q=India+states+news+when:2d&hl=en-IN&gl=IN&ceid=IN:en', 'rss', 'en', 'IN', 'india', 'high', 'Rotating regional state and city news across all 36 Indian States and Union Territories.', 1, 30, 0, 0);

-- 8. Increase processing throughput & token budget so all 27 categories + states + parliament stay fresh
INSERT OR REPLACE INTO system_settings (key, value, description) VALUES
  ('max_articles_per_run', '8', 'Maximum new English articles processed per 30-minute run'),
  ('max_articles_per_hour', '8', 'Synced with max_articles_per_run'),
  ('max_articles_per_day', '120', 'Daily ceiling on auto-published AI articles across all categories, states, and parliament'),
  ('daily_token_budget', '500000', 'Maximum Gemini API tokens allowed per UTC day');
