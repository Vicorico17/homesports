// One SQLite-backed Durable Object per game. Only the server route can call this binding.
const hour = 3600000;
export class PredictionBoard {
  constructor(ctx, env) {
    this.storage = ctx.storage;
    this.env = env;
    this.query = (statement,...args) => [...ctx.storage.sql.exec(statement,...args)];
    this.query(`CREATE TABLE IF NOT EXISTS fixtures (
      match INTEGER PRIMARY KEY, a INTEGER, b INTEGER, home TEXT, away TEXT,
      kickoff INTEGER, next_check INTEGER, winner INTEGER, actual_start INTEGER)`);
    this.query(`CREATE TABLE IF NOT EXISTS votes (
      player TEXT, match INTEGER, team INTEGER, picked INTEGER,
      PRIMARY KEY(player,match))`);
    this.query("CREATE INDEX IF NOT EXISTS by_match ON votes(match,team)");
  }

  async fetch(request) {
    const { player, fixture, team, action, matches = [] } = await request.json();
    const sql = this.query;
    if (action === "delete") {
      sql("DELETE FROM votes WHERE player=?",player);
      sql("DELETE FROM fixtures WHERE NOT EXISTS (SELECT 1 FROM votes WHERE votes.match=fixtures.match)");
      return Response.json({deleted:true});
    }
    if (action === "pick") {
      const {match,a,b,home,away,kickoff} = fixture;
      const now = Date.now();
      const [old] = sql("SELECT * FROM fixtures WHERE match=?",match);
      if (!player || ![a,b].includes(team) || !(kickoff > now) ||
        (old && (old.winner !== null || old.kickoff <= now || old.a !== a || old.b !== b))) {
        return Response.json({error:"Picks are closed for this match."},{status:409});
      }
      const check = kickoff + hour;
      sql(`INSERT INTO fixtures(match,a,b,home,away,kickoff,next_check) VALUES(?,?,?,?,?,?,?)
        ON CONFLICT(match) DO UPDATE SET kickoff=min(kickoff,excluded.kickoff),next_check=min(next_check,excluded.next_check)`,
        match,a,b,home,away,kickoff,check);
      sql("INSERT OR REPLACE INTO votes VALUES(?,?,?,?)",player,match,team,now);
      await this.schedule();
    }
    const mine = player ? sql(`SELECT match,team,home,away,a,kickoff,
      CASE WHEN winner IS NULL THEN 'pending' WHEN winner=0 OR picked>=actual_start THEN 'void'
        WHEN winner=team THEN 'correct' ELSE 'missed' END outcome
      FROM votes JOIN fixtures USING(match) WHERE player=? ORDER BY kickoff DESC LIMIT 250`,player) : [];
    const totals = sql(`SELECT match,team,count(*) AS n FROM votes JOIN fixtures USING(match)
      WHERE kickoff>? AND winner IS NULL GROUP BY match,team`,Date.now());
    const leaders = sql(`SELECT substr(player,1,8) AS alias, sum(team=winner) AS points,count(*) AS played
      FROM votes JOIN fixtures USING(match) WHERE winner>0 AND picked<actual_start
      GROUP BY player ORDER BY points DESC,played ASC,alias LIMIT 20`);
    const deadlines = sql(`SELECT match,kickoff,a,b,winner IS NOT NULL AS settled FROM fixtures
      WHERE match IN (SELECT value FROM json_each(?))`,JSON.stringify(matches));
    return Response.json({mine,totals,leaders,deadlines,alias:player?.slice(0,8) ?? null});
  }

  async schedule() {
    const [row] = this.query("SELECT min(CASE WHEN winner IS NULL THEN next_check ELSE kickoff+? END) due FROM fixtures",90*24*hour);
    const current = await this.storage.getAlarm?.(); if (row.due !== null && (current == null || current > row.due)) await this.storage.setAlarm(Math.max(Date.now()+1000,row.due));
  }

  async alarm() {
    const sql = this.query;
    const now = Date.now();
    const cutoff = now - 90*24*hour;
    sql("DELETE FROM votes WHERE match IN (SELECT match FROM fixtures WHERE kickoff<=?)",cutoff);
    sql("DELETE FROM fixtures WHERE kickoff<=?",cutoff);
    for (const f of sql("SELECT * FROM fixtures WHERE winner IS NULL AND next_check<=? ORDER BY next_check LIMIT 5",now)) {
      let winner = null, start = f.kickoff;
      try {
        const response = await fetch("https://api.pandascore.co/matches/"+f.match,{
          headers:{Authorization:"Bearer "+this.env.PANDASCORE_API_KEY},signal:AbortSignal.timeout(6000)
        });
        if(response.ok){
          const item = await response.json();
          if(item.id === f.match){
            const ids = item.opponents?.map(o=>o.opponent?.id) ?? [];
            if (item.status === "canceled") winner = 0;
            if (item.status === "finished") {
              start = Date.parse(item.begin_at) || f.kickoff;
              if(!ids.includes(f.a) || !ids.includes(f.b) || item.draw || item.forfeit) winner = 0;
              else if([f.a,f.b].includes(item.winner_id)) winner = item.winner_id;
            }
          }
        }
      } catch { /* Retry later without assigning a speculative win. */ }
      if(winner === null && now - f.kickoff > 7*24*hour) winner = 0;
      sql("UPDATE fixtures SET winner=?,actual_start=?,next_check=? WHERE match=?",winner,start,now+(now-f.kickoff>12*hour?6*hour:hour/2),f.match);
    }
    await this.schedule();
  }
}

