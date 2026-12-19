// Everything the shop charges for, as posted on winnipegautoaesthetics.ca and its Square booking page (18 Dec 2026).
// Prices are CAD before tax. [min, max]; max null means "from". h = hours in the shop. sq = Square service id (each one checked).
const SQ = "https://book.squareup.com/appointments/2qn3uzykgtm9n7/location/LJ41JH0RY7SPH/services";
export const book = (id) => (id ? `${SQ}/${id}` : SQ);
export const PHONE = "+12042974303", EMAIL = "winnipegautoaesthetics@gmail.com";

export const VEHICLES = { car: "Sedan or coupe", suv: "Small SUV", large: "Truck, large SUV or van", show: "Show car, classic or exotic" };
const big = (v) => v === "large";

// group -> which of the five hexagons it lights
export const GROUPS = [
  { id: "detail", hex: 0, name: "Detailing", options: [
    { id: "wash", name: "Decontamination wash and seal", price: () => [120, 200], h: () => 2, sq: () => "RA3QJ45AKKZQ2KWESLLORJLB" },
    { id: "interior", name: "Full interior", price: () => [185, 285], h: () => 3, sq: () => "IALVOXTWWVTFZFVVWIRDCIGV" },
    { id: "full", name: "Full package", note: "Interior, exterior and engine bay", price: (v) => (big(v) ? [355, 355] : [318, 318]), h: (v) => (big(v) ? 4.5 : 4), sq: (v) => (big(v) ? "VVGSENM2WNKNEXTNIE2BPEHX" : "OMGKDVXGPWWPZ4OUBPTA755Z") },
  ] },
  { id: "paint", hex: 1, name: "Paint", multi: true, options: [
    { id: "correct", name: "Paint correction", note: "Quoted once we've seen the paint", price: () => [450, 1200], h: () => 6, sq: () => "CRIWHPNDHLNVBL63DSNHNIAW" },
    { id: "ceramic", name: "5-year ceramic coating", price: (v, used) => (v === "show" ? [1200, null] : big(v) ? (used ? [1200, null] : [950, 950]) : used ? [850, 1000] : [750, 750]), h: (v, used) => (v === "show" ? 12 : big(v) ? (used ? 10 : 9) : used ? 8 : 7),
      sq: (v, used) => (v === "show" ? "EXZHAZEBU2D3HGLPLBKN5RZO" : big(v) ? (used ? "GXVZ5QGDASYMZAB2I2Y6SRWO" : "4RDDL6EFF5SA5W7JVIO4QY2Z") : used ? "IFOWJCEID5MOQFZF4UNMDVXD" : "DWW4RQ4VKPJVOZUN55XVRZCX") },
    { id: "wheels", name: "Coat the wheels too", needs: "ceramic", price: () => [300, 300], h: () => 0, sq: () => null },
  ] },
  { id: "film", hex: 2, name: "Film", options: [
    { id: "lights", name: "Smoked headlights", price: () => [200, 200], h: () => 0, sq: () => null },
    { id: "front", name: "Full front end", note: "Hood, bumper, fenders, mirrors, pillars, roof edge", price: () => [2100, 2100], h: () => 16, sq: () => "ATN2RDBE75CDT73LPEXBI4SK" },
    { id: "whole", name: "Whole vehicle", price: () => [5200, null], h: () => 0, sq: () => null },
  ] },
  { id: "tint", hex: 3, name: "Tint", options: [
    { id: "fronts", name: "Two front windows", price: () => [130, 130], h: () => 1, sq: () => "5QPD5RKSTS3ZKWG6GXGQV6S3" },
    { id: "around", name: "Sides and rear", price: (v) => (big(v) ? [355, 455] : [355, 355]), h: (v) => (big(v) ? 4.5 : 3.5), sq: () => "QX44KSL7NJHI66OJUFRCHDQQ" },
  ] },
  { id: "wrap", hex: 4, name: "Wrap", options: [
    { id: "chrome", name: "Chrome delete", price: () => [350, null], h: () => 0, sq: () => null },
    { id: "roof", name: "Roof", price: () => [400, null], h: () => 0, sq: () => null },
    { id: "full", name: "Full colour change", price: (v) => [{ car: 3500, suv: 4000, large: 4500, show: 4500 }[v], null], h: () => 0, sq: () => null },
  ] },
  { id: "extra", name: "While it's here", multi: true, options: [
    { id: "engine", name: "Engine bay detail", note: "Already part of the full package", skip: (p) => p.detail?.includes("full"), price: () => [60, 60], h: () => 1, sq: () => "5NKIASN7IRJG7OURYRZ2HIVE" },
    { id: "lamps", name: "Headlight restoration, pair", price: () => [80, 80], h: () => 1, sq: () => "3SRPJUVNXH4P5FT4TCSTUYSE" },
    { id: "under", name: "Undercoating", note: "Rust protection, 2-year warranty", price: () => [450, 450], h: () => 0.5, sq: () => "EHYKXJN6CCBQXT3FNZ5NE244" },
    { id: "remote", name: "Remote starter", note: "From your phone, or a 2-way Compustar from $615", price: () => [525, null], h: () => 0, sq: () => "CE2BUY54TJOHYBPACPQCEVTV" },
  ] },
];

// The current offer, straight from the shop's 4 December post. It hides itself when December is over in Winnipeg.
export const OFFER = { until: Date.parse("2027-01-01T00:00:00-06:00"), back: 0.15 };

export const WRAPS = [
  { name: "Rosso", col: [0.42, 0.014, 0.010], fin: [0.0016, 0.42, 0.62, 1] },
  { name: "WAA teal, satin", col: [0.012, 0.30, 0.31], fin: [0.085, 0.50, 0.45, 0.62] },
  { name: "Primer grey", col: [0.27, 0.285, 0.30], fin: [0.02, 0.55, 0.0, 0.8] },
  { name: "Cobalt", col: [0.012, 0.055, 0.42], fin: [0.0016, 0.42, 0.7, 1] },
  { name: "Copper, matte", col: [0.46, 0.15, 0.045], fin: [0.20, 0.6, 0.55, 0.42] },
  { name: "Back to graphite", col: [0.034, 0.039, 0.046], fin: [0.0016, 0.42, 0.8, 1] },
];
