/** @type {import('tailwindcss').Config} */
import colors from 'tailwindcss/colors';

export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                // Keep the original color palette
                indigo: colors.indigo,
                slate: colors.slate,
                violet: colors.violet,
                rose: colors.rose,
                amber: colors.amber,
                teal: colors.teal,
                emerald: colors.emerald,
                zinc: colors.zinc,
                fuchsia: colors.fuchsia,
                red: colors.red,
                orange: colors.orange,
            },
            fontFamily: {
                serif: ['Playfair Display', 'serif'],
                sans: ['Manrope', 'sans-serif'],
                logo: ['Playfair Display', 'serif'],
            }
        },
        borderRadius: {
            'xl': '1.5rem',
            '2xl': '2rem',
            '3xl': '3rem',
        }
    },
    plugins: [],
}