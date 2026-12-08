export interface Element {
  z: number;
  symbol: string;
  name: string;
  mass: number;
  massIsApprox: boolean;
  category: string;
  row: number;
  col: number;
  period: number;
  group: number | null;
}

const RAW = `1 H Hydrogen 1.008
2 He Helium 4.0026
3 Li Lithium 6.94
4 Be Beryllium 9.0122
5 B Boron 10.81
6 C Carbon 12.011
7 N Nitrogen 14.007
8 O Oxygen 15.999
9 F Fluorine 18.998
10 Ne Neon 20.180
11 Na Sodium 22.990
12 Mg Magnesium 24.305
13 Al Aluminium 26.982
14 Si Silicon 28.085
15 P Phosphorus 30.974
16 S Sulfur 32.06
17 Cl Chlorine 35.45
18 Ar Argon 39.948
19 K Potassium 39.098
20 Ca Calcium 40.078
21 Sc Scandium 44.956
22 Ti Titanium 47.867
23 V Vanadium 50.942
24 Cr Chromium 51.996
25 Mn Manganese 54.938
26 Fe Iron 55.845
27 Co Cobalt 58.933
28 Ni Nickel 58.693
29 Cu Copper 63.546
30 Zn Zinc 65.38
31 Ga Gallium 69.723
32 Ge Germanium 72.630
33 As Arsenic 74.922
34 Se Selenium 78.971
35 Br Bromine 79.904
36 Kr Krypton 83.798
37 Rb Rubidium 85.468
38 Sr Strontium 87.62
39 Y Yttrium 88.906
40 Zr Zirconium 91.224
41 Nb Niobium 92.906
42 Mo Molybdenum 95.95
43 Tc Technetium 98
44 Ru Ruthenium 101.07
45 Rh Rhodium 102.91
46 Pd Palladium 106.42
47 Ag Silver 107.87
48 Cd Cadmium 112.41
49 In Indium 114.82
50 Sn Tin 118.71
51 Sb Antimony 121.76
52 Te Tellurium 127.60
53 I Iodine 126.90
54 Xe Xenon 131.29
55 Cs Caesium 132.91
56 Ba Barium 137.33
57 La Lanthanum 138.91
58 Ce Cerium 140.12
59 Pr Praseodymium 140.91
60 Nd Neodymium 144.24
61 Pm Promethium 145
62 Sm Samarium 150.36
63 Eu Europium 151.96
64 Gd Gadolinium 157.25
65 Tb Terbium 158.93
66 Dy Dysprosium 162.50
67 Ho Holmium 164.93
68 Er Erbium 167.26
69 Tm Thulium 168.93
70 Yb Ytterbium 173.05
71 Lu Lutetium 174.97
72 Hf Hafnium 178.49
73 Ta Tantalum 180.95
74 W Tungsten 183.84
75 Re Rhenium 186.21
76 Os Osmium 190.23
77 Ir Iridium 192.22
78 Pt Platinum 195.08
79 Au Gold 196.97
80 Hg Mercury 200.59
81 Tl Thallium 204.38
82 Pb Lead 207.2
83 Bi Bismuth 208.98
84 Po Polonium 209
85 At Astatine 210
86 Rn Radon 222
87 Fr Francium 223
88 Ra Radium 226
89 Ac Actinium 227
90 Th Thorium 232.04
91 Pa Protactinium 231.04
92 U Uranium 238.03
93 Np Neptunium 237
94 Pu Plutonium 244
95 Am Americium 243
96 Cm Curium 247
97 Bk Berkelium 247
98 Cf Californium 251
99 Es Einsteinium 252
100 Fm Fermium 257
101 Md Mendelevium 258
102 No Nobelium 259
103 Lr Lawrencium 266
104 Rf Rutherfordium 267
105 Db Dubnium 268
106 Sg Seaborgium 269
107 Bh Bohrium 270
108 Hs Hassium 277
109 Mt Meitnerium 278
110 Ds Darmstadtium 281
111 Rg Roentgenium 282
112 Cn Copernicium 285
113 Nh Nihonium 286
114 Fl Flerovium 289
115 Mc Moscovium 290
116 Lv Livermorium 293
117 Ts Tennessine 294
118 Og Oganesson 294`;

const ALKALI = [3, 11, 19, 37, 55, 87];
const ALKALINE = [4, 12, 20, 38, 56, 88];
const METALLOID = [5, 14, 32, 33, 51, 52];
const NONMETAL = [1, 6, 7, 8, 15, 16, 34];
const HALOGEN = [9, 17, 35, 53, 85, 117];
const NOBLE = [2, 10, 18, 36, 54, 86, 118];
const POST = [13, 31, 49, 50, 81, 82, 83, 84];
const UNKNOWN = [109, 110, 111, 112, 113, 114, 115, 116];

function categoryOf(z: number): string {
  if (ALKALI.includes(z)) return 'alkali metal';
  if (ALKALINE.includes(z)) return 'alkaline earth metal';
  if (METALLOID.includes(z)) return 'metalloid';
  if (NONMETAL.includes(z)) return 'nonmetal';
  if (HALOGEN.includes(z)) return 'halogen';
  if (NOBLE.includes(z)) return 'noble gas';
  if (POST.includes(z)) return 'post-transition metal';
  if (UNKNOWN.includes(z)) return 'unknown properties';
  if (z >= 57 && z <= 71) return 'lanthanide';
  if (z >= 89 && z <= 103) return 'actinide';
  return 'transition metal';
}

function placeOf(z: number): { row: number; col: number; period: number; fBlock: boolean } {
  if (z === 1) return { row: 1, col: 1, period: 1, fBlock: false };
  if (z === 2) return { row: 1, col: 18, period: 1, fBlock: false };
  if (z <= 4) return { row: 2, col: z - 2, period: 2, fBlock: false };
  if (z <= 10) return { row: 2, col: z + 8, period: 2, fBlock: false };
  if (z <= 12) return { row: 3, col: z - 10, period: 3, fBlock: false };
  if (z <= 18) return { row: 3, col: z, period: 3, fBlock: false };
  if (z <= 36) return { row: 4, col: z - 18, period: 4, fBlock: false };
  if (z <= 54) return { row: 5, col: z - 36, period: 5, fBlock: false };
  if (z <= 56) return { row: 6, col: z - 54, period: 6, fBlock: false };
  if (z <= 71) return { row: 9, col: z - 54, period: 6, fBlock: true };
  if (z <= 86) return { row: 6, col: z - 68, period: 6, fBlock: false };
  if (z <= 88) return { row: 7, col: z - 86, period: 7, fBlock: false };
  if (z <= 103) return { row: 10, col: z - 86, period: 7, fBlock: true };
  return { row: 7, col: z - 100, period: 7, fBlock: false };
}

export const ELEMENTS: Element[] = RAW.split('\n').map((line) => {
  const [zs, symbol, name, ms] = line.trim().split(' ');
  const z = Number(zs);
  const p = placeOf(z);
  const approx = z === 43 || z === 61 || (z >= 84 && z !== 90 && z !== 91 && z !== 92);
  return {
    z,
    symbol,
    name,
    mass: Number(ms),
    massIsApprox: approx,
    category: categoryOf(z),
    row: p.row,
    col: p.col,
    period: p.period,
    group: p.fBlock ? null : p.col,
  };
});

export function findElement(symbol: string): Element | undefined {
  const s = symbol.trim().toLowerCase();
  return ELEMENTS.find((e) => e.symbol.toLowerCase() === s);
}

export function massLabel(e: Element): string {
  return e.massIsApprox ? '(' + e.mass + ')' : String(e.mass);
}

export const CATEGORY_STYLES: Record<string, string> = {
  'alkali metal': 'bg-red-100 border-red-300',
  'alkaline earth metal': 'bg-orange-100 border-orange-300',
  'transition metal': 'bg-yellow-100 border-yellow-300',
  'post-transition metal': 'bg-lime-100 border-lime-300',
  metalloid: 'bg-emerald-100 border-emerald-300',
  nonmetal: 'bg-sky-100 border-sky-300',
  halogen: 'bg-cyan-100 border-cyan-300',
  'noble gas': 'bg-purple-100 border-purple-300',
  lanthanide: 'bg-pink-100 border-pink-300',
  actinide: 'bg-fuchsia-100 border-fuchsia-300',
  'unknown properties': 'bg-stone-100 border-stone-300',
};
