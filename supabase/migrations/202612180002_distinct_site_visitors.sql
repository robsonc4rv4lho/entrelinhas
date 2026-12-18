create or replace function public.get_site_analytics(p_start date)
returns jsonb language sql security definer set search_path = '' as $$
select jsonb_build_object(
'totals',jsonb_build_object('views',coalesce((select sum(views) from private.analytics_pageviews where day>=p_start),0),'uniqueVisitors',(select count(distinct visitor_hash) from private.analytics_visitors where day>=p_start)),
'daily',coalesce((select jsonb_agg(jsonb_build_object('day',d.day,'views',d.views,'visitors',d.visitors) order by d.day) from (select p.day,sum(p.views)::bigint views,(select count(*) from private.analytics_visitors v where v.day=p.day) visitors from private.analytics_pageviews p where p.day>=p_start group by p.day)d),'[]'::jsonb),
'sources',coalesce((select jsonb_agg(jsonb_build_object('source',s.source,'views',s.views) order by s.views desc) from (select source,sum(views)::bigint views from private.analytics_pageviews where day>=p_start group by source)s),'[]'::jsonb),
'devices',coalesce((select jsonb_agg(jsonb_build_object('device',s.device,'views',s.views) order by s.views desc) from (select device,sum(views)::bigint views from private.analytics_pageviews where day>=p_start group by device)s),'[]'::jsonb)
); $$;