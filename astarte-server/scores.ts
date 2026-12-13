/**
 * Astarte Scorebord API Plugin voor members-api (Fastify + TypeScript)
 *
 * Functies:
 * - Alleen actieve Astarte-leden (groupie, lid, prioraat, beheerder)
 * - Maandelijkse reset exact elke 1e maandag van de maand om 12:00 (Europe/Amsterdam — luchtalarm)
 * - Eigen scorebordnaam instellen/wijzigen (standaard bijnaam of voornaam uit ledensysteem)
 *
 * Plaats dit bestand in: /opt/stack/members-api/src/routes/scores.ts
 * En registreer in src/app.ts / src/server.ts onder prefix '/api/v1':
 *   import { scoreRoutes } from './routes/scores';
 *   await app.register(scoreRoutes, { prefix: '/api/v1' });
 */

import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
// Pas deze 2 imports indien nodig aan naar de exacte paden in /opt/stack/members-api/src/:
import { pool } from "../db";
import { authenticate } from "../middleware/auth";

type AllowedGame = "groupiecooked" | "bierclicker";

const ALLOWED_GAMES = new Set<AllowedGame>(["groupiecooked", "bierclicker"]);
const ACTIVE_ROLES = new Set(["groupie", "lid", "prioraat", "beheerder"]);
const ADMIN_ROLES = new Set(["prioraat", "beheerder"]);
const MAX_SCORE = 9_000_000_000_000_000;
const NL_MONTHS_SHORT = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];

interface AuthUser {
  id: string;
  role: string;
}

function getAmsterdamParts(date: Date) {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Amsterdam",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  });
  const map: Record<string, number> = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== "literal") map[part.type] = Number(part.value);
  }
  return {
    year: map.year,
    month: map.month,
    day: map.day,
    hour: map.hour,
    minute: map.minute,
    second: map.second
  };
}

function firstMondayOfMonth(year: number, month: number): number {
  const weekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay(); // 0=zo, 1=ma
  return 1 + ((1 - weekday + 7) % 7);
}

/**
 * Berekent de actieve scorebord-maand (`YYYY-MM`) op basis van het luchtalarm:
 * Elke 1e maandag van de maand om 12:00:00 Europe/Amsterdam start een nieuwe periode.
 */
function getCurrentLuchtalarmPeriod(now = new Date()) {
  const nl = getAmsterdamParts(now);
  const firstMon = firstMondayOfMonth(nl.year, nl.month);
  const pastSiren = nl.day > firstMon || (nl.day === firstMon && nl.hour >= 12);

  let activeYear = nl.year;
  let activeMonth = nl.month;
  let nextYear = nl.year;
  let nextMonth = nl.month;

  if (pastSiren) {
    nextMonth += 1;
    if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }
  } else {
    activeMonth -= 1;
    if (activeMonth < 1) {
      activeMonth = 12;
      activeYear -= 1;
    }
  }

  const nextDay = firstMondayOfMonth(nextYear, nextMonth);
  const periodKey = `${activeYear}-${String(activeMonth).padStart(2, "0")}`;
  const nextResetLabel = `ma ${nextDay} ${NL_MONTHS_SHORT[nextMonth - 1]} 12:00`;

  return { periodKey, nextResetLabel };
}

function getAuthUser(request: FastifyRequest): AuthUser | null {
  const user = (request as FastifyRequest & { user?: { id?: string; userId?: string; sub?: string; role?: string } }).user;
  if (!user) return null;
  const id = user.id ?? user.userId ?? user.sub;
  const role = user.role;
  if (!id || !role) return null;
  return { id: String(id), role: String(role) };
}

function parseGameParam(raw: unknown): AllowedGame | null {
  if (typeof raw !== "string") return null;
  const normalized = raw.trim().toLowerCase() as AllowedGame;
  return ALLOWED_GAMES.has(normalized) ? normalized : null;
}

function sanitizeSafeInt(val: unknown, min: number, max: number): number | null {
  const num = Number(val);
  if (!Number.isFinite(num)) return null;
  const rounded = Math.floor(num);
  if (rounded < min || rounded > max) return null;
  return rounded;
}

export async function scoreRoutes(app: FastifyInstance): Promise<void> {
  // GET /api/v1/scores/:game — Top-ranglijst voor actieve Astarte-leden (huidige luchtalarm-periode)
  app.get(
    "/scores/:game",
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const authUser = getAuthUser(request);
      if (!authUser || !ACTIVE_ROLES.has(authUser.role)) {
        return reply.code(403).send({ error: "Alleen toegankelijk voor actieve Astarte-leden." });
      }

      const game = parseGameParam((request.params as { game?: string }).game);
      if (!game) {
        return reply.code(400).send({ error: "Onbekend spel." });
      }

      const { periodKey, nextResetLabel } = getCurrentLuchtalarmPeriod();

      const [scoresResult, profileResult] = await Promise.all([
        pool.query(
          `SELECT
             gs.user_id,
             gs.score::text AS score,
             gs.stats,
             gs.updated_at,
             u.first_name,
             u.last_name,
             u.lichting,
             u.role,
             up.nickname,
             gmp.custom_name,
             COALESCE(NULLIF(gmp.custom_name, ''), NULLIF(up.nickname, ''), u.first_name) AS display_name
           FROM game_scores gs
           INNER JOIN users u ON u.id = gs.user_id
           LEFT JOIN user_profiles up ON up.user_id = u.id
           LEFT JOIN game_member_profiles gmp ON gmp.user_id = u.id
           WHERE gs.game = $1
             AND gs.period_key = $2
             AND u.role = ANY($3::text[])
           ORDER BY gs.score DESC, gs.updated_at ASC
           LIMIT 50`,
          [game, periodKey, Array.from(ACTIVE_ROLES)]
        ),
        pool.query(
          `SELECT custom_name FROM game_member_profiles WHERE user_id = $1`,
          [authUser.id]
        )
      ]);

      const entries = scoresResult.rows.map((row, idx) => ({
        rank: idx + 1,
        userId: row.user_id,
        displayName: row.display_name,
        fullName: `${row.first_name} ${row.last_name}`.trim(),
        nickname: row.nickname || null,
        customName: row.custom_name || null,
        lichting: row.lichting,
        role: row.role,
        score: Number(row.score),
        stats: row.stats ?? {},
        updatedAt: row.updated_at,
        isMe: String(row.user_id) === authUser.id
      }));

      return reply.send({
        game,
        periodKey,
        nextResetLabel,
        myCustomName: profileResult.rows[0]?.custom_name ?? null,
        entries
      });
    }
  );

  // PATCH /api/v1/scores/profile/name — Eigen scorebordnaam aanpassen (of leegmaken voor standaardnaam)
  app.patch(
    "/scores/profile/name",
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const authUser = getAuthUser(request);
      if (!authUser || !ACTIVE_ROLES.has(authUser.role)) {
        return reply.code(403).send({ error: "Alleen actieve Astarte-leden kunnen hun scorebordnaam aanpassen." });
      }

      const body = (request.body ?? {}) as { customName?: unknown };
      const raw = typeof body.customName === "string" ? body.customName.trim().replace(/\s+/g, " ") : "";

      if (raw.length > 0 && (raw.length < 2 || raw.length > 24)) {
        return reply.code(400).send({ error: "Kies een naam tussen 2 en 24 tekens (of laat leeg voor je dispuutsnaam)." });
      }

      const cleaned = raw.length ? raw : null;

      await pool.query(
        `INSERT INTO game_member_profiles (user_id, custom_name, updated_at)
         VALUES ($1, $2, NOW())
         ON CONFLICT (user_id) DO UPDATE
         SET custom_name = EXCLUDED.custom_name, updated_at = NOW()`,
        [authUser.id, cleaned]
      );

      return reply.send({ ok: true, customName: cleaned });
    }
  );

  // POST /api/v1/scores/:game — Hoogste maandscore van het ingelogde lid opslaan
  app.post(
    "/scores/:game",
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const authUser = getAuthUser(request);
      if (!authUser || !ACTIVE_ROLES.has(authUser.role)) {
        return reply.code(403).send({ error: "Alleen actieve Astarte-leden kunnen scores insturen." });
      }

      const game = parseGameParam((request.params as { game?: string }).game);
      if (!game) {
        return reply.code(400).send({ error: "Onbekend spel." });
      }

      const { periodKey, nextResetLabel } = getCurrentLuchtalarmPeriod();
      const body = (request.body ?? {}) as Record<string, unknown>;
      let verifiedScore = 0;
      let cleanStats: Record<string, unknown> = {};

      if (game === "groupiecooked") {
        const totalStars = sanitizeSafeInt(body.totalStars ?? 0, 0, 21);
        const puzzleBank = sanitizeSafeInt(body.puzzleBank ?? 0, 0, 50000);
        const unlockedLevel = sanitizeSafeInt(body.unlockedLevel ?? 0, 0, 6);
        const sjaarsUnlocked = Boolean(body.sjaarsUnlocked);
        if (totalStars === null || puzzleBank === null || unlockedLevel === null) {
          return reply.code(400).send({ error: "Ongeldige GroupieCooked-scorewaarden." });
        }
        verifiedScore = totalStars * 1000 + puzzleBank + (sjaarsUnlocked ? 2500 : 0);
        cleanStats = {
          totalStars,
          puzzleBank,
          unlockedLevel,
          sjaarsUnlocked
        };
      } else {
        const totalBeers = sanitizeSafeInt(body.totalBeers ?? body.score ?? 0, 0, MAX_SCORE);
        const bps = sanitizeSafeInt(body.bps ?? 0, 0, MAX_SCORE);
        const highest89Power = sanitizeSafeInt(body.highest89Power ?? -1, -1, 25);
        if (totalBeers === null || bps === null || highest89Power === null) {
          return reply.code(400).send({ error: "Ongeldige Bierclicker-scorewaarden." });
        }
        verifiedScore = totalBeers;
        cleanStats = {
          totalBeers,
          bps,
          highest89Power
        };
      }

      const { rows } = await pool.query(
        `INSERT INTO game_scores (user_id, game, period_key, score, stats, updated_at)
         VALUES ($1, $2, $3, $4, $5::jsonb, NOW())
         ON CONFLICT (user_id, game, period_key) DO UPDATE
         SET
           stats = CASE
             WHEN EXCLUDED.score >= game_scores.score THEN EXCLUDED.stats
             ELSE game_scores.stats
           END,
           score = GREATEST(game_scores.score, EXCLUDED.score),
           updated_at = CASE
             WHEN EXCLUDED.score > game_scores.score THEN NOW()
             ELSE game_scores.updated_at
           END
         RETURNING score::text AS score, stats, updated_at`,
        [authUser.id, game, periodKey, String(verifiedScore), JSON.stringify(cleanStats)]
      );

      return reply.send({
        ok: true,
        game,
        periodKey,
        nextResetLabel,
        score: Number(rows[0].score),
        stats: rows[0].stats,
        updatedAt: rows[0].updated_at
      });
    }
  );

  // DELETE /api/v1/scores/:game/:userId — Score resetten (alleen Prioraat / Beheerder)
  app.delete(
    "/scores/:game/:userId",
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const authUser = getAuthUser(request);
      if (!authUser || !ADMIN_ROLES.has(authUser.role)) {
        return reply.code(403).send({ error: "Alleen Prioraat of Beheerder mag scores verwijderen." });
      }

      const params = request.params as { game?: string; userId?: string };
      const game = parseGameParam(params.game);
      if (!game || !params.userId) {
        return reply.code(400).send({ error: "Ongeldige parameters." });
      }

      const { periodKey } = getCurrentLuchtalarmPeriod();
      await pool.query("DELETE FROM game_scores WHERE game = $1 AND user_id = $2 AND period_key = $3", [
        game,
        params.userId,
        periodKey
      ]);

      return reply.send({ ok: true });
    }
  );
}
