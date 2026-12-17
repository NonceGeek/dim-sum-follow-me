import { Context } from "https://deno.land/x/oak@v12.6.1/mod.ts";
import { createClient, SupabaseClient } from "npm:@supabase/supabase-js@2";

const TABLE = "app_lib_shadowing_game";
const DEFAULT_CATEGORY_NAME = "cantonese_corpus_all";

export type ShadowingLibInsert = {
  name: string;
  description: string;
  creator_email: string;
  category_name?: string;
  item_index_collection?: unknown;
  user_data?: unknown;
  /** Visit / open counter; defaults to 0 on create. */
  visit_count?: number;
  /** Whether this lib is localized; defaults to false on create. */
  if_localed?: boolean;
};

export type ShadowingLibUpdate = Partial<
  Pick<
    ShadowingLibInsert,
    | "name"
    | "description"
    | "creator_email"
    | "category_name"
    | "item_index_collection"
    | "user_data"
    | "visit_count"
    | "if_localed"
  >
>;

type MutateAction = "create" | "update" | "delete";

let supabase: SupabaseClient | null = null;

export function initSupabase(): SupabaseClient | null {
  const url = Deno.env.get("SUPABASE_URL") || "";
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (url && key) supabase = createClient(url, key);
  return supabase;
}

/** Bump `visit_count` for the lib row matching `category_name`. Returns null if missing / Supabase off. */
export async function incrementVisitCountByCategoryName(
  categoryName: string,
): Promise<{ id: number; category_name: string; visit_count: number } | null> {
  const name = categoryName.trim();
  if (!name || !supabase) return null;

  // Prefer category_name; fall back to legacy data_table if the column was not renamed yet.
  let row: {
    id: number;
    category_name?: string;
    data_table?: string;
    visit_count?: number;
  } | null = null;

  {
    const { data, error } = await supabase
      .from(TABLE)
      .select("id, category_name, visit_count")
      .eq("category_name", name)
      .maybeSingle();
    if (!error) {
      row = data;
    } else {
      const { data: legacy, error: legacyError } = await supabase
        .from(TABLE)
        .select("id, data_table, visit_count")
        .eq("data_table", name)
        .maybeSingle();
      if (legacyError) throw legacyError;
      row = legacy;
    }
  }
  if (!row) return null;

  const current = typeof row.visit_count === "number" ? row.visit_count : 0;
  const { data: updated, error: updateError } = await supabase
    .from(TABLE)
    .update({
      visit_count: current + 1,
      updated_at: new Date().toISOString(),
    })
    .eq("id", row.id)
    .select("id, visit_count")
    .single();
  if (updateError) throw updateError;

  return {
    id: updated.id as number,
    category_name: (row.category_name ?? row.data_table ?? name) as string,
    visit_count: updated.visit_count as number,
  };
}

function db(context: Context): SupabaseClient | null {
  if (!supabase) {
    context.response.status = 500;
    context.response.body = {
      error: "Supabase not configured (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY)",
    };
    return null;
  }
  return supabase;
}

function expectedPasswd(action: MutateAction): string {
  switch (action) {
    case "create":
      return Deno.env.get("LIB_CREATE_PASSWD") || "";
    case "update":
      return Deno.env.get("LIB_UPDATE_PASSWD") || "";
    case "delete":
      return Deno.env.get("LIB_DELETE_PASSWD") || "";
  }
}

function authorizeMutate(context: Context, action: MutateAction, passwd: unknown): boolean {
  const expected = expectedPasswd(action);
  if (!expected) {
    context.response.status = 500;
    context.response.body = {
      error: `LIB_${action.toUpperCase()}_PASSWD not configured`,
    };
    return false;
  }
  if (typeof passwd !== "string" || passwd !== expected) {
    context.response.status = 401;
    context.response.body = { error: "Unauthorized: invalid passwd" };
    return false;
  }
  return true;
}

function parseId(raw: string | undefined): number | null {
  if (!raw || !/^\d+$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) ? id : null;
}

function routeId(context: Context): number | null {
  const raw = (context as Context & { params: Record<string, string> }).params?.id;
  return parseId(raw);
}

async function readJsonBody(context: Context): Promise<Record<string, unknown> | null> {
  try {
    const body = await context.request.body({ type: "json" }).value;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      context.response.status = 400;
      context.response.body = { error: "JSON object body is required" };
      return null;
    }
    return body as Record<string, unknown>;
  } catch {
    context.response.status = 400;
    context.response.body = { error: "Invalid JSON body" };
    return null;
  }
}

async function readDeletePasswd(context: Context): Promise<string | undefined> {
  const fromQuery = context.request.url.searchParams.get("passwd");
  if (fromQuery) return fromQuery;

  try {
    if (!context.request.hasBody) return undefined;
    const body = await context.request.body({ type: "json" }).value;
    if (body && typeof body === "object" && !Array.isArray(body)) {
      const passwd = (body as Record<string, unknown>).passwd;
      return typeof passwd === "string" ? passwd : undefined;
    }
  } catch {
    // ignore invalid JSON on DELETE
  }
  return undefined;
}

function requireString(
  body: Record<string, unknown>,
  field: string,
): string | null {
  const value = body[field];
  if (typeof value !== "string" || !value.trim()) return null;
  return value.trim();
}

/** Non-negative integer (rejects floats / NaN). */
function parseVisitCount(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    return null;
  }
  return value;
}

function parseIfLocaled(value: unknown): boolean | null {
  if (typeof value !== "boolean") return null;
  return value;
}

function parseCreateBody(body: Record<string, unknown>): ShadowingLibInsert | null {
  const name = requireString(body, "name");
  const description = requireString(body, "description");
  const creator_email = requireString(body, "creator_email");
  if (!name || !description || !creator_email) return null;

  const row: ShadowingLibInsert = { name, description, creator_email };
  if ("category_name" in body) {
    const category_name = requireString(body, "category_name");
    if (!category_name) return null;
    row.category_name = category_name;
  }
  if ("item_index_collection" in body) {
    row.item_index_collection = body.item_index_collection;
  }
  if ("user_data" in body) {
    row.user_data = body.user_data;
  }
  if ("visit_count" in body) {
    const visit_count = parseVisitCount(body.visit_count);
    if (visit_count === null) return null;
    row.visit_count = visit_count;
  }
  if ("if_localed" in body) {
    const if_localed = parseIfLocaled(body.if_localed);
    if (if_localed === null) return null;
    row.if_localed = if_localed;
  }
  return row;
}

function parseUpdateBody(body: Record<string, unknown>): ShadowingLibUpdate | null {
  const update: ShadowingLibUpdate = {};
  const fields = [
    "name",
    "description",
    "creator_email",
    "category_name",
    "item_index_collection",
    "user_data",
    "visit_count",
    "if_localed",
  ] as const;

  for (const field of fields) {
    if (!(field in body)) continue;
    const value = body[field];
    if (
      field === "name" ||
      field === "description" ||
      field === "creator_email" ||
      field === "category_name"
    ) {
      if (typeof value !== "string" || !value.trim()) return null;
      update[field] = value.trim();
    } else if (field === "visit_count") {
      const visit_count = parseVisitCount(value);
      if (visit_count === null) return null;
      update.visit_count = visit_count;
    } else if (field === "if_localed") {
      const if_localed = parseIfLocaled(value);
      if (if_localed === null) return null;
      update.if_localed = if_localed;
    } else {
      update[field] = value;
    }
  }

  return Object.keys(update).length > 0 ? update : null;
}

/*
curl http://localhost:3003/api/libs

curl "http://localhost:3003/api/libs?creator_email=alice@example.com&limit=10&offset=0"

curl "http://localhost:3003/api/libs?category_name=cantonese_corpus_all"
*/
export async function listLibs(context: Context) {
  const client = db(context);
  if (!client) return;

  try {
    const params = context.request.url.searchParams;
    const creatorEmail = params.get("creator_email")?.trim();
    const categoryName = params.get("category_name")?.trim();
    const limit = Math.min(Math.max(parseInt(params.get("limit") || "50", 10) || 50, 1), 200);
    const offset = Math.max(parseInt(params.get("offset") || "0", 10) || 0, 0);

    let query = client
      .from(TABLE)
      .select("*", { count: "exact" })
      .order("id", { ascending: false })
      .range(offset, offset + limit - 1);

    if (creatorEmail) query = query.eq("creator_email", creatorEmail);
    if (categoryName) query = query.eq("category_name", categoryName);

    const { data, error, count } = await query;
    if (error) throw error;

    context.response.body = { data, count };
  } catch (err) {
    console.error("listLibs error:", err);
    context.response.status = 500;
    context.response.body = { error: String(err) };
  }
}

/*
curl http://localhost:3003/api/libs/1
*/
export async function getLib(context: Context) {
  const client = db(context);
  if (!client) return;

  const id = routeId(context);
  if (id === null) {
    context.response.status = 400;
    context.response.body = { error: "Invalid id" };
    return;
  }

  try {
    const { data, error } = await client.from(TABLE).select("*").eq("id", id).maybeSingle();
    if (error) throw error;
    if (!data) {
      context.response.status = 404;
      context.response.body = { error: "Library not found", id };
      return;
    }
    context.response.body = { data };
  } catch (err) {
    console.error("getLib error:", err);
    context.response.status = 500;
    context.response.body = { error: String(err) };
  }
}

/*
curl -X POST http://localhost:3003/api/libs \
  -H "Content-Type: application/json" \
  -d '{"passwd":"YOUR_LIB_CREATE_PASSWD","name":"我的语料集","description":"日常粤语","creator_email":"alice@example.com","category_name":"cantonese_corpus_all","item_index_collection":[],"user_data":[]}'
*/
export async function createLib(context: Context) {
  const client = db(context);
  if (!client) return;

  const body = await readJsonBody(context);
  if (!body) return;

  if (!authorizeMutate(context, "create", body.passwd)) return;

  const row = parseCreateBody(body);
  if (!row) {
    context.response.status = 400;
    context.response.body = {
      error: "'name', 'description', and 'creator_email' are required non-empty strings",
    };
    return;
  }

  try {
    const { data, error } = await client
      .from(TABLE)
      .insert({
        name: row.name,
        description: row.description,
        creator_email: row.creator_email,
        category_name: row.category_name ?? DEFAULT_CATEGORY_NAME,
        item_index_collection: row.item_index_collection ?? [],
        user_data: row.user_data ?? [],
        visit_count: row.visit_count ?? 0,
        if_localed: row.if_localed ?? false,
      })
      .select()
      .single();

    if (error) throw error;
    context.response.status = 201;
    context.response.body = { data };
  } catch (err) {
    console.error("createLib error:", err);
    context.response.status = 500;
    context.response.body = { error: String(err) };
  }
}

/*
curl -X PATCH http://localhost:3003/api/libs/1 \
  -H "Content-Type: application/json" \
  -d '{"passwd":"YOUR_LIB_UPDATE_PASSWD","description":"更新后的描述","category_name":"cantonese_corpus_all","item_index_collection":[1,2,3]}'
*/
export async function updateLib(context: Context) {
  const client = db(context);
  if (!client) return;

  const id = routeId(context);
  if (id === null) {
    context.response.status = 400;
    context.response.body = { error: "Invalid id" };
    return;
  }

  const body = await readJsonBody(context);
  if (!body) return;

  if (!authorizeMutate(context, "update", body.passwd)) return;

  const update = parseUpdateBody(body);
  if (!update) {
    context.response.status = 400;
    context.response.body = {
      error:
        "At least one updatable field is required: name, description, creator_email, category_name, item_index_collection, user_data, visit_count, if_localed",
    };
    return;
  }

  try {
    const { data, error } = await client
      .from(TABLE)
      .update({ ...update, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      context.response.status = 404;
      context.response.body = { error: "Library not found", id };
      return;
    }
    context.response.body = { data };
  } catch (err) {
    console.error("updateLib error:", err);
    context.response.status = 500;
    context.response.body = { error: String(err) };
  }
}

/*
curl -X DELETE "http://localhost:3003/api/libs/1?passwd=YOUR_LIB_DELETE_PASSWD"

curl -X DELETE http://localhost:3003/api/libs/1 \
  -H "Content-Type: application/json" \
  -d '{"passwd":"YOUR_LIB_DELETE_PASSWD"}'
*/
export async function deleteLib(context: Context) {
  const client = db(context);
  if (!client) return;

  const id = routeId(context);
  if (id === null) {
    context.response.status = 400;
    context.response.body = { error: "Invalid id" };
    return;
  }

  const passwd = await readDeletePasswd(context);
  if (!authorizeMutate(context, "delete", passwd)) return;

  try {
    const { data, error } = await client.from(TABLE).delete().eq("id", id).select().maybeSingle();
    if (error) throw error;
    if (!data) {
      context.response.status = 404;
      context.response.body = { error: "Library not found", id };
      return;
    }
    context.response.body = { success: true, data };
  } catch (err) {
    console.error("deleteLib error:", err);
    context.response.status = 500;
    context.response.body = { error: String(err) };
  }
}
