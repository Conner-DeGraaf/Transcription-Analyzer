const CODON_TABLE: Readonly<Record<string, string>> = {
    UUU: "Phe", UUC: "Phe", UUA: "Leu", UUG: "Leu",
    UCU: "Ser", UCC: "Ser", UCA: "Ser", UCG: "Ser",
    UAU: "Tyr", UAC: "Tyr", UAA: "*", UAG: "*",
    UGU: "Cys", UGC: "Cys", UGA: "*", UGG: "Trp",

    CUU: "Leu", CUC: "Leu", CUA: "Leu", CUG: "Leu",
    CCU: "Pro", CCC: "Pro", CCA: "Pro", CCG: "Pro",
    CAU: "His", CAC: "His", CAA: "Gln", CAG: "Gln",
    CGU: "Arg", CGC: "Arg", CGA: "Arg", CGG: "Arg",

    AUU: "Ile", AUC: "Ile", AUA: "Ile", AUG: "Met",
    ACU: "Thr", ACC: "Thr", ACA: "Thr", ACG: "Thr",
    AAU: "Asn", AAC: "Asn", AAA: "Lys", AAG: "Lys",
    AGU: "Ser", AGC: "Ser", AGA: "Arg", AGG: "Arg",

    GUU: "Val", GUC: "Val", GUA: "Val", GUG: "Val",
    GCU: "Ala", GCC: "Ala", GCA: "Ala", GCG: "Ala",
    GAU: "Asp", GAC: "Asp", GAA: "Glu", GAG: "Glu",
    GGU: "Gly", GGC: "Gly", GGA: "Gly", GGG: "Gly",
};


function translateMRNA(mrna: string): string {
    const rna = mrna.trim().toUpperCase();

    if (rna.length === 0) {
        throw new Error("mRNA input cannot be empty.");
    }

    let aminoAcids = "";

    for (let i = 0; i < rna.length; i += 3) {
        const codon = rna.slice(i, i + 3);
        const aminoAcid = CODON_TABLE[codon];
        if (aminoAcid === " ") {
            break;
        }
        aminoAcids += aminoAcid;
    }
    return aminoAcids;
}

export { translateMRNA };