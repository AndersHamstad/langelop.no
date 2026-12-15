// pages/samarbeid.js
import Head from 'next/head';
import Link from 'next/link';
import { FlaskConical, Star, Mail, Newspaper, CheckCircle2, ArrowRight } from 'lucide-react';

const TILBUD = [
  {
    icon: FlaskConical,
    title: 'Produkttester',
    text: 'Utstyr brukes på ekte ultra- og terrengløp i norsk terreng, med minst 100 km før vi skriver. Testene lenkes fra relevante løpssider og nevnes i nyhetsbrevet.',
  },
  {
    icon: Star,
    title: 'Fremhevet løp',
    text: 'Arrangører kan få løpet sitt løftet frem øverst på forsiden og i kalenderen.',
    href: '/for-arrangorer',
    linkText: 'Les mer for arrangører',
  },
  {
    icon: Mail,
    title: 'Synlighet i nyhetsbrevet',
    text: 'En plass i nyhetsbrevet som går direkte til aktive norske ultra- og terrengløpere.',
  },
  {
    icon: Newspaper,
    title: 'Pressemeldinger og lanseringer',
    text: 'Vi tar gjerne imot nyheter, invitasjoner og pressemateriell som er relevant for norske ultra- og terrengløpere.',
  },
];

const PRINSIPPER = [
  'Testene er ærlige. Vi skriver om både styrker og svakheter, og merket får ikke godkjenne konklusjonen.',
  'Det står alltid tydelig når et produkt er gitt eller lånt til test, og når lenker er annonselenker.',
  'Vi tester bare utstyr vi har tid til å bruke skikkelig, så det kan ta noen uker før en test kommer ut.',
];

export default function SamarbeidPage() {
  return (
    <>
      <Head>
        <title>Samarbeid og presse | Langeløp.no</title>
        <meta
          name="description"
          content="Samarbeid med langelop.no: produkttester, synlighet i nyhetsbrevet og pressemeldinger til norske ultra- og terrengløpere."
        />
      </Head>

      {/* Hero */}
      <div className="bg-[#0b1626] text-white py-20 md:py-24 px-4">
        <div className="max-w-3xl mx-auto">
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-400 mb-4">
            Samarbeid og presse
          </p>
          <h1 className="text-3xl md:text-4xl font-extrabold mb-5 leading-tight">
            Samarbeid med langelop.no
          </h1>
          <p className="text-gray-400 text-base md:text-lg max-w-xl leading-relaxed">
            langelop.no er Norges nettside for ultra- og terrengløp. Siden starten i 2025 har vi samlet
            løpskalender, resultater, løpsanmeldelser og utstyrsguide på ett sted, laget av løpere for løpere.
          </p>
        </div>
      </div>

      {/* Lesere */}
      <div className="bg-white py-16 md:py-20 px-4">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl font-bold text-gray-900 mb-8">Hvem leserne er</h2>
          <div className="grid gap-6 sm:grid-cols-3">
            <div className="rounded-2xl bg-gray-50 p-7">
              <p className="text-3xl font-extrabold text-gray-900 mb-1">Flere tusen</p>
              <p className="text-sm text-gray-500">besøk i måneden, mest på mobil</p>
            </div>
            <div className="rounded-2xl bg-gray-50 p-7">
              <p className="text-3xl font-extrabold text-gray-900 mb-1">230+</p>
              <p className="text-sm text-gray-500">abonnenter på nyhetsbrevet, og stadig flere</p>
            </div>
            <div className="rounded-2xl bg-gray-50 p-7">
              <p className="text-3xl font-extrabold text-gray-900 mb-1">Fra 20 km til 100 miles</p>
              <p className="text-sm text-gray-500">
                Løpere som bruker siden til å finne løp, planlegge sesongen og velge utstyr
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Tilbud */}
      <div className="bg-gray-50 py-16 md:py-20 px-4">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl font-bold text-gray-900 mb-8">Dette kan vi gjøre sammen</h2>
          <div className="grid gap-6 sm:grid-cols-2">
            {TILBUD.map(({ icon: Icon, title, text, href, linkText }) => (
              <div key={title} className="rounded-2xl bg-white shadow-sm p-7 md:p-8">
                <Icon size={24} strokeWidth={1.75} className="mb-5 text-amber-600" />
                <h3 className="text-base font-bold text-gray-900 mb-1.5">{title}</h3>
                <p className="text-sm leading-relaxed text-gray-500">{text}</p>
                {href && (
                  <Link
                    href={href}
                    className="inline-flex items-center gap-1 text-sm font-semibold mt-5 text-amber-700 hover:text-amber-800"
                  >
                    {linkText} <ArrowRight size={14} />
                  </Link>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Slik tester vi */}
      <div className="bg-white py-16 md:py-20 px-4">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-2xl font-bold text-gray-900 mb-8">Slik tester vi</h2>
          <ul className="space-y-4">
            {PRINSIPPER.map((p) => (
              <li key={p} className="flex gap-3 text-gray-700 leading-relaxed">
                <CheckCircle2 size={20} className="text-amber-600 flex-shrink-0 mt-0.5" />
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Kontakt */}
      <div className="bg-[#0b1626] text-white py-16 md:py-20 px-4">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-2xl font-bold mb-4">Ta kontakt</h2>
          <p className="text-gray-400 leading-relaxed mb-6">
            Fortell kort hva dere lager, hvilket produkt det gjelder, og eventuelle tidsfrister eller embargoer.
          </p>
          <a
            href="mailto:post@langelop.no?subject=Samarbeid%20med%20langelop.no"
            className="inline-flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-amber-950 font-semibold px-5 py-3 rounded-xl transition"
          >
            <Mail size={18} /> post@langelop.no
          </a>
        </div>
      </div>
    </>
  );
}
