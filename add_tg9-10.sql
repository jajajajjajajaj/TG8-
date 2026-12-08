-- 기존 Supabase DB에 TG8→TG9, TG9→TG10 구간 16행을 추가합니다.
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여넣고 Run 하세요. (여러 번 실행해도 안전)
-- 출처: kingshotguide.org 건물별 TG 표 (단계 5회 합계 · 자원은 백만(M) · 시간은 업그레이드 1회 분)

insert into public.tg8_costs (id,sort_order,building,stage,gold,refined_gold,food,wood,stone,iron,minutes_per_upgrade) values
  (64,9,'도시센터','TG8→TG9',1260,180,700,700,145,36,18720),
  (65,10,'도시센터','TG9→TG10',1575,420,800,800,165,42,28800),
  (66,19,'대사관','TG8→TG9',315,43,145,145,29,7,12355),
  (67,20,'대사관','TG9→TG10',391,103,165,165,33.5,8,19008),
  (68,29,'보병대','TG8→TG9',567,79,250,250,50,12.5,2808),
  (69,30,'보병대','TG9→TG10',706,187,295,295,55,14.5,4320),
  (70,39,'기병대','TG8→TG9',567,79,250,250,50,12.5,2808),
  (71,40,'기병대','TG9→TG10',706,187,295,295,55,14.5,4320),
  (72,49,'궁병대','TG8→TG9',567,79,250,250,50,12.5,2808),
  (73,50,'궁병대','TG9→TG10',706,187,295,295,55,14.5,4320),
  (74,59,'지휘부','TG8→TG9',252,36,215,215,43.5,10.5,2246),
  (75,60,'지휘부','TG9→TG10',315,84,250,250,50,12.5,3456),
  (76,69,'병원','TG8→TG9',252,36,180,180,36,9,2620),
  (77,70,'병원','TG9→TG10',315,84,210,210,42,10.5,4032),
  (78,79,'전쟁아카데미','TG8→TG9',567,79,360,360,70,18,3744),
  (79,80,'전쟁아카데미','TG9→TG10',706,187,420,420,80,21,5760)
on conflict (building, stage) do nothing;

-- 이미 이 파일을 실행했다면 전쟁아카데미 철광 값을 바로잡음 (36 → 21, WOS 전쟁아카데미 총합 기준)
update public.tg8_costs set iron = 21 where building='전쟁아카데미' and stage='TG9→TG10';

-- 병원 기존 값 보정 (kingshotguide.org · WOS 두 곳 일치)
update public.tg8_costs set refined_gold = 12 where building='병원' and stage='TG5→TG6';
update public.tg8_costs set refined_gold = 18 where building='병원' and stage='TG6→TG7';
update public.tg8_costs set minutes_per_upgrade = 4032 where building='병원' and stage='TG7→TG8';

-- 건물별로 구간이 순서대로(Lv30→TG1 … TG9→TG10) 보이도록 정렬값 재설정
update public.tg8_costs set sort_order =
  case building
    when '도시센터' then 0
    when '대사관' then 11
    when '보병대' then 22
    when '기병대' then 33
    when '궁병대' then 44
    when '지휘부' then 55
    when '병원' then 66
    when '전쟁아카데미' then 77
    else 99 end
  + case stage
    when 'Lv30→TG1' then 1
    when 'TG1→TG2' then 2
    when 'TG2→TG3' then 3
    when 'TG3→TG4' then 4
    when 'TG4→TG5' then 5
    when 'TG5→TG6' then 6
    when 'TG6→TG7' then 7
    when 'TG7→TG8' then 8
    when 'TG8→TG9' then 9
    when 'TG9→TG10' then 10
    else 11 end;

-- 확인: 건물마다 TG8→TG9, TG9→TG10 두 줄씩 (총 16줄)
select building, stage, gold, refined_gold, food, minutes_per_upgrade
from public.tg8_costs where stage in ('TG8→TG9','TG9→TG10') order by sort_order;
