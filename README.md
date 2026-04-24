# Superfinanciera Financial Data Explorer 📊

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Vanilla JS](https://img.shields.io/badge/JavaScript-Vanilla-F7DF1E?logo=javascript&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-B73BFE?logo=vite&logoColor=FFD62E)
![CSS3](https://img.shields.io/badge/CSS3-Modern-1572B6?logo=css3&logoColor=white)

A modern, high-performance web application designed to query and visualize the financial reports of entities supervised by the **Superintendencia Financiera de Colombia**. Built with a focus on usability, clean architecture, and premium aesthetics, this tool provides an intuitive "Google-like" search experience alongside an advanced financial statement explorer.

## 🌟 Key Features

- **Blazing Fast Search**: Query entities by name or reporting code. Implements intelligent client-side caching (`localStorage`) with a customizable TTL to minimize API calls and avoid Socrata rate-limiting constraints.
- **Hierarchical NIIF/PUC Parsing**: Automatically parses raw financial account codes (e.g., `1` -> `11` -> `1105`) into a structured, collapsible tree view. By default, it presents a clean, high-level summary (up to the second level), allowing users to drill down into sub-accounts interactively.
- **Comparative Year-over-Year Analysis**: Consolidates historical financial data into a single, comprehensive comparative table. 
- **Advanced UX/UI Design**: 
  - **Premium Dark Mode**: Styled with glassmorphism elements, subtle micro-animations, and a highly polished color palette.
  - **Sticky Data Grids**: The comparative table features sticky headers and frozen initial columns (Account Code and Name) with custom shadow depth, ensuring context is never lost during horizontal scrolling.
- **Zero-Dependency Core**: The application logic and DOM manipulation are written in pure Vanilla JavaScript (ES6+), ensuring maximum performance and a minimal footprint.

## 🏗 Architecture & Tech Stack

This project is built using a lightweight, modern frontend stack:

- **Vite**: Used as the lightning-fast development server and production bundler.
- **Vanilla JavaScript (ESM)**: Handles asynchronous API requests (`fetch`), DOM manipulation, data structural grouping, and recursive tree building.
- **CSS3 / HTML5**: Utilizes modern layout techniques (`flexbox`, `grid`), CSS Variables for theming, and `position: sticky` for advanced table mechanics.
- **Socrata Open Data API**: Integrates directly with `datos.gov.co` (Dataset ID: `mxk5-ce6w`) utilizing **SoQL** (Socrata Query Language) for filtered and optimized payloads.

## 🚀 Getting Started

### Prerequisites

You need [Node.js](https://nodejs.org/) installed (version 18+ recommended) to run the Vite development server.

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/your-username/superfinanciera_cuif.git
   cd superfinanciera_cuif
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```

4. **Open your browser:**
   Navigate to `http://localhost:5173/` to see the application running.

## 🧠 Technical Highlights

### Intelligent Tree Builder
The application dynamically infers the financial structure without relying on hardcoded levels. It does this by evaluating code prefixes and zero-padding (e.g., matching `110505` to `110500`, `110000`, and `100000`). This ensures robust compatibility with various reporting standard variations in the Colombian financial sector.

### Performance Optimization
Financial datasets can be massive. To ensure smooth rendering:
- **API Request Debouncing & Optimization**: Uses `$limit=50000` combined with filtered `codigo_entidad` queries.
- **DOM Event Delegation**: Toggle listeners for the massive hierarchical tables are handled efficiently without memory leaks.
- **CSS Hardware Acceleration**: Animations and transitions utilize `transform` and `opacity` to maintain a strict 60fps rendering cycle.

## 🤝 Contributing

Contributions, issues, and feature requests are welcome! Feel free to check the [issues page](#) if you want to contribute.

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.

---
*Built with ❤️ for financial analysts and data enthusiasts.*
