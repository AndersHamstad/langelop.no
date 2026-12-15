// pages/api/cron/daily-report.js
// Kjøres automatisk hver dag kl. 07:00 via Vercel Cron (se vercel.json)

import { createClient } from '@supabase/supabase-js';
import nodemailer from 'nodemailer';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Bildesjekken kan ta litt tid når mange eksterne servere skal svare
export const config = { maxDuration: 60 };

// Sjekker om ett bilde faktisk laster. Sender Referer som langelop.no,
// slik at vi også fanger sider som blokkerer at andre viser bildene deres.
async function checkImage(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        Referer: 'https://www.langelop.no/',
        'User-Agent': 'Mozilla/5.0 (compatible; langelop.no image check)',
        Accept: 'image/*',
      },
    });
    const type = res.headers.get('content-type') || '';
    res.body?.cancel?.().catch(() => {});
    if (!res.ok) return `HTTP ${res.status}`;
    if (!type.startsWith('image/')) return `Ikke et bilde (${type || 'ukjent type'})`;
    return null;
  } catch (err) {
    return err.name === 'AbortError' ? 'Svarte ikke innen 10 sek' : 'Kunne ikke hentes';
  } finally {
    clearTimeout(timer);
  }
}

// Kommende løp (og løp uten dato) med bilde-URL som ikke laster
async function findBrokenRaceImages() {
  const today = new Date().toISOString().slice(0, 10);
  const { data: races, error } = await supabase
    .from('races')
    .select('name, slug, date, image_url')
    .not('image_url', 'is', null)
    .neq('image_url', '')
    .or(`date.gte.${today},date.is.null`);
  if (error || !races) return [];

  const results = await Promise.all(
    races.map(async (race) => {
      // Lokale bilder (/fallback.jpg o.l.) ligger i repoet og sjekkes ikke
      if (race.image_url.startsWith('/')) return null;
      const problem = await checkImage(race.image_url);
      return problem ? { ...race, problem } : null;
    })
  );
  return results.filter(Boolean);
}


export default async function handler(req, res) {
  const isCron = req.headers.authorization === `Bearer ${process.env.CRON_SECRET}`;
  const isAdmin = req.headers['x-admin-password'] === process.env.ADMIN_PASSWORD;
  if (!isCron && !isAdmin) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const forceSend = isAdmin && req.query.force === '1';

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const brokenImagesPromise = findBrokenRaceImages();

  const [subscribers, totalSubscribersRes, utstyrReviews, produktReviews, raceSubmissions, raceUpdates, raceComments, articleComments, sockInquiries] =
    await Promise.all([
      supabase.from('newsletter_subscribers').select('email, created_at').gte('created_at', since),
      supabase.from('newsletter_subscribers').select('email'),
      supabase.from('utstyr_reviews').select('produkt_id, navn, rating, kommentar, created_at').gte('created_at', since),
      supabase.from('produkt_reviews').select('produkt_id, navn, rating, kommentar, created_at').gte('created_at', since),
      supabase.from('race_submissions').select('navn, dato, distanse, sted, region, kontakt_navn, kontakt_epost, created_at').gte('created_at', since),
      supabase.from('race_updates').select('lop_navn, endring, kontakt_epost, created_at').gte('created_at', since),
      supabase.from('comments').select('race_id, name, comment, created_at').gte('created_at', since),
      supabase.from('article_comments').select('article_slug, name, comment, created_at').gte('created_at', since),
      supabase.from('sock_inquiries').select('race_name, race_date, estimated_quantity, contact_name, contact_email, created_at').gte('created_at', since),
    ]);

  // Løpsnavn for kommentarene (comments-tabellen har kun race_id)
  const raceIds = [...new Set((raceComments.data || []).map((c) => c.race_id))];
  const raceNameById = {};
  if (raceIds.length > 0) {
    const { data: raceNames } = await supabase.from('races').select('id, name').in('id', raceIds);
    (raceNames || []).forEach((r) => { raceNameById[r.id] = r.name; });
  }

  const brokenImages = await brokenImagesPromise;

  const newCount = subscribers.data?.length || 0;
  const totalCount = totalSubscribersRes.data?.length ?? 0;
  const total =
    newCount +
    (utstyrReviews.data?.length || 0) +
    (produktReviews.data?.length || 0) +
    (raceSubmissions.data?.length || 0) +
    (raceUpdates.data?.length || 0) +
    (raceComments.data?.length || 0) +
    (articleComments.data?.length || 0) +
    (sockInquiries.data?.length || 0) +
    brokenImages.length;

  if (total === 0 && !forceSend) {
    console.log('Ingen nye hendelser siste 24t – hopper over e-post.');
    return res.status(200).json({ ok: true, sent: false });
  }

  const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);
  const fmt = (d) => new Date(d).toLocaleString('nb-NO', { dateStyle: 'short', timeStyle: 'short' });

  function section(emoji, title, items, renderRow) {
    if (!items?.length) return '';
    return `
      <h2 style="font-size:15px;margin:28px 0 8px;color:#111;border-top:1px solid #eee;padding-top:20px;">
        ${emoji} ${title} <span style="color:#999;font-weight:normal;">(${items.length})</span>
      </h2>
      <table style="width:100%;border-collapse:collapse;font-size:13px;">
        ${items.map((r) => `<tr>${renderRow(r).map(c =>
          `<td style="padding:6px 8px;border-bottom:1px solid #f5f5f5;color:#333;vertical-align:top;">${c}</td>`
        ).join('')}</tr>`).join('')}
      </table>
    `;
  }

  const html = `
    <div style="font-family:sans-serif;max-width:600px;color:#111;">
      <h1 style="font-size:20px;margin-bottom:4px;">Daglig oppdatering – langelop.no</h1>
      <p style="color:#888;font-size:13px;margin-bottom:8px;">
        ${new Date().toLocaleDateString('nb-NO', { dateStyle: 'long' })} &nbsp;·&nbsp;
        ${total} nye hendelse${total !== 1 ? 'r' : ''} siste 24 timer
      </p>

      <div style="background:#f9f9f9;border-radius:8px;padding:12px 16px;font-size:13px;margin-bottom:8px;display:flex;gap:24px;flex-wrap:wrap;">
        <span>Nyhetsbrev: <b>${totalCount}</b> abonnenter${newCount > 0 ? ` <span style="color:#16a34a;font-weight:bold;">+${newCount} nye</span>` : ''}</span>
      </div>


      ${section('⚠️', 'Løpsbilder som ikke laster', brokenImages,
        (r) => [
          `<a href="https://www.langelop.no/${encodeURIComponent(r.slug)}" style="color:#111;"><b>${r.name}</b></a>`,
          r.problem,
          `<a href="${r.image_url}" style="color:#999;word-break:break-all;">bilde-URL</a>`,
        ]
      )}

      ${section('', 'Nye nyhetsbrevabonnenter', subscribers.data,
        (r) => [r.email, fmt(r.created_at)]
      )}

      ${section('', 'Innmeldte løp', raceSubmissions.data,
        (r) => [`<b>${r.navn}</b>`, r.dato, r.distanse, `${r.sted}, ${r.region}`, `${r.kontakt_navn}<br/>${r.kontakt_epost}`]
      )}

      ${section('', 'Oppdateringsforslag', raceUpdates.data,
        (r) => [`<b>${r.lop_navn}</b>`, r.endring, r.kontakt_epost]
      )}

      ${section('', 'Sokke-anmeldelser (til godkjenning)', produktReviews.data,
        (r) => [`<b>${r.navn}</b>`, stars(r.rating), r.kommentar || '–']
      )}

      ${section('', 'Utstyrsanmeldelser (til godkjenning)', utstyrReviews.data,
        (r) => [`<b>${r.produkt_id}</b>`, r.navn, stars(r.rating), r.kommentar || '–']
      )}

      ${section('', 'Nye løpskommentarer (til godkjenning)', raceComments.data,
        (r) => [`<b>${raceNameById[r.race_id] || r.race_id}</b>`, r.name, r.comment]
      )}

      ${section('', 'Nye artikkelkommentarer', articleComments.data,
        (r) => [`<b>${r.article_slug}</b>`, r.name, r.comment]
      )}

      ${section('', 'Sokkehenvendelser fra arrangører', sockInquiries.data,
        (r) => [`<b>${r.race_name}</b>`, r.race_date || '–', r.estimated_quantity || '–', `${r.contact_name}<br/>${r.contact_email}`]
      )}

      <p style="margin-top:32px;font-size:11px;color:#bbb;">
        Anmeldelser godkjennes i Supabase-dashbordet. Sendt automatisk fra langelop.no.
      </p>
    </div>
  `;

  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD },
    });
    await transporter.sendMail({
      from: `"Langeløp.no" <${process.env.GMAIL_USER}>`,
      to: process.env.REPORT_EMAIL,
      subject: forceSend
        ? `🧪 Testrapport – ${total} nye hendelse${total !== 1 ? 'r' : ''} · ${new Date().toLocaleDateString('nb-NO')}`
        : `📊 Daglig rapport – ${total} nye hendelse${total !== 1 ? 'r' : ''} · ${new Date().toLocaleDateString('nb-NO')}`,
      html,
    });
  } catch (err) {
    console.error('E-post feilet:', err);
    return res.status(500).json({ error: 'E-post feilet: ' + err.message });
  }

  return res.status(200).json({ ok: true, sent: true, total });
}
