-- ============================================================================
-- UniBuilds Idempotent Seed Data
-- Mirrors initial showcase data from src/data/* so the live Supabase DB
-- immediately populates Discover, Campuses, and Campus Detail pages.
-- ============================================================================

-- 1. CAMPUSES
insert into public.campuses (slug, short, name, city, state, tagline, color, trend, landmarks, is_approved)
values
  ('futa', 'FUTA', 'Federal University of Technology, Akure', 'Akure', 'Ondo', 'Technology for Self Reliance', '#6D28D9', 'up', array['Obanla', 'Obakekere', 'South Gate', 'North Gate'], true),
  ('unilag', 'UNILAG', 'University of Lagos', 'Akoka', 'Lagos', 'In Deed and in Truth', '#991B1B', 'up', array['Akoka', 'Moremi', 'New Hall', 'Faculty of Science'], true),
  ('oau', 'OAU', 'Obafemi Awolowo University', 'Ile-Ife', 'Osun', 'For Learning and Culture', '#1E3A8A', 'up', array['SUB', 'Amphi Theatre', 'Angola', 'White House'], true),
  ('lautech', 'LAUTECH', 'Ladoke Akintola University of Technology', 'Ogbomoso', 'Oyo', 'Excellence, Integrity and Service', '#B45309', 'down', array['Under-G', 'Adenike', 'Stadium', '1200LT'], true),
  ('ui', 'UI', 'University of Ibadan', 'Ibadan', 'Oyo', 'Recte Sapere Fons', '#1D4ED8', 'up', array['Agbowo', 'Zik Hall', 'Bello Hall', 'SUB'], true),
  ('cu', 'CU', 'Covenant University', 'Ota', 'Ogun', 'Raising a New Generation of Leaders', '#7E22CE', 'down', array['CST', 'Hebron', 'Daniel Hall', 'CLDS'], true)
on conflict (slug) do update set
  short = excluded.short,
  name = excluded.name,
  city = excluded.city,
  state = excluded.state,
  tagline = excluded.tagline,
  color = excluded.color,
  trend = excluded.trend,
  landmarks = excluded.landmarks,
  is_approved = excluded.is_approved;

-- 2. COMMUNITIES
insert into public.communities (campus_id, name, url)
select c.id, v.name, v.url
from (
  values
    ('futa', 'FUTA Techies', 'https://x.com'),
    ('futa', 'GDG FUTA', 'https://gdg.community.dev'),
    ('futa', 'FUTA Acceleration Hub', 'https://x.com'),
    ('unilag', 'DSC UNILAG', 'https://gdg.community.dev'),
    ('unilag', 'ECX UNILAG', 'https://x.com'),
    ('oau', 'OAU Tech Circle', 'https://x.com'),
    ('oau', 'GDG OAU', 'https://gdg.community.dev'),
    ('lautech', 'LAUTECH Devs', 'https://x.com'),
    ('ui', 'UI Dev Circle', 'https://x.com'),
    ('cu', 'CU DevSoc', 'https://x.com')
) as v(campus_slug, name, url)
join public.campuses c on c.slug = v.campus_slug
on conflict (campus_id, name) do update set
  url = excluded.url;

-- 3. BUILDERS
insert into public.builders (handle, name, campus_id, quote, featured_product, initials, avatar_bg, avatar_id, is_featured, public_profile)
select
  v.handle,
  v.name,
  c.id,
  v.quote,
  v.featured_product,
  v.initials,
  v.avatar_bg,
  v.avatar_id,
  v.is_featured,
  true
from (
  values
    ('sambuilds', 'Samuel Adeyemi', 'futa', 'I used to build 9 hours a day between lectures.', 'Campus Pay', 'SA', '#181A1F', 'futa-hoodie', true),
    ('ayotheg', 'Ayoola Omoniyi', 'futa', 'Built Maps By FUTA so freshers never miss a 7am lab.', 'Maps By FUTA', 'AO', '#1E293B', 'slate-tee', true),
    ('zainabships', 'Zainab Bello', 'unilag', 'Over 2,400 Akoka students split hostel bills without drama.', 'LagSplit', 'ZB', '#065F46', 'emerald-crew', true),
    ('tundewired', 'Tunde Bakare', 'oau', 'We shipped Campus Power in one harmattan weekend.', 'Campus Power', 'TB', '#1E3A8A', 'amber-cap', true),
    ('ologi', 'Ologi Damilare', 'unilag', 'Every campus headache is a weekend MVP waiting to ship.', 'Akoka Ride', 'OD', '#312E81', 'violet-knit', true),
    ('dapo_ogb', 'Dapo Olaniyi', 'lautech', 'Under-G runs faster when students build the rails.', 'UnderG Pay', 'DO', '#7C2D12', 'rose-jacket', true),
    ('seyi_ui', 'Seyi Ogunleye', 'ui', null, 'Bello Bites', 'SO', '#1D4ED8', 'slate-tee', false),
    ('chidi_cu', 'Chidi Nwosu', 'cu', null, 'Hebron Notes', 'CN', '#7E22CE', 'violet-knit', false)
) as v(handle, name, campus_slug, quote, featured_product, initials, avatar_bg, avatar_id, is_featured)
join public.campuses c on c.slug = v.campus_slug
on conflict (handle) do update set
  name = excluded.name,
  campus_id = excluded.campus_id,
  quote = excluded.quote,
  featured_product = excluded.featured_product,
  initials = excluded.initials,
  avatar_bg = excluded.avatar_bg,
  avatar_id = excluded.avatar_id,
  is_featured = excluded.is_featured;

-- 4. PRODUCTS (22 approved student-built products)
insert into public.products (
  slug, name, tagline, alt_to, campus_id, submitted_by, category,
  upvote_count, logo_url, dark_logo_well, live_url, status, approved_at
)
select
  v.slug,
  v.name,
  v.tagline,
  v.alt_to,
  c.id,
  b.id,
  v.category,
  v.upvote_count,
  v.logo_url,
  v.dark_logo_well,
  v.live_url,
  'approved',
  now()
from (
  values
    -- FUTA (6)
    ('maps-by-futa', 'Maps By FUTA', 'Interactive campus navigation for lecture halls & offices', 'Google Maps for FUTA', 'futa', 'ayotheg', 'navigation', 184, '/logos/mapsbyfuta.png', false, 'https://mapsbyfuta.com'),
    ('campus-pay', 'Campus Pay', 'Live campus payment & departmental dues in seconds', 'Manual Bank Tellers', 'futa', 'sambuilds', 'finance', 146, '/logos/campus-pay.png', false, 'https://campuspay.ng'),
    ('duevy', 'Duevy', 'Automated faculty & association dues collection with instant receipts', 'Paper Receipts', 'futa', 'sambuilds', 'finance', 129, '/logos/duevy-mark.svg', false, 'https://duevy.app'),
    ('futa-pastq', 'FUTA PastQ', 'Searchable archive of past questions & worked solutions by course code', 'Photocopy Shops', 'futa', 'ayotheg', 'education', 118, null, false, 'https://futapastq.com'),
    ('altmk', 'AltMK', 'Trusted student marketplace around South Gate & Obanla', 'WhatsApp Status Broadcasts', 'futa', 'sambuilds', 'commerce', 98, '/logos/altmk-white-logo.webp', true, 'https://altmk.shop'),
    ('courserep', 'CourseRep', 'Lecture timetable alerts, venue changes & assignment deadlines', 'Buried Class Group Chats', 'futa', 'ayotheg', 'utilities', 84, null, false, 'https://courserep.app'),
    -- UNILAG (5)
    ('lagsplit', 'LagSplit', 'Split hostel light, water & Wi-Fi bills without roommate drama', 'Spreadsheet Tallies', 'unilag', 'zainabships', 'finance', 152, null, false, 'https://lagsplit.app'),
    ('akoka-ride', 'Akoka Ride', 'Real-time cab & shuttle fare estimator across UNILAG gates', 'Guessing Cab Fares', 'unilag', 'ologi', 'navigation', 121, null, false, 'https://akokaride.com'),
    ('hallmate', 'HallMate', 'Verified hostel bedspace swaps & roommate matching', 'Telegram Brokers', 'unilag', 'zainabships', 'social', 109, null, false, 'https://hallmate.ng'),
    ('lagswap', 'LagSwap', 'Buy & sell pre-loved textbooks, fans & gadgets on campus', 'Random Classifieds', 'unilag', 'ologi', 'commerce', 93, null, false, 'https://lagswap.ng'),
    ('akoka-notes', 'Akoka Notes', 'Crowdsourced lecture summaries for 100L–500L courses', 'Missing Lecture Slides', 'unilag', 'zainabships', 'education', 76, null, false, 'https://akokanotes.com'),
    -- OAU (4)
    ('campus-power', 'Campus Power', 'Live crowd-reported power status across OAU halls & quarters', 'Asking ''Is there light?''', 'oau', 'tundewired', 'utilities', 164, null, false, 'https://campuspower.ng'),
    ('subhub', 'SUBHub', 'Discover verified student food & service vendors around SUB', 'Word of Mouth', 'oau', 'tundewired', 'commerce', 88, null, false, 'https://subhub.ng'),
    ('ife-eats', 'Ife Eats', 'Fast hostel meal ordering from trusted campus kitchens', 'Long Cafeteria Queues', 'oau', 'tundewired', 'commerce', 95, null, false, 'https://ifeeats.com'),
    ('great-ife-gps', 'Great Ife GPS', 'Walking routes between faculties, halls & lecture theatres', 'Getting Lost at 7am', 'oau', 'tundewired', 'navigation', 71, null, false, 'https://greatifegps.com'),
    -- LAUTECH (3)
    ('underg-pay', 'UnderG Pay', 'Zero-fee peer transfers & hostel rent tracking for Under-G', 'Bank Transfer Screenshots', 'lautech', 'dapo_ogb', 'finance', 102, null, false, 'https://undergpay.ng'),
    ('quickprint', 'QuickPrint', 'Upload PDFs from your hostel & pick up printed handouts at gate', 'Waiting in Cafe Queues', 'lautech', 'dapo_ogb', 'education', 83, null, false, 'https://quickprint.ng'),
    ('ogb-shuttle', 'OGB Shuttle', 'Live bus availability between Adenike, Under-G & Main Gate', 'Waiting at Bus Stops', 'lautech', 'dapo_ogb', 'utilities', 64, null, false, 'https://ogbshuttle.ng'),
    -- UI (2)
    ('bello-bites', 'Bello Bites', 'Late-night food & snack delivery across UI halls of residence', 'Walking to Agbowo', 'ui', 'seyi_ui', 'commerce', 89, null, false, 'https://bellobites.ng'),
    ('ui-cgpa', 'UI Gradebook', '4.0-scale CGPA simulator & graduation target planner for UI', 'Manual Excel Sheets', 'ui', 'seyi_ui', 'education', 67, null, false, 'https://uigradebook.com'),
    -- CU (2)
    ('hebron-notes', 'Hebron Notes', 'Structured lecture flashcards & study rooms for CU students', 'Scattered Google Docs', 'cu', 'chidi_cu', 'education', 78, null, false, 'https://hebronnotes.com'),
    ('chapel-pulse', 'Chapel Pulse', 'Campus event calendar & club announcements in one clean feed', 'Missed Flyers', 'cu', 'chidi_cu', 'social', 61, null, false, 'https://chapelpulse.app')
) as v(slug, name, tagline, alt_to, campus_slug, builder_handle, category, upvote_count, logo_url, dark_logo_well, live_url)
join public.campuses c on c.slug = v.campus_slug
join public.builders b on b.handle = v.builder_handle
on conflict (slug) do update set
  name = excluded.name,
  tagline = excluded.tagline,
  alt_to = excluded.alt_to,
  campus_id = excluded.campus_id,
  submitted_by = excluded.submitted_by,
  category = excluded.category,
  upvote_count = excluded.upvote_count,
  logo_url = excluded.logo_url,
  dark_logo_well = excluded.dark_logo_well,
  live_url = excluded.live_url,
  status = 'approved';

-- 5. STORIES (4 published builder stories)
insert into public.stories (
  slug, quote, read_time, portrait_bg, builder_id, campus_id, featured_product_id, status, published_at
)
select
  v.slug,
  v.quote,
  v.read_time,
  v.portrait_bg,
  b.id,
  c.id,
  p.id,
  'published',
  v.published_at
from (
  values
    ('maps-by-futa-7am-lab', 'Built Maps By FUTA so freshers never miss a 7am lab.', '4 min read', '#1F2937', 'ayotheg', 'futa', 'maps-by-futa', now() - interval '1 day'),
    ('campus-power-harmattan-weekend', 'We shipped Campus Power in one harmattan weekend.', '3 min read', '#1E3A8A', 'tundewired', 'oau', 'campus-power', now() - interval '2 days'),
    ('lagsplit-hostel-bills', 'Over 2,400 Akoka students split hostel bills without drama.', '5 min read', '#064E3B', 'zainabships', 'unilag', 'lagsplit', now() - interval '3 days'),
    ('campus-pay-between-lectures', 'I used to build 9 hours a day between lectures.', '4 min read', '#27272A', 'sambuilds', 'futa', 'campus-pay', now() - interval '4 days')
) as v(slug, quote, read_time, portrait_bg, builder_handle, campus_slug, product_slug, published_at)
join public.builders b on b.handle = v.builder_handle
join public.campuses c on c.slug = v.campus_slug
join public.products p on p.slug = v.product_slug
on conflict (slug) do update set
  quote = excluded.quote,
  read_time = excluded.read_time,
  portrait_bg = excluded.portrait_bg,
  builder_id = excluded.builder_id,
  campus_id = excluded.campus_id,
  featured_product_id = excluded.featured_product_id,
  status = 'published';
