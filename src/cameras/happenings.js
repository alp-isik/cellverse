// The places where something happens: animals, trains, ships, planes, waves, volcanoes and people. Random and the tour go there most of the
// time (round.js). Chosen by eye, by address, from all cameras and live videos. Their other parts stand in their own lists.
// Left out: an empty nest or lawn, a place that lives only in one season, a loud frame, and people close by.
const PLACES = {
  animals: [
    "live-monterey",
    "live-etosha",
    "live-namib",
    "live-taiaroa-head",
    "live-kona-reef",
    "live-oamaru",
    "live-miami",
    "live-lower-keys",
    "live-galveston",
    "live-yanahuara",
    "live-kalahari",
    "live-djuma",
    "live-mara",
    "live-olifants",
    "live-pretoria",
    "live-eilat",
    "live-jutland",
    "live-tamasi",
    "live-donana",
    "live-28gIJK_nRw4", // North Pole: Bird feeder, Alaska
    "live-hWbt2eVCEe8", // Anchorage: The polar bears of the Alaska Zoo, Alaska
    "live-9p9DJT-jwF0", // Brainerd: Wildlife on the Mississippi River, Minnesota
    "live-c3KfiiBTIvA", // Mindo: Hummingbirds in the cloud forest, Ecuador
    "live-NqOmHpwMUxs", // Seattle: The sea otters of the aquarium, Washington
    "live-pXe8MpU7uzk", // Simi Valley: Hummingbirds at the feeders, California
    "live-ln1GGsKfm5o", // Algonquin Park: Wild birds at a feeder, Canada
    "live-1Uwn9KAHT0E", // Deerfield Beach: Fish under the pier, Florida
    "live-9mg9PoFEX2U", // Vancouver: The sea otters of the aquarium, Canada
    "live-SScdVCuSmPE", // Hula Valley: Lake with water birds, Israel
    "live-vUZvvrJe9L0", // Hula Valley: Pelicans on the wetland, Israel
    "live-Ng-dKYVApPA", // Kuala Lumpur: Camels at Zoo Negara, Malaysia
    "live-cKOVVyaWh30", // Kaohsiung: Shoushan Zoo meerkats, Taiwan
    "live-lsxYH2XQQCg", // Awaji Island: Wild monkeys, Japan
    "live-ou5lNU_df9k", // Yonago: Yonago Waterbird Sanctuary, Japan
    "live-aXAsMcmtJTc", // Lauwersoog: Seals that get well again, Netherlands
    "live-QFt6eLYCLio", // Tiszalok: Bird feeder, Hungary
    "live-1zPPAq7jZDc", // Blakeney Point: Grey seal colony, United Kingdom
    "live-2mMGOAjWTnc", // Holnicote: Wild beavers at their lodge, United Kingdom
    "live-ABn6ir-5UJ4", // Peñafiel: Pago de Carraovejas bird feeder, Spain
    "live-L-2cIRF6nGE", // Daimiel: Wetland birds at Las Tablas, Spain
    "live-OCKAG2bA-n4", // Madrigal de las Altas Torres: Storks on the church, Spain
    "live-RKmdOFzxJes", // Lierganes: Squirrels and birds feeder, Spain
    "live-l0KTiGaLFU0", // Valencia del Mombuey: Vultures at a feeding place, Spain
    "live-7V_7mzwjZaE", // Oamaru: Little penguins coming ashore, New Zealand
    "live-L3iKvwoXZ38", // Midway Atoll: Albatross colony, Midway Atoll
    "live-a_WjWhIsVVU", // Martha's Vineyard: Island Alpaca Company farm, Massachusetts
    "live-3w8bVFJUztk", // Amposta municipality: Riet Vell Natural Reserve, Spain
  ],
  trains: [
    "live-kawazu",
    "live-duoliang",
    "live-Ff3q24jAnuM", // North Platte: Bailey Yard, Nebraska
    "live-thzzLfgdgSQ", // Creston: Historic depot and trains, Iowa
    "live-VNa9LZjlas8", // Kelso: Riverside train station, Washington
    "live-2uxnWJSZajo", // Prescott: Trains by the river, Wisconsin
    "live-hbmeqWdDLjk", // Gallup: Train station, New Mexico
    "live-h8-J3JGU7g4", // Kingman: Train station, Arizona
    "live-S2YHshIN0F8", // San Luis Obispo: Train station, California
    "live-drPwNidc28w", // Marshall: Marshall train station, Texas
    "live-azr-_DtCHl4", // Granby: Granby train station, Colorado
    "live-oSVroy5lN30", // Bridgeport: Tennessee River Bridge, Alabama
    "live-4DkMy1__nV4", // Cowan: Cumberland Street level crossing, Tennessee
    "live-Inq-RVJLb_o", // Tehachapi: Green Street level crossing, California
    "live-Qy7mqxklEhs", // Seymour: Trains in the old town, Indiana
    "live-f-iNvCTTZo0", // Miami: Metrorail Transfer Station, Florida
    "live--_uEfzBI4Dk", // Engenheiro Schmitt: Freight trains, Brazil
    "live-LOk0mB-dfaE", // São Paulo: Railway in Barra Funda, Brazil
    "live-Mco7_bdzkhE", // Japeri: Trains at Japeri, Brazil
    "live-kPxNFbBQwBU", // Vieira Cortez: Freight trains, Brazil
    "live-7jHKMfq8WZM", // Pinheiral: Freight trains, Brazil
    "live-B6eki-0-w0g", // Fenqihu: Forest railway in the mountains, Taiwan
    "live-RlU6BRXBP9c", // Fuefuki: Chuo Line trains, Japan
    "live-EhHtzytsheM", // Yokohama: National Route 1, Japan
    "live-cyMiFfmOaMg", // Tokyo: Tokyo Station, Japan
    "live-cJd9IIu2vio", // Nagoya: Nagoya Station, Japan
    "live-GLQhbRGv5qU", // Tokyo: Omoide Yokocho, Japan
    "live-yCIx_2o7mjs", // Tokyo: Oku Station, Japan
    "live-FHJH2yMe6Hw", // Amsterdam: Amsterdam Centraal station, Netherlands
    "live-0imghdHjEks", // Nijmegen: Nijmegen railway station, Netherlands
    "live-kugkhiPZtBc", // Zandvoort: Trains at the beach station, Netherlands
    "live-0MlyBggb_Vo", // Freilassing: Freilassing train station, Germany
    "live-4Na__R9kWV0", // Dawlish Warren: Railway and beach, United Kingdom
    "live-RcY-voZpbq0", // Dawlish: Trains along the sea, United Kingdom
    "live-VjmeEdvxyPM", // Dawlish: Sea wall railway, United Kingdom
    "live-tmlE1ct0cYk", // Prague: Main railway station, Czechia
    "live-gRdT0HnAd4I", // Usti nad Orlici: Railway station, Czechia
    "live-7Lu9rWg7ngI", // Melbourne: South Yarra train station, Australia
    "live-SxzLPHGBkIc", // Woodlands Avenue: Live view, Singapore
  ],
  ships: [
    "live-hong-kong",
    "live-koh-samui",
    "live-rishiri",
    "live-nagasaki",
    "live-ishigaki",
    "live-duluth",
    "live-santos",
    "live-zambezi",
    "live-london",
    "live-brunsbuttel",
    "live-helsinki",
    "live-tromso",
    "live-venice",
    "live-sydney",
    "hamburg",
    "francois-lake",
    "adams-lake",
    "harrop",
    "savannah",
    "live-Mnj84qrUbXc", // Galveston: Cruise ships at the port, Texas
    "live-SrL74LPoXF8", // Port Huron: Saint Clair River, Michigan
    "live-oDDBvHSIBcA", // Mackinaw City: Ships under Mackinac Bridge, Michigan
    "live-m1R-LmvVt30", // Miami: Cruise ships at the port, Florida
    "live-bdjXsDufCQY", // Tisbury: Vineyard Haven ferry terminal, Massachusetts
    "live-5-ClAzUV2UA", // Woods Hole: Woods Hole ferry terminal, Massachusetts
    "live-Y5ypYTZs-7o", // Key West: Boats in the old harbor, Florida
    "live-M7n9cyLo9aQ", // Shelter Island: South Ferry landing, New York
    "live-C6x5KQnE3Nc", // San Antonio: Port cranes and Pacific, Chile
    "live-geIqGgZp3xg", // Itajaí: Port of Itajaí, Brazil
    "live-KbwfQEe6ccM", // Port aux Basques: Ferry Terminal, Canada
    "live-D_guGAI96fQ", // Vancouver: Harbor and Canada Place
    "live-Z4x4aQsmT2M", // Su'ao Township: Nanfang'ao First Fishing Port, Taiwan
    "live-1NRUjmE6WwU", // Chichijima: Futami Port, Ogasawara Islands, Japan
    "live-YCtAXDnsyYY", // Hakone: Cruise ship on Lake Ashi, Japan
    "live-C3yW6ecbclA", // Morozaki: Morozaki Ferry Port, Japan
    "live-HYAfFvdRvdA", // Las Palmas: Port and seaside avenue, Spain
    "live-U2hp0tRcOUU", // Arrecife: Cruise ships at the dock, Spain
    "live-QZeuP3PjPDw", // Funchal: The harbor of Madeira, Portugal
    "live-dypAtzvl24s", // Newcastle: Newcastle Harbour, Australia
    "live-_pGIJmXxAHk", // Hoek van Holland: Ships on Nieuwe Waterweg, Netherlands
    "live-nFozEhYTEMo", // Rotterdam: Erasmus Bridge and the Maas, Netherlands
    "live-jcJDnxc3ADk", // Tinos: Port of Tinos, Greece
    "live-sE2H7IIoNPs", // Poros: The harbor of the island, Greece
    "live-7AWAGFNept8", // Kiel: Holtenau locks, Kiel Canal, Germany
    "live-GF1DYvxDq44", // Hamburg: Ships on the Elbe, Germany
    "live-sFCKinW4SZs", // Luhe: Ferry and Elbe ships, Germany
    "live-voexm7WL60o", // Balje: Elbe River Estuary, Germany
    "live-dAHJivjQHlU", // Rostock: Warnemünde Cruise Center, Germany
    "live-CEw-hDAu0s4", // Southampton: Ships on the Itchen, United Kingdom
    "live-Z3RKiK1laIY", // Netley: Ships on Southampton Water, United Kingdom
    "live-TclYzYP42Vw", // East Cowes: Ferries on the Medina, United Kingdom
    "live-RVssQaFXeNI", // Portsmouth: Portsmouth Harbour, United Kingdom
    "live-HPxjctViDeU", // Ramsgate: Harbor and lighthouse, United Kingdom
    "live-hRw1_JQMQoE", // Palma de Mallorca: Port with cruise ships, Spain
    "live-qnxM8ciM3W8", // Hammerfest: Arctic harbor, Norway
    "live-wHWL7lDnChY", // Le Havre: Harbor entrance by the museum, France
    "live-GQbUdGhHw_o", // Venice: Cannaregio canal and Guglie bridge, Italy
    "live-WUphkO4YveU", // Venice: Grand Canal near Rialto, Italy
    "live-r8N6IsoIkTk", // Venice: Grand Canal near the Scalzi, Italy
    "live-wVtzYZkjQS8", // Auckland: Viaduct Harbour and Harbour Bridge, New Zealand
    "live-9r03hPyk8mE", // Tokyo: Sumida river at Asakusa, Japan
    "live-5jPpMkg5daM", // Valparaiso: City hills and harbor, Chile
    "live-jy3fkOBIolk", // Dublin: Ships and Poolbeg Lighthouse, Ireland
    "live-K_ye7QHXosQ", // Dublin: Cranes on the River Liffey, Ireland
    "live-oxx7MqjhOpw", // Dublin: Ferries and the bay from the port, Ireland
  ],
  planes: [
    "live-istanbul",
    "live-E-qU-7dNeLY", // Swakopmund: Swakopmund Airport, Namibia
    "live-q2Dxx5704fQ", // Miami: International airport, Florida
    "live-Gq1kM9PqNg4", // South Lake Tahoe: Airport runway and mountains, California
    "live-87ZUuR9E3-s", // Kulusuk: Airport in the snow, Greenland
    "live-VoH-wusuaKw", // Ilulissat: Airport, view south, Greenland
    "live-hMAlY8M7CnM", // Kangerlussuaq: Kangerlussuaq Airport, Greenland
    "live-6lX7yBcs65I", // Navegantes: Airport, Brazil
    "live-3PQNnVqrJEw", // Saint-Jean: Planes at the short runway, Saint Barthelemy
    "live-J80voBYNOcM", // Taoyuan: Airport runways, Taiwan
    "live-y3_x8el5ZJY", // Taoyuan: Planes on the south runway of the airport, Taiwan
    "live-0ytmbJ6mn70", // Tokyo: Haneda Airport, third view, Japan
    "live-_o2Ejpmets8", // Tokyo: Haneda Airport runways, Japan
    "live-CzgSFUAbE9s", // Fukuoka: Fukuoka Airport, Japan
    "live-M9tb1eYl1TI", // Izumisano: Kansai International Airport, Japan
    "live-OuCbntsMsWY", // Narita: Narita Airport runway A, Japan
    "live-qwKh-LOkomQ", // Itami: Osaka Itami Airport runway, Japan
    "live-AAlo3eCPVbk", // Lanzarote Airport: Planes landing by the ocean, Spain
    "live-oT7SngrdgGE", // Fuerteventura Airport: Planes by the ocean, Spain
    "live-yrx0fvj-4QI", // Tenerife North Airport: Planes on the runway, Spain
    "live-2EsyjYsM7R8", // Adelaide: Airport taxiway, Australia
    "live-ZrcscmsH9Io", // London: Planes at City Airport, United Kingdom
    "live-Deo_lcwn8lk", // Prague: Airport runway, Czechia
    "live-vnGuW9kuJv4", // Breda: Breda International Airport, Netherlands
    "live-Iu7iJMTcsoI", // Friedrichshafen: Friedrichshafen Airport – Zeppelin NT area, Germany
    "live-v7xySvhug0Y", // Wellington: Planes at the airport, New Zealand
    "live-WLyUCY2lh0M", // Starbase: Launch tower by the sea, Texas
  ],
  waves: [
    "live-echizen",
    "live-green-island",
    "live-yehliu",
    "live-xiju",
    "live-tofino",
    "live-huntington-beach",
    "live-santa-barbara",
    "live-guiones",
    "live-muizenberg",
    "live-jeffreys-bay",
    "live-pointe-du-raz",
    "live-oleron",
    "live-castlepoint",
    "live-waikiki",
    "live-copacabana",
    "live-rhine-falls",
    "live-caracol",
    "sunset-state-beach",
    "shioyasaki",
    "corrubedo",
    "santa-cruz",
    "live-sTn-Fc9cfBo", // Pacifica: Pier and waves, California
    "live-fVa6-zCBR7A", // Monterey: Waves on the rocks of the bay, California
    "live-6djsNqXc-7Q", // Deerfield Beach: Surfers by the pier, Florida
    "live-Q6eZVkUKFxo", // Saint Augustine Beach: Ocean pier and surf, Florida
    "live-yQG1M1GU_pI", // Wrightsville Beach: Long fishing pier, North Carolina
    "live-zLJQAeaTN2A", // Vina del Mar: Peru Avenue and waves, Chile
    "live-tPaw_qhLro0", // Xangri-La: Waves at the beach, Brazil
    "live-Jpg_V7f7rW8", // Jinshan: Surf at Jhongjiao Bay, Taiwan
    "live-UQJ2AMY72ek", // Zushi: Close waves at Zushi, Japan
    "live-kuov5Bd0aYE", // Mikurajima: Mikurajima port in the waves, Japan
    "live-XB2T9RjIM-g", // Scheveningen: South beach, surf, Netherlands
    "live-GexZBElanX4", // Loredo: Surf beach, Spain
    "live-7TVhopVz3Gg", // Varberg: Apelviken surf bay, Sweden
    "live-0HjEt-0nLII", // Sao Torpes: Beach and waves, Portugal
    "live-TuLMVhuSXCg", // Bournemouth: Boscombe beach and pier, United Kingdom
    "live-bmNAteGGFpA", // Porthcawl: Porthcawl Pier, United Kingdom
    "live-WOlAA2qIEzg", // El Gouna: Kite beach, Egypt
    "live-Ai4EBC3GL2c", // Lahaina: Ocean with whales and islands, Hawaii
    "live-Y5aZRUdnbpM", // Strand: Bodyboarders in False Bay, South Africa
    "live-G-tlKF32_p4", // South Haven: Red lighthouse on Lake Michigan, Michigan
  ],
  volcanoes: [
    "live-kilauea",
    "live-santiaguito",
    "live-mayon",
    "live-taal",
    "live-semeru",
    "live-fuego",
    "live-kagoshima",
    "live-etna",
    "kilauea",
    "kilauea-2",
    "sakurajima",
    "satsuma-iojima",
    "meakandake",
    "jigokudani",
    "shishaldin",
    "live-2GdRAtnqAWY", // Volcan de Fuego: Erupting volcano above the clouds, Guatemala
    "live-slgJZXVK8mg", // Alotenango: Volcan de Fuego erupting, Guatemala
    "live-S2EdzALBofQ", // San Nicolas de los Ranchos: Popocatepetl from the east, Mexico
    "live-q63lbqCzliQ", // Mount Merapi: Volcano from the southwest, Indonesia
    "live-LjhN6FZWqi0", // Kanlaon: Volcano on Negros Island, Philippines
    "live-gXKuUyKt8mc", // Kilauea: Crater from the south rim, Hawaii
    "live-caahuMvVxsw", // Kusatsu: Yubatake, Japan
  ],
  people: [
    "live-N7yP1VSKK74", // Landgraaf: Snow in a ski hall, Netherlands
    "live-olaw1Wkpf44", // San Carlos de Bariloche: Mitre street, Argentina
    "live-Q71sLS8h9a4", // Bangkok: Sukhumvit Soi 19 crossroads, Thailand
    "live-Z9OskLiTYMs", // Buenos Aires: Plaza de la República, Argentina
    "live-lOU7-4_0Isw", // New York City: Times Square and Broadway, New York
    "live-NdW8Mh0lmOo", // Leavenworth: Bavarian town square, Washington
    "live-viULePW19AE", // Nashville: Downtown Nashville, Tennessee
    "live-gZkq9X5W7VA", // Huaraz: Main square in the Andes, Peru
    "live-GQRnp3GLx1U", // Bishkek: Ala-Too Square, Kyrgyzstan
    "live-C3hW1VrwmNc", // Seoul: Seoul Station Square, South Korea
    "live-dfVK7ld38Ys", // Tokyo: Shibuya crossing, Japan
    "live-LifDgfffBSQ", // Kobe: Nankinmachi Chinatown square, Japan
    "live-yETDDgrE2E4", // Fukuoka: Hakata Station square, Japan
    "live-ABJKHT5ZrF4", // Kyoto: Kyoto Station bus terminal, Japan
    "live-ffaZExAkVC8", // Rize: Rize Square Park, Turkey
    "live-HKVZx5EdnIs", // Eger: Dobó István Square, Hungary
    "live-TTrzSdVej30", // Oudenaarde: Market square and town hall, Belgium
    "live-ASqGNET31VY", // Venice: San Marco Basin, promenade, Italy
    "live-WmCMwRROkCk", // Trento: Piazza del Duomo, Italy
    "live-d6IstgeKiiU", // Siena: Piazza del Campo, Italy
    "live-SrpspgFyMbI", // Cefalù: Piazza del Duomo, Italy
    "live-T7RdJdFMz-U", // Kuopio: Kuopio Market Square, Finland
    "live-vNNRzot1bVU", // Varberg: Freden skate park, Sweden
    "live-pkhlm60zWyg", // Rotterdam: Markthal and Cube Houses, Netherlands
    "live-NsFHt76uwh8", // Tokyo: The temple Senso-ji in Asakusa, Japan
    "live-lcVm-Izrpa0", // Key West: Duval Street, Florida
    "live-SZmbvyfbPbg", // Brest: City hall square, France
    "live-L9HyLjRVN8E", // Reus: Plaça Mercadal, Spain
    "live-t1qcsB4W1Go", // Ratingen: Market square and fountain, Germany
    "live-h-QyByQ46eA", // Brasov: Michael Weiss Street, old town, Romania
  ],
};

// The plain live videos among them that show something in the dark too. The best cameras say it in their own list (isGoodAtNight).
const LIT = new Set([
  "live-2mMGOAjWTnc",
  "live-7V_7mzwjZaE",
  "live-Qy7mqxklEhs",
  "live-EhHtzytsheM",
  "live-cyMiFfmOaMg",
  "live-cJd9IIu2vio",
  "live-GLQhbRGv5qU",
  "live-FHJH2yMe6Hw",
  "live-0imghdHjEks",
  "live-kugkhiPZtBc",
  "live-tmlE1ct0cYk",
  "live-Mnj84qrUbXc",
  "live-oDDBvHSIBcA",
  "live-m1R-LmvVt30",
  "live-C6x5KQnE3Nc",
  "live-geIqGgZp3xg",
  "live-D_guGAI96fQ",
  "live-HYAfFvdRvdA",
  "live-QZeuP3PjPDw",
  "live-_pGIJmXxAHk",
  "live-nFozEhYTEMo",
  "live-sE2H7IIoNPs",
  "live-GF1DYvxDq44",
  "live-RVssQaFXeNI",
  "live-hRw1_JQMQoE",
  "live-qnxM8ciM3W8",
  "live-GQbUdGhHw_o",
  "live-WUphkO4YveU",
  "live-wVtzYZkjQS8",
  "live-5jPpMkg5daM",
  "live-q2Dxx5704fQ",
  "live-VoH-wusuaKw",
  "live-J80voBYNOcM",
  "live-_o2Ejpmets8",
  "live-CzgSFUAbE9s",
  "live-M9tb1eYl1TI",
  "live-OuCbntsMsWY",
  "live-zLJQAeaTN2A",
  "live-slgJZXVK8mg",
  "live-q63lbqCzliQ",
  "live-gXKuUyKt8mc",
  "live-caahuMvVxsw",
  "live-olaw1Wkpf44",
  "live-Q71sLS8h9a4",
  "live-Z9OskLiTYMs",
  "live-lOU7-4_0Isw",
  "live-NdW8Mh0lmOo",
  "live-viULePW19AE",
  "live-gZkq9X5W7VA",
  "live-C3hW1VrwmNc",
  "live-dfVK7ld38Ys",
  "live-LifDgfffBSQ",
  "live-yETDDgrE2E4",
  "live-ABJKHT5ZrF4",
  "live-lcVm-Izrpa0",
]);

const KINDS = new Map(
  Object.entries(PLACES).flatMap(([kind, addresses]) => addresses.map((id) => [id, kind])),
);

// What happens there, such as "trains", or null.
export const getHappening = (id) => KINDS.get(id) ?? null;
export const isLit = (id) => LIT.has(id);
export const HAPPENING_ADDRESSES = [...KINDS.keys()];
