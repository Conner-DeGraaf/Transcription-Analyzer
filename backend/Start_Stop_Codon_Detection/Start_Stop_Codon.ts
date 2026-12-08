


/**
 * Finds the first start codon (AUG) and the first in-frame stop codon after it.
 * Expects mRNA = the output of transcribeCodingDNA / transcribeTemplateDNA.
 * @param mrna The uppercase mRNA string (A, C, G, U).
 * @returns start: index of the start codon's first base; stop: index of the stop codon's first base.
 * @throws No start codon (AUG) found.
 * @throws No stop codon found after the start codon.
 */


export function detectStartStop(mrna: string): {start: number; stop: number } {
    // If AUG is not found, throw an error
    const start = mrna.indexOf("AUG");
     if (start === -1) {
        throw new Error("No start codon (AUG) found.");
    }

    //following the start codon, search for the first stop codon (UAA, UAG, UGA) by walking 3 bases at a time (in-frame)
    for (let i = start + 3; i + 3 <= mrna.length; i += 3) {
        const codon = mrna.slice(i, i + 3);
        if (codon === "UAA" || codon === "UAG" || codon === "UGA") {
            return { start: start, stop: i };
        }
    
    }    

    throw new Error("No stop codon found after the start codon.");

}

/**
 * Finds every non-overlapping coding region (AUG ... in-frame stop) in an mRNA, left to right.
 * @param mrna The uppercase mRNA string (A, C, G, U).
 * @returns The coding regions as strings (AUG ... last sense codon, stop codon included).
 *          Empty array if there is no complete AUG...stop region.
 */

//https://www.geeksforgeeks.org/typescript/how-to-use-try-catch-and-finally-in-typescript/

export function findCodingRegions(mrna: string): string[] {
    const regions: string[] = [];
    let offset = 0;

    while (offset < mrna.length) {
        try {
            //https://www.xjavascript.com/blog/typescript-destructuring/#object-destructuring
            // instead of seperate result, start, stop variables, we can use object destructuring to assign the values  
            const { start, stop } = detectStartStop(mrna.slice(offset));
            //.push() adds to array
            // splice (num) vs (num1, num2). num tells splice where to stop after startinf from index 0. (num1, num2) tells splice where to start and end 
            regions.push(mrna.slice(offset + start, offset + stop + 3)); // include the start and stop codon in the region

            offset += stop + 3; // resume just after the stop codon
        } catch {
            break; // no more complete regions
        }
    }

    return regions;
}