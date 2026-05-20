import { tool } from "ai";
import { z } from "zod";
import {
  spacexFetch,
  getRocketsIndex,
  getLaunchpadsIndex,
  resolveRocketId,
  resolveLaunchpadId,
} from "./client.server";

type RawLaunch = {
  id: string;
  name: string;
  date_utc: string;
  success: boolean | null;
  upcoming: boolean;
  details: string | null;
  rocket: string;
  launchpad: string;
  flight_number: number;
  links?: { webcast?: string | null; wikipedia?: string | null; patch?: { small?: string | null } };
  failures?: Array<{ time: number; reason: string }>;
};

async function trimLaunch(launch: RawLaunch) {
  const rockets = await getRocketsIndex();
  const pads = await getLaunchpadsIndex();
  return {
    id: launch.id,
    name: launch.name,
    flightNumber: launch.flight_number,
    dateUtc: launch.date_utc,
    success: launch.success,
    upcoming: launch.upcoming,
    details: launch.details,
    rocket: rockets.find((r) => r.id === launch.rocket)?.name ?? launch.rocket,
    launchpad: pads.find((p) => p.id === launch.launchpad)?.name ?? launch.launchpad,
    failures: launch.failures ?? [],
    webcast: launch.links?.webcast ?? null,
    wikipedia: launch.links?.wikipedia ?? null,
  };
}

const safeReturn = async <T>(fn: () => Promise<T>) => {
  try {
    return await fn();
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Unknown error" };
  }
};

export const spacexTools = {
  getLatestLaunch: tool({
    description: "Get the most recent SpaceX launch (already happened).",
    inputSchema: z.object({}),
    execute: async () =>
      safeReturn(async () => {
        const launch = await spacexFetch<RawLaunch>("/launches/latest");
        return trimLaunch(launch);
      }),
  }),

  getNextLaunch: tool({
    description: "Get the next upcoming SpaceX launch.",
    inputSchema: z.object({}),
    execute: async () =>
      safeReturn(async () => {
        const launch = await spacexFetch<RawLaunch>("/launches/next");
        return trimLaunch(launch);
      }),
  }),

  getUpcomingLaunches: tool({
    description: "List upcoming SpaceX launches.",
    inputSchema: z.object({ limit: z.number().int().min(1).max(20).default(5) }),
    execute: async ({ limit }) =>
      safeReturn(async () => {
        const list = await spacexFetch<RawLaunch[]>("/launches/upcoming");
        const sorted = list.sort((a, b) => a.date_utc.localeCompare(b.date_utc)).slice(0, limit);
        return Promise.all(sorted.map(trimLaunch));
      }),
  }),

  queryLaunches: tool({
    description:
      "Search SpaceX launches with filters. Use this for questions about counts, year ranges, rockets, launchpads, success/failure, or any historical launch query.",
    inputSchema: z.object({
      year: z.number().int().optional().describe("Calendar year, e.g. 2024"),
      success: z.boolean().optional(),
      upcoming: z.boolean().optional(),
      rocketName: z.string().optional().describe("e.g. 'Falcon 9', 'Falcon Heavy', 'Starship'"),
      launchpadName: z.string().optional().describe("e.g. 'Vandenberg', 'KSC LC 39A'"),
      nameContains: z.string().optional().describe("Substring match on mission name, case-insensitive"),
      limit: z.number().int().min(1).max(50).default(10),
    }),
    execute: async (args) =>
      safeReturn(async () => {
        const query: Record<string, unknown> = {};
        if (args.success !== undefined) query.success = args.success;
        if (args.upcoming !== undefined) query.upcoming = args.upcoming;
        if (args.year !== undefined) {
          query.date_utc = {
            $gte: `${args.year}-01-01T00:00:00.000Z`,
            $lte: `${args.year}-12-31T23:59:59.999Z`,
          };
        }
        if (args.rocketName) {
          const id = await resolveRocketId(args.rocketName);
          if (!id) return { error: `No rocket found matching "${args.rocketName}"` };
          query.rocket = id;
        }
        if (args.launchpadName) {
          const id = await resolveLaunchpadId(args.launchpadName);
          if (!id) return { error: `No launchpad found matching "${args.launchpadName}"` };
          query.launchpad = id;
        }
        if (args.nameContains) {
          query.name = { $regex: args.nameContains, $options: "i" };
        }

        const res = await spacexFetch<{ docs: RawLaunch[]; totalDocs: number }>(
          "/launches/query",
          {
            method: "POST",
            body: {
              query,
              options: {
                limit: args.limit,
                sort: { date_utc: "desc" },
                pagination: true,
              },
            },
          },
        );
        return {
          total: res.totalDocs,
          returned: res.docs.length,
          launches: await Promise.all(res.docs.map(trimLaunch)),
        };
      }),
  }),

  listRockets: tool({
    description: "List all SpaceX rockets with key specs.",
    inputSchema: z.object({}),
    execute: async () =>
      safeReturn(async () => {
        type Rocket = {
          id: string;
          name: string;
          type: string;
          active: boolean;
          first_flight: string;
          country: string;
          success_rate_pct: number;
          description: string;
        };
        const rockets = await spacexFetch<Rocket[]>("/rockets");
        return rockets.map((r) => ({
          id: r.id,
          name: r.name,
          active: r.active,
          firstFlight: r.first_flight,
          country: r.country,
          successRatePct: r.success_rate_pct,
          description: r.description,
        }));
      }),
  }),

  listLaunchpads: tool({
    description: "List all SpaceX launchpads.",
    inputSchema: z.object({}),
    execute: async () =>
      safeReturn(async () => {
        type Pad = {
          id: string;
          name: string;
          full_name: string;
          locality: string;
          region: string;
          status: string;
          launch_attempts: number;
          launch_successes: number;
        };
        const pads = await spacexFetch<Pad[]>("/launchpads");
        return pads.map((p) => ({
          id: p.id,
          name: p.name,
          fullName: p.full_name,
          locality: p.locality,
          region: p.region,
          status: p.status,
          launchAttempts: p.launch_attempts,
          launchSuccesses: p.launch_successes,
        }));
      }),
  }),

  getCompanyInfo: tool({
    description: "Get general SpaceX company info (founder, employees, valuation, etc.).",
    inputSchema: z.object({}),
    execute: async () => safeReturn(() => spacexFetch("/company")),
  }),
};
