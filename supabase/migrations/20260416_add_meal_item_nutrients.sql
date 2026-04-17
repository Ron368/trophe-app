alter table meal_items
  add column if not exists food_name text,
  add column if not exists unit text default 'g',
  add column if not exists calories numeric,
  add column if not exists protein numeric,
  add column if not exists carbs numeric,
  add column if not exists fats numeric,
  add column if not exists sugar numeric,
  add column if not exists sodium numeric;

alter table meal_items
  alter column food_id drop not null;

alter table foods
  add column if not exists serving_size_g numeric,
  add column if not exists serving_unit text;
