"use client";

import { useState } from "react";
import { WorldsTeam } from "@/components/worlds-team";
import { canonicalRole } from "@/lib/data-quality";
import type { Game } from "@/lib/game";
import type { Match } from "@/lib/matches";
import type { RosterPlayer } from "@/lib/roster";
import type { RosterSnapshot } from "@/lib/roster-integrity";

const roles = {
  top: { label: "Top", icon: "top", order: 0 },
  jungle: { label: "Jungle", icon: "jungle", order: 1 },
  mid: { label: "Mid", icon: "middle", order: 2 },
  adc: { label: "ADC", icon: "bottom", order: 3 },
  support: { label: "Support", icon: "utility", order: 4 },
};
const playerRole = (player: RosterPlayer) => canonicalRole(player.role ?? player.position ?? player.lane ?? player.role_name);
const isSub = (player: RosterPlayer) => player.substitute || player.is_substitute || player.status?.toLowerCase().includes("sub");

function Player({ player, game }: { player: RosterPlayer; game: Game }) {
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const name = player.nickname || player.name || "Player to be announced";
  const role = game === "lol" ? playerRole(player) : undefined;
  return <li className="match-roster-player">
    {player.image_url && failedImage !== player.image_url
      ? <img className="match-roster-portrait" src={player.image_url} alt="" width={48} height={48} onError={() => setFailedImage(player.image_url!)} />
      : <span className="match-roster-portrait match-roster-initial" aria-hidden="true">{name.slice(0, 2).toUpperCase()}</span>}
    <div><strong>{name}</strong><span className="match-roster-role">{role ? <><img src={`/icons/position-${roles[role].icon}.svg`} width={16} height={16} alt="" />{roles[role].label}</> : game === "lol" ? "Role unavailable" : "Player"}</span></div>
    {isSub(player) && <span className="match-roster-sub">SUB</span>}
  </li>;
}

export function MatchRosters({ teams, rosters, game }: { teams: Match["opponents"]; rosters: RosterSnapshot[]; game: Game }) {
  return <section className="match-rosters" aria-labelledby="match-rosters-title">
    <h2 id="match-rosters-title">Team rosters</h2>
    <p>PandaScore tournament squads. Starting lineups may change.</p>
    {game==="lol" && teams.length===2 && rosters[0]?.players.length>0 && rosters[1]?.players.length>0 && <details className="role-compare"><summary>Compare players by role</summary>
      <table><thead><tr><th>{teams[0].name}</th><th>Role</th><th>{teams[1].name}</th></tr></thead>
      <tbody>{Object.entries(roles).map(([role,info])=>{
        const names=rosters.slice(0,2).map(r=>r.players.filter(p=>playerRole(p)===role).map(p=>(p.nickname||p.name||"TBA")+(isSub(p)?" (sub)":"")).join(", ")||"—");
        return <tr key={role}><td>{names[0]}</td><th>{info.label}</th><td>{names[1]}</td></tr>
      })}</tbody></table></details>}
    <div className="match-rosters-grid">{[0, 1].map(index => {
      const team = teams[index];
      const roster = rosters[index];
      const players = [...(roster?.players ?? [])].sort((a, b) => {
        const subOrder = Number(Boolean(isSub(a))) - Number(Boolean(isSub(b)));
        const aRole = playerRole(a), bRole = playerRole(b);
        return subOrder || (game === "lol" ? (aRole ? roles[aRole].order : 99) - (bRole ? roles[bRole].order : 99) : 0);
      });
      return <div className="match-roster-team" key={index}>
        <h3><WorldsTeam team={team ?? { name: "Team to be announced" }} game={game} /></h3>
        {players.length ? <ul>{players.map(player => <Player key={player.id} player={player} game={game} />)}</ul> : <p>{team?.id == null ? "Players will appear once the team is confirmed." : "Tournament roster unavailable."}</p>}
        {roster?.omitted ? <p>Some entries were omitted because their identity or team membership could not be resolved.</p> : null}
        {roster?.sourceDate && <small>Provider response: {new Date(roster.sourceDate).toISOString().slice(0, 16).replace("T", " ")} UTC. This is not a lineup confirmation time.</small>}
      </div>;
    })}</div>
  </section>;
}
