import { Encode_Sans } from 'next/font/google';

// One family: expanded and light for headings, normal width for text
export const encodeSans = Encode_Sans({
    axes: ['wdth'],
    subsets: ['latin', 'latin-ext'],
    variable: '--font-encode-sans',
});
