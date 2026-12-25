import type { L } from "./i18n"

import type { Project } from "./projects"
import type { Foto, Video } from "./vijverrenovatie"

// Het derde echte project: parkeerplaatsen van betonklinkers bij een kapsalon
// in Beek. Alles hieronder komt uit Nicks eigen klantdossier (okt–dec 2026):
// - een deel van de tuin afgegraven en de planten eruit, met een minigraver
//   en na een KLIC-melding (oktober 2026);
// - rode en grijze klinkers door elkaar met een antraciet rand, in
//   halfsteensverband (Nick, 13 dec 2026: niet keper); bestraat in december 2026;
// - circa 77 m²; op 18 december 2026 meldde Nick de parkeerplaatsen af;
// - langs de rand een border met siergrassen en vetmuur (klantdossier).
// Geen klantnaam, geen straat. Beeld: aangeleverd in Drive op 12 dec 2026,
// verkleind en ZONDER metadata; alleen Nick staat erop. De opleverfoto's
// (E01–E05, 23 dec 2026) zijn zo bijgesneden dat er geen kenteken, huisnummer
// of persoon op staat.

export const BEEK_GEPUBLICEERD = "2026-12-13"

export const BEEK = {
  titel: "Een parkeerplaats van 77 m² in halfsteensverband.",
  seoTitel: "Parkeerplaats van 77 m² betonklinkers in halfsteensverband, Beek — GRØNN Studio",
  omschrijving:
    "Parkeerplaatsen bij een kapsalon in Beek: een deel van de tuin afgegraven en circa 77 m² betonklinkers gelegd in halfsteensverband, rood en grijs door elkaar met een antraciet rand.",
  categorie: "Bestrating",
  status: "Afgerond",
  plaats: "Beek, Limburg",
  wanneer: "Oktober – december 2026",
  kaarttekst:
    "Een stuk tuin werd parkeerplaats: grond eruit, zandbed erin en circa 77 m² klinkers in halfsteensverband, rood en grijs door elkaar met een antraciet rand.",
  ondertitel: "Van tuin naar parkeerplaats, klinker voor klinker in halfsteensverband.",
  intro: [
    "Bij een kapsalon in Beek moest een deel van de tuin plaatsmaken voor parkeerplaatsen. In oktober ging de grond eruit, met een minigraver en pas na een KLIC-melding, en de planten die er stonden gingen mee.",
    "De klant koos rode en grijze betonklinkers door elkaar, met een rand van antraciet, gelegd in halfsteensverband. In december was het klaar, met een beplante border langs de rand.",
  ],
  contactknop: "Bespreek jouw bestrating",
  en: {
    titel: "A 77 m² parking area in stretcher bond.",
    categorie: "Paving",
    status: "Completed",
    plaats: "Beek, Limburg",
    wanneer: "October – December 2026",
    kaarttekst:
      "A piece of garden became a parking area: soil out, sand bed in and about 77 m² of pavers in stretcher bond, red and grey mixed with an anthracite border.",
    ondertitel: "From garden to parking area, paver by paver in stretcher bond.",
    intro: [
      "At a hair salon in Beek, part of the garden had to make way for parking spaces. In October the soil came out, with a mini excavator and only after a KLIC notification, and the plants that stood there went with it.",
      "The client chose red and grey concrete pavers mixed, with an anthracite border, laid in stretcher bond. It was finished in December, with a planted border along the edge.",
    ],
    contactknop: "Discuss your paving",
  },
} as const

/** De werkzaamheden, in volgorde. */
export const BEEK_STAPPEN: L[] = [
  { nl: "KLIC-melding vóór het graven", en: "KLIC notification before digging" },
  { nl: "Deel van de tuin afgraven en planten verwijderen", en: "Digging out part of the garden and removing the plants" },
  { nl: "Ondergrond verdichten met de trilplaat", en: "Compacting the ground with the plate compactor" },
  { nl: "Zandbed aanbrengen en afrijen", en: "Laying and screeding the sand bed" },
  { nl: "De antraciet rand leggen", en: "Laying the anthracite border" },
  { nl: "Het vlak in halfsteensverband leggen", en: "Laying the field in stretcher bond" },
]

const MAP = "/projecten/parkeerplaats-beek"

/** Geschreven NA het bekijken van elke foto: wat zichtbaar is. */
export const BEEK_FOTOS = {
  hoofd: { src: `${MAP}/P01.jpg`, width: 1000, height: 1333, alt: "Het vlak van rode en grijze klinkers in halfsteensverband met een rand van antraciet, onder een blauwe lucht, met een loods en pampagras op de achtergrond.", fase: "uitvoering", en: { alt: "The field of red and grey pavers in stretcher bond with an anthracite border, under a blue sky, with a shed and pampas grass in the background." } },
  reeks: [
    { src: `${MAP}/P04.jpg`, width: 1000, height: 1333, alt: "Nick, van achteren in een groene GRØNN-trui en met gehoorbescherming, verdicht de ondergrond met een trilplaat tussen de gespannen draden.", fase: "uitvoering", en: { alt: "Nick, seen from behind in a green GRØNN hoodie and with ear defenders, compacts the ground with a plate compactor between the taut lines." } },
    { src: `${MAP}/P05.jpg`, width: 1000, height: 1333, alt: "Nick lacht in de camera met een thermosbeker in de hand, achter hem het half gelegde vlak in halfsteensverband en stapels klinkers.", fase: "uitvoering", en: { alt: "Nick smiles at the camera holding a thermos, behind him the half-laid stretcher bond field and stacks of pavers." } },
  ],
  overzicht: [
    { src: `${MAP}/P02.jpg`, width: 2000, height: 1125, alt: "Overzicht vanaf de weg: het vlak is grotendeels gelegd, met stapels klinkers, een steekwagen en een rij nog open stroken aan de voorkant.", fase: "uitvoering", en: { alt: "Overview from the road: the field is largely laid, with stacks of pavers, a hand truck and a row of still open strips at the front." } },
    { src: `${MAP}/P03.jpg`, width: 2000, height: 1125, alt: "Laag ochtendlicht over het halfsteensverband, met een richtdraad en stapels klinkers langs de rand.", fase: "uitvoering", en: { alt: "Low morning light over the stretcher bond, with a guide line and stacks of pavers along the edge." } },
  ],
  resultaat: [
    { src: `${MAP}/E02.jpg`, width: 1512, height: 1129, alt: "De afgeronde parkeerplaats vanaf de weg: rode en grijze klinkers met antraciet banen en een dubbele antraciet rand langs het asfalt, daarachter de border en een beukenhaag.", en: { alt: "The finished parking area from the road: red and grey pavers with anthracite bands and a double anthracite border along the tarmac, with the planted border and a beech hedge behind." } },
    { src: `${MAP}/E03.jpg`, width: 1512, height: 1129, alt: "De border langs de klinkers: zilvergrijze planten, jonge siergrassen en een rij vetmuur in boomschors, met een roestbruine stalen rand en het bord van GRØNN.", en: { alt: "The border along the pavers: silver-grey plants, young ornamental grasses and a row of pearlwort in bark mulch, with a rust-brown steel edge and the GRØNN sign." } },
    { src: `${MAP}/E04.jpg`, width: 1512, height: 1129, alt: "De klinkers van dichtbij: antraciet banen verdelen het rood met grijze vlak, met zand nog in de voegen.", en: { alt: "The pavers up close: anthracite bands divide the red and grey field, with sand still in the joints." } },
    { src: `${MAP}/E01.jpg`, width: 1600, height: 1344, alt: "De hoek van het vlak in de zon: de antraciet baan loopt de hoek om, met daarachter de border in boomschors en het bord van GRØNN.", en: { alt: "The corner of the field in the sun: the anthracite band turns the corner, with the bark-mulched border and the GRØNN sign behind it." } },
    { src: `${MAP}/E05.jpg`, width: 1600, height: 600, alt: "De parkeerplaats van opzij, met de betonnen opsluitband langs de oprit en de border erachter.", en: { alt: "The parking area from the side, with the concrete edging along the drive and the border behind it." } },
  ],
  hergebruik: { src: `${MAP}/P06.jpg`, width: 1600, height: 850, alt: "Een aanhanger vol met uitgegraven struiken en een conifeer, plus opgevouwen lege big bags, naast een beukenhaag in herfstkleur.", fase: "uitvoering", en: { alt: "A trailer full of dug-up shrubs and a conifer, plus folded empty big bags, next to a beech hedge in autumn colour." } },
} satisfies { hoofd: Foto; reeks: Foto[]; overzicht: Foto[]; resultaat: Foto[]; hergebruik: Foto }

/** Hergebruik (Nick, 13 dec 2026: "iets over hergebruiken van materialen en planten"). */
export const BEEK_HERGEBRUIK: { kop: L; alineas: L[] } = {
  kop: { nl: "Wat eruit kwam, gaat niet weg", en: "What came out doesn't go to waste" },
  alineas: [
    {
      nl: "De struiken die op deze plek stonden, gingen niet de container in. Ze kwamen er met de minigraver uit, met kluit en al, en gingen mee op de aanhanger om ergens anders opnieuw te groeien.",
      en: "The shrubs that stood here did not go into the skip. They came out with the mini excavator, root ball and all, and went onto the trailer to grow again somewhere else.",
    },
    {
      nl: "Ook de lege big bags van het zand gaan mee, voor de volgende klus. Wat nog goed is, gebruik ik opnieuw.",
      en: "The empty big bags from the sand come along too, for the next job. What is still good, I use again.",
    },
  ],
}

/** Korte clips zonder geluid, omgezet naar H.264 zonder metadata. */
export const BEEK_VIDEOS: Video[] = [
  {
    src: `${MAP}/V01.mp4`,
    poster: `${MAP}/V01-poster.webp`,
    width: 720,
    height: 1280,
    beschrijving: {
      nl: "Nick legt in een oranje trui de klinkers van de rand, één voor één, vanaf een volle steekwagen.",
      en: "Nick, in an orange jumper, lays the border pavers one by one from a full hand truck.",
    },
  },
  {
    src: `${MAP}/V02.mp4`,
    poster: `${MAP}/V02-poster.webp`,
    width: 720,
    height: 1280,
    beschrijving: {
      nl: "De camera glijdt laag over het gelegde halfsteensverband van rode, grijze en antraciet klinkers.",
      en: "The camera glides low over the laid stretcher bond of red, grey and anthracite pavers.",
    },
  },
]

/** De werkzaamheden als tijdlijn. Alleen datums die vaststaan. */
export const BEEK_TIJDLIJN: { wanneer?: L; wat: L; uitleg?: L; foto?: Foto }[] = [
  { wanneer: { nl: "Oktober", en: "October" }, wat: { nl: "KLIC-melding, dan graven", en: "KLIC notification, then digging" }, uitleg: { nl: "Een deel van de tuin afgegraven met de minigraver; de struiken kwamen er met kluit uit.", en: "Part of the garden dug out with the mini excavator; the shrubs came out with their root balls." } },
  { wat: BEEK_STAPPEN[2], uitleg: { nl: "Tussen gespannen draden, zodat het vlak straks op hoogte en op afschot ligt.", en: "Between taut lines, so the surface ends up at the right height and fall." }, foto: BEEK_FOTOS.reeks[0] },
  { wanneer: { nl: "December", en: "December" }, wat: { nl: "Zandbed en de antraciet rand", en: "Sand bed and the anthracite border" }, foto: BEEK_FOTOS.reeks[1] },
  { wat: { nl: "Het vlak, rood en grijs door elkaar", en: "The field, red and grey mixed" }, uitleg: { nl: "In halfsteensverband, klinker voor klinker vanaf de stapels.", en: "In stretcher bond, paver by paver from the stacks." }, foto: BEEK_FOTOS.overzicht[0] },
  { wat: { nl: "De border langs de rand", en: "The border along the edge" }, uitleg: { nl: "Siergrassen en vetmuur, afgedekt met boomschors.", en: "Ornamental grasses and pearlwort, covered with bark mulch." }, foto: BEEK_FOTOS.resultaat[1] },
]

export const BEEK_SLOT: { kop: L; alineas: L[] } = {
  kop: { nl: "Strak liggen begint onder de klinker", en: "Lying straight starts beneath the paver" },
  alineas: [
    {
      nl: "Een oprit, parkeerplek of pad dat strak moet liggen? Vertel wat er nu ligt en wat je wilt; dan kijk ik of en wanneer het past.",
      en: "A driveway, parking space or path that needs to lie straight? Tell me what's there now and what you want; then I'll see whether and when it fits.",
    },
  ],
}

/** Zelfde vorm als VIJVER_ALS_PROJECT: voor de zoekfunctie. */
export const BEEK_ALS_PROJECT: Project = {
  slug: "parkeerplaats-beek",
  title: { nl: BEEK.titel, en: BEEK.en.titel },
  location: BEEK.plaats,
  category: "gardens",
  objective: { nl: BEEK.kaarttekst, en: BEEK.en.kaarttekst },
  intervention: { nl: BEEK.ondertitel, en: BEEK.en.ondertitel },
  status: { nl: BEEK.status, en: BEEK.en.status },
  imageId: 0,
  image: BEEK_FOTOS.hoofd.src,
}
