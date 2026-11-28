-- Find a maker: initial schema. Plain-words version: supabase/SCHEMA.md
-- Admin and API routes use the service role key, which bypasses RLS.

create extension if not exists vector with schema extensions;

create or replace function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------- categories
create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name        text not null,
  parent_id   uuid references public.categories(id) on delete restrict,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------- makers
create table public.makers (
  id                       uuid primary key default gen_random_uuid(),
  user_id                  uuid unique references auth.users(id) on delete cascade,
  status                   text not null default 'pending' check (status in ('pending', 'live', 'hidden')),
  alias                    text not null,
  slug                     text not null unique check (slug ~ '^[a-z0-9-]+$'),
  bio                      text,
  website                  text,
  instagram                text,
  district                 text,
  ships                    boolean not null default false,
  price_min                int check (price_min >= 0),
  price_max                int check (price_max >= 0),
  takes_commissions        boolean not null default true,
  customisation_level      text check (customisation_level in ('as-is', 'variations', 'fully-bespoke')),
  lead_time_days           int check (lead_time_days >= 0),
  monthly_capacity         int check (monthly_capacity >= 0),
  how_clients_find_you     text,
  commission_income_share  smallint check (commission_income_share between 0 and 100),
  handmade_pledge_at       timestamptz,
  phone_verified_at        timestamptz,
  image_consent_at         timestamptz,
  approved_at              timestamptz,
  embedding                extensions.vector(768),
  is_example               boolean not null default false,
  ref                      text,
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now(),
  check (price_min is null or price_max is null or price_max >= price_min),
  check (user_id is not null or is_example)
);

-- Private maker fields, owner + server only.
create table public.maker_private (
  maker_id       uuid primary key references public.makers(id) on delete cascade,
  name           text,
  contact_email  text,
  phone          text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table public.maker_categories (
  maker_id     uuid not null references public.makers(id) on delete cascade,
  category_id  uuid not null references public.categories(id) on delete cascade,
  primary key (maker_id, category_id)
);

-- ---------------------------------------------------------------- pieces
create table public.pieces (
  id             uuid primary key default gen_random_uuid(),
  maker_id       uuid not null references public.makers(id) on delete cascade,
  title          text not null,
  description    text,
  image_path     text,
  source_url     text,
  materials      text[] not null default '{}',
  technique      text,
  uses           text[] not null default '{}',
  style_words    text[] not null default '{}',
  customisation  text check (customisation in ('as-is', 'variations', 'fully-bespoke')),
  width_cm       numeric(7,1),
  height_cm      numeric(7,1),
  depth_cm       numeric(7,1),
  price          int check (price >= 0),
  available      boolean not null default true,
  sort_order     int not null default 0,
  embedding      extensions.vector(768),
  is_example     boolean not null default false,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table public.piece_categories (
  piece_id     uuid not null references public.pieces(id) on delete cascade,
  category_id  uuid not null references public.categories(id) on delete cascade,
  primary key (piece_id, category_id)
);

-- ---------------------------------------------------------------- buyers
-- Buyer contact details, kept apart so makers can read briefs/requests without seeing them.
create table public.buyer_contacts (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid references auth.users(id) on delete set null,
  name                 text,
  email                text not null,
  privacy_accepted_at  timestamptz not null,
  ref                  text,
  created_at           timestamptz not null default now()
);

create table public.briefs (
  id                    uuid primary key default gen_random_uuid(),
  buyer_contact_id      uuid not null references public.buyer_contacts(id) on delete cascade,
  category_ids          uuid[] not null default '{}',
  uses                  text[] not null default '{}',
  for_whom              text,
  budget_band           text check (budget_band in ('<100', '100-300', '300-800', '800+')),
  deadline              date,
  size_notes            text,
  style_words           text[] not null default '{}',
  description           text,
  reference_image_path  text,
  generated_image_path  text,
  input_mode            text not null default 'form' check (input_mode in ('form', 'chat', 'voice')),
  transcript            text,
  status                text not null default 'open' check (status in ('open', 'matched', 'closed')),
  embedding             extensions.vector(768),
  ref                   text,
  created_at            timestamptz not null default now()
);

-- ---------------------------------------------------------------- promotions
create table public.promotions (
  id                     uuid primary key default gen_random_uuid(),
  maker_id               uuid not null references public.makers(id) on delete cascade,
  piece_id               uuid references public.pieces(id) on delete set null,
  target_type            text not null check (target_type in ('category', 'keyword', 'district')),
  target_value           text not null,
  price_per_request_eur  int not null check (price_per_request_eur >= 0),
  budget_eur             int check (budget_eur >= 0),
  starts_at              timestamptz,
  ends_at                timestamptz,
  status                 text not null default 'draft' check (status in ('draft', 'active', 'paused', 'ended')),
  created_at             timestamptz not null default now()
);

-- ---------------------------------------------------------------- requests
create table public.requests (
  id                uuid primary key default gen_random_uuid(),
  maker_id          uuid not null references public.makers(id) on delete cascade,
  brief_id          uuid references public.briefs(id) on delete set null,
  piece_id          uuid references public.pieces(id) on delete set null,
  source            text not null check (source in ('suggestion', 'search', 'profile', 'piece')),
  promotion_id      uuid references public.promotions(id) on delete set null,
  buyer_contact_id  uuid not null references public.buyer_contacts(id) on delete cascade,
  message           text,
  status            text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'expired')),
  responded_at      timestamptz,
  reminded_at       timestamptz,
  ref               text,
  created_at        timestamptz not null default now()
);
-- One request per maker per brief.
create unique index requests_brief_maker_uniq on public.requests (brief_id, maker_id) where brief_id is not null;

-- ---------------------------------------------------------------- matches
create table public.matches (
  id                 uuid primary key default gen_random_uuid(),
  request_id         uuid not null unique references public.requests(id) on delete cascade,
  maker_id           uuid not null references public.makers(id) on delete cascade,
  brief_id           uuid references public.briefs(id) on delete set null,
  level              text not null default 'M1' check (level in ('M1', 'M2', 'M3')),
  m1_at              timestamptz not null default now(),
  m2_at              timestamptz,
  m3_at              timestamptz,
  next_step          text check (next_step in ('call', 'visit', 'quote', 'other')),
  deal_value_eur     int check (deal_value_eur >= 0),
  confirmed_by       text check (confirmed_by in ('buyer', 'maker', 'both', 'admin')),
  follow_up_sent_at  timestamptz,
  ref                text,
  created_at         timestamptz not null default now(),
  check (level = 'M1' or m2_at is not null),
  check (level <> 'M3' or m3_at is not null)
);

-- ---------------------------------------------------------------- messages
create table public.messages (
  id           uuid primary key default gen_random_uuid(),
  request_id   uuid not null references public.requests(id) on delete cascade,
  sender_side  text not null check (sender_side in ('buyer', 'maker')),
  body         text not null,
  read_at      timestamptz,
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------- events
create table public.events (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  occurred_at  timestamptz not null default now(),
  anon_id      text,
  user_id      uuid,
  side         text check (side in ('maker', 'buyer', 'admin')),
  ref          text,
  experiment   text,
  arm          text,
  entity_type  text,
  entity_id    uuid,
  properties   jsonb not null default '{}',
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------- indexes
create index on public.categories (parent_id);
create index on public.makers (status);
create index on public.maker_categories (category_id);
create index on public.pieces (maker_id);
create index on public.piece_categories (category_id);
create index on public.buyer_contacts (user_id);
create index on public.buyer_contacts (email);
create index on public.briefs (buyer_contact_id);
create index on public.briefs (status);
create index on public.promotions (maker_id);
create index on public.requests (maker_id, status);
create index on public.requests (brief_id);
create index on public.requests (buyer_contact_id);
create index on public.matches (maker_id);
create index on public.matches (brief_id);
create index on public.messages (request_id, created_at);
create index on public.events (name, occurred_at);
create index on public.events (ref);
create index on public.events (entity_type, entity_id);
create index on public.makers using hnsw (embedding extensions.vector_cosine_ops);
create index on public.pieces using hnsw (embedding extensions.vector_cosine_ops);
create index on public.briefs using hnsw (embedding extensions.vector_cosine_ops);

create trigger makers_updated_at before update on public.makers for each row execute function public.set_updated_at();
create trigger maker_private_updated_at before update on public.maker_private for each row execute function public.set_updated_at();
create trigger pieces_updated_at before update on public.pieces for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------- RLS helpers
create or replace function public.my_maker_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.makers where user_id = (select auth.uid())
$$;

create or replace function public.my_buyer_contact_ids() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select id from public.buyer_contacts where user_id = (select auth.uid())
$$;

-- ---------------------------------------------------------------- RLS
alter table public.categories        enable row level security;
alter table public.makers            enable row level security;
alter table public.maker_private     enable row level security;
alter table public.maker_categories  enable row level security;
alter table public.pieces            enable row level security;
alter table public.piece_categories  enable row level security;
alter table public.buyer_contacts    enable row level security;
alter table public.briefs            enable row level security;
alter table public.promotions        enable row level security;
alter table public.requests          enable row level security;
alter table public.matches           enable row level security;
alter table public.messages          enable row level security;
alter table public.events            enable row level security;
-- events: no policies at all; server only.

-- categories: public read
create policy "categories readable" on public.categories for select to anon, authenticated using (true);

-- makers: public sees live makers; a maker sees and edits their own
create policy "makers readable" on public.makers for select to anon, authenticated
  using (status = 'live' or user_id = (select auth.uid()));
create policy "maker creates own profile" on public.makers for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'pending');
create policy "maker updates own profile" on public.makers for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Makers can't set status, approval, verification, embedding or is_example themselves.
revoke insert, update on public.makers from anon, authenticated;
grant insert (user_id, alias, slug, bio, website, instagram, district, ships, price_min, price_max,
              takes_commissions, customisation_level, lead_time_days, monthly_capacity,
              how_clients_find_you, commission_income_share, handmade_pledge_at, image_consent_at, ref)
  on public.makers to authenticated;
grant update (alias, slug, bio, website, instagram, district, ships, price_min, price_max,
              takes_commissions, customisation_level, lead_time_days, monthly_capacity,
              how_clients_find_you, commission_income_share, handmade_pledge_at, image_consent_at)
  on public.makers to authenticated;

-- maker_private: owner only
create policy "maker reads own private" on public.maker_private for select to authenticated
  using (maker_id = (select public.my_maker_id()));
create policy "maker inserts own private" on public.maker_private for insert to authenticated
  with check (maker_id = (select public.my_maker_id()));
create policy "maker updates own private" on public.maker_private for update to authenticated
  using (maker_id = (select public.my_maker_id())) with check (maker_id = (select public.my_maker_id()));

-- maker_categories: public read; maker manages own
create policy "maker categories readable" on public.maker_categories for select to anon, authenticated using (true);
create policy "maker adds own categories" on public.maker_categories for insert to authenticated
  with check (maker_id = (select public.my_maker_id()));
create policy "maker removes own categories" on public.maker_categories for delete to authenticated
  using (maker_id = (select public.my_maker_id()));

-- pieces: public sees pieces of live makers; maker manages own
create policy "pieces readable" on public.pieces for select to anon, authenticated
  using (
    maker_id = (select public.my_maker_id())
    or exists (select 1 from public.makers m where m.id = pieces.maker_id and m.status = 'live')
  );
create policy "maker adds own pieces" on public.pieces for insert to authenticated
  with check (maker_id = (select public.my_maker_id()));
create policy "maker updates own pieces" on public.pieces for update to authenticated
  using (maker_id = (select public.my_maker_id())) with check (maker_id = (select public.my_maker_id()));
create policy "maker deletes own pieces" on public.pieces for delete to authenticated
  using (maker_id = (select public.my_maker_id()));

revoke insert, update on public.pieces from anon, authenticated;
grant insert (maker_id, title, description, image_path, source_url, materials, technique, uses, style_words,
              customisation, width_cm, height_cm, depth_cm, price, available, sort_order)
  on public.pieces to authenticated;
grant update (title, description, image_path, source_url, materials, technique, uses, style_words,
              customisation, width_cm, height_cm, depth_cm, price, available, sort_order)
  on public.pieces to authenticated;

-- piece_categories: public read; maker manages own
create policy "piece categories readable" on public.piece_categories for select to anon, authenticated using (true);
create policy "maker tags own pieces" on public.piece_categories for insert to authenticated
  with check (exists (select 1 from public.pieces p where p.id = piece_id and p.maker_id = (select public.my_maker_id())));
create policy "maker untags own pieces" on public.piece_categories for delete to authenticated
  using (exists (select 1 from public.pieces p where p.id = piece_id and p.maker_id = (select public.my_maker_id())));

-- buyer_contacts: a logged-in buyer reads their own; everything else server only
create policy "buyer reads own contact" on public.buyer_contacts for select to authenticated
  using (user_id = (select auth.uid()));

-- briefs: the buyer, or a maker who was asked about this brief
create policy "briefs readable by buyer or asked maker" on public.briefs for select to authenticated
  using (
    buyer_contact_id in (select public.my_buyer_contact_ids())
    or exists (select 1 from public.requests r where r.brief_id = briefs.id and r.maker_id = (select public.my_maker_id()))
  );

-- requests / matches / messages: the two people involved. Writes go through API routes.
create policy "requests readable by parties" on public.requests for select to authenticated
  using (maker_id = (select public.my_maker_id()) or buyer_contact_id in (select public.my_buyer_contact_ids()));

create policy "matches readable by parties" on public.matches for select to authenticated
  using (
    maker_id = (select public.my_maker_id())
    or exists (select 1 from public.requests r where r.id = matches.request_id
               and r.buyer_contact_id in (select public.my_buyer_contact_ids()))
  );

create policy "messages readable by parties" on public.messages for select to authenticated
  using (exists (
    select 1 from public.requests r where r.id = messages.request_id
    and (r.maker_id = (select public.my_maker_id()) or r.buyer_contact_id in (select public.my_buyer_contact_ids()))
  ));

-- promotions: maker reads own
create policy "maker reads own promotions" on public.promotions for select to authenticated
  using (maker_id = (select public.my_maker_id()));

-- ---------------------------------------------------------------- storage
-- pieces: public images, uploaded by the maker into a folder named after their maker id.
-- briefs: private (buyer reference photos, generated visuals), server only.
insert into storage.buckets (id, name, public) values ('pieces', 'pieces', true), ('briefs', 'briefs', false)
on conflict (id) do nothing;

create policy "maker uploads own piece images" on storage.objects for insert to authenticated
  with check (bucket_id = 'pieces' and (storage.foldername(name))[1] = (select public.my_maker_id())::text);
create policy "maker updates own piece images" on storage.objects for update to authenticated
  using (bucket_id = 'pieces' and (storage.foldername(name))[1] = (select public.my_maker_id())::text);
create policy "maker deletes own piece images" on storage.objects for delete to authenticated
  using (bucket_id = 'pieces' and (storage.foldername(name))[1] = (select public.my_maker_id())::text);

-- ---------------------------------------------------------------- categories (from docs/plan/categories-draft.md)
insert into public.categories (slug, name, sort_order) values
  ('wall-art', 'Wall art', 1),
  ('portraits', 'Portraits', 2),
  ('ceramics-glass', 'Ceramics & glass', 3),
  ('textiles', 'Textiles', 4),
  ('furniture-wood', 'Furniture & wood', 5),
  ('jewellery', 'Jewellery', 6),
  ('design', 'Design', 7);

insert into public.categories (slug, name, parent_id, sort_order)
select v.slug, v.name, p.id, v.sort_order
from (values
  ('painting', 'Painting', 'wall-art', 1),
  ('illustration', 'Illustration', 'wall-art', 2),
  ('print', 'Print', 'wall-art', 3),
  ('photography', 'Photography', 'wall-art', 4),
  ('textile-wall-hanging', 'Textile wall hanging', 'wall-art', 5),
  ('mixed-media', 'Mixed media', 'wall-art', 6),
  ('portrait-people', 'People', 'portraits', 1),
  ('portrait-pets', 'Pets', 'portraits', 2),
  ('portrait-places', 'Houses & places', 'portraits', 3),
  ('tableware', 'Tableware', 'ceramics-glass', 1),
  ('vases-vessels', 'Vases & vessels', 'ceramics-glass', 2),
  ('sculpture', 'Sculpture', 'ceramics-glass', 3),
  ('glass', 'Glass', 'ceramics-glass', 4),
  ('embroidery', 'Embroidery', 'textiles', 1),
  ('weaving', 'Weaving', 'textiles', 2),
  ('rugs', 'Rugs', 'textiles', 3),
  ('knit-crochet', 'Knit & crochet', 'textiles', 4),
  ('furniture', 'Furniture', 'furniture-wood', 1),
  ('small-wood-objects', 'Small wood objects', 'furniture-wood', 2),
  ('restoration', 'Restoration', 'furniture-wood', 3),
  ('rings', 'Rings', 'jewellery', 1),
  ('necklaces-pendants', 'Necklaces & pendants', 'jewellery', 2),
  ('earrings', 'Earrings', 'jewellery', 3),
  ('custom-engagement', 'Custom & engagement', 'jewellery', 4),
  ('logo-branding', 'Logo & branding', 'design', 1),
  ('lettering-calligraphy', 'Lettering & calligraphy', 'design', 2),
  ('digital-design', 'Digital design', 'design', 3)
) as v(slug, name, parent_slug, sort_order)
join public.categories p on p.slug = v.parent_slug;
