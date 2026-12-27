// @ts-check
import { writeFile } from 'node:fs/promises';
import { defineConfig } from 'astro/config';

const site = "https://lachlaneagling.com";

// https://astro.build/config
export default defineConfig({
	site,
	integrations: [{
		name: "sitemap",
		hooks: {
			"astro:build:done": async ({ pages, dir }) => {
				const urls = pages.map(({ pathname }) => {
					const url = new URL(pathname, site).href.replaceAll("&", "&amp;");
					return `  <url><loc>${url}</loc></url>`;
				});
				await writeFile(new URL("sitemap.xml", dir), [
					'<?xml version="1.0" encoding="UTF-8"?>',
					'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
					...urls,
					'</urlset>',
					'',
				].join("\n"));
			},
		},
	}],
	prefetch: {
		prefetchAll: true,
		defaultStrategy: "viewport",
	},
});
