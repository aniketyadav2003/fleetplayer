import { defineConfig } from 'vite';
import { resolve } from 'path';
import dts from 'vite-plugin-dts';

export default defineConfig({
    build: {
        lib: {
            entry: resolve(__dirname, 'src/index.ts'),
            name: 'FleetPlayer',
            fileName: (format) => `fleetplayer.${format}.js`,
            formats: ['es', 'umd']
        },
        rollupOptions: {
            // Ensure to externalize deps that shouldn't be bundled into your library
            external: [],
            output: {
                globals: {
                    // Provide global variables to use in the UMD build for externalized deps
                },
            },
        },
        sourcemap: true,
        minify: 'terser',
    },
    plugins: [
        dts({
            insertTypesEntry: true,
        }),
    ],
});
