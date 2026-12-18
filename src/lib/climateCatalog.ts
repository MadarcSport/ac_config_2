type DimensionsMm = [width: number, height: number, depth: number];

export interface ClimateProduct {
  id: string;
  brand: string;
  range: string;
  indoorRef: string;
  outdoorRef: string;
  nominalCoolingKw: number | null;
  nominalHeatingKw: number | null;
  minCoolingKw: number | null;
  maxCoolingKw: number | null;
  seer: number | null;
  scop: number | null;
  publishedScop: number | null;
  pdesigncKw: number | null;
  refrigerant: string | null;
  indoorMm: DimensionsMm | null;
  outdoorMm: DimensionsMm | null;
  sourceUrl: string;
}

// Keep each manufacturer's columns together. Pdesignc is not a nominal rating.
type Pair = [
  indoorRef: string,
  outdoorRef: string,
  coolingKw: [min: number | null, nominal: number | null, max: number | null],
  nominalHeatingKw: number | null,
  seer: number | null,
  scop: number | null,
  pdesigncKw: number | null,
  indoorMm: DimensionsMm | null,
  outdoorMm: DimensionsMm | null,
];

function series(
  brand: string,
  range: string,
  refrigerant: string | null,
  sourceUrl: string,
  pairs: Pair[],
): ClimateProduct[] {
  return pairs.map(([indoorRef, outdoorRef, cooling, nominalHeatingKw, seer, scop,
    pdesigncKw, indoorMm, outdoorMm]) => {
    const [minCoolingKw, nominalCoolingKw, maxCoolingKw] = cooling;
    return {
      id: `${brand}-${indoorRef}-${outdoorRef}`.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      brand, range, indoorRef, outdoorRef, nominalCoolingKw, nominalHeatingKw,
      minCoolingKw, maxCoolingKw, seer, publishedScop: scop,
      // A published SCOP alone does not establish the climate zone.
      scop: brand === "Daikin" ? scop : null, pdesigncKw, refrigerant,
      indoorMm, outdoorMm, sourceUrl,
    };
  });
}

export const climateCatalog: ClimateProduct[] = [
  ...series("Daikin", "Sensira", "R32",
    "https://www.daikin.eu/content/dam/document-library/catalogues/ac/split/ftxf-d/FTXF-D,%20RXF-D_Product%20flyer_ECPEN22-050_English.pdf",
    [
      ["FTXF20D", "RXF20D", [1.3, 2, 2.4], 2.4, 6.5, 4.11, 2, [770, 286, 225], [658, 550, 275]],
      ["FTXF25D", "RXF25D", [1.3, 2.5, 2.8], 2.8, 6.5, 4.11, 2.5, [770, 286, 225], [658, 550, 275]],
      ["FTXF35D", "RXF35D", [1.3, 3.3, 3.8], 3.5, 6.5, 4.11, 3.5, [770, 286, 225], [658, 550, 275]],
      ["FTXF42D", "RXF42D", [1.4, 4.2, 4.3], 4.6, 6.5, 4.3, 4.2, [770, 286, 225], [658, 550, 275]],
    ],
  ),
  ...series("Mitsubishi Electric", "MSZ-AP", "R32",
    "https://library.mitsubishielectric.co.uk/pdf/download_full/3699",
    [
      ["MSZ-AP20VGK", "MUZ-AP20VG", [0.6, 2, 2.7], 2.5, 8.6, 4.1, null, [760, 250, 178], [800, 550, 285]],
      ["MSZ-AP25VGK", "MUZ-AP25VG", [0.9, 2.5, 3.4], 3.2, 8.6, 4.8, null, [798, 299, 219], [800, 550, 285]],
      ["MSZ-AP35VGK", "MUZ-AP35VG", [1.1, 3.5, 3.8], 4, 8.6, 4.7, null, [798, 299, 219], [800, 550, 285]],
      ["MSZ-AP42VGK", "MUZ-AP42VG", [0.9, 4.2, 4.5], 5.4, 7.8, 4.7, null, [798, 299, 219], [800, 550, 285]],
      ["MSZ-AP50VGK", "MUZ-AP50VG", [1.4, 5, 5.4], 5.8, 7.4, 4.7, null, [798, 299, 219], [800, 714, 285]],
    ],
  ),
  ...series("Atlantic", "Takao M1", "R32",
    "https://izi-by-edf.fr/api/media/file/fiche-technique-climatisation-reversible-muraux-takao-m1-atlantic.pdf",
    [
      ["ASYG 7 KPC.UI", "AOYG 7 KPC.UE", [0.9, 2, 2.8], 2.5, 6.7, 4, null, [784, 270, 224], [663, 541, 290]],
      ["ASYG 9 KPC.UI", "AOYG 9 KPC.UE", [0.9, 2.5, 3], 2.8, 6.7, 4, null, [784, 270, 224], [663, 541, 290]],
      ["ASYG 12 KPC.UI", "AOYG 12 KPC.UE", [0.9, 3.4, 3.7], 3.8, 6.3, 4.1, null, [784, 270, 224], [663, 541, 290]],
      ["ASYG 18 KLC.UI", "AOYG 18 KLT.UE", [0.9, 5.2, 5.5], 6.3, 7.2, 4.3, null, [790, 293, 249], [799, 542, 290]],
      ["ASYG 24 KLC.UI", "AOYG 24 KLT.UE", [0.9, 7.1, 7.7], 8, 7.1, 4, null, [790, 293, 249], [799, 632, 290]],
    ],
  ),
  ...series("Toshiba", "Seiya S4", "R32",
    "https://www.toshiba-aircon.co.uk/content/dam/public-toshiba/gb/specification-documents/Toshiba%20-%20RAS%20-%20Residential%20Specification%20-%20FINAL%20-%20Updated%2030.06.26.pdf/_jcr_content/renditions/original./Toshiba%20-%20RAS%20-%20Residential%20Specification%20-%20FINAL%20-%20Updated%2030.06.26.pdf",
    [
      ["RAS-B07S4KVG-E", "RAS-07E2AVG-E", [0.76, 2, 2.6], 2.5, 6.2, 4.6, 2, [770, 288, 225], [660, 530, 240]],
      ["RAS-B10S4KVG-E", "RAS-10E2AVG-E", [0.8, 2.5, 3], 3.2, 7, 4.6, 2.5, [770, 288, 225], [660, 530, 240]],
      ["RAS-B13S4KVG-E", "RAS-13E2AVG-E", [1.2, 3.3, 3.6], 3.6, 7, 4.6, 3.3, [798, 293, 230], [660, 530, 240]],
      ["RAS-B16S4KVG-E", "RAS-16E2AVG-E", [1.4, 4.2, 4.7], 5, 7, 4.6, 4.2, [798, 293, 230], [780, 550, 290]],
      ["RAS-B18S4KVG-E", "RAS-18E2AVG-E", [1.45, 5, 5.5], 5.4, 7, 4.4, 5, [798, 293, 230], [780, 550, 290]],
    ],
  ),
  ...series("Panasonic", "TZ", "R32",
    "https://cdn.aircon.panasonic.eu/uploads/IT/Catalogues/RAC%20TZ%2023.pdf",
    [
      ["CS-TZ20ZKEW", "CU-TZ20ZKE", [0.75, 2, 2.5], 2.7, 7, 4.6, 2, [779, 290, 209], [780, 542, 289]],
      ["CS-TZ25ZKEW", "CU-TZ25ZKE", [0.85, 2.5, 3], 3.3, 7.1, 4.6, 2.5, [779, 290, 209], [780, 542, 289]],
      ["CS-TZ35ZKEW", "CU-TZ35ZKE", [0.85, 3.5, 4], 4, 6.8, 4.6, 3.5, [779, 290, 209], [780, 542, 289]],
      ["CS-TZ42ZKEW", "CU-TZ42ZKE", [0.85, 4.2, 4.6], 5, 6.4, 4.1, 4.2, [779, 290, 209], [780, 542, 289]],
      ["CS-TZ50ZKEW", "CU-TZ50ZKE", [0.98, 5, 5.6], 5.8, 6.9, 4.5, 5, [779, 290, 209], [824, 619, 299]],
      ["CS-TZ60ZKEW", "CU-TZ60ZKE", [0.98, 6, 6.6], 7, 6.8, 4.3, 6, [1040, 295, 244], [824, 619, 299]],
      ["CS-TZ71ZKEW", "CU-TZ71ZKE", [0.98, 7.1, 8.4], 8.2, 6.2, 4.1, 7.1, [1040, 295, 244], [875, 695, 320]],
    ],
  ),
  ...series("LG", "Standard Plus", "R32",
    "https://prosatech.de/mediafiles/Bilder/Technische%20Daten/LG/LG%20Standard%20Plus%20PC09SQ%20-%20PC24SQ%20Singlesplit.pdf",
    [
      ["PC09SQ NSJ", "PC09SQ UA3", [0.89, 2.5, 3.7], 3.3, 7, 4, null, [837, 308, 189], [717, 495, 230]],
      ["PC12SQ NSJ", "PC12SQ UA3", [0.89, 3.5, 4.04], 4, 6.6, 4, null, [837, 308, 189], [717, 495, 230]],
      ["PC18SQ NSK", "PC18SQ UL2", [0.9, 5, 5.5], 5.8, 7, 4.3, null, [998, 345, 210], [770, 545, 288]],
      ["PC24SQ NSK", "PC24SQ U24", [0.9, 6.6, 7.42], 7.5, 6.9, 4.3, null, [998, 345, 210], [870, 650, 330]],
    ],
  ),
  ...series("Samsung", "Wind-Free Comfort", "R32",
    "https://klimaflow.de/katalog/samsung/W-F-COMFORT.pdf",
    [
      ["AR09TXFCAWKNEU", "AR09TXFCAWKXEU", [0.9, 2.5, 3.4], 3.2, 6.7, 4, 2.5, [820, 299, 215], [660, 475, 242]],
      ["AR12TXFCAWKNEU", "AR12TXFCAWKXEU", [0.9, 3.5, 4], 3.5, 6.5, 4, 3.5, [820, 299, 215], [660, 475, 242]],
      ["AR18TXFCAWKNEU", "AR18TXFCAWKXEU", [1.6, 5, 6.7], 6, 6.8, 3.8, 5, [1055, 299, 215], [880, 638, 310]],
      ["AR24TXFCAWKNEU", "AR24TXFCAWKXEU", [1.4, 6.5, 7.6], 7.4, 6.4, 3.8, 6.5, [1055, 299, 215], [880, 638, 310]],
    ],
  ),
];
