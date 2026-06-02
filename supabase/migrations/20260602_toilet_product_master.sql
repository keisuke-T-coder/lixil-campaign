insert into public.product_groups (id, name, short_name, category, display_order)
values ('refresh', 'リフレッシュ', 'リフレッシュ', 'toilet', 4)
on conflict (id) do update set
  name = excluded.name,
  short_name = excluded.short_name,
  category = excluded.category,
  display_order = excluded.display_order,
  active = true;

update public.product_groups set display_order = 5 where id = 'seat';
update public.product_groups set display_order = 6 where id = 'otherToilet';
update public.product_groups set display_order = 7 where id = 'deodorant';
update public.product_groups set display_order = 8 where id = 'ecoaqua';

update public.products
set active = false
where code in (
  'SATIS_S', 'SATIS_G', 'SATIS_X',
  'AMEJU_INTEGRATED', 'AMEJU_3SET', 'PLEAT',
  'CW-PASSO', 'CW-KA', 'CW-KB', 'CW-VA', 'CW-OTHER'
);

insert into public.products
  (code, product_group_id, name, variant_name, list_price, custom_code_allowed, display_order)
values
  ('DV-S815', 'satis', 'サティスSタイプ', 'サティスSタイプ', 262000, false, 1),
  ('DV-S816', 'satis', 'サティスSタイプ', 'サティスSタイプ', 297000, false, 2),
  ('DV-S815H', 'satis', 'サティスSタイプ', 'サティスSタイプ', 267000, false, 3),
  ('DV-S816H', 'satis', 'サティスSタイプ', 'サティスSタイプ', 302000, false, 4),
  ('DV-S825', 'satis', 'サティスSタイプ', 'サティスSタイプ', 257000, false, 5),
  ('DV-S826', 'satis', 'サティスSタイプ', 'サティスSタイプ', 297000, false, 6),
  ('DV-S825H', 'satis', 'サティスSタイプ', 'サティスSタイプ', 262000, false, 7),
  ('DV-S826H', 'satis', 'サティスSタイプ', 'サティスSタイプ', 302000, false, 8),
  ('DV-G315', 'satis', 'サティスGタイプ', 'サティスGタイプ', 255000, false, 9),
  ('DV-G316', 'satis', 'サティスGタイプ', 'サティスGタイプ', 295000, false, 10),
  ('DV-G318', 'satis', 'サティスGタイプ', 'サティスGタイプ', 332000, false, 11),
  ('DV-G315H', 'satis', 'サティスGタイプ', 'サティスGタイプ', 260000, false, 12),
  ('DV-G316H', 'satis', 'サティスGタイプ', 'サティスGタイプ', 300000, false, 13),
  ('DV-G318H', 'satis', 'サティスGタイプ', 'サティスGタイプ', 340000, false, 14),
  ('DV-X116/BW1', 'satis', 'サティスXタイプ', 'サティスXタイプ', 280000, false, 15),
  ('DV-X116H/BW1', 'satis', 'サティスXタイプ', 'サティスXタイプ', 285000, false, 16),
  ('DV-X116/BKG', 'satis', 'サティスXタイプ', 'サティスXタイプ', 318000, false, 17),
  ('DV-X116/TPG', 'satis', 'サティスXタイプ', 'サティスXタイプ', 318000, false, 18),
  ('DV-X116/GYG', 'satis', 'サティスXタイプ', 'サティスXタイプ', 318000, false, 19),
  ('DV-X116H/BKG', 'satis', 'サティスXタイプ', 'サティスXタイプ', 323000, false, 20),
  ('DV-X116H/TPG', 'satis', 'サティスXタイプ', 'サティスXタイプ', 323000, false, 21),
  ('DV-X116H/GYG', 'satis', 'サティスXタイプ', 'サティスXタイプ', 323000, false, 22),
  ('DT-CL114AU', 'pleat', 'プレアスLS', 'プレアスLS', 221200, false, 1),
  ('DT-CL115AU', 'pleat', 'プレアスLS', 'プレアスLS', 241200, false, 2),
  ('DT-CL116AU', 'pleat', 'プレアスLS', 'プレアスLS', 281200, false, 3),
  ('DT-CL114AHU', 'pleat', 'プレアスLS', 'プレアスLS', 226200, false, 4),
  ('DT-CL115AHU', 'pleat', 'プレアスLS', 'プレアスLS', 246200, false, 5),
  ('DT-CL116AHU', 'pleat', 'プレアスLS', 'プレアスLS', 286200, false, 6),
  ('DT-Z381', 'ameju', 'アメージュ', 'アメージュ', 183600, false, 1),
  ('DT-Z382', 'ameju', 'アメージュ', 'アメージュ', 193600, false, 2),
  ('DT-Z384', 'ameju', 'アメージュ', 'アメージュ', 217600, false, 3),
  ('DT-Z386', 'ameju', 'アメージュ', 'アメージュ', 277600, false, 4),
  ('DT-Z381H', 'ameju', 'アメージュ', 'アメージュ', 185600, false, 5),
  ('DT-Z382H', 'ameju', 'アメージュ', 'アメージュ', 195600, false, 6),
  ('DT-Z384H', 'ameju', 'アメージュ', 'アメージュ', 219600, false, 7),
  ('DT-Z386H', 'ameju', 'アメージュ', 'アメージュ', 279600, false, 8),
  ('DWV-SA23G', 'refresh', 'リフレッシュ', 'リフレッシュ', 184000, false, 1),
  ('DWV-SA24G', 'refresh', 'リフレッシュ', 'リフレッシュ', 224000, false, 2),
  ('DWV-SB23G', 'refresh', 'リフレッシュ', 'リフレッシュ', 189000, false, 3),
  ('DWV-SB24G', 'refresh', 'リフレッシュ', 'リフレッシュ', 229000, false, 4),
  ('DWV-SA23GH', 'refresh', 'リフレッシュ', 'リフレッシュ', 184000, false, 5),
  ('DWV-SA24GH', 'refresh', 'リフレッシュ', 'リフレッシュ', 224000, false, 6),
  ('DWV-SB23GH', 'refresh', 'リフレッシュ', 'リフレッシュ', 189000, false, 7),
  ('DWV-SB24GH', 'refresh', 'リフレッシュ', 'リフレッシュ', 229000, false, 8),
  ('DWT-ZC181', 'refresh', 'リフレッシュ', 'リフレッシュ', 114000, false, 9),
  ('DWT-ZB182', 'refresh', 'リフレッシュ', 'リフレッシュ', 139000, false, 10),
  ('DWT-ZB186', 'refresh', 'リフレッシュ', 'リフレッシュ', 179000, false, 11),
  ('DWT-ZA182', 'refresh', 'リフレッシュ', 'リフレッシュ', 139000, false, 12),
  ('DWT-ZA186', 'refresh', 'リフレッシュ', 'リフレッシュ', 179000, false, 13),
  ('DWT-ZB152', 'refresh', 'リフレッシュ', 'リフレッシュ', 134000, false, 14),
  ('DWT-ZB156', 'refresh', 'リフレッシュ', 'リフレッシュ', 174000, false, 15),
  ('DWT-ZA152', 'refresh', 'リフレッシュ', 'リフレッシュ', 134000, false, 16),
  ('DWT-ZA156', 'refresh', 'リフレッシュ', 'リフレッシュ', 174000, false, 17),
  ('CW-EA21A', 'seat', 'シートタイプ', 'シートタイプ', 128000, false, 1),
  ('CW-EA21AQ', 'seat', 'シートタイプ', 'シートタイプ', 138000, false, 2),
  ('CW-EA22A', 'seat', 'シートタイプ', 'シートタイプ', 149000, false, 3),
  ('CW-EA22AQ', 'seat', 'シートタイプ', 'シートタイプ', 159000, false, 4),
  ('CW-EA23A', 'seat', 'シートタイプ', 'シートタイプ', 181000, false, 5),
  ('CW-EA23AQ', 'seat', 'シートタイプ', 'シートタイプ', 191000, false, 6),
  ('CW-EA24A', 'seat', 'シートタイプ', 'シートタイプ', 191000, false, 7),
  ('CW-EA24AQ', 'seat', 'シートタイプ', 'シートタイプ', 201000, false, 8),
  ('CW-KA31A', 'seat', 'シートタイプ', 'シートタイプ', 111000, false, 9),
  ('CW-KA31AQ', 'seat', 'シートタイプ', 'シートタイプ', 126000, false, 10),
  ('CW-KA32A', 'seat', 'シートタイプ', 'シートタイプ', 133000, false, 11),
  ('CW-KA32AQ', 'seat', 'シートタイプ', 'シートタイプ', 148000, false, 12),
  ('CW-KB31', 'seat', 'シートタイプ', 'シートタイプ', 92900, false, 13),
  ('CW-KB32', 'seat', 'シートタイプ', 'シートタイプ', 113500, false, 14)
on conflict (code) do update set
  product_group_id = excluded.product_group_id,
  name = excluded.name,
  variant_name = excluded.variant_name,
  list_price = excluded.list_price,
  custom_code_allowed = excluded.custom_code_allowed,
  display_order = excluded.display_order,
  active = true;

select
  'toilet product master updated' as message,
  (select count(*) from public.products where active = true) as active_product_count;
