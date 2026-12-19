// Everything the shop charges for, as posted on winnipegautoaesthetics.ca and its Square booking page (18 Dec 2026).
// CAD before tax. price: [min, max], max null means "from". h = hours in the shop. sq = Square service id. v = vehicle.
const SQ = "https://book.squareup.com/appointments/2qn3uzykgtm9n7/location/LJ41JH0RY7SPH/services";
export const book = (id) => (id ? `${SQ}/${id}` : SQ);
export const PHONE = "+12042974303", EMAIL = "winnipegautoaesthetics@gmail.com";

export const VEHICLES = { car: "Car", suv: "Small SUV", large: "Truck or large SUV", show: "Show car or exotic" };
const big = (v) => v === "large";

// not: picking this one clears those. A null price hides the row for that vehicle.
export const GROUPS = [
  { id: "detailing", name: "Detailing", options: [
    { id: "wash", name: "Wash and seal", price: () => [120, 200], h: () => 2, sq: () => "RA3QJ45AKKZQ2KWESLLORJLB", not: ["full"] },
    { id: "interior", name: "Full interior", price: () => [185, 285], h: () => 3, sq: () => "IALVOXTWWVTFZFVVWIRDCIGV", not: ["full"] },
    { id: "full", name: "Full package", note: "Interior, exterior and engine bay", price: (v) => (big(v) ? [355, 355] : [318, 318]), h: (v) => (big(v) ? 4.5 : 4), sq: (v) => (big(v) ? "VVGSENM2WNKNEXTNIE2BPEHX" : "OMGKDVXGPWWPZ4OUBPTA755Z"), not: ["wash", "interior", "engine"] },
    { id: "engine", name: "Engine bay", price: () => [60, 60], h: () => 1, sq: () => "5NKIASN7IRJG7OURYRZ2HIVE", not: ["full"] },
  ] },
  { id: "paint", name: "Paint", options: [
    { id: "correct", name: "Paint correction", note: "Quoted once we've seen the paint", price: () => [450, 1200], h: () => 6, sq: () => "CRIWHPNDHLNVBL63DSNHNIAW" },
    { id: "cnew", name: "Ceramic coating, new vehicle", price: (v) => (v === "show" ? null : big(v) ? [950, 950] : [750, 750]), h: (v) => (big(v) ? 9 : 7), sq: (v) => (big(v) ? "4RDDL6EFF5SA5W7JVIO4QY2Z" : "DWW4RQ4VKPJVOZUN55XVRZCX"), not: ["cused"] },
    { id: "cused", name: "Ceramic coating, used vehicle", show: "Ceramic coating", price: (v) => (v === "show" ? [1200, null] : big(v) ? [1200, null] : [850, 1000]), h: (v) => (v === "show" ? 12 : big(v) ? 10 : 8), sq: (v) => (v === "show" ? "EXZHAZEBU2D3HGLPLBKN5RZO" : big(v) ? "GXVZ5QGDASYMZAB2I2Y6SRWO" : "IFOWJCEID5MOQFZF4UNMDVXD"), not: ["cnew"] },
    { id: "wheels", name: "Wheels coated too", note: "Added to a ceramic coating", needs: ["cnew", "cused"], price: () => [300, 300], h: () => 0, sq: () => null },
  ] },
  { id: "film", name: "Protection film", options: [
    { id: "front", name: "Full front end", note: "Hood, bumper, fenders, mirrors, pillars, roof edge", price: () => [2100, 2100], h: () => 16, sq: () => "ATN2RDBE75CDT73LPEXBI4SK", not: ["whole"] },
    { id: "whole", name: "Whole vehicle", price: () => [5200, null], h: () => 0, sq: () => null, not: ["front"] },
    { id: "lights", name: "Smoked headlights", price: () => [200, 200], h: () => 0, sq: () => null },
  ] },
  { id: "tint", name: "Window tint", options: [
    { id: "fronts", name: "Two front windows", price: () => [130, 130], h: () => 1, sq: () => "5QPD5RKSTS3ZKWG6GXGQV6S3", not: ["around"] },
    { id: "around", name: "All sides and rear", price: (v) => (big(v) ? [355, 455] : [355, 355]), h: (v) => (big(v) ? 4.5 : 3.5), sq: () => "QX44KSL7NJHI66OJUFRCHDQQ", not: ["fronts"] },
    { id: "strip", name: "Windshield sun strip", price: () => [70, 70], h: () => 0, sq: () => null },
  ] },
  { id: "wrap", name: "Wraps", options: [
    { id: "colour", name: "Full colour change", price: (v) => [{ car: 3500, suv: 4000, large: 4500, show: 4500 }[v], null], h: () => 0, sq: () => null, not: ["tuxedo", "roof", "hood"] },
    { id: "tuxedo", name: "Tuxedo wrap", price: () => [999, null], h: () => 0, sq: () => null, not: ["colour", "roof"] },
    { id: "roof", name: "Roof", price: () => [400, null], h: () => 0, sq: () => null, not: ["colour", "tuxedo"] },
    { id: "hood", name: "Hood", price: () => [350, null], h: () => 0, sq: () => null, not: ["colour"] },
    { id: "chrome", name: "Chrome delete", price: () => [350, null], h: () => 0, sq: () => null },
  ] },
  { id: "extra", name: "While it's here", options: [
    { id: "lamps", name: "Headlight restoration", note: "Both headlights", price: () => [80, 80], h: () => 1, sq: () => "3SRPJUVNXH4P5FT4TCSTUYSE" },
    { id: "under", name: "Undercoating", note: "2-year warranty", price: () => [450, 450], h: () => 0.5, sq: () => "EHYKXJN6CCBQXT3FNZ5NE244" },
    { id: "remote", name: "Remote starter", note: "2-way Compustar from $615", price: () => [525, null], h: () => 0, sq: () => "CE2BUY54TJOHYBPACPQCEVTV" },
  ] },
];
export const OPTIONS = GROUPS.flatMap((g) => g.options.map((o) => ({ ...o, group: g })));

// The current offer, from the shop's 4 December post. It hides itself when December is over in Winnipeg.
export const OFFER = { until: Date.parse("2027-01-01T00:00:00-06:00"), back: 0.15 };

// Previews on the Accord photo. The first one is the car as it came in.
export const WRAPS = [
  { id: "", name: "Silver, as it came in", css: "#b9bab8" },
  { id: "red", name: "Gloss red", css: "#a8151b" }, { id: "blue", name: "Gloss cobalt", css: "#1c3fae" },
  { id: "green", name: "Gloss racing green", css: "#12573f" }, { id: "teal", name: "Satin teal", css: "#238b90" },
  { id: "copper", name: "Satin copper", css: "#b4683a" }, { id: "grey", name: "Satin primer grey", css: "#7b8288" }, { id: "black", name: "Satin black", css: "#26282b" },
];
