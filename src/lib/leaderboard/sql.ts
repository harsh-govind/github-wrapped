import { bucket } from "@/lib/leaderboard/periods";
import type { Period } from "@/types";

export const RANKED_SQL = `
  with totals as (
    select "developerId", sum(count) as count, count(*) as active
    from contribution where day between $1 and $2 group by "developerId"
  ),
  ranked as (
    select *, rank() over (order by count desc) as place, count(*) over () as people from totals
  ),
  best as (
    select day, max(count) as count from contribution
    where day between $1 and $2 and day <= $3 group by day
  ),
  wins as (
    select c."developerId", count(*) as won from best
    join contribution c on c.day = best.day and c.count = best.count
    group by c."developerId"
  )
  select d.id, d.login, d.name, ranked.place, ranked.count, ranked.active, ranked.people,
         coalesce(wins.won, 0) as won
  from ranked join developer d on d.id = ranked."developerId"
  left join wins on wins."developerId" = ranked."developerId"`;

const sums = (period: Exclude<Period, "year">) => `
  with sums as (
    select ${bucket[period]} as start, "developerId", sum(count) as count
    from contribution where day between $1 and $2 group by start, "developerId"
  )`;

export const winnersSql = (period: Exclude<Period, "year">) => `
  ${sums(period)},
  ranked as (
    select *, rank() over (partition by start order by count desc) as r,
           count(*) over (partition by start) as field, sum(count) over (partition by start) as total
    from sums
  ),
  best as (
    select start, string_agg("developerId"::text, ',') as ids, max(count) as count, max(field) as field, max(total) as total
    from ranked where r = 1 group by start
  )
  select *, count(*) over () as periods from best order by start desc limit $3 offset $4`;

export const wonPeriodsSql = (period: Exclude<Period, "year">) => `
  ${sums(period)},
  best as (select start, max(count) as count from sums group by start)
  select sums.start from sums join best on best.start = sums.start and best.count = sums.count
  where sums."developerId" = $3`;
