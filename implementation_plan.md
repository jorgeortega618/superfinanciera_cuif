# Search Interface for Superfinanciera Socrata API

This plan outlines the creation of a premium, Google-like web application to search for financial information of companies reporting to the Superfinanciera.

## Goal Description

Create a web application with a modern, Google-like search interface to query the Superfinanciera dataset (`mxk5-ce6w`). It must allow searching by entity name or entity code, look aesthetically premium (dark mode, glassmorphism, animations), and handle API rate limits appropriately.

## User Review Required

> [!IMPORTANT]
> - Socrata API (datos.gov.co) may limit anonymous requests (rate limiting). I will implement request throttling (debouncing) and local caching to minimize API calls, but for extensive production use, a Socrata App Token might be required later.
> - The dataset contains multiple rows per entity (different financial accounts like ACTIVO, PASIVO per date). I plan to display the results as a modern data grid / list of cards so users can see the distinct account values. 
> - I will use a Vite Vanilla JS setup for quick development and maximum control over the "premium" CSS styles requested.

## Proposed Changes

### Configuration and Setup

#### [NEW] `package.json`
- Minimal package definition to run `vite` as a local dev server.

#### [NEW] `index.html`
- Semantic HTML structure.
- Main search section centered (Google-like) that animates to the top when results are present.
- Container for search results and pagination.

#### [NEW] `style.css`
- Premium aesthetics: dark mode palette, glassmorphism effects for cards, modern typography (Google Fonts - Inter/Outfit).
- Smooth CSS transitions and micro-animations for interactions.

#### [NEW] `main.js`
- Logic to query `https://www.datos.gov.co/resource/mxk5-ce6w.json`.
- SoQL Query generation to search both `nombre_entidad` and `codigo_entidad`.
- Local query caching to respect API rate limits and avoid redundant requests.
- DOM manipulation to render financial records dynamically.

## Verification Plan

### Automated Tests
- The search function will be tested by running the dev server and querying known entities like "BANCO DE BOGOTA" or code "1".

### Manual Verification
- We will verify that the search bar smoothly transitions to the top upon searching.
- We will verify that the results look visually impressive (glassmorphism, vibrant accents).
- We will verify that the API rate limiting strategies (caching, submit throttling) are working as intended by monitoring the network tab.
