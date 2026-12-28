import type { FinalGame, FinalPlayer } from "@/lib/worlds-final";
import "./game-stats.css";

const columns: [string, Exclude<keyof FinalPlayer,'details'>][] = [
  ["Character","champion"], ["K","kills"], ["D","deaths"], ["A","assists"],
  ["Net worth","netWorth"], ["Gold earned","goldEarned"], ["Vision","vision"], ["Damage (all targets)","damage"]
];
const display = (value?: string | number) => typeof value === "number" ? value.toLocaleString("en-US") : value ?? "—";

export function GameStats({game}: {game:FinalGame}) {
  const teams = game.teams;
  const objectives = [...new Set(teams.flatMap(t=>t.objectives.map(o=>o.name)))]
    .filter(name=>/tower|dragon|baron|herald|grub|inhibitor|atakhan|spike|defuse/i.test(name))
    .filter(name=>!/plate/i.test(name));
  const metrics: [string,(number|undefined)[]][] = [
    ["Kills",teams.map(t=>t.kills)], ["Deaths",teams.map(t=>t.deaths)],
    ["Assists",teams.map(t=>t.assists)], ["Net worth",teams.map(t=>t.netWorth)]
  ];
  for (const name of objectives) metrics.push([name, teams.map(t=>t.objectives.find(o=>o.name===name)?.count)]);
  const rows = metrics.filter(([,values])=>values.some(v=>v!=null));
  const visible = columns.filter(([,key])=>teams.some(t=>t.players.some(p=>p[key]!=null)));
  if (!rows.length && !visible.length) return null;
  return <div className="game-stats">
    {!!rows.length && <div className="stats-scroll" tabIndex={0} role="region" aria-label="Team comparison">
      <table><thead><tr><th scope="col">Team stats</th>{teams.map(t=><th scope="col" key={t.id}>{t.name}{t.won && game.finished && <small>Winner</small>}</th>)}</tr></thead>
      <tbody>{rows.map(([label,values])=><tr key={label}><th scope="row">{label}</th>{values.map((v,i)=><td key={teams[i].id}>{display(v)}</td>)}</tr>)}</tbody></table>
    </div>}
    {!!visible.length && teams.map(t=>t.players.length>0 && <div key={t.id} className="stats-scroll" tabIndex={0} role="region" aria-label={t.name+" players"}>
      <table><caption>{t.name}</caption><thead><tr><th scope="col">Player</th>{visible.map(([label,key])=><th key={key} scope="col">{label}</th>)}</tr></thead>
      <tbody>{t.players.map(p=><tr key={p.id}><th scope="row">{p.name}</th>{visible.map(([,key])=><td key={key}>{display(p[key])}</td>)}</tr>)}</tbody></table>
    </div>)}
    <p>K / D / A = kills / deaths / assists. A dash means GRID did not report a value.</p>
  </div>;
}

export function GameLabel({game}:{game:FinalGame}) {
  return <>Game {game.number} · {game.finished?"Finished":game.started?"In progress":"Upcoming"}
    {game.seconds != null && " · "+Math.floor(game.seconds/60)+":"+String(Math.floor(game.seconds%60)).padStart(2,"0")}</>;
}
