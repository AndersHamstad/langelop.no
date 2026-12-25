import { createClient } from "@supabase/supabase-js";

// Denne ruta erstatter den gamle flate "ett kort per rad"-visningen i Oppdateringer-fanen.
// Den grupperer digest_suggestions per løp (via den genererte group_key-kolonnen) og
// bøtter hver gruppe i én av fire faner — se klassifiseringsreglene i isConflict/isReady.
//
// Kun race_update og new_race håndteres her — 'result' (løpsresultater) er bevisst
// utelatt og fortsetter å virke som før et annet sted.

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const RACE_UPDATE_ALLOWED = [
  "name", "date", "description", "image_url", "url", "status_note", "location", "region", "registration_opens_at",
];
const NEW_RACE_REQUIRED = ["location", "region", "distance"];

function ageLabel(iso) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (days <= 0) return "i dag";
  if (days === 1) return "1 dag siden";
  return `${days} dager siden`;
}

// Union av alle felt som er foreslått i en gruppes ventende rader, med konflikt-info per felt.
function mergeFields(pendingRows) {
  const byField = {};
  for (const row of pendingRows) {
    for (const [k, v] of Object.entries(row.fields || {})) {
      if (v === null || v === undefined || v === "") continue;
      if (!byField[k]) byField[k] = new Map();
      const key = typeof v === "object" ? JSON.stringify(v) : String(v);
      if (!byField[k].has(key)) byField[k].set(key, { value: v, suggestionIds: [] });
      byField[k].get(key).suggestionIds.push(row.id);
    }
  }
  const result = {};
  for (const [field, variants] of Object.entries(byField)) {
    const values = [...variants.values()];
    result[field] = { values, conflict: values.length > 1 };
  }
  return result;
}

function buildGroups(rows, racesBySlug) {
  const byGroup = new Map();
  for (const r of rows) {
    if (!byGroup.has(r.group_key)) byGroup.set(r.group_key, []);
    byGroup.get(r.group_key).push(r);
  }

  const groups = [];
  for (const [groupKey, groupRows] of byGroup) {
    const pending = groupRows.filter((r) => r.status === "pending");
    const onHold = groupRows.filter((r) => r.status === "on_hold");
    const resolved = groupRows.filter((r) => r.status === "approved" || r.status === "rejected");
    const first = groupRows[0];
    const type = first.type;

    let bucket;
    const activeRows = pending.length > 0 ? pending : onHold.length > 0 ? onHold : [];
    const merged = mergeFields(activeRows.length > 0 ? activeRows : groupRows);
    const hasConflict = Object.values(merged).some((f) => f.conflict);
    const missingFields =
      type === "new_race"
        ? NEW_RACE_REQUIRED.filter((f) => !merged[f] || merged[f].values.length === 0)
        : [];
    // Svak match (f.eks. kun delt nettside-domene, ikke navn) — lavere tillit, send til manuell sjekk
    const hasWeakMatch = activeRows.some((r) => r.match_method === "domain");

    if (pending.length === 0 && onHold.length === 0) {
      bucket = "processed";
    } else if (onHold.length > 0 && pending.length === 0) {
      bucket = "on_hold";
    } else if (hasConflict || missingFields.length > 0 || hasWeakMatch || (type === "race_update" && !first.race_slug)) {
      bucket = "needs_clarification";
    } else {
      bucket = "ready";
    }

    const oldestCreatedAt = activeRows.length > 0
      ? activeRows.reduce((min, r) => (r.created_at < min ? r.created_at : min), activeRows[0].created_at)
      : groupRows[0].created_at;

    const currentRace = first.race_slug ? racesBySlug[first.race_slug] : null;

    const reasons = [];
    if (hasConflict) reasons.push("ulik_verdi_foreslått");
    if (missingFields.length > 0) reasons.push("mangler_felt");
    if (hasWeakMatch) reasons.push("usikker_match");
    if (type === "race_update" && !first.race_slug) reasons.push("ingen_matchet_løp");

    groups.push({
      group_key: groupKey,
      type,
      race_slug: first.race_slug,
      race_name: first.race_name,
      bucket,
      reasons,
      conflict: hasConflict,
      missing_fields: missingFields,
      fields: merged, // { fieldName: { values: [{value, suggestionIds}], conflict } }
      current_values: currentRace || null,
      source_urls: [...new Set(groupRows.map((r) => r.source_url).filter(Boolean))],
      age: ageLabel(oldestCreatedAt),
      oldest_created_at: oldestCreatedAt,
      suggestion_ids: groupRows.map((r) => r.id),
      pending_ids: pending.map((r) => r.id),
      on_hold_ids: onHold.map((r) => r.id),
      resolved_ids: resolved.map((r) => r.id),
      can_undo: resolved.some((r) => r.previous_value != null) && pending.length === 0 && onHold.length === 0,
    });
  }
  return groups;
}

async function handleGet(req, res) {
  const { data: rows, error } = await supabase
    .from("digest_suggestions")
    .select("id, type, status, race_slug, race_name, summary, fields, source_url, raw_snippet, created_at, match_method, previous_value")
    .in("type", ["race_update", "new_race"])
    .order("created_at", { ascending: true });
  if (error) return res.status(500).json({ error: error.message });

  const slugs = [...new Set(rows.map((r) => r.race_slug).filter(Boolean))];
  let racesBySlug = {};
  if (slugs.length > 0) {
    const { data: races, error: racesError } = await supabase
      .from("races")
      .select("slug, name, date, description, image_url, url, status_note, location, region, registration_opens_at")
      .in("slug", slugs);
    if (racesError) return res.status(500).json({ error: racesError.message });
    racesBySlug = Object.fromEntries(races.map((r) => [r.slug, r]));
  }

  const groups = buildGroups(rows, racesBySlug);
  const counts = { ready: 0, needs_clarification: 0, on_hold: 0, processed: 0 };
  for (const g of groups) counts[g.bucket]++;

  groups.sort((a, b) => new Date(a.oldest_created_at) - new Date(b.oldest_created_at));

  return res.status(200).json({ counts, groups });
}

async function applyRaceUpdate(slug, patchFields) {
  const patch = Object.fromEntries(
    Object.entries(patchFields).filter(([k, v]) => RACE_UPDATE_ALLOWED.includes(k) && v != null)
  );
  if (Object.keys(patch).length === 0) {
    throw Object.assign(new Error("Ingen gyldige felt å oppdatere"), { status: 400 });
  }

  const { data: current, error: fetchError } = await supabase
    .from("races")
    .select(Object.keys(patch).join(","))
    .eq("slug", slug)
    .single();
  if (fetchError) throw fetchError;

  if (patch.description) {
    const existing = current?.description?.trim();
    patch.description = existing ? `${existing}\n\n${patch.description}` : patch.description;
  }

  const { error: updateError } = await supabase.from("races").update(patch).eq("slug", slug);
  if (updateError) throw updateError;

  return current; // previous values, for undo
}

async function handlePost(req, res) {
  const { action, group_key, overrides, extra_fields } = req.body || {};
  if (!action || !group_key) return res.status(400).json({ error: "action og group_key påkrevd" });

  const { data: groupRows, error } = await supabase
    .from("digest_suggestions")
    .select("*")
    .eq("group_key", group_key);
  if (error) return res.status(500).json({ error: error.message });
  if (!groupRows || groupRows.length === 0) return res.status(404).json({ error: "Fant ingen forslag for denne gruppen" });

  const first = groupRows[0];
  const pending = groupRows.filter((r) => r.status === "pending");
  const onHold = groupRows.filter((r) => r.status === "on_hold");
  const activeRows = pending.length > 0 ? pending : onHold;

  if (action === "hold") {
    const ids = pending.map((r) => r.id);
    if (ids.length === 0) return res.status(400).json({ error: "Ingen ventende forslag å sette på vent" });
    const { error: updErr } = await supabase.from("digest_suggestions").update({ status: "on_hold" }).in("id", ids);
    if (updErr) return res.status(500).json({ error: updErr.message });
    return res.status(200).json({ ok: true });
  }

  if (action === "reject") {
    const ids = activeRows.map((r) => r.id);
    if (ids.length === 0) return res.status(400).json({ error: "Ingenting å avvise" });
    const { error: updErr } = await supabase
      .from("digest_suggestions")
      .update({ status: "rejected", resolved_at: new Date().toISOString() })
      .in("id", ids);
    if (updErr) return res.status(500).json({ error: updErr.message });
    return res.status(200).json({ ok: true });
  }

  if (action === "approve") {
    if (activeRows.length === 0) return res.status(400).json({ error: "Ingenting å godkjenne" });

    const merged = mergeFields(activeRows);
    const finalFields = {};
    for (const [field, info] of Object.entries(merged)) {
      if (info.conflict) {
        if (!overrides || overrides[field] === undefined) {
          return res.status(400).json({ error: `Flere ulike verdier foreslått for "${field}" — velg én (overrides.${field})` });
        }
        finalFields[field] = overrides[field];
      } else {
        finalFields[field] = info.values[0].value;
      }
    }

    let previousValue = null;

    try {
      if (first.type === "race_update") {
        if (!first.race_slug) return res.status(400).json({ error: "Ingen matchet løp — kan ikke godkjennes automatisk" });
        previousValue = await applyRaceUpdate(first.race_slug, finalFields);
        try {
          await res.revalidate(`/${first.race_slug}`);
          await res.revalidate("/");
        } catch (e) {
          console.error("Revalidate feilet:", e);
        }
      } else if (first.type === "new_race") {
        const merged2 = { ...finalFields, ...(extra_fields || {}) };
        const missing = NEW_RACE_REQUIRED.filter((f) => !merged2[f]);
        if (missing.length > 0) {
          return res.status(400).json({ error: `Mangler felt før godkjenning: ${missing.join(", ")}` });
        }
        const { data: inserted, error: insErr } = await supabase
          .from("race_submissions")
          .insert([{
            navn: first.race_name,
            dato: merged2.date || null,
            distanse: merged2.distance || "",
            sted: merged2.location || "",
            region: merged2.region || "",
            nettside: merged2.url || null,
            kontakt_navn: "Oppdateringer-fanen (gruppert godkjenning)",
            kontakt_epost: process.env.REPORT_EMAIL || "",
            beskrivelse: first.summary || null,
          }])
          .select("id")
          .single();
        if (insErr) return res.status(500).json({ error: insErr.message });
        previousValue = { race_submission_id: inserted.id };
      }
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }

    // Ved konflikt: raden(e) som foreslo verdien som IKKE ble valgt skal avvises,
    // ikke merkes godkjent sammen med resten — ellers lyver historikken i Behandlet-fanen
    // om at begge forslagene ble fulgt.
    const rowIds = activeRows.map((r) => r.id);
    const rejectedIdSet = new Set();
    const keepIdSet = new Set();
    for (const [field, info] of Object.entries(merged)) {
      const chosenKey = typeof finalFields[field] === "object" ? JSON.stringify(finalFields[field]) : String(finalFields[field]);
      for (const v of info.values) {
        const key = typeof v.value === "object" ? JSON.stringify(v.value) : String(v.value);
        for (const id of v.suggestionIds) {
          if (info.conflict && key !== chosenKey) rejectedIdSet.add(id);
          else keepIdSet.add(id); // adopted somewhere — never reject
        }
      }
    }
    for (const id of keepIdSet) rejectedIdSet.delete(id);
    const approveIds = rowIds.filter((id) => !rejectedIdSet.has(id));
    const rejectIds = rowIds.filter((id) => rejectedIdSet.has(id));

    const nowIso = new Date().toISOString();
    if (approveIds.length > 0) {
      const { error: updErr } = await supabase
        .from("digest_suggestions")
        .update({ status: "approved", resolved_at: nowIso, previous_value: previousValue })
        .in("id", approveIds);
      if (updErr) return res.status(500).json({ error: updErr.message });
    }
    if (rejectIds.length > 0) {
      const { error: updErr2 } = await supabase
        .from("digest_suggestions")
        .update({ status: "rejected", resolved_at: nowIso })
        .in("id", rejectIds);
      if (updErr2) return res.status(500).json({ error: updErr2.message });
    }
    return res.status(200).json({ ok: true });
  }

  if (action === "undo") {
    const resolved = groupRows.filter((r) => r.status === "approved" || r.status === "rejected");
    if (pending.length > 0 || onHold.length > 0) {
      return res.status(400).json({ error: "Gruppen har fortsatt ubehandlede forslag — ingenting å angre" });
    }
    const approvedWithSnapshot = resolved.find((r) => r.status === "approved" && r.previous_value != null);

    if (approvedWithSnapshot) {
      const prev = approvedWithSnapshot.previous_value;
      try {
        if (first.type === "race_update" && first.race_slug) {
          const patch = Object.fromEntries(
            Object.entries(prev).filter(([k]) => RACE_UPDATE_ALLOWED.includes(k))
          );
          if (Object.keys(patch).length > 0) {
            const { error: revertErr } = await supabase.from("races").update(patch).eq("slug", first.race_slug);
            if (revertErr) return res.status(500).json({ error: revertErr.message });
            try {
              await res.revalidate(`/${first.race_slug}`);
              await res.revalidate("/");
            } catch (e) {
              console.error("Revalidate feilet:", e);
            }
          }
        } else if (first.type === "new_race" && prev.race_submission_id) {
          await supabase.from("race_submissions").delete().eq("id", prev.race_submission_id);
        }
      } catch (err) {
        return res.status(500).json({ error: err.message });
      }
    }

    const ids = groupRows.map((r) => r.id);
    const { error: updErr } = await supabase
      .from("digest_suggestions")
      .update({ status: "pending", resolved_at: null, previous_value: null })
      .in("id", ids);
    if (updErr) return res.status(500).json({ error: updErr.message });
    return res.status(200).json({ ok: true });
  }

  return res.status(400).json({ error: "Ukjent action" });
}

export default async function handler(req, res) {
  if (req.headers["x-admin-password"] !== process.env.ADMIN_PASSWORD) {
    return res.status(401).json({ error: "Ikke autorisert" });
  }
  if (req.method === "GET") return handleGet(req, res);
  if (req.method === "POST") return handlePost(req, res);
  return res.status(405).end();
}
