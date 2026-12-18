create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table if not exists private.analytics_pageviews (
  day date not null, page_path text not null, source text not null, device text not null,
  views bigint not null default 0, primary key (day, page_path, source, device)
);
create table if not exists private.analytics_visitors (
  day date not null, visitor_hash text not null, first_seen timestamptz not null default now(),
  primary key (day, visitor_hash)
);
create index if not exists analytics_pageviews_day_idx on private.analytics_pageviews(day desc);
create index if not exists analytics_visitors_day_idx on private.analytics_visitors(day desc);
revoke all on all tables in schema private from public, anon, authenticated;
create or replace function public.record_site_visit(p_day date,p_page_path text,p_source text,p_device text,p_visitor_hash text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into private.analytics_pageviews(day,page_path,source,device,views) values(p_day,p_page_path,p_source,p_device,1)
  on conflict(day,page_path,source,device) do update set views=private.analytics_pageviews.views+1;
  insert into private.analytics_visitors(day,visitor_hash) values(p_day,p_visitor_hash) on conflict(day,visitor_hash) do nothing;
end; $$;
revoke all on function public.record_site_visit(date,text,text,text,text) from public,anon,authenticated;
grant execute on function public.record_site_visit(date,text,text,text,text) to service_role;
create or replace function public.get_site_analytics(p_start date)
returns jsonb language sql security definer set search_path = '' as $$
select jsonb_build_object(
'totals',jsonb_build_object('views',coalesce((select sum(views) from private.analytics_pageviews where day>=p_start),0),'uniqueVisitors',(select count(*) from private.analytics_visitors where day>=p_start)),
'daily',coalesce((select jsonb_agg(jsonb_build_object('day',d.day,'views',d.views,'visitors',d.visitors) order by d.day) from (select p.day,sum(p.views)::bigint views,(select count(*) from private.analytics_visitors v where v.day=p.day) visitors from private.analytics_pageviews p where p.day>=p_start group by p.day)d),'[]'::jsonb),
'sources',coalesce((select jsonb_agg(jsonb_build_object('source',s.source,'views',s.views) order by s.views desc) from (select source,sum(views)::bigint views from private.analytics_pageviews where day>=p_start group by source)s),'[]'::jsonb),
'devices',coalesce((select jsonb_agg(jsonb_build_object('device',s.device,'views',s.views) order by s.views desc) from (select device,sum(views)::bigint views from private.analytics_pageviews where day>=p_start group by device)s),'[]'::jsonb)
); $$;
revoke all on function public.get_site_analytics(date) from public,anon,authenticated;
grant execute on function public.get_site_analytics(date) to service_role;
