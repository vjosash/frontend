// vite.config.js
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import shopify from "vite-plugin-shopify"
import pageReload from "vite-plugin-page-reload"
import cleanup from '@by-association-only/vite-plugin-shopify-clean'

export default defineConfig({
  build: {
    emptyOutDir: false
  },
  plugins: [
    shopify({
      // Root path to your Shopify theme directory (location of snippets, sections, templates, etc.)
      themeRoot: '../',
      // Front-end source code directory
      sourceCodeDir: './',
      // Front-end entry points directory
      entrypointsDir: './entrypoints',
      // Additional files to use as entry points (accepts an array of file paths or glob patterns)
      additionalEntrypoints: [],
      // Specifies the file name of the snippet that loads your assets
      snippetFile: 'vite-tag.liquid',
      // Specifies whether to append version numbers to your production-ready asset URLs in `snippetFile`
      versionNumbers: false
    }),
    cleanup(),
    vue({
      template: {
        transformAssetUrls: {
          base: null,
          includeAbsolute: false,
        },
      }
    }),
    pageReload("/tmp/theme.update"),
  ],
});