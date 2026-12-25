import { useState, useEffect, useRef } from "react";
import Head from "next/head";

const DEV_LOG = [
  {
    date: "2026-12-25",
    title: "Oppdateringer-fanen: gruppert godkjenning med fire faner (Klar/Må avklares/På vent/Behandlet)",
    items: [
      "Migrering: 'on_hold'-status, match_method-kolonne (sikkerhetsgrad), en generert group_key (grupperer per løp — race_slug når matchet, ellers navn+dato), og previous_value/resolved_at for angre-funksjon",
      "150 ventende forslag (81 race_update + 69 new_race) ble til ~110 unike løp etter gruppering — duplikater fra både kondis-sync og ChatGPT-digest slås nå sammen til én rad",
      "Fire faner erstatter den gamle flate listen: Klar (ingen uenighet), Må avklares (ulik verdi foreslått, nytt løp uten sted/fylke/distanse, usikker domene-match, eller ingen matchet løp), På vent (manuelt utsatt), Behandlet (historikk)",
      "Konflikt (f.eks. to ulike datoer for samme løp — bekreftet reelt på Bislett Indoor Marathon og Jotunheimen Trail Run i produksjonsdata) vises som valgbare verdier; velger du én, blir den andre automatisk avvist, ikke liggende",
      "Nye løp uten sted/fylke/distanse får inline-felt i raden — Godkjenn er deaktivert til de er fylt ut",
      "Avkrysning + bulk Godkjenn/Avvis/Vent på tvers av flere løp samtidig",
      "Angre-knapp i Behandlet-fanen: gjenåpner gruppen og ruller tilbake races-feltene (race_update) eller sletter race_submissions-raden (new_race) fra previous_value-loggen",
      "La til distance-felt i digest-parse.js sitt new_races-skjema — manglet helt før, så ethvert ChatGPT-generert nytt-løp-forslag havnet i Må avklares uansett hvor komplett teksten var",
      "Testet klassifiserings- og konflikt-splitt-logikken i isolert Node-skript mot ekte produksjonsrader (henta via Supabase MCP) — alle forventede utfall stemte. Kunne IKKE logge inn i admin-panelet lokalt for å teste i nettleser (mangler ADMIN_PASSWORD i denne sandboksen) — bør testes i forhåndsvisning før den slås sammen til main.",
    ],
  },
  {
    date: "2026-11-26",
    title: "Ny cron: automatisk sammenligning mot Kondis.no sin 2027-ultraløpoversikt",
    items: [
      "Kjører 1. og 15. hver måned (nærmeste kalenderbaserte tilnærming til 'hver 14. dag' — ekte 14-dagers-intervall finnes ikke i standard cron-syntaks)",
      "Henter den publiserte Google Sheet-tabellen artikkelen lenker til direkte (samme kilde jeg brukte manuelt tidligere), kjører samme navn/substring/domene-matching mot races, og legger kun NYE funn i Oppdateringer-køen",
      "Dedup mot alt som er foreslått før (uansett status) — en avvist datokorrigering eller et avvist nytt-løp-forslag kommer ikke tilbake med mindre de underliggende dataene faktisk endrer seg",
      "Sender e-postvarsel (samme mal som daglig rapport) kun når noe nytt faktisk ble funnet",
      "La til samme type ventende-badge på Oppdateringer-fanen som Innboks allerede har",
      "Validerte selve matching-logikken (portert fra Python til JS) mot live Kondis-data i sandboks — ga identiske tall (39/74/54) som den opprinnelige manuelle kjøringen. Kunne ikke kjøre hele cron-endepunktet end-to-end her (mangler Supabase-nøkler lokalt) — bør bekreftes i produksjon ved første kjøring 1. eller 15.",
    ],
  },
  {
    date: "2026-11-26",
    title: "Fiks: 'Revalider alle løpssider' krasjet (timeout, ikke JSON-svar)",
    items: [
      "Knappen gjorde 123 sekvensielle res.revalidate()-kall (ekte side-regenerering hver gang) i ETT serverless-kall — traff Vercels tidsgrense, som svarer med en HTML-feilside i stedet for JSON ('Unexpected token A, \"An error o\"...' i UI-et)",
      "revalidate-all.js tar nå imot en 'slugs'-batch i stedet for alltid å gjøre alle løpene selv",
      "Admin-UI-et henter løpslisten, deler den i batcher à 15, og kaller endepunktet gjentatte ganger med fremdriftsvisning ('Bygger… 45/123') — samme mønster som Beskrivelser-fanens bulk-generering",
    ],
  },
  {
    date: "2026-11-26",
    title: "Fiks: godkjente kommentarer dukket ikke opp på løpssiden",
    items: [
      "Løpssidene er statiske (ISR, revalidate: 3600s) — Innboks-godkjenning oppdaterte databasen, men trigget aldri res.revalidate() slik update-race.js og digest-suggestions.js allerede gjorde for andre endringer",
      "inbox-action.js revaliderer nå riktig løpsside automatisk når en kommentar godkjennes — synlig i løpet av sekunder, ikke opptil en time (og i praksis lenger, siden ISR kun bygger på nytt ved neste besøk etter fristen)",
      "La til en 'Revalider alle løpssider'-knapp i Dev-fanen for å fange opp kommentarer som allerede ble godkjent før denne fiksen, og for å bruke etter fremtidige bulk-endringer (f.eks. SQL-migreringer rett i Supabase)",
      "Kunne ikke live-teste res.revalidate() lokalt (samme årsak som tidligere: ingen .env.local i denne sandboksen) — bør bekreftes i produksjon",
    ],
  },
  {
    date: "2026-11-23",
    title: "For-arrangører: Fremhev ditt løp-kortet er nå fylt gult og ligger øverst",
    items: [
      "Flyttet 'Fremhev ditt løp' fra tredje til første plass blant de fire kortene",
      "Nytt 'highlighted'-flagg på ActionCard gir fylt amber-400-bakgrunn i stedet for hvit med skygge, så kortet skiller seg tydelig ut fra de tre andre",
    ],
  },
  {
    date: "2026-11-23",
    title: "Fiks: skjemafelt klemt sammen på mobil (sokker + for-arrangører)",
    items: [
      "Dato/antall, sted/fylke og navn/e-post-feltene lå i en fast 2-kolonners grid uten mobil-breakpoint — ble presset sammen på smal skjerm, bl.a. gjorde datofeltets tekst usynlig",
      "La til sm:-breakpoint slik at feltene stables i én kolonne på mobil og blir 2-kolonners fra sm og oppover, på begge sider",
    ],
  },
  {
    date: "2026-11-23",
    title: "For-arrangører-siden: ryddet opp i for mange lag / lite luft",
    items: [
      "Fjerna ikon-chip-boksen inni kortene (ikon lå i en fargeboks, inni en kortboks, inni en seksjonsboks) — ikonet står nå fritt i amber-farge",
      "Fjerna border på kort/paneler til fordel for kun skygge — ett visuelt lag i stedet for border+shadow+bakgrunn stablet oppå hverandre",
      "Byttet hero fra gray-900 til samme navy (#0b1626) som resten av arrangør-sidene, og aktionables-seksjonen fra gray-50 til hvit — færre distinkte fargebånd stablet tett",
      "Doblet vertikal padding i hero og kort-seksjonen, mer mellomrom mellom kort-grid og ekspandert skjema",
    ],
  },
  {
    date: "2026-11-23",
    title: "For-arrangører-siden: fra lang innholdsside til 4 actionable kort",
    items: [
      "Fjerna den statiske 4-boks fordel-seksjonen (ren tekst, ingen handling)",
      "De to lange skjemaene og fremhev-boksen ligger nå skjult bak klikkbare kort (Meld inn nytt løp / Meld endringer / Fremhev ditt løp) — kun ett skjema vist av gangen, scroller automatisk ned ved åpning",
      "Sokker-kortet lenker direkte til den dedikerte /sokker-til-arrangorer-siden i stedet for å duplisere innhold",
      "Fjerna en ubrukt supabase-import som krasjet siden i lokalt dev-miljø uten .env.local (samme feil fantes i den gamle filen, men ble aldri trigget siden importen ikke ble brukt)",
      "Fikset footer-lenken '/for-arrangorer#oppdater', som aldri har pekt på noe reelt — åpner nå 'Meld endringer'-kortet automatisk",
    ],
  },
  {
    date: "2026-11-23",
    title: "Ny Innboks-fane: alt som venter, uavhengig av e-post",
    items: [
      "race_submissions, race_updates og sock_inquiries hadde ingen admin-UI i det hele tatt — kun synlige i den daglige e-postrapporten i 24t, deretter usynlige uten å gå inn i Supabase direkte",
      "comments, produkt_reviews og utstyr_reviews har en 'approved'-kolonne som styrer hva som vises offentlig, men kunne kun godkjennes ved å redigere raden manuelt i Supabase (produkt-review-eposten sa det bokstavelig til brukeren)",
      "Ny Innboks-fane viser alle seks køene med Godkjenn/Avvis eller Fjern-knapper, pluss en live badge på fanen med antall ventende saker — synlig med en gang man logger inn, ikke bare når man klikker inn på fanen",
      "Nye API-ruter: /api/admin/inbox (GET, henter alt) og /api/admin/inbox-action (POST, hvitlistet tabell+handling)",
      "Kunne ikke kjøre full live-test mot Supabase lokalt (ingen .env.local med nøkler i denne sandboksen) — testet syntaks og logikk mot faktisk tabellskjema via Supabase MCP, men selve admin-UI-et bør sjekkes i preview før merge",
    ],
  },
  {
    date: "2026-11-23",
    title: "Sokker-til-arrangører: la til andre mockup som fargevariant i hero",
    items: [
      "La til den sorte sokke-varianten (samme logo) som et mindre, forskjøvet kort bak hovedbildet, for å vise fargevalg uten ny seksjon",
      "Kun synlig fra lg-breakpoint og oppover — på mindre skjermer vises bare hovedbildet, ingen clipping-problemer",
    ],
  },
  {
    date: "2026-11-23",
    title: "Sokker-til-arrangører: byttet inn ekte logo-mockup i hero",
    items: [
      "Erstattet den blanke Langeløp-sokken med et eksempel-mockup (sokk med arrangør-logo trykket på) i hero-seksjonen",
      "Bildet ligger i public/sokker-til-arrangorer/ — flere eksempler kan legges til samme mappe etter hvert",
    ],
  },
  {
    date: "2026-11-23",
    title: "Sokker-til-arrangører: visuelt løft (farge, tekstur, form)",
    items: [
      "Bytta standard Tailwind-blå til en varm rav/amber-aksent gjennom hele siden",
      "La til en håndtegnet topografisk konturlinje-bakgrunn i hero i stedet for flate gradient-sirkler",
      "Produktbildet har nå en skrå avskåret kant (clip-path) og en forskjøvet, lett rotert rav-ramme bak seg, i stedet for et rett rektangel",
      "Testet i dev-server med Playwright-skjermbilder (desktop + mobil) før commit",
    ],
  },
  {
    date: "2026-11-23",
    title: "Sokker-til-arrangører: endret fokus i teksten",
    items: [
      "Fjerna nedsnakking av t-skjorter/caps/buff og 'ikke et sideprosjekt'-vinklingen",
      "Ny 'Hvorfor sokker'-seksjon: goodiebag-bruk, salg som egen inntektskilde, og at vi står for design/innkjøp/kvalitet",
      "Rettet hero og meta-tekst til å være rett-på-sak om hva Langeløp faktisk leverer",
    ],
  },
  {
    date: "2026-11-23",
    title: "Sokker-til-arrangører: fjerna duplisert ikon-grid og omskrev teksten",
    items: [
      "Slo sammen 'Slik fungerer det' og 'Hvorfor sokker' — to like ikon-grid på rad var det tydeligste 'AI-generert'-signalet",
      "'Hvorfor sokker' er nå en asymmetrisk tekst-seksjon uten boksede kort, for å bryte det repeterende mønsteret",
      "Omskrev gjennomgående tekst (hero, prosess-steg, skjema-pitch) fra generiske fraser ('ingen forpliktelser', 'skalerer med antall') til mer konkret, direkte språk",
    ],
  },
  {
    date: "2026-11-20",
    title: "Visuell overhaling av sokker-til-arrangører-siden",
    items: [
      "Første utkast så for wireframe-aktig ut — bytta emoji-i-boks til ekte lucide-ikoner i fargede sirkler",
      "Mørk hero med gradient-tekstur og større produktbilde (samme stil som shop-siden), to-kolonners skjema-seksjon med mørk pitch-side + lyst skjema",
    ],
  },
  {
    date: "2026-11-20",
    title: "Ny side: tilpassede sokker for løpsarrangører",
    items: [
      "/sokker-til-arrangorer — landingsside for arrangører som vil ha egne sokker med løpets logo til deltakerne, med skjema for uforpliktende tilbud",
      "Ny tabell sock_inquiries + API-rute /api/sock-inquiry, samme mønster som race-submission.js (lagrer + sender e-postvarsel)",
      "Lenket fra /for-arrangorer (ny boks) og footer",
      "Lagt til i sitemap.xml, og sock_inquiries i den daglige rapporten",
      "Pushet kun til feature-branchen for forhåndsvisning",
    ],
  },
  {
    date: "2026-10-16",
    title: "Legg til tredje Gemini-modell i beskrivelsesgenerering",
    items: [
      "503 «modellen er overbelastet» på gemini-3.6-flash — samme kjente mønster som i Oppdateringer-fanen",
      "Lagt til gemini-2.0-flash som tredje fallback, og justert timeout per forsøk til 18s slik at alle tre forsøkene får plass innenfor 60s-budsjettet",
    ],
  },
  {
    date: "2026-10-16",
    title: "Fiks timeout ved generering av løpsbeskrivelser",
    items: [
      "«This operation was aborted» — min egen 8s-grense mot Gemini var for stram til å generere 8 beskrivelser i ett kall, ikke et Gemini-problem",
      "Utvidet Vercel-funksjonens tidsbudsjett til 60s (var default 10s) og hevet Gemini-timeout til 25s per modellforsøk",
    ],
  },
  {
    date: "2026-10-16",
    title: "Fiks fanemeny i admin — 7 faner ble klemt sammen",
    items: [
      "Fanelisten brukte flex-1 i én rad, så med 7 faner (inkl. nye Oppdateringer/Beskrivelser) ble lange navn som «Beskrivelser» trolig uleselige/vanskelig å trykke på",
      "Byttet til et 2-kolonners grid med egne avrundede knapper per fane — skalerer bedre etter hvert som flere faner legges til",
    ],
  },
  {
    date: "2026-10-16",
    title: "Ny Beskrivelser-fane: bulk-generer løpsbeskrivelser",
    items: [
      "Viser alle løp uten beskrivelse, med «Generer beskrivelser»-knapp som lager AI-utkast basert på navn/sted/distanse/type",
      "Hvert utkast må godkjennes/redigeres og lagres manuelt — ingenting skrives direkte til races-tabellen",
      "Batcher 8 løp om gangen mot Gemini for å holde seg innenfor Vercel sin 10-sekunders grense per kall",
      "Pushet kun til feature-branchen for forhåndsvisning",
    ],
  },
  {
    date: "2026-10-16",
    title: "Flyttet shop-promo forbi kommentarfeltet på løpssider",
    items: [
      "Promoen rett etter «Om løpet» så rar ut på løp uten utfylt beskrivelse — virket som siden hovedsakelig var laget for å pushe egne produkter",
      "Flyttet til etter kommentarfeltet (etter hero/fakta/beskrivelse/løypekart/resultater/kommentarer), slik at den alltid kommer etter reelt innhold uansett hvor mye info løpet har",
    ],
  },
  {
    date: "2026-10-16",
    title: "Shop-promo på løps- og artikkelsider (test-branch)",
    items: [
      "Ny ShopPromo-komponent: lite produktkort som lenker til /shop, satt inn rett etter «Om løpet» på løpssider og etter innholdet på artikler",
      "Lenken har ?ref=race-page / ?ref=artikkel for å kunne se i analytics hvilken plassering som faktisk driver trafikk",
      "Oppdaget at components/ArticleLayout.js ikke brukes noe sted — artikler rendres via pages/artikler/[slug].js direkte",
      "Pushet kun til feature-branchen for forhåndsvisning — ikke merget til main ennå",
    ],
  },
  {
    date: "2026-10-13",
    title: "SEO mot 2027 + nyhetsbrev-popup oppdatert",
    items: [
      "Forsiden har nå egen tittel/meta med dynamisk årstall (f.eks. «Ultraløp i Norge 2026/2027») i stedet for den generiske standardtittelen — oppdaterer seg selv hvert år",
      "Løpssider hadde allerede dynamisk årstall i SEO-tittelen fra før (ingen endring nødvendig der)",
      "Nyhetsbrev-popup: nytt punkt om å få beskjed når nye 2027-datoer bekreftes (årstall beregnes dynamisk, ikke hardkodet)",
      "Oppdatert abonnenttall i popup fra +150 til +200",
    ],
  },
  {
    date: "2026-08-26",
    title: "Forhåndsvisning for «Nytt løp»-kort",
    items: [
      "«Nytt løp»-forslag manglet feltvisning som de andre to typene har — la til dato/sted/region/url-chips",
      "Forklarende tekst om at godkjenning skriver til race_submissions-køen, ikke direkte til nettsiden",
    ],
  },
  {
    date: "2026-08-26",
    title: "Hindre stille no-op ved godkjenning uten feltdata",
    items: [
      "Godkjenning av en oppdatering med tomt fields-objekt gikk tidligere gjennom uten feilmelding — så ut som noe skjedde, men ingenting ble faktisk endret på løpet",
      "Godkjenning feiler nå synlig med feilmelding hvis det ikke finnes gyldige felt å oppdatere",
      "Forslagskort uten feltdata i det hele tatt viser nå en tydelig advarsel i stedet for å se tomme ut",
    ],
  },
  {
    date: "2026-08-26",
    title: "Fiks tapt påmeldingsdato ved omklassifisering til oppdatering",
    items: [
      "Når et «nytt løp»-forslag ble omklassifisert til oppdatering (fordi det faktisk matchet et løp i databasen), ble kun dato tatt med — registration_opens_at og status_note ble stille droppet",
      "new_races-skjemaet manglet disse feltene helt; lagt til slik at all info fanges uansett hvilken kategori Gemini først plasserer nyheten i",
    ],
  },
  {
    date: "2026-08-26",
    title: "Vis hvilke felt som faktisk endres i Oppdateringer-fanen",
    items: [
      "Forslagskortene viste kun en oppsummeringstekst — umulig å se om f.eks. dato faktisk ville blitt oppdatert sammen med en statusendring, uten å godkjenne blindt",
      "Kortene viser nå konkret hvilke felt som patches (dato, status, påmeldingsdato) eller hvilke vinnere/tider som lagres, før du godkjenner",
      "Presisert i prompten: en statusnyhet om en fremtidig utgave (f.eks. «utsolgt for 2027-utgaven») skal alltid sette dato til den utgaven også, ikke bare status",
    ],
  },
  {
    date: "2026-08-26",
    title: "«Påmelding åpner»-felt + «For arrangører» i toppmenyen",
    items: [
      "Nytt felt registration_opens_at på løp — eget felt i RaceEditor, badge på løpssiden når datoen er i fremtiden",
      "Oppdateringer-fanen setter nå dette feltet direkte i stedet for å skrive det inn i beskrivelsen som fritekst",
      "«For arrangører» er nå en synlig lenke i toppmenyen (var kun i footeren før)",
    ],
  },
  {
    date: "2026-08-26",
    title: "Hindre at oppdateringer overskriver eksisterende løpsbeskrivelse",
    items: [
      "En race_update-godkjenning kunne blindt erstatte hele beskrivelsen på løpssiden — modellen ser aldri hele den eksisterende teksten når den foreslår en oppdatering",
      "description-felt legges nå til i eksisterende beskrivelse i stedet for å erstatte den",
    ],
  },
  {
    date: "2026-08-26",
    title: "Fjernet resultat-ticker fra forsiden (foreløpig)",
    items: [
      "Den rullerende ticker-stripen øverst på forsiden er tatt bort igjen — datainnhentingen og komponenten kan gjenbrukes senere",
    ],
  },
  {
    date: "2026-08-26",
    title: "Fiks krasj ved godkjenning av resultater (duplicate key)",
    items: [
      "race_results har unik-constraint på (race_id, year, position) — å sette position=1 for både mannlig og kvinnelig vinner kolliderte alltid",
      "Kjønnskategori-vinner er ikke nødvendigvis nr. 2 totalt, så vi gjetter ikke lenger plassering — kun eksplisitt oppgitt totalplassering (f.eks. «nr. 6 totalt») eller den reelt raskeste i vinner-listen får en position, resten lagres som null",
      "Rettet en liten visningsbug på løpssiden hvor null-plassering ble feilaktig stylet som topp-3 (JS-coercion: null <= 3)",
    ],
  },
  {
    date: "2026-08-26",
    title: "Fiks matching i Oppdateringer-fanen",
    items: [
      "«Nytt løp»-skjemaet manglet matched_slug-felt, så alt havnet der ble automatisk umatchet — selv løp som faktisk finnes i databasen",
      "Løp som allerede finnes klassifiseres nå som oppdatering (dato/status patches løpet direkte) i stedet for nytt løp — matcher hvordan tilbakevendende løp faktisk lagres (én rad, dato oppdateres årlig)",
      "Lagt til et kode-side sikkerhetsnett som selv sjekker løpsnavn mot databasen, uavhengig av hva Gemini svarer",
      "Gamle feilklassifiserte forslag: avvis dem og lim inn samme tekst på nytt for riktig kategorisering",
    ],
  },
  {
    date: "2026-08-24",
    title: "Oppdateringer-fane: strukturer ChatGPT-digest med Gemini",
    items: [
      "Ny fane i admin: lim inn ChatGPT sin oppdatering (resultater, nye løp, påmeldingsåpninger) og få den strukturert automatisk",
      "Ny tabell digest_suggestions + API-endepunkt /api/admin/digest-parse som kaller Google Gemini (gratisnivå) for å tolke teksten og matche mot eksisterende løp",
      "Godkjenn/avvis per forslag — resultater går til race_results, korrigeringer patcher løpet direkte, nye løp havner i den eksisterende race_submissions-køen",
      "Krever GEMINI_API_KEY som ny miljøvariabel i Vercel",
    ],
  },
  {
    date: "2026-08-24",
    title: "SEO-opprydding: admin blokkert, manglende lang-attributt",
    items: [
      "Admin-panelet var verken blokkert i robots.txt eller merket noindex — kunne i teorien dukke opp i Google-søk",
      "La til Disallow: /admin og /api/ i robots.txt, og noindex-meta på /admin",
      "Nettstedet manglet pages/_document.js — <html> hadde ingen lang-attributt. La til lang=\"nb\"",
    ],
  },
  {
    date: "2026-08-24",
    title: "SEO på shop-siden",
    items: [
      "Shop-siden hadde ingen egne meta-tagger — arvet forsidens tittel/beskrivelse om ultraløp, ikke sokker",
      "Lagt til egen tittel, meta-beskrivelse, canonical, Open Graph og Twitter-kort for /shop",
      "Lagt til schema.org Product-markup (pris, valuta, lagerstatus) for rikere Google-treff",
      "Justert H1 og ingress til å nevne «løpesokker» naturlig for bedre relevans på søk",
    ],
  },
  {
    date: "2026-08-24",
    title: "Daglig rapport: manglet kommentarer + manuell test-knapp",
    items: [
      "Den daglige rapport-eposten dekket aldri løpskommentarer eller artikkelkommentarer — lagt til som egne seksjoner",
      "Ny «Send testrapport nå»-knapp i Dev-fanen (Systemsjekk) for å trigge rapporten manuelt og se om e-post faktisk sendes",
      "Rapport-endepunktet godtar nå enten CRON_SECRET (Vercel Cron) eller admin-passord (manuell test)",
    ],
  },
  {
    date: "2026-08-24",
    title: "Bildeoptimalisering (Supabase cached egress)",
    items: [
      "Ny SmartImage-komponent: bruker next/image kun for bilder vi selv eier (Supabase-lagring), vanlig <img> for alt annet",
      "Løste Supabase «Cached Egress Exceeded»-varselet — egne bilder ble tidligere lastet i full oppløsning selv som små thumbnails",
      "Løpsbilder hentes fra ~45 ulike arrangør-domener — for mange til å whiteliste enkeltvis, derfor fallback til <img> for eksterne kilder i stedet",
      "Rettet en runde med ødelagte bilder på live-siden (400-feil) som oppsto da alle bilder først ble sendt via next/image uten at eksterne domener var whitelistet",
    ],
  },
  {
    date: "2026-07-28",
    title: "Konsepter-fane og mobilvennlig admin",
    items: [
      "Konsepter-fane: kort for sokkekonsepter med status (idé/prøver/dialog/besluttet), leverandør, kontakt og notater",
      "Bildeopplasting på konsepter (samme opplastingsknapp som løpsbilder)",
      "Oppfølgingspåminnelse på konsepter — rød badge når fristen er i dag/passert",
      "Egen leverandørliste (navn, kontakt, notater) i Konsepter-fanen",
      "Adminpanelet er nå mobilvennlig — sidebar blir en skjul/vis-meny på små skjermer",
      "Fant og fjernet en ekte Supabase service-role-nøkkel som lå committet i .env.local.example",
      "Tilbud-fane: leverandørhenvendelser gruppert per konsept, med egen status (kontaktet/venter/tilbud mottatt/prøve/avslått/valgt) og pris/MOQ/leveringstid",
      "Slo sammen Konsept- og Tilbud-fanen til én, med intern bryter og direkte «Se tilbud →»-lenke fra hvert konsept",
      "Mulig å registrere sokkebestillinger manuelt i Shop-fanen, for salg utenfor nettsiden (f.eks. privat via Vipps)",
    ],
  },
  {
    date: "2026-07-27",
    title: "Admin-panel",
    items: [
      "Bygget /admin med passordbeskyttelse (ADMIN_PASSWORD env var)",
      "Løp-fane: søk, sortering (dato/navn), filtrering (mangler bilde/info/URL/status), mangler-badges",
      "Redigering av løp: navn, dato, sted, region, URL, status, beskrivelse, bildeopplasting",
      "Nyhetsbrev-fane: MailerLite-integrasjon med sendte/utkast/planlagte kampanjer og statistikk",
      "Nyhetsbrev-fane: abonnentstatistikk fra Supabase (totalt, siste 7/30/90 dager, siste påmeldte)",
      "Shop-fane: bestillingsoversikt med bekreftet/ventende inntekt, lagerbeholdning per størrelse, manuelle lageruttak",
      "Dev-fane (denne siden)",
    ],
  },
  {
    date: "2026-07-27",
    title: "Nyhetsbrev-popup",
    items: [
      "Popup vises nå på alle sider (ikke bare forsiden) — unntatt /admin",
      "Tidligere: kun pathname === '/' i _app.js",
    ],
  },
  {
    date: "2026-07-27",
    title: "Sokkebestillinger",
    items: [
      "Historiske bestillinger importert til sock_orders-tabellen i Supabase",
      "Lagt til total_price og notes kolonne i sock_orders",
      "Nye bestillinger lagrer nå total_price automatisk",
      "stock_adjustments-tabell opprettet for manuelle lageruttak",
    ],
  },
  {
    date: "2026-07-08",
    title: "Artikkel: Ernæring under ultraløp",
    items: [
      "Ny MDX-artikkel av Oliver Nilsen",
      "JSON-LD Article schema lagt til på alle artikkelsider",
      "FAQ-seksjon og interne lenker for SEO",
    ],
  },
  {
    date: "2026-07-08",
    title: "Diverse",
    items: [
      "CTA på løpssider endret fra 'Meld deg på' til 'Besøk nettside'",
      "Nyhetsbrev-popup nullstilt til v2 (alle brukere fikk den opp igjen én gang)",
      "Løp uten distance_numeric vises nå i filteret på forsiden",
      "Bildeopplasting for produktanmeldelser",
    ],
  },
];


const PRIORITY_STYLE = {
  high: "bg-red-50 text-red-600 border-red-200",
  medium: "bg-yellow-50 text-yellow-700 border-yellow-200",
  low: "bg-gray-50 text-gray-500 border-gray-200",
};
const PRIORITY_LABEL = { high: "Høy", medium: "Medium", low: "Lav" };

function DevTab({ adminPw }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newPriority, setNewPriority] = useState("medium");
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [reportSending, setReportSending] = useState(false);
  const [reportResult, setReportResult] = useState(null);
  const [revalidating, setRevalidating] = useState(false);
  const [revalidateResult, setRevalidateResult] = useState(null);
  const [revalidateProgress, setRevalidateProgress] = useState(null);

  async function revalidateAllRaces() {
    setRevalidating(true);
    setRevalidateResult(null);
    setRevalidateProgress(null);
    try {
      const racesRes = await fetch("/api/admin/races", { headers: { "x-admin-password": adminPw } });
      const allRaces = await racesRes.json();
      const slugs = (Array.isArray(allRaces) ? allRaces : []).map((r) => r.slug).filter(Boolean);

      const BATCH = 15;
      let revalidated = 0;
      let failed = 0;
      setRevalidateProgress({ done: 0, total: slugs.length });

      for (let i = 0; i < slugs.length; i += BATCH) {
        const batch = slugs.slice(i, i + BATCH);
        const res = await fetch("/api/admin/revalidate-all", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-admin-password": adminPw },
          body: JSON.stringify({ slugs: batch, revalidateHome: i + BATCH >= slugs.length }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          revalidated += data.revalidated || 0;
          failed += data.failed || 0;
        } else {
          failed += batch.length;
        }
        setRevalidateProgress({ done: Math.min(i + BATCH, slugs.length), total: slugs.length });
      }

      setRevalidateResult({
        ok: failed === 0,
        message: failed === 0
          ? `Oppdatert! ${revalidated} løpssider bygget på nytt.`
          : `${revalidated} løpssider oppdatert, ${failed} feilet.`,
      });
    } catch (err) {
      setRevalidateResult({ ok: false, message: err.message });
    }
    setRevalidating(false);
  }

  async function sendTestReport() {
    setReportSending(true);
    setReportResult(null);
    try {
      const res = await fetch("/api/cron/daily-report?force=1", {
        headers: { "x-admin-password": adminPw },
      });
      const data = await res.json();
      if (!res.ok) {
        setReportResult({ ok: false, message: data.error || "Ukjent feil" });
      } else {
        setReportResult({ ok: true, message: `Sendt! ${data.total} hendelse(r) siste 24t.` });
      }
    } catch (err) {
      setReportResult({ ok: false, message: err.message });
    }
    setReportSending(false);
  }

  function loadTasks() {
    return fetch("/api/admin/dev-tasks", { headers: { "x-admin-password": adminPw } })
      .then((r) => r.json())
      .then((data) => setTasks(Array.isArray(data) ? data : []));
  }

  useEffect(() => {
    loadTasks().then(() => setLoading(false));
  }, [adminPw]);

  async function addTask(e) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setSaving(true);
    const res = await fetch("/api/admin/dev-tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-admin-password": adminPw },
      body: JSON.stringify({ title: newTitle.trim(), description: newDesc.trim(), priority: newPriority }),
    });
    const task = await res.json();
    setTasks((ts) => [task, ...ts]);
    setNewTitle("");
    setNewDesc("");
    setNewPriority("medium");
    setShowAdd(false);
    setSaving(false);
  }

  async function toggleComplete(task) {
    const updated = { id: task.id, completed: !task.completed };
    const res = await fetch("/api/admin/dev-tasks", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "x-admin-password": adminPw },
      body: JSON.stringify(updated),
    });
    const data = await res.json();
    setTasks((ts) => ts.map((t) => t.id === task.id ? data : t));
  }

  async function deleteTask(id) {
    if (!confirm("Slett oppgaven?")) return;
    await fetch("/api/admin/dev-tasks", {
      method: "DELETE",
      headers: { "Content-Type": "application/json", "x-admin-password": adminPw },
      body: JSON.stringify({ id }),
    });
    setTasks((ts) => ts.filter((t) => t.id !== id));
  }

  async function saveEdit(id) {
    const res = await fetch("/api/admin/dev-tasks", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "x-admin-password": adminPw },
      body: JSON.stringify({ id, ...editForm }),
    });
    const data = await res.json();
    setTasks((ts) => ts.map((t) => t.id === id ? data : t));
    setEditingId(null);
  }

  const open = tasks.filter((t) => !t.completed);
  const done = tasks.filter((t) => t.completed);

  const inputCls = "w-full border border-gray-200 rounded-xl px-3 py-2 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:bg-white transition";

  function TaskCard({ t }) {
    const isEditing = editingId === t.id;
    return (
      <div className={`bg-white rounded-2xl border border-gray-200 p-5 ${t.completed ? "opacity-60" : ""}`}>
        {isEditing ? (
          <div className="space-y-3">
            <input
              value={editForm.title ?? ""}
              onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))}
              className={inputCls}
              placeholder="Tittel"
              autoFocus
            />
            <textarea
              value={editForm.description ?? ""}
              onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
              className={inputCls}
              rows={3}
              placeholder="Beskrivelse (valgfritt)"
            />
            <div className="flex gap-2 items-center">
              <select
                value={editForm.priority ?? "medium"}
                onChange={(e) => setEditForm((f) => ({ ...f, priority: e.target.value }))}
                className="border border-gray-200 rounded-lg px-2 py-1.5 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-900"
              >
                {["high", "medium", "low"].map((p) => (
                  <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>
                ))}
              </select>
              <button onClick={() => saveEdit(t.id)} className="px-3 py-1.5 bg-gray-900 text-white rounded-lg text-sm font-medium hover:bg-gray-700 transition">Lagre</button>
              <button onClick={() => setEditingId(null)} className="px-3 py-1.5 text-gray-500 text-sm hover:text-gray-700">Avbryt</button>
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-3">
            <button
              onClick={() => toggleComplete(t)}
              className={`shrink-0 mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center transition ${t.completed ? "bg-green-500 border-green-500 text-white" : "border-gray-300 hover:border-gray-500"}`}
              title={t.completed ? "Marker som åpen" : "Marker som fullført"}
            >
              {t.completed && <span className="text-[10px] font-bold">✓</span>}
            </button>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`shrink-0 text-xs font-medium border rounded-full px-2.5 py-1 ${PRIORITY_STYLE[t.priority]}`}>
                  {PRIORITY_LABEL[t.priority]}
                </span>
                <p className={`font-semibold text-sm ${t.completed ? "line-through text-gray-400" : "text-gray-900"}`}>{t.title}</p>
              </div>
              {t.description && <p className="text-sm text-gray-500 mt-1">{t.description}</p>}
            </div>
            <div className="shrink-0 flex gap-1">
              <button
                onClick={() => { setEditingId(t.id); setEditForm({ title: t.title, description: t.description || "", priority: t.priority }); }}
                className="text-xs text-gray-400 hover:text-gray-700 px-2 py-1 rounded-lg hover:bg-gray-50 transition"
              >Rediger</button>
              <button
                onClick={() => deleteTask(t.id)}
                className="text-xs text-gray-400 hover:text-red-500 px-2 py-1 rounded-lg hover:bg-red-50 transition"
              >Slett</button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-10">
      {/* Systemsjekk */}
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-4">Systemsjekk</h2>
        <div className="bg-white rounded-2xl border border-gray-200 p-5 flex items-center justify-between gap-4 flex-wrap">
          <div>
            <p className="font-semibold text-sm text-gray-900">Daglig rapport (e-post)</p>
            <p className="text-sm text-gray-500 mt-0.5">Trigger rapport-cronen manuelt for å teste at e-post faktisk går gjennom.</p>
          </div>
          <button
            onClick={sendTestReport}
            disabled={reportSending}
            className="shrink-0 px-4 py-2 bg-gray-900 text-white rounded-xl text-sm font-medium hover:bg-gray-700 transition disabled:opacity-50"
          >
            {reportSending ? "Sender…" : "Send testrapport nå"}
          </button>
        </div>
        {reportResult && (
          <p className={`text-sm mt-2 ${reportResult.ok ? "text-green-600" : "text-red-600"}`}>
            {reportResult.ok ? "✓ " : "✗ "}{reportResult.message}
          </p>
        )}

        <div className="bg-white rounded-2xl border border-gray-200 p-5 flex items-center justify-between gap-4 flex-wrap mt-3">
          <div>
            <p className="font-semibold text-sm text-gray-900">Bygg alle løpssider på nytt</p>
            <p className="text-sm text-gray-500 mt-0.5">
              Løpssidene er statiske og oppdateres normalt først en time etter neste besøk. Bruk denne
              etter å ha godkjent kommentarer/anmeldelser i bulk, eller etter en større datamigrering,
              for å få endringene synlige med en gang.
            </p>
          </div>
          <button
            onClick={revalidateAllRaces}
            disabled={revalidating}
            className="shrink-0 px-4 py-2 bg-gray-900 text-white rounded-xl text-sm font-medium hover:bg-gray-700 transition disabled:opacity-50"
          >
            {revalidating
              ? `Bygger… ${revalidateProgress ? `${revalidateProgress.done}/${revalidateProgress.total}` : ""}`
              : "Revalider alle løpssider"}
          </button>
        </div>
        {revalidateResult && (
          <p className={`text-sm mt-2 ${revalidateResult.ok ? "text-green-600" : "text-red-600"}`}>
            {revalidateResult.ok ? "✓ " : "✗ "}{revalidateResult.message}
          </p>
        )}
      </div>

      {/* TODO */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">Åpne oppgaver</h2>
          <button
            onClick={() => setShowAdd((v) => !v)}
            className="text-sm font-medium bg-gray-900 text-white px-4 py-2 rounded-xl hover:bg-gray-700 transition"
          >
            {showAdd ? "Avbryt" : "+ Ny oppgave"}
          </button>
        </div>

        {showAdd && (
          <form onSubmit={addTask} className="bg-white rounded-2xl border border-gray-200 p-5 mb-4 space-y-3">
            <input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className={inputCls}
              placeholder="Tittel *"
              autoFocus
            />
            <textarea
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className={inputCls}
              rows={3}
              placeholder="Beskrivelse (valgfritt)"
            />
            <div className="flex gap-2 items-center">
              <select
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value)}
                className="border border-gray-200 rounded-lg px-2 py-1.5 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-900"
              >
                {["high", "medium", "low"].map((p) => (
                  <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>
                ))}
              </select>
              <button
                type="submit"
                disabled={saving || !newTitle.trim()}
                className="px-4 py-1.5 bg-gray-900 text-white rounded-lg text-sm font-medium hover:bg-gray-700 transition disabled:opacity-50"
              >
                {saving ? "Lagrer…" : "Legg til"}
              </button>
            </div>
          </form>
        )}

        {loading && <p className="text-sm text-gray-400">Laster oppgaver…</p>}
        {!loading && open.length === 0 && <p className="text-sm text-gray-400">Ingen åpne oppgaver.</p>}

        <div className="space-y-3">
          {open.map((t) => <TaskCard key={t.id} t={t} />)}
        </div>

        {done.length > 0 && (
          <div className="mt-6">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">Fullførte</p>
            <div className="space-y-2">
              {done.map((t) => <TaskCard key={t.id} t={t} />)}
            </div>
          </div>
        )}
      </div>

      {/* Endringslogg */}
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-4">Endringslogg</h2>
        <div className="space-y-4">
          {DEV_LOG.map((entry, i) => (
            <div key={i} className="bg-white rounded-2xl border border-gray-200 p-5">
              <div className="flex items-center gap-3 mb-3">
                <p className="font-semibold text-gray-900">{entry.title}</p>
                <span className="text-xs text-gray-400">{entry.date}</span>
              </div>
              <ul className="space-y-1.5">
                {entry.items.map((item, j) => (
                  <li key={j} className="flex items-start gap-2 text-sm text-gray-600">
                    <span className="text-gray-300 mt-0.5">–</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const CONCEPT_STATUS = [
  { value: "idea", label: "Idé", style: "bg-gray-50 text-gray-500 border-gray-200" },
  { value: "samples", label: "Prøver bestilt", style: "bg-blue-50 text-blue-600 border-blue-200" },
  { value: "dialogue", label: "I dialog", style: "bg-yellow-50 text-yellow-700 border-yellow-200" },
  { value: "decided", label: "Besluttet", style: "bg-green-50 text-green-700 border-green-200" },
];
const CONCEPT_STATUS_MAP = Object.fromEntries(CONCEPT_STATUS.map((s) => [s.value, s]));

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function FollowUpBadge({ date }) {
  if (!date) return null;
  const today = todayStr();
  const overdue = date < today;
  const dueToday = date === today;
  const label = new Date(date).toLocaleDateString("nb-NO", { day: "numeric", month: "short" });
  const style = overdue || dueToday
    ? "bg-red-50 text-red-600 border-red-200"
    : "bg-gray-50 text-gray-500 border-gray-200";
  return (
    <span className={`shrink-0 text-xs font-medium border rounded-full px-2.5 py-1 ${style}`}>
      {overdue ? "Følg opp! (var " : dueToday ? "Følg opp i dag" : "Følg opp "}{!dueToday && label}{overdue && ")"}
    </span>
  );
}

function SupplierSection({ adminPw }) {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newContact, setNewContact] = useState("");
  const [newNotes, setNewNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});

  useEffect(() => {
    fetch("/api/admin/suppliers", { headers: { "x-admin-password": adminPw } })
      .then((r) => r.json())
      .then((data) => setSuppliers(Array.isArray(data) ? data : []))
      .then(() => setLoading(false));
  }, [adminPw]);

  const inputCls = "w-full border border-gray-200 rounded-xl px-3 py-2 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:bg-white transition";

  async function addSupplier(e) {
    e.preventDefault();
    if (!newName.trim()) return;
    setSaving(true);
    const res = await fetch("/api/admin/suppliers", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-admin-password": adminPw },
      body: JSON.stringify({ name: newName.trim(), contact: newContact.trim(), notes: newNotes.trim() }),
    });
    const supplier = await res.json();
    setSuppliers((ss) => [...ss, supplier].sort((a, b) => a.name.localeCompare(b.name, "nb")));
    setNewName("");
    setNewContact("");
    setNewNotes("");
    setShowAdd(false);
    setSaving(false);
  }

  async function saveEdit(id) {
    const res = await fetch("/api/admin/suppliers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "x-admin-password": adminPw },
      body: JSON.stringify({ id, ...editForm }),
    });
    const data = await res.json();
    setSuppliers((ss) => ss.map((s) => s.id === id ? data : s));
    setEditingId(null);
  }

  async function deleteSupplier(id) {
    if (!confirm("Slette leverandøren?")) return;
    await fetch("/api/admin/suppliers", {
      method: "DELETE",
      headers: { "Content-Type": "application/json", "x-admin-password": adminPw },
      body: JSON.stringify({ id }),
    });
    setSuppliers((ss) => ss.filter((s) => s.id !== id));
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-200 mb-6 overflow-hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-5 py-4"
      >
        <p className="text-sm font-semibold text-gray-900">Leverandører {!loading && `(${suppliers.length})`}</p>
        <span className="text-gray-400 text-xs">{open ? "▲" : "▼"}</span>
      </button>
      {open && (
        <div className="px-5 pb-5 border-t border-gray-100 pt-4">
          <div className="flex justify-end mb-3">
            <button
              onClick={() => setShowAdd((v) => !v)}
              className="text-xs font-medium bg-gray-900 text-white px-3 py-1.5 rounded-lg hover:bg-gray-700 transition"
            >
              {showAdd ? "Avbryt" : "+ Ny leverandør"}
            </button>
          </div>

          {showAdd && (
            <form onSubmit={addSupplier} className="bg-gray-50 rounded-xl p-4 mb-3 space-y-2">
              <input value={newName} onChange={(e) => setNewName(e.target.value)} className={inputCls} placeholder="Navn *" autoFocus />
              <input value={newContact} onChange={(e) => setNewContact(e.target.value)} className={inputCls} placeholder="Kontakt (e-post/telefon)" />
              <textarea value={newNotes} onChange={(e) => setNewNotes(e.target.value)} className={inputCls} rows={2} placeholder="Notater" />
              <button type="submit" disabled={saving || !newName.trim()} className="px-3 py-1.5 bg-gray-900 text-white rounded-lg text-sm font-medium hover:bg-gray-700 transition disabled:opacity-50">
                {saving ? "Lagrer…" : "Legg til"}
              </button>
            </form>
          )}

          {loading && <p className="text-sm text-gray-400">Laster…</p>}
          {!loading && suppliers.length === 0 && <p className="text-sm text-gray-400">Ingen leverandører lagt til ennå.</p>}

          <div className="space-y-2">
            {suppliers.map((s) => {
              const isEditing = editingId === s.id;
              return (
                <div key={s.id} className="border border-gray-100 rounded-xl p-3">
                  {isEditing ? (
                    <div className="space-y-2">
                      <input value={editForm.name ?? ""} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} className={inputCls} placeholder="Navn" autoFocus />
                      <input value={editForm.contact ?? ""} onChange={(e) => setEditForm((f) => ({ ...f, contact: e.target.value }))} className={inputCls} placeholder="Kontakt" />
                      <textarea value={editForm.notes ?? ""} onChange={(e) => setEditForm((f) => ({ ...f, notes: e.target.value }))} className={inputCls} rows={2} placeholder="Notater" />
                      <div className="flex gap-2">
                        <button onClick={() => saveEdit(s.id)} className="px-3 py-1.5 bg-gray-900 text-white rounded-lg text-xs font-medium hover:bg-gray-700 transition">Lagre</button>
                        <button onClick={() => setEditingId(null)} className="px-3 py-1.5 text-gray-500 text-xs hover:text-gray-700">Avbryt</button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900">{s.name}</p>
                        {s.contact && <p className="text-xs text-gray-500 mt-0.5">{s.contact}</p>}
                        {s.notes && <p className="text-xs text-gray-500 mt-1">{s.notes}</p>}
                      </div>
                      <div className="shrink-0 flex gap-1">
                        <button
                          onClick={() => { setEditingId(s.id); setEditForm({ name: s.name, contact: s.contact || "", notes: s.notes || "" }); }}
                          className="text-xs text-gray-400 hover:text-gray-700 px-2 py-1 rounded-lg hover:bg-gray-50 transition"
                        >Rediger</button>
                        <button onClick={() => deleteSupplier(s.id)} className="text-xs text-gray-400 hover:text-red-500 px-2 py-1 rounded-lg hover:bg-red-50 transition">Slett</button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function ConceptsTab({ adminPw, onViewOffers }) {
  const [concepts, setConcepts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newSupplier, setNewSupplier] = useState("");
  const [newContact, setNewContact] = useState("");
  const [newNotes, setNewNotes] = useState("");
  const [newFollowUp, setNewFollowUp] = useState("");
  const [newImageUrl, setNewImageUrl] = useState("");
  const [uploadingNew, setUploadingNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [uploadingEdit, setUploadingEdit] = useState(false);
  const newImageRef = useRef();
  const editImageRef = useRef();

  function loadConcepts() {
    return fetch("/api/admin/concepts", { headers: { "x-admin-password": adminPw } })
      .then((r) => r.json())
      .then((data) => setConcepts(Array.isArray(data) ? data : []));
  }

  useEffect(() => {
    loadConcepts().then(() => setLoading(false));
  }, [adminPw]);

  async function uploadImage(file) {
    const data = new FormData();
    data.append("file", file);
    data.append("bucket", "concept-images");
    const res = await fetch("/api/admin/upload", {
      method: "POST",
      headers: { "x-admin-password": adminPw },
      body: data,
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error);
    return json.url;
  }

  async function handleNewImage(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingNew(true);
    try {
      setNewImageUrl(await uploadImage(file));
    } catch (err) {
      alert("Opplasting feilet: " + err.message);
    } finally {
      setUploadingNew(false);
    }
  }

  async function handleEditImage(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingEdit(true);
    try {
      const url = await uploadImage(file);
      setEditForm((f) => ({ ...f, image_url: url }));
    } catch (err) {
      alert("Opplasting feilet: " + err.message);
    } finally {
      setUploadingEdit(false);
    }
  }

  async function addConcept(e) {
    e.preventDefault();
    if (!newName.trim()) return;
    setSaving(true);
    const res = await fetch("/api/admin/concepts", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-admin-password": adminPw },
      body: JSON.stringify({
        name: newName.trim(),
        supplier: newSupplier.trim(),
        contact: newContact.trim(),
        notes: newNotes.trim(),
        image_url: newImageUrl,
        follow_up_date: newFollowUp || null,
      }),
    });
    const concept = await res.json();
    setConcepts((cs) => [concept, ...cs]);
    setNewName("");
    setNewSupplier("");
    setNewContact("");
    setNewNotes("");
    setNewFollowUp("");
    setNewImageUrl("");
    setShowAdd(false);
    setSaving(false);
  }

  async function updateStatus(concept, status) {
    const res = await fetch("/api/admin/concepts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "x-admin-password": adminPw },
      body: JSON.stringify({ id: concept.id, status }),
    });
    const data = await res.json();
    setConcepts((cs) => cs.map((c) => c.id === concept.id ? data : c));
  }

  async function deleteConcept(id) {
    if (!confirm("Slette konseptet?")) return;
    await fetch("/api/admin/concepts", {
      method: "DELETE",
      headers: { "Content-Type": "application/json", "x-admin-password": adminPw },
      body: JSON.stringify({ id }),
    });
    setConcepts((cs) => cs.filter((c) => c.id !== id));
  }

  async function saveEdit(id) {
    const res = await fetch("/api/admin/concepts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "x-admin-password": adminPw },
      body: JSON.stringify({ id, ...editForm }),
    });
    const data = await res.json();
    setConcepts((cs) => cs.map((c) => c.id === id ? data : c));
    setEditingId(null);
  }

  const inputCls = "w-full border border-gray-200 rounded-xl px-3 py-2 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:bg-white transition";

  function ConceptCard({ c }) {
    const isEditing = editingId === c.id;
    const status = CONCEPT_STATUS_MAP[c.status] || CONCEPT_STATUS[0];
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        {isEditing ? (
          <div className="space-y-3">
            <input
              value={editForm.name ?? ""}
              onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
              className={inputCls}
              placeholder="Konseptnavn"
              autoFocus
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                value={editForm.supplier ?? ""}
                onChange={(e) => setEditForm((f) => ({ ...f, supplier: e.target.value }))}
                className={inputCls}
                placeholder="Leverandør"
              />
              <input
                value={editForm.contact ?? ""}
                onChange={(e) => setEditForm((f) => ({ ...f, contact: e.target.value }))}
                className={inputCls}
                placeholder="Kontakt (e-post/telefon)"
              />
            </div>
            <textarea
              value={editForm.notes ?? ""}
              onChange={(e) => setEditForm((f) => ({ ...f, notes: e.target.value }))}
              className={inputCls}
              rows={4}
              placeholder="Notater / logg fra dialog"
            />
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Følg opp innen</label>
              <input
                type="date"
                value={editForm.follow_up_date ?? ""}
                onChange={(e) => setEditForm((f) => ({ ...f, follow_up_date: e.target.value }))}
                className={`${inputCls} w-auto`}
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Bilde</label>
              <div className="flex flex-col sm:flex-row gap-2 sm:items-start">
                <input value={editForm.image_url ?? ""} onChange={(e) => setEditForm((f) => ({ ...f, image_url: e.target.value }))} className={`${inputCls} flex-1`} placeholder="https://..." />
                <button
                  type="button"
                  onClick={() => editImageRef.current?.click()}
                  disabled={uploadingEdit}
                  className="shrink-0 border border-gray-300 rounded-xl px-3 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition disabled:opacity-60"
                >
                  {uploadingEdit ? "Laster opp…" : "Last opp"}
                </button>
                <input ref={editImageRef} type="file" accept="image/*" className="hidden" onChange={handleEditImage} />
              </div>
              {editForm.image_url && <img src={editForm.image_url} alt="" className="mt-2 h-24 rounded-xl object-cover" />}
            </div>
            <div className="flex gap-2 items-center flex-wrap">
              <select
                value={editForm.status ?? c.status}
                onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value }))}
                className="border border-gray-200 rounded-lg px-2 py-1.5 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-900"
              >
                {CONCEPT_STATUS.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
              <button onClick={() => saveEdit(c.id)} className="px-3 py-1.5 bg-gray-900 text-white rounded-lg text-sm font-medium hover:bg-gray-700 transition">Lagre</button>
              <button onClick={() => setEditingId(null)} className="px-3 py-1.5 text-gray-500 text-sm hover:text-gray-700">Avbryt</button>
            </div>
          </div>
        ) : (
          <div>
            <div className="flex items-start justify-between gap-3">
              {c.image_url && (
                <img src={c.image_url} alt="" className="shrink-0 w-16 h-16 rounded-xl object-cover" />
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className={`shrink-0 text-xs font-medium border rounded-full px-2.5 py-1 ${status.style}`}>
                    {status.label}
                  </span>
                  <FollowUpBadge date={c.follow_up_date} />
                  <p className="font-semibold text-sm text-gray-900">{c.name}</p>
                </div>
                {(c.supplier || c.contact) && (
                  <p className="text-sm text-gray-500 mt-1">
                    {c.supplier}
                    {c.supplier && c.contact && " · "}
                    {c.contact}
                  </p>
                )}
                {c.notes && <p className="text-sm text-gray-600 mt-2 whitespace-pre-wrap">{c.notes}</p>}
              </div>
              <div className="shrink-0 flex gap-1">
                <button
                  onClick={() => { setEditingId(c.id); setEditForm({ name: c.name, supplier: c.supplier || "", contact: c.contact || "", notes: c.notes || "", status: c.status, image_url: c.image_url || "", follow_up_date: c.follow_up_date || "" }); }}
                  className="text-xs text-gray-400 hover:text-gray-700 px-2 py-1 rounded-lg hover:bg-gray-50 transition"
                >Rediger</button>
                <button
                  onClick={() => deleteConcept(c.id)}
                  className="text-xs text-gray-400 hover:text-red-500 px-2 py-1 rounded-lg hover:bg-red-50 transition"
                >Slett</button>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 flex-wrap mt-3">
              <div className="flex gap-1.5 flex-wrap">
                {CONCEPT_STATUS.map((s) => (
                  <button
                    key={s.value}
                    onClick={() => updateStatus(c, s.value)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition ${c.status === s.value ? "border-gray-900 bg-gray-900 text-white" : "border-gray-200 text-gray-500 hover:bg-gray-50"}`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
              {onViewOffers && (
                <button
                  onClick={() => onViewOffers(c.id)}
                  className="text-xs font-medium text-blue-600 hover:underline"
                >
                  Se tilbud →
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-3xl">
      <SupplierSection adminPw={adminPw} />

      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900">Sokkekonsepter</h2>
        <button
          onClick={() => setShowAdd((v) => !v)}
          className="text-sm font-medium bg-gray-900 text-white px-4 py-2 rounded-xl hover:bg-gray-700 transition"
        >
          {showAdd ? "Avbryt" : "+ Nytt konsept"}
        </button>
      </div>

      {showAdd && (
        <form onSubmit={addConcept} className="bg-white rounded-2xl border border-gray-200 p-5 mb-4 space-y-3">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className={inputCls}
            placeholder="Konseptnavn *"
            autoFocus
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              value={newSupplier}
              onChange={(e) => setNewSupplier(e.target.value)}
              className={inputCls}
              placeholder="Leverandør"
            />
            <input
              value={newContact}
              onChange={(e) => setNewContact(e.target.value)}
              className={inputCls}
              placeholder="Kontakt (e-post/telefon)"
            />
          </div>
          <textarea
            value={newNotes}
            onChange={(e) => setNewNotes(e.target.value)}
            className={inputCls}
            rows={3}
            placeholder="Notater / status på dialogen"
          />
          <div>
            <label className="text-xs text-gray-500 mb-1 block">Følg opp innen</label>
            <input
              type="date"
              value={newFollowUp}
              onChange={(e) => setNewFollowUp(e.target.value)}
              className={`${inputCls} w-auto`}
            />
          </div>
          <div>
            <label className="text-xs text-gray-500 mb-1 block">Bilde</label>
            <div className="flex flex-col sm:flex-row gap-2 sm:items-start">
              <input value={newImageUrl} onChange={(e) => setNewImageUrl(e.target.value)} className={`${inputCls} flex-1`} placeholder="https://..." />
              <button
                type="button"
                onClick={() => newImageRef.current?.click()}
                disabled={uploadingNew}
                className="shrink-0 border border-gray-300 rounded-xl px-3 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition disabled:opacity-60"
              >
                {uploadingNew ? "Laster opp…" : "Last opp"}
              </button>
              <input ref={newImageRef} type="file" accept="image/*" className="hidden" onChange={handleNewImage} />
            </div>
            {newImageUrl && <img src={newImageUrl} alt="" className="mt-2 h-24 rounded-xl object-cover" />}
          </div>
          <button
            type="submit"
            disabled={saving || !newName.trim()}
            className="px-4 py-1.5 bg-gray-900 text-white rounded-lg text-sm font-medium hover:bg-gray-700 transition disabled:opacity-50"
          >
            {saving ? "Lagrer…" : "Legg til"}
          </button>
        </form>
      )}

      {loading && <p className="text-sm text-gray-400">Laster konsepter…</p>}
      {!loading && concepts.length === 0 && <p className="text-sm text-gray-400">Ingen konsepter lagt til ennå.</p>}

      <div className="space-y-3">
        {concepts.map((c) => <ConceptCard key={c.id} c={c} />)}
      </div>
    </div>
  );
}

const OFFER_STATUS = [
  { value: "contacted", label: "Kontaktet", style: "bg-gray-50 text-gray-500 border-gray-200", edge: "border-l-gray-300" },
  { value: "waiting", label: "Venter svar", style: "bg-yellow-50 text-yellow-700 border-yellow-200", edge: "border-l-yellow-400" },
  { value: "received", label: "Tilbud mottatt", style: "bg-blue-50 text-blue-600 border-blue-200", edge: "border-l-blue-400" },
  { value: "sample", label: "Prøve bestilt", style: "bg-purple-50 text-purple-600 border-purple-200", edge: "border-l-purple-400" },
  { value: "rejected", label: "Avslått", style: "bg-red-50 text-red-500 border-red-200", edge: "border-l-red-400" },
  { value: "chosen", label: "Valgt", style: "bg-green-50 text-green-700 border-green-200", edge: "border-l-green-400" },
];
const OFFER_STATUS_MAP = Object.fromEntries(OFFER_STATUS.map((s) => [s.value, s]));

function ComparisonTab({ adminPw, focusConceptId }) {
  const [offers, setOffers] = useState([]);
  const [concepts, setConcepts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const conceptRefs = useRef({});
  const [conceptId, setConceptId] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [status, setStatus] = useState("contacted");
  const [price, setPrice] = useState("");
  const [moq, setMoq] = useState("");
  const [leadTime, setLeadTime] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/supplier-offers", { headers: { "x-admin-password": adminPw } })
        .then((r) => r.json())
        .then((data) => setOffers(Array.isArray(data) ? data : [])),
      fetch("/api/admin/concepts", { headers: { "x-admin-password": adminPw } })
        .then((r) => r.json())
        .then((data) => setConcepts(Array.isArray(data) ? data : [])),
      fetch("/api/admin/suppliers", { headers: { "x-admin-password": adminPw } })
        .then((r) => r.json())
        .then((data) => setSuppliers(Array.isArray(data) ? data : [])),
    ]).then(() => setLoading(false));
  }, [adminPw]);

  useEffect(() => {
    if (!loading && focusConceptId && conceptRefs.current[focusConceptId]) {
      conceptRefs.current[focusConceptId].scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [loading, focusConceptId]);

  useEffect(() => {
    if (focusConceptId) setConceptId(String(focusConceptId));
  }, [focusConceptId]);

  const inputCls = "w-full border border-gray-200 rounded-xl px-3 py-2 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:bg-white transition";

  async function addOffer(e) {
    e.preventDefault();
    if (!conceptId || !supplierId) return;
    setSaving(true);
    const res = await fetch("/api/admin/supplier-offers", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-admin-password": adminPw },
      body: JSON.stringify({
        concept_id: conceptId,
        supplier_id: supplierId,
        status,
        price: price.trim(),
        moq: moq.trim(),
        lead_time: leadTime.trim(),
        notes: notes.trim(),
      }),
    });
    const offer = await res.json();
    setOffers((os) => [...os, offer]);
    setConceptId("");
    setSupplierId("");
    setStatus("contacted");
    setPrice("");
    setMoq("");
    setLeadTime("");
    setNotes("");
    setShowAdd(false);
    setSaving(false);
  }

  async function updateStatus(offer, newStatus) {
    const res = await fetch("/api/admin/supplier-offers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "x-admin-password": adminPw },
      body: JSON.stringify({ id: offer.id, status: newStatus }),
    });
    const data = await res.json();
    setOffers((os) => os.map((o) => o.id === offer.id ? data : o));
  }

  async function saveEdit(id) {
    const res = await fetch("/api/admin/supplier-offers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "x-admin-password": adminPw },
      body: JSON.stringify({ id, ...editForm }),
    });
    const data = await res.json();
    setOffers((os) => os.map((o) => o.id === id ? data : o));
    setEditingId(null);
  }

  async function deleteOffer(id) {
    if (!confirm("Slette henvendelsen?")) return;
    await fetch("/api/admin/supplier-offers", {
      method: "DELETE",
      headers: { "Content-Type": "application/json", "x-admin-password": adminPw },
      body: JSON.stringify({ id }),
    });
    setOffers((os) => os.filter((o) => o.id !== id));
  }

  const conceptIdsWithOffers = [...new Set(offers.map((o) => o.concept_id))];
  const orderedConceptIds = [
    ...concepts.map((c) => c.id).filter((id) => conceptIdsWithOffers.includes(id)),
    ...conceptIdsWithOffers.filter((id) => !concepts.some((c) => c.id === id)),
  ];

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900">Leverandørtilbud per konsept</h2>
        <button
          onClick={() => setShowAdd((v) => !v)}
          className="text-sm font-medium bg-gray-900 text-white px-4 py-2 rounded-xl hover:bg-gray-700 transition"
        >
          {showAdd ? "Avbryt" : "+ Ny henvendelse"}
        </button>
      </div>

      {showAdd && (
        <form onSubmit={addOffer} className="bg-white rounded-2xl border border-gray-200 p-5 mb-6 space-y-3">
          <div>
            <label className="text-xs text-gray-500 mb-1 block">Konsept</label>
            <select value={conceptId} onChange={(e) => setConceptId(e.target.value)} className={inputCls} autoFocus>
              <option value="">Velg konsept…</option>
              {concepts.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            {concepts.length === 0 && (
              <p className="text-xs text-gray-400 mt-1">Ingen konsepter lagt til ennå — legg til under "Sokkekonsepter" først.</p>
            )}
          </div>
          <div>
            <label className="text-xs text-gray-500 mb-1 block">Leverandør</label>
            <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className={inputCls}>
              <option value="">Velg leverandør…</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            {suppliers.length === 0 && (
              <p className="text-xs text-gray-400 mt-1">Ingen leverandører lagt til ennå — legg til i leverandørlisten først.</p>
            )}
          </div>
          <div>
            <label className="text-xs text-gray-500 mb-1 block">Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputCls}>
              {OFFER_STATUS.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input value={price} onChange={(e) => setPrice(e.target.value)} className={inputCls} placeholder="Pris (f.eks. 42-45 kr/par)" />
            <input value={moq} onChange={(e) => setMoq(e.target.value)} className={inputCls} placeholder="MOQ (f.eks. 336 par/str.)" />
            <input value={leadTime} onChange={(e) => setLeadTime(e.target.value)} className={inputCls} placeholder="Leveringstid" />
          </div>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} className={inputCls} rows={2} placeholder="Notater (kvalitet, filformat, forbehold…)" />
          <button
            type="submit"
            disabled={saving || !conceptId || !supplierId}
            className="px-4 py-1.5 bg-gray-900 text-white rounded-lg text-sm font-medium hover:bg-gray-700 transition disabled:opacity-50"
          >
            {saving ? "Lagrer…" : "Legg til"}
          </button>
        </form>
      )}

      {loading && <p className="text-sm text-gray-400">Laster…</p>}
      {!loading && offers.length === 0 && <p className="text-sm text-gray-400">Ingen leverandørhenvendelser registrert ennå.</p>}

      <div className="space-y-8">
        {orderedConceptIds.map((cid) => {
          const concept = concepts.find((c) => c.id === cid);
          const conceptOffers = offers.filter((o) => o.concept_id === cid);
          const isFocused = focusConceptId && String(focusConceptId) === String(cid);
          return (
            <div
              key={cid}
              ref={(el) => { conceptRefs.current[cid] = el; }}
              className={isFocused ? "ring-2 ring-gray-900 ring-offset-4 ring-offset-gray-100 rounded-2xl" : ""}
            >
              <div className="flex items-center gap-3 mb-3">
                {concept?.image_url && (
                  <img src={concept.image_url} alt="" className="w-10 h-10 rounded-lg object-cover" />
                )}
                <h3 className="text-lg font-bold text-gray-900">{concept?.name || "Ukjent konsept"}</h3>
              </div>
              <div className="space-y-2">
                {conceptOffers.map((o) => {
                  const isEditing = editingId === o.id;
                  const st = OFFER_STATUS_MAP[o.status] || OFFER_STATUS[0];
                  return (
                    <div key={o.id} className={`bg-white rounded-2xl border border-gray-200 border-l-4 ${st.edge} p-4`}>
                      {isEditing ? (
                        <div className="space-y-2">
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <input value={editForm.price ?? ""} onChange={(e) => setEditForm((f) => ({ ...f, price: e.target.value }))} className={inputCls} placeholder="Pris" />
                            <input value={editForm.moq ?? ""} onChange={(e) => setEditForm((f) => ({ ...f, moq: e.target.value }))} className={inputCls} placeholder="MOQ" />
                            <input value={editForm.lead_time ?? ""} onChange={(e) => setEditForm((f) => ({ ...f, lead_time: e.target.value }))} className={inputCls} placeholder="Leveringstid" />
                          </div>
                          <textarea value={editForm.notes ?? ""} onChange={(e) => setEditForm((f) => ({ ...f, notes: e.target.value }))} className={inputCls} rows={2} placeholder="Notater" />
                          <div className="flex gap-2">
                            <button onClick={() => saveEdit(o.id)} className="px-3 py-1.5 bg-gray-900 text-white rounded-lg text-xs font-medium hover:bg-gray-700 transition">Lagre</button>
                            <button onClick={() => setEditingId(null)} className="px-3 py-1.5 text-gray-500 text-xs hover:text-gray-700">Avbryt</button>
                          </div>
                        </div>
                      ) : (
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="font-semibold text-sm text-gray-900">{o.supplier?.name || "Ukjent leverandør"}</p>
                                <select
                                  value={o.status}
                                  onChange={(e) => updateStatus(o, e.target.value)}
                                  className={`shrink-0 text-xs font-medium border rounded-full pl-2.5 pr-5 py-1 appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-gray-900 ${st.style}`}
                                >
                                  {OFFER_STATUS.map((s) => (
                                    <option key={s.value} value={s.value}>{s.label}</option>
                                  ))}
                                </select>
                              </div>
                              {o.supplier?.contact && (
                                <p className="text-xs text-gray-400 mt-0.5">{o.supplier.contact}</p>
                              )}
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-4 gap-y-1 mt-3 text-sm">
                                <div><span className="text-gray-400">Pris</span><br />{o.price || "–"}</div>
                                <div><span className="text-gray-400">MOQ</span><br />{o.moq || "–"}</div>
                                <div><span className="text-gray-400">Leveringstid</span><br />{o.lead_time || "–"}</div>
                              </div>
                              {o.notes && (
                                <div className="mt-3 pt-3 border-t border-gray-100">
                                  <p className="text-xs text-gray-400 mb-1">Notater</p>
                                  <p className="text-sm text-gray-600">{o.notes}</p>
                                </div>
                              )}
                            </div>
                            <div className="shrink-0 flex gap-1">
                              <button
                                onClick={() => { setEditingId(o.id); setEditForm({ price: o.price || "", moq: o.moq || "", lead_time: o.lead_time || "", notes: o.notes || "" }); }}
                                className="text-xs text-gray-400 hover:text-gray-700 px-2 py-1 rounded-lg hover:bg-gray-50 transition"
                              >Rediger</button>
                              <button onClick={() => deleteOffer(o.id)} className="text-xs text-gray-400 hover:text-red-500 px-2 py-1 rounded-lg hover:bg-red-50 transition">Slett</button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ProductDevTab({ adminPw }) {
  const [subTab, setSubTab] = useState("concepts");
  const [focusConceptId, setFocusConceptId] = useState(null);

  function viewOffers(conceptId) {
    setFocusConceptId(conceptId);
    setSubTab("compare");
  }

  return (
    <div>
      <div className="flex gap-1 mb-6 bg-gray-100 rounded-xl p-1 w-fit">
        {[
          { value: "concepts", label: "Konsepter" },
          { value: "compare", label: "Tilbud" },
        ].map((t) => (
          <button
            key={t.value}
            onClick={() => setSubTab(t.value)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              subTab === t.value ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {subTab === "concepts" && <ConceptsTab adminPw={adminPw} onViewOffers={viewOffers} />}
      {subTab === "compare" && <ComparisonTab adminPw={adminPw} focusConceptId={focusConceptId} />}
    </div>
  );
}

function InboxTab({ adminPw, inbox, setInbox }) {
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (inbox) return;
    fetch("/api/admin/inbox", { headers: { "x-admin-password": adminPw } })
      .then((r) => r.json())
      .then((data) => setInbox(data))
      .catch((err) => setError(err.message));
  }, [adminPw, inbox, setInbox]);

  async function act(table, id, action) {
    setBusyId(id);
    setError("");
    try {
      const res = await fetch("/api/admin/inbox-action", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-password": adminPw },
        body: JSON.stringify({ table, id, action }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Ukjent feil");
      setInbox((prev) => {
        const key = Object.keys(prev).find((k) => Array.isArray(prev[k]) && prev[k].some((r) => r.id === id));
        if (!key) return prev;
        return { ...prev, [key]: prev[key].filter((r) => r.id !== id) };
      });
    } catch (err) {
      setError(err.message);
    }
    setBusyId(null);
  }

  const stars = (n) => "★".repeat(n) + "☆".repeat(5 - n);
  const fmt = (d) => new Date(d).toLocaleDateString("nb-NO", { dateStyle: "medium" });

  if (!inbox) return <p className="text-sm text-gray-400">Laster innboks…</p>;

  const totalPending =
    inbox.raceSubmissions.length + inbox.raceUpdates.length + inbox.sockInquiries.length +
    inbox.comments.length + inbox.produktReviews.length + inbox.utstyrReviews.length;

  return (
    <div className="max-w-3xl space-y-10">
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-1">Innboks</h2>
        <p className="text-sm text-gray-500">
          Alt som venter på deg, uavhengig av om den daglige e-postrapporten kommer frem eller ikke.
          {totalPending === 0 && " Ingenting venter akkurat nå. 🎉"}
        </p>
        {error && <p className="text-sm text-red-600 mt-2">{error}</p>}
      </div>

      {inbox.raceSubmissions.length > 0 && (
        <section>
          <h3 className="text-sm font-bold text-gray-900 mb-3">Nye løp-forslag ({inbox.raceSubmissions.length})</h3>
          <div className="space-y-3">
            {inbox.raceSubmissions.map((r) => (
              <div key={r.id} className="bg-white rounded-2xl border border-gray-200 p-5">
                <p className="font-semibold text-sm text-gray-900">{r.navn}</p>
                <p className="text-xs text-gray-500 mt-1">
                  {r.dato} · {r.distanse} · {r.sted}{r.region ? `, ${r.region}` : ""}
                </p>
                {r.nettside && (
                  <p className="text-xs mt-1"><a href={r.nettside} target="_blank" rel="noreferrer" className="text-amber-700 hover:underline">{r.nettside}</a></p>
                )}
                {r.beskrivelse && <p className="text-sm text-gray-600 mt-2">{r.beskrivelse}</p>}
                <p className="text-xs text-gray-400 mt-2">{r.kontakt_navn} · {r.kontakt_epost} · {fmt(r.created_at)}</p>
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={() => act("race_submissions", r.id, "dismiss")}
                    disabled={busyId === r.id}
                    className="px-3 py-1.5 bg-gray-900 text-white rounded-lg text-xs font-medium hover:bg-gray-700 transition disabled:opacity-50"
                  >
                    Merk som behandlet / fjern
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {inbox.raceUpdates.length > 0 && (
        <section>
          <h3 className="text-sm font-bold text-gray-900 mb-3">Endringsforslag ({inbox.raceUpdates.length})</h3>
          <div className="space-y-3">
            {inbox.raceUpdates.map((r) => (
              <div key={r.id} className="bg-white rounded-2xl border border-gray-200 p-5">
                <p className="font-semibold text-sm text-gray-900">{r.lop_navn}</p>
                <p className="text-sm text-gray-600 mt-2">{r.endring}</p>
                <p className="text-xs text-gray-400 mt-2">{r.kontakt_epost} · {fmt(r.created_at)}</p>
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={() => act("race_updates", r.id, "dismiss")}
                    disabled={busyId === r.id}
                    className="px-3 py-1.5 bg-gray-900 text-white rounded-lg text-xs font-medium hover:bg-gray-700 transition disabled:opacity-50"
                  >
                    Merk som behandlet / fjern
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {inbox.sockInquiries.length > 0 && (
        <section>
          <h3 className="text-sm font-bold text-gray-900 mb-3">Sokkehenvendelser ({inbox.sockInquiries.length})</h3>
          <div className="space-y-3">
            {inbox.sockInquiries.map((r) => (
              <div key={r.id} className="bg-white rounded-2xl border border-gray-200 p-5">
                <p className="font-semibold text-sm text-gray-900">{r.race_name}</p>
                <p className="text-xs text-gray-500 mt-1">
                  {r.race_date || "ingen dato oppgitt"} · ca. {r.estimated_quantity || "?"} stk
                </p>
                {r.message && <p className="text-sm text-gray-600 mt-2">{r.message}</p>}
                <p className="text-xs text-gray-400 mt-2">
                  {r.contact_name} · {r.contact_email}{r.contact_phone ? ` · ${r.contact_phone}` : ""} · {fmt(r.created_at)}
                </p>
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={() => act("sock_inquiries", r.id, "dismiss")}
                    disabled={busyId === r.id}
                    className="px-3 py-1.5 bg-gray-900 text-white rounded-lg text-xs font-medium hover:bg-gray-700 transition disabled:opacity-50"
                  >
                    Merk som behandlet / fjern
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {inbox.comments.length > 0 && (
        <section>
          <h3 className="text-sm font-bold text-gray-900 mb-3">Løpskommentarer til godkjenning ({inbox.comments.length})</h3>
          <div className="space-y-3">
            {inbox.comments.map((c) => (
              <div key={c.id} className="bg-white rounded-2xl border border-gray-200 p-5">
                <p className="font-semibold text-sm text-gray-900">
                  {c.race ? <a href={`/${c.race.slug}`} target="_blank" rel="noreferrer" className="hover:underline">{c.race.name}</a> : `Løp-id ${c.race_id}`}
                </p>
                <p className="text-sm text-gray-600 mt-2">{c.comment}</p>
                <p className="text-xs text-gray-400 mt-2">{c.name}{c.email ? ` · ${c.email}` : ""}</p>
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={() => act("comments", c.id, "approve")}
                    disabled={busyId === c.id}
                    className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-medium hover:bg-green-700 transition disabled:opacity-50"
                  >
                    Godkjenn
                  </button>
                  <button
                    onClick={() => act("comments", c.id, "reject")}
                    disabled={busyId === c.id}
                    className="px-3 py-1.5 bg-white border border-gray-200 text-gray-600 rounded-lg text-xs font-medium hover:bg-gray-50 transition disabled:opacity-50"
                  >
                    Avvis
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {inbox.produktReviews.length > 0 && (
        <section>
          <h3 className="text-sm font-bold text-gray-900 mb-3">Sokke-anmeldelser til godkjenning ({inbox.produktReviews.length})</h3>
          <div className="space-y-3">
            {inbox.produktReviews.map((r) => (
              <div key={r.id} className="bg-white rounded-2xl border border-gray-200 p-5">
                <p className="font-semibold text-sm text-gray-900">{r.navn} <span className="text-amber-500 font-normal ml-1">{stars(r.rating)}</span></p>
                {r.kommentar && <p className="text-sm text-gray-600 mt-2">{r.kommentar}</p>}
                <p className="text-xs text-gray-400 mt-2">{r.produkt_id} · {fmt(r.created_at)}</p>
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={() => act("produkt_reviews", r.id, "approve")}
                    disabled={busyId === r.id}
                    className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-medium hover:bg-green-700 transition disabled:opacity-50"
                  >
                    Godkjenn
                  </button>
                  <button
                    onClick={() => act("produkt_reviews", r.id, "reject")}
                    disabled={busyId === r.id}
                    className="px-3 py-1.5 bg-white border border-gray-200 text-gray-600 rounded-lg text-xs font-medium hover:bg-gray-50 transition disabled:opacity-50"
                  >
                    Avvis
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {inbox.utstyrReviews.length > 0 && (
        <section>
          <h3 className="text-sm font-bold text-gray-900 mb-3">Utstyrsanmeldelser til godkjenning ({inbox.utstyrReviews.length})</h3>
          <div className="space-y-3">
            {inbox.utstyrReviews.map((r) => (
              <div key={r.id} className="bg-white rounded-2xl border border-gray-200 p-5">
                <p className="font-semibold text-sm text-gray-900">{r.navn} <span className="text-amber-500 font-normal ml-1">{stars(r.rating)}</span></p>
                {r.kommentar && <p className="text-sm text-gray-600 mt-2">{r.kommentar}</p>}
                <p className="text-xs text-gray-400 mt-2">{r.produkt_id} · {fmt(r.created_at)}</p>
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={() => act("utstyr_reviews", r.id, "approve")}
                    disabled={busyId === r.id}
                    className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-medium hover:bg-green-700 transition disabled:opacity-50"
                  >
                    Godkjenn
                  </button>
                  <button
                    onClick={() => act("utstyr_reviews", r.id, "reject")}
                    disabled={busyId === r.id}
                    className="px-3 py-1.5 bg-white border border-gray-200 text-gray-600 rounded-lg text-xs font-medium hover:bg-gray-50 transition disabled:opacity-50"
                  >
                    Avvis
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {inbox.articleComments.length > 0 && (
        <section>
          <h3 className="text-sm font-bold text-gray-900 mb-3">Siste artikkelkommentarer</h3>
          <p className="text-xs text-gray-400 mb-3">Disse publiseres automatisk uten godkjenning — listet kun til info.</p>
          <div className="space-y-2">
            {inbox.articleComments.slice(0, 10).map((c) => (
              <div key={c.id} className="bg-white rounded-xl border border-gray-100 p-4">
                <p className="text-xs text-gray-400">{c.article_slug} · {c.name} · {fmt(c.created_at)}</p>
                <p className="text-sm text-gray-600 mt-1">{c.comment}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function DescriptionsTab({ adminPw }) {
  const [races, setRaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [drafts, setDrafts] = useState([]); // { slug, name, text }
  const [savingSlug, setSavingSlug] = useState(null);
  const [genError, setGenError] = useState("");

  function loadRaces() {
    return fetch("/api/admin/races", { headers: { "x-admin-password": adminPw } })
      .then((r) => r.json())
      .then((data) => setRaces(Array.isArray(data) ? data : []));
  }

  useEffect(() => {
    loadRaces().then(() => setLoading(false));
  }, [adminPw]);

  const missing = races.filter((r) => !r.description?.trim());

  async function generateAll() {
    setGenerating(true);
    setGenError("");
    setDrafts([]);
    const slugs = missing.map((r) => r.slug);
    const BATCH = 8;
    const newDrafts = [];
    setProgress({ done: 0, total: slugs.length });

    for (let i = 0; i < slugs.length; i += BATCH) {
      const batch = slugs.slice(i, i + BATCH);
      try {
        const res = await fetch("/api/admin/generate-descriptions", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-admin-password": adminPw },
          body: JSON.stringify({ slugs: batch }),
        });
        const data = await res.json();
        if (!res.ok) {
          setGenError((e) => e || data.error || "Noe feilet underveis");
        } else {
          for (const d of data.descriptions || []) {
            const race = missing.find((r) => r.slug === d.slug);
            newDrafts.push({ slug: d.slug, name: race?.name || d.slug, text: d.description });
          }
        }
      } catch (err) {
        setGenError((e) => e || err.message);
      }
      setProgress({ done: Math.min(i + BATCH, slugs.length), total: slugs.length });
      setDrafts([...newDrafts]);
    }
    setGenerating(false);
  }

  async function saveDraft(slug, text) {
    setSavingSlug(slug);
    const res = await fetch("/api/admin/update-race", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "x-admin-password": adminPw },
      body: JSON.stringify({ slug, description: text }),
    });
    setSavingSlug(null);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert("Feil: " + (data.error || "Ukjent feil"));
      return;
    }
    setDrafts((ds) => ds.filter((d) => d.slug !== slug));
    setRaces((rs) => rs.map((r) => (r.slug === slug ? { ...r, description: text } : r)));
  }

  function rejectDraft(slug) {
    setDrafts((ds) => ds.filter((d) => d.slug !== slug));
  }

  function updateDraftText(slug, text) {
    setDrafts((ds) => ds.map((d) => (d.slug === slug ? { ...d, text } : d)));
  }

  const inputCls = "w-full border border-gray-200 rounded-xl px-3 py-2 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:bg-white transition";

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">Løp uten beskrivelse</h2>
        <p className="text-sm text-gray-500 mb-4">
          Genererer et utkast basert på navn, sted, distanse og type — ikke ekte løype-kunnskap.
          Les gjennom og rediger før du lagrer, spesielt på løp du kjenner godt.
        </p>
        {loading ? (
          <p className="text-sm text-gray-400">Laster…</p>
        ) : missing.length === 0 ? (
          <p className="text-sm text-gray-400">Alle løp har en beskrivelse. 🎉</p>
        ) : (
          <>
            <p className="text-sm text-gray-600 mb-3">{missing.length} løp mangler beskrivelse.</p>
            <button
              onClick={generateAll}
              disabled={generating}
              className="px-4 py-2 bg-gray-900 text-white rounded-xl text-sm font-medium hover:bg-gray-700 transition disabled:opacity-50"
            >
              {generating ? `Genererer… ${progress.done}/${progress.total}` : `Generer beskrivelser (${missing.length})`}
            </button>
            {genError && <p className="text-sm text-red-600 mt-2">{genError}</p>}
          </>
        )}
      </div>

      {drafts.length > 0 && (
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-4">Utkast til gjennomgang ({drafts.length})</h2>
          <div className="space-y-3">
            {drafts.map((d) => (
              <div key={d.slug} className="bg-white rounded-2xl border border-gray-200 p-5">
                <p className="font-semibold text-sm text-gray-900 mb-2">{d.name}</p>
                <textarea
                  value={d.text}
                  onChange={(e) => updateDraftText(d.slug, e.target.value)}
                  rows={3}
                  className={inputCls}
                />
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={() => saveDraft(d.slug, d.text)}
                    disabled={savingSlug === d.slug}
                    className="px-3 py-1.5 bg-gray-900 text-white rounded-lg text-sm font-medium hover:bg-gray-700 transition disabled:opacity-40"
                  >
                    {savingSlug === d.slug ? "Lagrer…" : "Lagre"}
                  </button>
                  <button
                    onClick={() => rejectDraft(d.slug)}
                    disabled={savingSlug === d.slug}
                    className="px-3 py-1.5 text-gray-500 text-sm hover:text-gray-700"
                  >
                    Avvis
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const DIGEST_TYPE_LABEL = { result: "Resultat", race_update: "Oppdatering", new_race: "Nytt løp" };
const DIGEST_TYPE_STYLE = {
  result: "bg-blue-50 text-blue-600 border-blue-200",
  race_update: "bg-yellow-50 text-yellow-700 border-yellow-200",
  new_race: "bg-green-50 text-green-700 border-green-200",
};

const DIGEST_FIELD_LABELS = {
  date: "dato", status_note: "status", registration_opens_at: "påmelding åpner",
  description: "beskrivelse", url: "nettside", location: "sted", region: "fylke",
  distance: "distanse", image_url: "bilde", name: "navn",
};

const DIGEST_TABS = [
  { value: "ready", label: "Klar" },
  { value: "needs_clarification", label: "Må avklares" },
  { value: "on_hold", label: "På vent" },
  { value: "processed", label: "Behandlet" },
];

const DIGEST_REASON_LABEL = {
  ulik_verdi_foreslått: "Ulike verdier foreslått",
  mangler_felt: "Mangler sted/fylke/distanse",
  usikker_match: "Usikker match — sjekk at løpet stemmer",
  ingen_matchet_løp: "Ingen matchet løp i databasen",
};

function DigestGroupRow({ g, adminPw, onDone, selected, onToggleSelect }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [choices, setChoices] = useState({});
  const [extra, setExtra] = useState({ location: "", region: "", distance: "" });

  const changedFields = Object.entries(g.fields || {});
  const unresolvedConflicts = changedFields.filter(([f, info]) => info.conflict && !choices[f]);
  const missingUnfilled = (g.missing_fields || []).filter((f) => !extra[f]?.trim());
  const canApprove = unresolvedConflicts.length === 0 && missingUnfilled.length === 0;

  async function act(action) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/digest-groups", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-password": adminPw },
        body: JSON.stringify({
          action,
          group_key: g.group_key,
          overrides: choices,
          extra_fields: g.type === "new_race" ? extra : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Ukjent feil");
      onDone();
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  return (
    <div className={`bg-white rounded-2xl border p-5 ${g.bucket === "needs_clarification" ? "border-amber-300" : "border-gray-200"}`}>
      <div className="flex items-start gap-3">
        {g.bucket !== "processed" && (
          <input
            type="checkbox"
            checked={selected}
            onChange={onToggleSelect}
            className="mt-1 shrink-0"
          />
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1.5">
            <span className={`text-xs font-medium border rounded-full px-2.5 py-1 ${DIGEST_TYPE_STYLE[g.type]}`}>
              {DIGEST_TYPE_LABEL[g.type]}
            </span>
            <span className="font-semibold text-sm text-gray-900">{g.race_name}</span>
            <span className="text-xs text-gray-400">{g.age}</span>
          </div>

          {g.reasons.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-2">
              {g.reasons.map((r) => (
                <span key={r} className="text-xs bg-amber-50 text-amber-700 border border-amber-200 rounded-full px-2.5 py-1">
                  ⚠ {DIGEST_REASON_LABEL[r] || r}
                </span>
              ))}
            </div>
          )}

          {/* Gammel verdi → ny verdi, per felt */}
          <div className="space-y-1.5 mb-2">
            {changedFields.map(([field, info]) => {
              const oldVal = g.current_values?.[field];
              const label = DIGEST_FIELD_LABELS[field] || field;
              if (info.conflict) {
                return (
                  <div key={field} className="text-sm">
                    <span className="text-gray-500">{label}: </span>
                    {oldVal != null && <span className="text-gray-400 line-through mr-1">{String(oldVal)}</span>}
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {info.values.map((v, i) => (
                        <button
                          key={i}
                          onClick={() => setChoices((c) => ({ ...c, [field]: v.value }))}
                          className={`text-xs rounded-full px-2.5 py-1 border transition ${
                            choices[field] === v.value
                              ? "bg-gray-900 text-white border-gray-900"
                              : "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100"
                          }`}
                        >
                          {String(v.value)}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              }
              const newVal = info.values[0].value;
              return (
                <p key={field} className="text-sm text-gray-700">
                  <span className="text-gray-500">{label}: </span>
                  {oldVal != null && oldVal !== newVal ? (
                    <>
                      <span className="text-gray-400 line-through mr-1">{String(oldVal)}</span>
                      <span className="text-amber-700">→ {String(newVal)}</span>
                    </>
                  ) : (
                    <span>{String(newVal)}</span>
                  )}
                </p>
              );
            })}
          </div>

          {g.type === "new_race" && g.missing_fields.length > 0 && g.bucket !== "processed" && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-2">
              {g.missing_fields.map((f) => (
                <input
                  key={f}
                  value={extra[f] || ""}
                  onChange={(e) => setExtra((x) => ({ ...x, [f]: e.target.value }))}
                  placeholder={DIGEST_FIELD_LABELS[f] || f}
                  className="text-sm border border-amber-300 rounded-lg px-2.5 py-1.5 bg-amber-50/40 focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              ))}
            </div>
          )}

          <div className="flex items-center gap-2 flex-wrap mb-2">
            {g.source_urls.map((u, i) => (
              <a key={i} href={u} target="_blank" rel="noreferrer" className="text-xs text-blue-600 hover:underline">
                Kilde {g.source_urls.length > 1 ? i + 1 : ""} ↗
              </a>
            ))}
          </div>

          {error && <p className="text-xs text-red-600 mb-2">{error}</p>}

          <div className="flex gap-2 flex-wrap">
            {g.bucket === "processed" ? (
              g.can_undo && (
                <button
                  onClick={() => act("undo")}
                  disabled={busy}
                  className="px-3 py-1.5 bg-white border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition disabled:opacity-50"
                >
                  {busy ? "…" : "Angre"}
                </button>
              )
            ) : (
              <>
                <button
                  onClick={() => act("approve")}
                  disabled={busy || !canApprove}
                  title={!canApprove ? "Løs konflikt / fyll ut felt først" : ""}
                  className="px-3 py-1.5 bg-gray-900 text-white rounded-lg text-sm font-medium hover:bg-gray-700 transition disabled:opacity-40"
                >
                  {busy ? "…" : "Godkjenn"}
                </button>
                <button
                  onClick={() => act("reject")}
                  disabled={busy}
                  className="px-3 py-1.5 text-gray-500 text-sm hover:text-gray-700"
                >
                  Avvis
                </button>
                {g.bucket !== "on_hold" && (
                  <button
                    onClick={() => act("hold")}
                    disabled={busy}
                    className="px-3 py-1.5 text-gray-500 text-sm hover:text-gray-700"
                  >
                    Vent
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function DigestTab({ adminPw }) {
  const [text, setText] = useState("");
  const [parsing, setParsing] = useState(false);
  const [parseResult, setParseResult] = useState(null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("ready");
  const [selected, setSelected] = useState(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);

  function loadGroups() {
    return fetch("/api/admin/digest-groups", { headers: { "x-admin-password": adminPw } })
      .then((r) => r.json())
      .then((d) => setData(d));
  }

  useEffect(() => {
    loadGroups().then(() => setLoading(false));
  }, [adminPw]);

  async function parseText() {
    setParsing(true);
    setParseResult(null);
    try {
      const res = await fetch("/api/admin/digest-parse", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-password": adminPw },
        body: JSON.stringify({ text }),
      });
      const result = await res.json();
      if (!res.ok) {
        setParseResult({ ok: false, message: result.error });
      } else {
        setParseResult({ ok: true, message: `${result.count} forslag funnet` });
        setText("");
        await loadGroups();
      }
    } catch (err) {
      setParseResult({ ok: false, message: err.message });
    }
    setParsing(false);
  }

  function toggleSelect(key) {
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  async function bulkAct(action) {
    setBulkBusy(true);
    for (const key of selected) {
      await fetch("/api/admin/digest-groups", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-password": adminPw },
        body: JSON.stringify({ action, group_key: key }),
      }).catch(() => {});
    }
    setSelected(new Set());
    setBulkBusy(false);
    await loadGroups();
  }

  const groups = (data?.groups || []).filter((g) => g.bucket === tab);
  const counts = data?.counts || { ready: 0, needs_clarification: 0, on_hold: 0, processed: 0 };

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">Lim inn oppdatering</h2>
        <p className="text-sm text-gray-500 mb-3">
          Lim inn teksten fra ChatGPT (resultater, nye løp, påmeldingsåpninger, korrigeringer).
          Den blir automatisk strukturert og du får forslag til endringer under — ingenting går live før du godkjenner hvert forslag.
        </p>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={8}
          placeholder="Lim inn hele oppdateringen her…"
          className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:bg-white transition"
        />
        <button
          onClick={parseText}
          disabled={parsing || text.trim().length < 20}
          className="mt-3 px-4 py-2 bg-gray-900 text-white rounded-xl text-sm font-medium hover:bg-gray-700 transition disabled:opacity-50"
        >
          {parsing ? "Analyserer…" : "Analyser"}
        </button>
        {parseResult && (
          <p className={`text-sm mt-2 ${parseResult.ok ? "text-green-600" : "text-red-600"}`}>
            {parseResult.ok ? "✓ " : "✗ "}{parseResult.message}
          </p>
        )}
      </div>

      <div>
        <div className="flex gap-1.5 mb-4 flex-wrap">
          {DIGEST_TABS.map((t) => (
            <button
              key={t.value}
              onClick={() => { setTab(t.value); setSelected(new Set()); }}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition ${
                tab === t.value ? "bg-gray-900 text-white border-gray-900" : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
              }`}
            >
              {t.label} {counts[t.value] > 0 && <span className="opacity-70">({counts[t.value]})</span>}
            </button>
          ))}
        </div>

        {selected.size > 0 && (
          <div className="flex items-center gap-2 mb-3 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 flex-wrap">
            <span className="text-sm text-gray-600">{selected.size} valgt</span>
            {tab === "ready" && (
              <button onClick={() => bulkAct("approve")} disabled={bulkBusy} className="px-3 py-1 bg-gray-900 text-white rounded-lg text-xs font-medium disabled:opacity-50">
                Godkjenn alle
              </button>
            )}
            <button onClick={() => bulkAct("reject")} disabled={bulkBusy} className="px-3 py-1 bg-white border border-gray-300 rounded-lg text-xs font-medium disabled:opacity-50">
              Avvis alle
            </button>
            {tab !== "on_hold" && (
              <button onClick={() => bulkAct("hold")} disabled={bulkBusy} className="px-3 py-1 bg-white border border-gray-300 rounded-lg text-xs font-medium disabled:opacity-50">
                Vent alle
              </button>
            )}
          </div>
        )}

        {loading && <p className="text-sm text-gray-400">Laster…</p>}
        {!loading && groups.length === 0 && <p className="text-sm text-gray-400">Ingen løp i denne fanen.</p>}
        <div className="space-y-3">
          {groups.map((g) => (
            <DigestGroupRow
              key={g.group_key}
              g={g}
              adminPw={adminPw}
              onDone={loadGroups}
              selected={selected.has(g.group_key)}
              onToggleSelect={() => toggleSelect(g.group_key)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

const STATUS_OPTIONS = [
  { value: "", label: "Ingen" },
  { value: "Utsolgt", label: "Utsolgt" },
  { value: "Få plasser igjen", label: "Få plasser igjen" },
  { value: "Avlyst", label: "Avlyst" },
  { value: "Utsatt", label: "Utsatt" },
];

function PasswordGate({ onAuth }) {
  const [pw, setPw] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/admin/update-race", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "x-admin-password": pw },
      body: JSON.stringify({ slug: "__ping__" }),
    });
    setLoading(false);
    if (res.status === 401) {
      setError("Feil passord");
    } else {
      localStorage.setItem("adminPw", pw);
      onAuth(pw);
    }
  }

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 w-full max-w-sm">
        <h1 className="text-xl font-bold text-gray-900 mb-6">Admin – Langeløp.no</h1>
        <form onSubmit={submit} className="space-y-4">
          <input
            type="password"
            placeholder="Passord"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
            autoFocus
          />
          {error && <p className="text-sm text-red-500">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gray-900 text-white rounded-xl py-3 text-sm font-semibold hover:bg-gray-700 transition disabled:opacity-60"
          >
            {loading ? "Logger inn…" : "Logg inn"}
          </button>
        </form>
      </div>
    </div>
  );
}

function RaceEditor({ race, adminPw, onSaved }) {
  const [form, setForm] = useState({
    name: race.name || "",
    date: race.date || "",
    location: race.location || "",
    region: race.region || "",
    url: race.url || "",
    status_note: race.status_note || "",
    description: race.description || "",
    image_url: race.image_url || "",
    registration_opens_at: race.registration_opens_at || "",
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingGpx, setUploadingGpx] = useState(false);
  const imageRef = useRef();
  const gpxRef = useRef();

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function uploadFile(file, bucket) {
    const data = new FormData();
    data.append("file", file);
    data.append("bucket", bucket);
    const res = await fetch("/api/admin/upload", {
      method: "POST",
      headers: { "x-admin-password": adminPw },
      body: data,
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error);
    return json.url;
  }

  async function handleImageUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const url = await uploadFile(file, "race-images");
      setForm((f) => ({ ...f, image_url: url }));
    } catch (err) {
      alert("Opplasting feilet: " + err.message);
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleGpxUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingGpx(true);
    try {
      const url = await uploadFile(file, "gpx-files");
      setForm((f) => ({ ...f, gpx_url: url }));
    } catch (err) {
      alert("Opplasting feilet: " + err.message);
    } finally {
      setUploadingGpx(false);
    }
  }

  async function save() {
    setSaving(true);
    setSaved(false);
    const res = await fetch("/api/admin/update-race", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "x-admin-password": adminPw },
      body: JSON.stringify({ slug: race.slug, ...form }),
    });
    setSaving(false);
    if (res.ok) {
      setSaved(true);
      onSaved({ ...race, ...form });
      setTimeout(() => setSaved(false), 3000);
    } else {
      const j = await res.json();
      alert("Feil: " + j.error);
    }
  }

  const inputCls = "w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:bg-white transition";

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Navn</label>
          <input value={form.name} onChange={set("name")} className={inputCls} />
        </div>
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Dato</label>
          <input type="date" value={form.date} onChange={set("date")} className={inputCls} />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Sted</label>
          <input value={form.location} onChange={set("location")} className={inputCls} />
        </div>
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Region/fylke</label>
          <input value={form.region} onChange={set("region")} className={inputCls} />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Nettside (URL)</label>
          <input value={form.url} onChange={set("url")} className={inputCls} placeholder="https://..." />
        </div>
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Status</label>
          <select value={form.status_note} onChange={set("status_note")} className={inputCls}>
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Påmelding åpner</label>
          <input type="date" value={form.registration_opens_at} onChange={set("registration_opens_at")} className={inputCls} />
        </div>
      </div>

      <div>
        <label className="text-xs text-gray-500 mb-1 block">Beskrivelse</label>
        <textarea value={form.description} onChange={set("description")} rows={4} className={inputCls} />
      </div>

      {/* Bilde */}
      <div>
        <label className="text-xs text-gray-500 mb-1 block">Bilde</label>
        <div className="flex flex-col sm:flex-row gap-2 sm:items-start">
          <input value={form.image_url} onChange={set("image_url")} className={`${inputCls} flex-1`} placeholder="https://..." />
          <button
            type="button"
            onClick={() => imageRef.current?.click()}
            disabled={uploadingImage}
            className="shrink-0 border border-gray-300 rounded-xl px-3 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition disabled:opacity-60"
          >
            {uploadingImage ? "Laster opp…" : "Last opp"}
          </button>
          <input ref={imageRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
        </div>
        {form.image_url && (
          <img src={form.image_url} alt="" className="mt-2 h-24 rounded-xl object-cover" />
        )}
      </div>

      <button
        onClick={save}
        disabled={saving}
        className="w-full bg-gray-900 text-white rounded-xl py-3 text-sm font-semibold hover:bg-gray-700 transition disabled:opacity-60"
      >
        {saving ? "Lagrer…" : saved ? "✓ Lagret!" : "Lagre endringer"}
      </button>
    </div>
  );
}

function getPricing(qty) {
  if (qty <= 0) return { price: 0, shipping: 0 };
  if (qty === 1) return { price: 249, shipping: 69 };
  if (qty === 2) return { price: 449, shipping: 69 };
  return { price: 649 + (qty - 3) * 200, shipping: 0 };
}

function getTotal(qty) {
  const { price, shipping } = getPricing(qty);
  return price + shipping;
}

const ORDER_STATUSES = [
  { value: "pending_payment", label: "Venter Vipps", color: "bg-yellow-50 text-yellow-700" },
  { value: "paid", label: "Betalt", color: "bg-blue-50 text-blue-700" },
  { value: "shipped", label: "Sendt", color: "bg-green-50 text-green-700" },
  { value: "cancelled", label: "Avbrutt", color: "bg-red-50 text-red-600" },
];

function StatusBadge({ status }) {
  const s = ORDER_STATUSES.find((o) => o.value === status) || ORDER_STATUSES[0];
  return (
    <span className={`inline-block text-xs font-medium rounded-full px-2.5 py-1 ${s.color}`}>
      {s.label}
    </span>
  );
}

function ShopTab({ adminPw }) {
  const [orders, setOrders] = useState([]);
  const [adjustments, setAdjustments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("all");
  const [expanded, setExpanded] = useState(null);
  const [adjSize, setAdjSize] = useState("S");
  const [adjQty, setAdjQty] = useState("");
  const [adjNote, setAdjNote] = useState("");
  const [adjSaving, setAdjSaving] = useState(false);
  const [showAddOrder, setShowAddOrder] = useState(false);
  const [newOrder, setNewOrder] = useState({ name: "", email: "", size: "S", quantity: 1, address: "", postal_code: "", city: "", status: "paid", total_price: "", notes: "" });
  const [orderSaving, setOrderSaving] = useState(false);

  function loadAdjustments() {
    return fetch("/api/admin/stock-adjustments", { headers: { "x-admin-password": adminPw } })
      .then((r) => r.json())
      .then((data) => setAdjustments(Array.isArray(data) ? data : []));
  }

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/orders", { headers: { "x-admin-password": adminPw } })
        .then((r) => r.json())
        .then((data) => setOrders(Array.isArray(data) ? data : [])),
      loadAdjustments(),
    ]).then(() => setLoading(false));
  }, [adminPw]);

  async function addAdjustment(e) {
    e.preventDefault();
    if (!adjQty || parseInt(adjQty) <= 0) return;
    setAdjSaving(true);
    await fetch("/api/admin/stock-adjustments", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-admin-password": adminPw },
      body: JSON.stringify({ size: adjSize, quantity: parseInt(adjQty), note: adjNote }),
    });
    await loadAdjustments();
    setAdjQty("");
    setAdjNote("");
    setAdjSaving(false);
  }

  async function updateStatus(id, status) {
    await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "x-admin-password": adminPw },
      body: JSON.stringify({ id, status }),
    });
    setOrders((os) => os.map((o) => o.id === id ? { ...o, status } : o));
  }

  async function addOrder(e) {
    e.preventDefault();
    if (!newOrder.name.trim() || !newOrder.quantity) return;
    setOrderSaving(true);
    const res = await fetch("/api/admin/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-admin-password": adminPw },
      body: JSON.stringify({
        name: newOrder.name.trim(),
        email: newOrder.email.trim(),
        size: newOrder.size,
        quantity: parseInt(newOrder.quantity),
        address: newOrder.address.trim(),
        postal_code: newOrder.postal_code.trim(),
        city: newOrder.city.trim(),
        status: newOrder.status,
        total_price: newOrder.total_price ? parseInt(newOrder.total_price) : getTotal(parseInt(newOrder.quantity)),
        notes: newOrder.notes.trim(),
      }),
    });
    const order = await res.json();
    setOrders((os) => [order, ...os]);
    setNewOrder({ name: "", email: "", size: "S", quantity: 1, address: "", postal_code: "", city: "", status: "paid", total_price: "", notes: "" });
    setShowAddOrder(false);
    setOrderSaving(false);
  }

  function formatDate(str) {
    if (!str) return "–";
    return new Date(str).toLocaleDateString("nb-NO", { day: "numeric", month: "short", year: "numeric" });
  }

  const now = new Date();
  const thirtyDaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);

  const orderTotal = (o) => o.total_price ?? getTotal(o.quantity);

  const activeOrders = orders.filter((o) => o.status !== "cancelled");
  const confirmedOrders = activeOrders.filter((o) => o.status === "paid" || o.status === "shipped");
  const pendingOrders = activeOrders.filter((o) => o.status === "pending_payment");

  const totalRevenue = confirmedOrders.reduce((s, o) => s + orderTotal(o), 0);
  const pendingRevenue = pendingOrders.reduce((s, o) => s + orderTotal(o), 0);
  const revenueThisMonth = confirmedOrders
    .filter((o) => new Date(o.created_at) >= thirtyDaysAgo)
    .reduce((s, o) => s + orderTotal(o), 0);
  const ordersThisMonth = confirmedOrders.filter((o) => new Date(o.created_at) >= thirtyDaysAgo).length;
  const avgOrder = confirmedOrders.length ? Math.round(totalRevenue / confirmedOrders.length) : 0;

  const INITIAL_STOCK = { S: 30, M: 50, L: 20 };
  const soldBySize = activeOrders.reduce((acc, o) => {
    acc[o.size] = (acc[o.size] || 0) + o.quantity;
    return acc;
  }, {});
  const adjustedBySize = adjustments.reduce((acc, a) => {
    acc[a.size] = (acc[a.size] || 0) + Math.abs(a.quantity);
    return acc;
  }, {});
  const stock = Object.fromEntries(
    Object.entries(INITIAL_STOCK).map(([size, initial]) => {
      const sold = soldBySize[size] || 0;
      const adj = adjustedBySize[size] || 0;
      return [size, { initial, sold, adjusted: adj, remaining: initial - sold - adj }];
    })
  );

  const filtered = orders.filter((o) => filterStatus === "all" || o.status === filterStatus);
  const ordInputCls = "w-full border border-gray-200 rounded-xl px-3 py-2 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:bg-white transition";

  return (
    <div className="max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900">Sokkebestillinger</h2>
        <button
          onClick={() => setShowAddOrder((v) => !v)}
          className="text-sm font-medium bg-gray-900 text-white px-4 py-2 rounded-xl hover:bg-gray-700 transition"
        >
          {showAddOrder ? "Avbryt" : "+ Legg til bestilling"}
        </button>
      </div>

      {showAddOrder && (
        <form onSubmit={addOrder} className="bg-white rounded-2xl border border-gray-200 p-5 mb-6 space-y-3">
          <p className="text-xs text-gray-400">For salg utenfor nettsiden, f.eks. privat via Vipps.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input value={newOrder.name} onChange={(e) => setNewOrder((f) => ({ ...f, name: e.target.value }))} className={ordInputCls} placeholder="Navn *" />
            <input value={newOrder.email} onChange={(e) => setNewOrder((f) => ({ ...f, email: e.target.value }))} className={ordInputCls} placeholder="E-post (valgfritt)" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <select value={newOrder.size} onChange={(e) => setNewOrder((f) => ({ ...f, size: e.target.value }))} className={ordInputCls}>
              {["S", "M", "L"].map((s) => <option key={s}>{s}</option>)}
            </select>
            <input type="number" min="1" value={newOrder.quantity} onChange={(e) => setNewOrder((f) => ({ ...f, quantity: e.target.value }))} className={ordInputCls} placeholder="Antall par" />
            <select value={newOrder.status} onChange={(e) => setNewOrder((f) => ({ ...f, status: e.target.value }))} className={`${ordInputCls} col-span-2 sm:col-span-1`}>
              {ORDER_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input value={newOrder.address} onChange={(e) => setNewOrder((f) => ({ ...f, address: e.target.value }))} className={`${ordInputCls} sm:col-span-1`} placeholder="Adresse (valgfritt)" />
            <input value={newOrder.postal_code} onChange={(e) => setNewOrder((f) => ({ ...f, postal_code: e.target.value }))} className={ordInputCls} placeholder="Postnr" />
            <input value={newOrder.city} onChange={(e) => setNewOrder((f) => ({ ...f, city: e.target.value }))} className={ordInputCls} placeholder="Sted" />
          </div>
          <div>
            <label className="text-xs text-gray-500 mb-1 block">Totalpris (kr) — la stå tomt for standardpris ({getTotal(parseInt(newOrder.quantity) || 1)} kr for {newOrder.quantity || 1} par)</label>
            <input type="number" min="0" value={newOrder.total_price} onChange={(e) => setNewOrder((f) => ({ ...f, total_price: e.target.value }))} className={ordInputCls} placeholder="Standardpris brukes hvis tomt" />
          </div>
          <textarea value={newOrder.notes} onChange={(e) => setNewOrder((f) => ({ ...f, notes: e.target.value }))} className={ordInputCls} rows={2} placeholder="Notater (f.eks. «Solgt privat via Vipps»)" />
          <button
            type="submit"
            disabled={orderSaving || !newOrder.name.trim() || !newOrder.quantity}
            className="px-4 py-1.5 bg-gray-900 text-white rounded-lg text-sm font-medium hover:bg-gray-700 transition disabled:opacity-50"
          >
            {orderSaving ? "Lagrer…" : "Legg til"}
          </button>
        </form>
      )}

      {/* Økonomi-kort */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        {[
          { label: "Bekreftet inntekt", value: `${totalRevenue.toLocaleString("nb-NO")} kr`, sub: "betalt + sendt" },
          { label: "Siste 30 dager", value: `${revenueThisMonth.toLocaleString("nb-NO")} kr`, sub: "bekreftet" },
          { label: "Bestillinger (30d)", value: ordersThisMonth },
          { label: "Snitt per ordre", value: `${avgOrder.toLocaleString("nb-NO")} kr` },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-2xl border border-gray-200 p-4">
            <p className="text-2xl font-bold text-gray-900">{s.value}</p>
            <p className="text-xs text-gray-400 mt-0.5">{s.label}</p>
            {s.sub && <p className="text-xs text-gray-300 mt-0.5">{s.sub}</p>}
          </div>
        ))}
        {pendingRevenue > 0 && (
          <div className="bg-yellow-50 rounded-2xl border border-yellow-200 p-4">
            <p className="text-2xl font-bold text-yellow-700">{pendingRevenue.toLocaleString("nb-NO")} kr</p>
            <p className="text-xs text-yellow-600 mt-0.5">Ventende inntekt</p>
            <p className="text-xs text-yellow-400 mt-0.5">{pendingOrders.length} ordre venter Vipps</p>
          </div>
        )}
      </div>

      {/* Lager */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5 mb-8">
        <p className="text-sm font-semibold text-gray-700 mb-4">Lagerbeholdning</p>
        <div className="grid grid-cols-3 gap-3 mb-5">
          {Object.entries(stock).map(([size, { initial, sold, adjusted, remaining }]) => (
            <div key={size} className="text-center">
              <p className="text-xs text-gray-400 mb-1">Størrelse {size}</p>
              <p className={`text-2xl font-bold ${remaining <= 3 ? "text-red-500" : remaining <= 8 ? "text-orange-500" : "text-gray-900"}`}>
                {remaining}
              </p>
              <p className="text-xs text-gray-400 mt-1">igjen av {initial}</p>
              <div className="mt-2 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${remaining <= 3 ? "bg-red-400" : remaining <= 8 ? "bg-orange-400" : "bg-green-400"}`}
                  style={{ width: `${Math.max(0, Math.round((remaining / initial) * 100))}%` }}
                />
              </div>
              <p className="text-xs text-gray-400 mt-1">{sold} solgt{adjusted > 0 ? `, ${adjusted} annet` : ""}</p>
            </div>
          ))}
        </div>

        <div className="border-t border-gray-100 pt-4">
          <p className="text-xs font-medium text-gray-500 mb-2">Registrer uttak</p>
          <form onSubmit={addAdjustment} className="flex gap-2 flex-wrap items-end">
            <div>
              <label className="text-xs text-gray-400 block mb-1">Størrelse</label>
              <select value={adjSize} onChange={(e) => setAdjSize(e.target.value)}
                className="border border-gray-200 rounded-lg px-2 py-1.5 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-900">
                {["S","M","L"].map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-400 block mb-1">Antall</label>
              <input type="number" min="1" value={adjQty} onChange={(e) => setAdjQty(e.target.value)}
                placeholder="0" className="w-16 border border-gray-200 rounded-lg px-2 py-1.5 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-900" />
            </div>
            <div className="flex-1 min-w-32">
              <label className="text-xs text-gray-400 block mb-1">Grunn (valgfritt)</label>
              <input type="text" value={adjNote} onChange={(e) => setAdjNote(e.target.value)}
                placeholder="Egen bruk, gave…" className="w-full border border-gray-200 rounded-lg px-2 py-1.5 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-900" />
            </div>
            <button type="submit" disabled={adjSaving || !adjQty}
              className="px-3 py-1.5 bg-gray-900 text-white rounded-lg text-sm font-medium hover:bg-gray-700 transition disabled:opacity-50">
              {adjSaving ? "…" : "Legg til"}
            </button>
          </form>

          {adjustments.length > 0 && (
            <div className="mt-3 space-y-1">
              {adjustments.map((a) => (
                <p key={a.id} className="text-xs text-gray-400">
                  − {Math.abs(a.quantity)} {a.size}{a.note ? ` · ${a.note}` : ""} <span className="text-gray-300">· {new Date(a.created_at).toLocaleDateString("nb-NO")}</span>
                </p>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-2 mb-4 flex-wrap">
        <button
          onClick={() => setFilterStatus("all")}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${filterStatus === "all" ? "bg-gray-900 text-white" : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"}`}
        >
          Alle ({orders.length})
        </button>
        {ORDER_STATUSES.map((s) => {
          const count = orders.filter((o) => o.status === s.value).length;
          return (
            <button
              key={s.value}
              onClick={() => setFilterStatus(s.value)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${filterStatus === s.value ? "bg-gray-900 text-white" : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"}`}
            >
              {s.label} ({count})
            </button>
          );
        })}
      </div>

      {loading && <p className="text-sm text-gray-400">Laster bestillinger…</p>}
      {!loading && filtered.length === 0 && <p className="text-sm text-gray-400">Ingen bestillinger.</p>}

      <div className="space-y-2">
        {filtered.map((o) => {
          const total = orderTotal(o);
          const isOpen = expanded === o.id;
          return (
            <div key={o.id} className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
              <button
                className="w-full text-left px-5 py-4 flex items-center gap-4"
                onClick={() => setExpanded(isOpen ? null : o.id)}
              >
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 text-sm">{o.name}</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {o.quantity} par · str. {o.size} · {total} kr · {formatDate(o.created_at)}
                  </p>
                </div>
                <StatusBadge status={o.status} />
                <span className="text-gray-400 text-xs">{isOpen ? "▲" : "▼"}</span>
              </button>

              {isOpen && (
                <div className="px-5 pb-5 border-t border-gray-100 pt-4 space-y-4">
                  <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                    <div><span className="text-gray-400">E-post</span><br />{o.email ? <a href={`mailto:${o.email}`} className="text-blue-600 hover:underline">{o.email}</a> : <span className="text-gray-400">–</span>}</div>
                    <div><span className="text-gray-400">Størrelse</span><br />{o.size}</div>
                    <div><span className="text-gray-400">Adresse</span><br />{o.address ? `${o.address}, ${o.postal_code} ${o.city}` : <span className="text-gray-400">–</span>}</div>
                    <div><span className="text-gray-400">Total</span><br /><span className="font-medium text-gray-900">{total} kr</span></div>
                    {o.notes && <div className="col-span-2"><span className="text-gray-400">Notat</span><br />{o.notes}</div>}
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 mb-2">Oppdater status</p>
                    <div className="flex gap-2 flex-wrap">
                      {ORDER_STATUSES.map((s) => (
                        <button
                          key={s.value}
                          onClick={() => updateStatus(o.id, s.value)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${o.status === s.value ? "border-gray-900 bg-gray-900 text-white" : "border-gray-200 text-gray-600 hover:bg-gray-50"}`}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const SORT_OPTIONS = [
  { value: "date-asc", label: "Dato (tidligst først)" },
  { value: "date-desc", label: "Dato (senest først)" },
  { value: "name-asc", label: "Navn (A–Å)" },
];

const FILTER_OPTIONS = [
  { value: "all", label: "Alle" },
  { value: "no-image", label: "Mangler bilde" },
  { value: "no-description", label: "Mangler info" },
  { value: "no-url", label: "Mangler URL" },
  { value: "has-status", label: "Har status" },
];

function Missing({ label }) {
  return (
    <span className="inline-block text-[10px] font-medium bg-red-50 text-red-500 rounded px-1.5 py-0.5 mr-1">
      {label}
    </span>
  );
}

function NewsletterTab({ adminPw }) {
  const [campaigns, setCampaigns] = useState([]);
  const [subscribers, setSubscribers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeStatus, setActiveStatus] = useState("sent");

  const STATUS_TABS = [
    { value: "sent", label: "Sendt" },
    { value: "draft", label: "Utkast" },
    { value: "ready", label: "Klar" },
    { value: "outbox", label: "Planlagt" },
  ];

  useEffect(() => {
    fetch("/api/admin/subscribers", { headers: { "x-admin-password": adminPw } })
      .then((r) => r.json())
      .then((data) => setSubscribers(Array.isArray(data) ? data : []));
  }, [adminPw]);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/admin/newsletters?status=${activeStatus}`, {
      headers: { "x-admin-password": adminPw },
    })
      .then((r) => r.json())
      .then((data) => {
        setCampaigns(data?.data || []);
        setLoading(false);
      });
  }, [adminPw, activeStatus]);

  function formatDate(str) {
    if (!str) return "–";
    return new Date(str).toLocaleDateString("nb-NO", { day: "numeric", month: "short", year: "numeric" });
  }

  function pct(n, total) {
    if (!total) return "–";
    return `${Math.round((n / total) * 100)} %`;
  }

  const now = new Date();
  const ago = (days) => new Date(now - days * 24 * 60 * 60 * 1000);
  const since = (days) => subscribers.filter((s) => new Date(s.created_at) >= ago(days)).length;

  return (
    <div className="max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900">Nyhetsbrev</h2>
        <a
          href="https://app.mailerlite.com/campaigns"
          target="_blank"
          rel="noreferrer"
          className="text-sm text-blue-600 hover:underline"
        >
          Åpne MailerLite →
        </a>
      </div>

      {/* Abonnenter */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        {[
          { label: "Totalt", value: subscribers.length },
          { label: "Siste 7 dager", value: since(7) },
          { label: "Siste 30 dager", value: since(30) },
          { label: "Siste 90 dager", value: since(90) },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-2xl border border-gray-200 p-4">
            <p className="text-2xl font-bold text-gray-900">{s.value}</p>
            <p className="text-xs text-gray-400 mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Siste påmeldte */}
      {subscribers.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-5 mb-8">
          <p className="text-sm font-semibold text-gray-700 mb-3">Siste påmeldte</p>
          <div className="space-y-2">
            {subscribers.slice(0, 10).map((s) => (
              <div key={s.email} className="flex items-center justify-between text-sm">
                <span className="text-gray-700">{s.email}</span>
                <span className="text-xs text-gray-400">
                  {new Date(s.created_at).toLocaleDateString("nb-NO", { day: "numeric", month: "short", year: "numeric" })}
                </span>
              </div>
            ))}
          </div>
          {subscribers.length > 10 && (
            <p className="text-xs text-gray-400 mt-3">{subscribers.length - 10} til ikke vist</p>
          )}
        </div>
      )}

      {/* Status-tabs */}
      <div className="flex gap-1 mb-6 bg-gray-100 rounded-xl p-1 w-fit">
        {STATUS_TABS.map((t) => (
          <button
            key={t.value}
            onClick={() => setActiveStatus(t.value)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              activeStatus === t.value
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading && <p className="text-sm text-gray-400">Laster kampanjer…</p>}

      {!loading && campaigns.length === 0 && (
        <p className="text-sm text-gray-400">Ingen kampanjer her.</p>
      )}

      <div className="space-y-3">
        {campaigns.map((c) => {
          const stats = c.stats || {};
          const sent = stats.sent || 0;
          const opens = stats.opens_count || 0;
          const clicks = stats.clicks_count || 0;

          return (
            <div key={c.id} className="bg-white rounded-2xl border border-gray-200 p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-900 leading-snug">{c.name}</p>
                  {c.emails?.[0]?.subject && (
                    <p className="text-sm text-gray-500 mt-0.5">{c.emails[0].subject}</p>
                  )}
                  <p className="text-xs text-gray-400 mt-1">
                    {activeStatus === "sent"
                      ? `Sendt ${formatDate(c.sent_at || c.scheduled_for)}`
                      : activeStatus === "outbox"
                      ? `Planlagt ${formatDate(c.scheduled_for)}`
                      : `Opprettet ${formatDate(c.created_at)}`}
                  </p>
                </div>
                <a
                  href={`https://app.mailerlite.com/campaigns/${c.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="shrink-0 text-xs border border-gray-200 rounded-lg px-3 py-1.5 text-gray-600 hover:bg-gray-50 transition"
                >
                  Åpne
                </a>
              </div>

              {activeStatus === "sent" && sent > 0 && (
                <div className="mt-4 grid grid-cols-3 gap-3">
                  <div className="bg-gray-50 rounded-xl p-3 text-center">
                    <p className="text-lg font-bold text-gray-900">{sent.toLocaleString("nb-NO")}</p>
                    <p className="text-xs text-gray-400 mt-0.5">Mottakere</p>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-3 text-center">
                    <p className="text-lg font-bold text-gray-900">{pct(opens, sent)}</p>
                    <p className="text-xs text-gray-400 mt-0.5">Åpnet</p>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-3 text-center">
                    <p className="text-lg font-bold text-gray-900">{pct(clicks, sent)}</p>
                    <p className="text-xs text-gray-400 mt-0.5">Klikket</p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function AdminPage() {
  const [adminPw, setAdminPw] = useState(null);
  const [tab, setTab] = useState("races");
  const [races, setRaces] = useState([]);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("date-asc");
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [inbox, setInbox] = useState(null);
  const [digestPendingCount, setDigestPendingCount] = useState(0);

  useEffect(() => {
    const stored = localStorage.getItem("adminPw");
    if (stored) setAdminPw(stored);
  }, []);

  useEffect(() => {
    if (!adminPw) return;
    setLoading(true);
    fetch("/api/admin/races", { headers: { "x-admin-password": adminPw } })
      .then((r) => r.json())
      .then((data) => {
        setRaces(Array.isArray(data) ? data : []);
        setLoading(false);
      });
  }, [adminPw]);

  useEffect(() => {
    if (!adminPw) return;
    // Hentes uavhengig av hvilken fane som er åpen, slik at Innboks-badgen
    // viser ventende saker med en gang du logger inn — ikke bare når du klikker inn på fanen.
    fetch("/api/admin/inbox", { headers: { "x-admin-password": adminPw } })
      .then((r) => r.json())
      .then((data) => setInbox(data))
      .catch(() => {});
  }, [adminPw]);

  const inboxPendingCount = inbox
    ? inbox.raceSubmissions.length + inbox.raceUpdates.length + inbox.sockInquiries.length +
      inbox.comments.length + inbox.produktReviews.length + inbox.utstyrReviews.length
    : 0;

  useEffect(() => {
    if (!adminPw) return;
    // Samme begrunnelse som Innboks-badgen over — synlig med en gang man logger inn.
    fetch("/api/admin/digest-suggestions", { headers: { "x-admin-password": adminPw } })
      .then((r) => r.json())
      .then((data) => setDigestPendingCount(Array.isArray(data) ? data.length : 0))
      .catch(() => {});
  }, [adminPw]);

  function handleAuth(pw) {
    setAdminPw(pw);
  }

  const filtered = races
    .filter((r) => {
      const q = search.toLowerCase();
      const matchesSearch =
        r.name?.toLowerCase().includes(q) ||
        r.location?.toLowerCase().includes(q) ||
        r.region?.toLowerCase().includes(q);
      if (!matchesSearch) return false;
      if (filter === "no-image") return !r.image_url;
      if (filter === "no-description") return !r.description;
      if (filter === "no-url") return !r.url;
      if (filter === "has-status") return !!r.status_note;
      return true;
    })
    .sort((a, b) => {
      if (sort === "date-asc") return (a.date || "").localeCompare(b.date || "");
      if (sort === "date-desc") return (b.date || "").localeCompare(a.date || "");
      if (sort === "name-asc") return (a.name || "").localeCompare(b.name || "", "nb");
      return 0;
    });

  if (!adminPw) return <PasswordGate onAuth={handleAuth} />;

  return (
    <>
      <Head>
        <title>Admin – Langeløp.no</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      {/* Mobile top bar */}
      <div className="md:hidden sticky top-0 z-20 bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
        <button
          onClick={() => setMobileMenuOpen(true)}
          className="p-2 -ml-2 text-gray-600"
          aria-label="Åpne meny"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>
        <p className="text-sm font-semibold text-gray-900">Admin – Langeløp.no</p>
        <div className="w-6" />
      </div>

      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-30 md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      <div className="min-h-screen bg-gray-100 flex">
        {/* Sidebar */}
        <div
          className={`fixed md:static inset-y-0 left-0 z-40 w-80 max-w-[85vw] shrink-0 bg-white border-r border-gray-200 flex flex-col h-screen md:sticky md:top-0 transform transition-transform duration-200 md:translate-x-0 ${
            mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="p-4 border-b border-gray-100 space-y-2">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400">Admin</p>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="md:hidden p-1 text-gray-400 hover:text-gray-600"
                aria-label="Lukk meny"
              >
                ✕
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { value: "races", label: "Løp" },
                { value: "inbox", label: "Innboks", badge: inboxPendingCount },
                { value: "newsletters", label: "Brev" },
                { value: "shop", label: "Shop" },
                { value: "concepts", label: "Konsepter" },
                { value: "digest", label: "Oppdateringer", badge: digestPendingCount },
                { value: "descriptions", label: "Beskrivelser" },
                { value: "dev", label: "Dev" },
              ].map((t) => (
                <button
                  key={t.value}
                  onClick={() => { setTab(t.value); if (t.value !== "races") setMobileMenuOpen(false); }}
                  className={`relative py-2 px-2 rounded-lg text-sm font-medium border transition text-center ${tab === t.value ? "bg-gray-900 text-white border-gray-900" : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"}`}
                >
                  {t.label}
                  {!!t.badge && (
                    <span className={`ml-1.5 inline-flex items-center justify-center min-w-[1.1rem] h-[1.1rem] px-1 rounded-full text-[10px] font-bold ${tab === t.value ? "bg-white text-gray-900" : "bg-amber-500 text-white"}`}>
                      {t.badge}
                    </span>
                  )}
                </button>
              ))}</div>
          </div>

          {tab === "races" && (
          <div className="p-4 border-b border-gray-100 space-y-2">
            <input
              type="text"
              placeholder="Søk på løp, sted eller fylke…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 bg-gray-50"
            />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-900"
            >
              {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-900"
            >
              {FILTER_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <p className="text-xs text-gray-400">{filtered.length} løp</p>
          </div>
          )}

          <div className="overflow-y-auto flex-1">
              {tab === "races" && loading && <p className="text-xs text-gray-400 p-4">Laster løp…</p>}
            {tab === "races" && filtered.map((race) => (
              <button
                key={race.slug}
                onClick={() => { setSelected(race); setMobileMenuOpen(false); }}
                className={`w-full text-left px-4 py-3 border-b border-gray-50 hover:bg-gray-50 transition ${selected?.slug === race.slug ? "bg-gray-50 border-l-2 border-l-gray-900" : ""}`}
              >
                <p className="text-sm font-medium text-gray-900 leading-snug">{race.name}</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {race.date} · {race.location}
                  {race.status_note && <span className="ml-1 text-orange-500">· {race.status_note}</span>}
                </p>
                <div className="mt-1">
                  {!race.image_url && <Missing label="bilde" />}
                  {!race.description && <Missing label="info" />}
                  {!race.url && <Missing label="URL" />}
                </div>
              </button>
            ))}
          </div>
          <div className="p-4 border-t border-gray-100">
            <button
              onClick={() => { localStorage.removeItem("adminPw"); setAdminPw(null); }}
              className="text-xs text-gray-400 hover:text-gray-600 transition"
            >
              Logg ut
            </button>
          </div>
        </div>

        {/* Hovedinnhold */}
        <div className="flex-1 min-w-0 p-4 md:p-8 overflow-y-auto">
          {tab === "inbox" && <InboxTab adminPw={adminPw} inbox={inbox} setInbox={setInbox} />}
          {tab === "newsletters" && <NewsletterTab adminPw={adminPw} />}
          {tab === "shop" && <ShopTab adminPw={adminPw} />}
          {tab === "concepts" && <ProductDevTab adminPw={adminPw} />}
          {tab === "digest" && <DigestTab adminPw={adminPw} />}
          {tab === "descriptions" && <DescriptionsTab adminPw={adminPw} />}
          {tab === "dev" && <DevTab adminPw={adminPw} />}
          {tab === "races" && selected && (
            <div className="max-w-2xl">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="md:hidden mb-4 text-sm text-blue-600 hover:underline"
              >
                ← Tilbake til løpsliste
              </button>
              <div className="mb-6">
                <a href={`/${selected.slug}`} target="_blank" rel="noreferrer" className="text-xs text-blue-600 hover:underline">
                  Se løpsside →
                </a>
                <h2 className="text-xl font-bold text-gray-900 mt-1">{selected.name}</h2>
                <p className="text-sm text-gray-400">{selected.slug}</p>
              </div>
              <div className="bg-white rounded-2xl border border-gray-200 p-6">
                <RaceEditor
                  key={selected.slug}
                  race={selected}
                  adminPw={adminPw}
                  onSaved={(updated) => {
                    setRaces((rs) => rs.map((r) => r.slug === updated.slug ? updated : r));
                    setSelected(updated);
                  }}
                />
              </div>
            </div>
          )}
          {tab === "races" && !selected && (
            <div className="flex items-center justify-center h-full text-gray-400">
              <p className="text-sm">Velg et løp fra listen til venstre</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
