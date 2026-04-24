const API_URL = 'https://www.datos.gov.co/resource/mxk5-ce6w.json';
const CACHE_KEY_PREFIX = 'superfinanciera_search_';
const CACHE_TTL = 1000 * 60 * 60; // 1 hour

// DOM Elements
const searchForm = document.getElementById('searchForm');
const searchInput = document.getElementById('searchInput');
const searchContainer = document.getElementById('searchContainer');
const loadingIndicator = document.getElementById('loadingIndicator');
const resultsContainer = document.getElementById('resultsContainer');
const resultsGrid = document.getElementById('resultsGrid');
const resultsCount = document.getElementById('resultsCount');
const errorContainer = document.getElementById('errorContainer');
const errorMessage = document.getElementById('errorMessage');
const pagination = document.getElementById('pagination');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const pageInfo = document.getElementById('pageInfo');

// Detail Elements
const detailContainer = document.getElementById('detailContainer');
const backBtn = document.getElementById('backBtn');
const detailTitle = document.getElementById('detailTitle');
const detailSubtitle = document.getElementById('detailSubtitle');
const detailBody = document.getElementById('detailBody');

// State
let currentPage = 1;
const PAGE_SIZE = 12;
let currentQuery = '';
let currentResults = [];

// Formatter for currency (COP)
const currencyFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0
});

// Event Listeners
searchForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const query = searchInput.value.trim();
  if (!query) return;
  
  currentQuery = query;
  currentPage = 1;
  await performSearch(query);
});

prevBtn.addEventListener('click', () => {
  if (currentPage > 1) {
    currentPage--;
    renderResultsPage();
  }
});

nextBtn.addEventListener('click', () => {
  const maxPage = Math.ceil(currentResults.length / PAGE_SIZE);
  if (currentPage < maxPage) {
    currentPage++;
    renderResultsPage();
  }
});

backBtn.addEventListener('click', () => {
  detailContainer.classList.add('hidden');
  searchContainer.classList.remove('hidden');
  if (currentResults.length > 0) {
    resultsContainer.classList.remove('hidden');
  }
});

/**
 * Perform Search with caching and debouncing
 */
async function performSearch(query) {
  hideError();
  hideResults();
  showLoading();
  searchContainer.classList.add('has-results');
  
  try {
    // 1. Check Cache
    const cacheKey = `${CACHE_KEY_PREFIX}${query.toLowerCase()}`;
    const cachedDataStr = localStorage.getItem(cacheKey);
    
    if (cachedDataStr) {
      const cachedData = JSON.parse(cachedDataStr);
      if (Date.now() - cachedData.timestamp < CACHE_TTL) {
        console.log('Serving from cache');
        currentResults = processData(cachedData.data);
        renderResultsPage();
        return;
      } else {
        localStorage.removeItem(cacheKey); // Expired
      }
    }

    // 2. Fetch from API
    // Ensure string is upper cased for exact matching or like matching
    const upperQuery = query.toUpperCase();
    
    // Socrata SOQL query
    // If it's a number, it might be a code
    const isCode = !isNaN(upperQuery);
    
    let soqlWhere = `$where=upper(nombre_entidad) like '%25${encodeURIComponent(upperQuery)}%25'`;
    if (isCode) {
       soqlWhere += ` OR codigo_entidad = '${upperQuery}'`;
    }
    
    // We limit to 1000 to avoid huge payloads.
    const url = `${API_URL}?${soqlWhere}&$limit=1000`;
    
    const response = await fetch(url);
    
    if (response.status === 429) {
      throw new Error('Demasiadas consultas. Por favor, intenta de nuevo más tarde (límite de la API).');
    }
    
    if (!response.ok) {
      throw new Error('Error al conectar con los servidores de datos.gov.co');
    }
    
    const data = await response.json();
    
    // Save to cache
    localStorage.setItem(cacheKey, JSON.stringify({
      timestamp: Date.now(),
      data: data
    }));
    
    currentResults = processData(data);
    renderResultsPage();
    
  } catch (error) {
    console.error(error);
    showError(error.message || 'Ocurrió un error inesperado al buscar la información.');
    // Remove the has-results class if there was an error and no previous results
    if (currentResults.length === 0) {
      searchContainer.classList.remove('has-results');
    }
  } finally {
    hideLoading();
  }
}

/**
 * Group data by entity code to show as single cards,
 * since the dataset returns multiple rows per entity for different accounts.
 */
function processData(rawData) {
  const grouped = {};
  
  rawData.forEach(row => {
    const code = row.codigo_entidad;
    if (!grouped[code]) {
      grouped[code] = {
        code: code,
        name: row.nombre_entidad,
        tipo_entidad: row.tipo_entidad,
        fecha_corte: row.fecha_corte,
        accounts: []
      };
    }
    
    // Adding accounts if they have names and values
    // Looking for keys that might contain financial values or account names
    // The schema depends on exact columns, typically 'nombre_cuenta' or 'saldo' etc.
    // In mxk5-ce6w typically we have 'codigo_cuenta', 'nombre_cuenta', 'saldo' or similar.
    
    const accountInfo = {
      name: row.nombre_cuenta || row.cuenta || 'Cuenta sin nombre',
      value: row.saldo || row.valor || row.monto || '0'
    };
    
    // Try to avoid duplicates
    const exists = grouped[code].accounts.find(a => a.name === accountInfo.name);
    if (!exists && (row.nombre_cuenta || row.cuenta || row.saldo || row.valor)) {
        grouped[code].accounts.push(accountInfo);
    }
  });
  
  // Transform to array
  return Object.values(grouped);
}

/**
 * Render results for current page
 */
function renderResultsPage() {
  resultsGrid.innerHTML = '';
  
  if (currentResults.length === 0) {
    showError('No se encontraron resultados para la búsqueda.');
    hideResults();
    return;
  }
  
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const endIndex = Math.min(startIndex + PAGE_SIZE, currentResults.length);
  const pageItems = currentResults.slice(startIndex, endIndex);
  
  pageItems.forEach(item => {
    const card = document.createElement('div');
    card.className = 'result-card';
    
    let accountsHtml = '';
    if (item.accounts.length > 0) {
      accountsHtml = item.accounts.slice(0, 5).map(acc => {
        // Try to format as currency if it's a number
        let formattedValue = acc.value;
        if (!isNaN(acc.value) && acc.value !== '0') {
           formattedValue = currencyFormatter.format(parseFloat(acc.value));
        }
        
        return `
          <div class="data-row">
            <span class="data-label">${acc.name}</span>
            <span class="data-value ${parseFloat(acc.value) > 0 ? 'value-highlight' : ''}">${formattedValue}</span>
          </div>
        `;
      }).join('');
      
      if (item.accounts.length > 5) {
        accountsHtml += `
          <div class="data-row">
            <span class="data-label" style="font-style: italic;">+ ${item.accounts.length - 5} cuentas más...</span>
          </div>
        `;
      }
    } else {
       accountsHtml = '<div class="data-row"><span class="data-label">Sin información de cuentas detallada</span></div>';
    }
    
    // Parse date if available
    let formattedDate = item.fecha_corte ? new Date(item.fecha_corte).toLocaleDateString('es-CO') : 'No especificada';
    
    card.innerHTML = `
      <div class="card-header">
        <h3 class="entity-name">${item.name || 'Entidad Desconocida'}</h3>
        <span class="entity-code">${item.code}</span>
      </div>
      <div class="card-body">
        <div class="data-row">
          <span class="data-label">Tipo Entidad:</span>
          <span class="data-value">${item.tipo_entidad || 'N/A'}</span>
        </div>
        <div class="data-row">
          <span class="data-label">Fecha de corte:</span>
          <span class="data-value">${formattedDate}</span>
        </div>
        <hr style="border: 0; border-top: 1px solid rgba(255,255,255,0.1); margin: 0.5rem 0;">
        ${accountsHtml}
      </div>
    `;
    
    card.addEventListener('click', () => showEntityDetails(item.code, item.name, item.tipo_entidad));
    resultsGrid.appendChild(card);
  });
  
  resultsCount.textContent = `${currentResults.length} entidades encontradas`;
  
  // Update pagination
  const maxPage = Math.ceil(currentResults.length / PAGE_SIZE);
  pageInfo.textContent = `Página ${currentPage} de ${maxPage}`;
  
  prevBtn.disabled = currentPage === 1;
  nextBtn.disabled = currentPage === maxPage;
  
  if (currentResults.length > PAGE_SIZE) {
    pagination.classList.remove('hidden');
  } else {
    pagination.classList.add('hidden');
  }
  
  resultsContainer.classList.remove('hidden');
}

/**
 * Show Entity Details Full Page
 */
async function showEntityDetails(code, name, type) {
  // Hide search and results
  searchContainer.classList.add('hidden');
  resultsContainer.classList.add('hidden');
  
  detailTitle.textContent = name || 'Entidad Desconocida';
  detailSubtitle.textContent = `Código: ${code} | Tipo: ${type || 'N/A'}`;
  detailBody.innerHTML = '<div class="spinner" style="margin: 3rem auto;"></div><p style="text-align: center;">Cargando estados financieros...</p>';
  detailContainer.classList.remove('hidden');

  try {
    const url = `${API_URL}?codigo_entidad=${code}&$limit=50000`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('Error al cargar detalles');
    const data = await response.json();
    
    if (data.length === 0) {
      detailBody.innerHTML = '<p style="text-align:center; padding: 2rem;">No hay detalles disponibles para esta entidad.</p>';
      return;
    }

    // Group by Year
    const byYear = {};
    data.forEach(row => {
      if (!row.fecha_corte) return;
      const date = new Date(row.fecha_corte);
      const year = date.getFullYear();
      if (!byYear[year]) {
        byYear[year] = [];
      }
      byYear[year].push(row);
    });

    const years = Object.keys(byYear).sort((a, b) => b - a); // descending years

    // 1. Pick oldest date for each year
    const selectedDataByYear = {};
    years.forEach(year => {
      const yearData = byYear[year];
      let oldestDate = null;
      let oldestTime = Infinity;
      yearData.forEach(row => {
        const time = new Date(row.fecha_corte).getTime();
        if (time < oldestTime) {
          oldestTime = time;
          oldestDate = row.fecha_corte;
        }
      });
      selectedDataByYear[year] = yearData.filter(row => row.fecha_corte === oldestDate);
    });

    // 2. Consolidate accounts
    const consolidatedAccounts = {};
    years.forEach(year => {
      selectedDataByYear[year].forEach(row => {
        let cCode = row.codigo_cuenta || row.cuenta || row.codigo || 'N/A';
        const cName = row.nombre_cuenta || row.nombre || 'Sin Nombre';
        const valor = row.saldo || row.valor || row.monto || '0';
        
        cCode = cCode.trim();
        if (!consolidatedAccounts[cCode]) {
          consolidatedAccounts[cCode] = {
            name: cName,
            values: {}
          };
        }
        // Save the value for this year (only the first one we see if there are duplicates)
        if (consolidatedAccounts[cCode].values[year] === undefined) {
           consolidatedAccounts[cCode].values[year] = valor;
        }
      });
    });

    const sortedCodes = Object.keys(consolidatedAccounts).sort((a, b) => a.localeCompare(b));
    const codesSet = new Set(sortedCodes);

    // Calculate hierarchy (parents and children)
    const childrenMap = {};
    const accountLevel = {};
    const accountParent = {};

    sortedCodes.forEach(code => {
      childrenMap[code] = [];
      accountLevel[code] = 0;
    });

    sortedCodes.forEach(code => {
      let sig = code.replace(/0+$/, '');
      let parentCode = null;

      // Try zero-padded parents first
      for (let len = sig.length - 1; len > 0; len--) {
        let parentSig = sig.substring(0, len);
        let potentialParent = parentSig.padEnd(code.length, '0');
        if (codesSet.has(potentialParent)) {
          parentCode = potentialParent;
          break;
        }
      }
      
      // If no zero-padded parent, try direct prefixes
      if (!parentCode) {
        for (let len = code.length - 1; len > 0; len--) {
          let potentialParent = code.substring(0, len);
          if (codesSet.has(potentialParent)) {
            parentCode = potentialParent;
            break;
          }
        }
      }

      if (parentCode && parentCode !== code) {
        accountParent[code] = parentCode;
        childrenMap[parentCode].push(code);
      }
    });

    // Calculate levels based on parents
    sortedCodes.forEach(code => {
      let level = 0;
      let curr = code;
      while (accountParent[curr]) {
        level++;
        curr = accountParent[curr];
        if (level > 20) break; // prevent infinite loops
      }
      accountLevel[code] = level;
    });

    // 4. Build Table Rows function
    const buildRowsForCategory = (codesFilterFunc) => {
      let rows = '';
      const filteredCodes = sortedCodes.filter(codesFilterFunc);
      
      filteredCodes.forEach(code => {
        const acc = consolidatedAccounts[code];
        const level = accountLevel[code];
        const parent = accountParent[code] || '';
        const hasChildren = childrenMap[code].length > 0;
        
        let rowClass = `account-row level-${level}`;
        let isExpanded = false;
        
        if (hasChildren) {
          rowClass += ' has-children';
          if (level < 1) {
            rowClass += ' expanded';
            isExpanded = true;
          }
        }
        
        if (level > 1) {
          rowClass += ' hidden-row';
        }
        
        // Indentation and icon
        const paddingLeft = 1.0 + (level * 1.5); // rem
        const iconStr = isExpanded ? '▼' : '▶';
        const iconHtml = hasChildren 
          ? `<span class="toggle-icon">${iconStr}</span>` 
          : `<span class="toggle-icon empty"></span>`;

        rows += `<tr class="${rowClass}" data-id="${code}" data-parent="${parent}">
          <td style="padding-left: ${paddingLeft}rem" title="${code}">${iconHtml} ${code}</td>
          <td>${acc.name}</td>`;
        
        years.forEach(year => {
          const rawVal = acc.values[year];
          let displayVal = '-';
          let isHighlight = false;

          if (rawVal !== undefined) {
             const floatVal = parseFloat(rawVal);
             if (!isNaN(floatVal)) {
               if (floatVal > 0) isHighlight = true;
               displayVal = currencyFormatter.format(floatVal);
             } else {
               displayVal = rawVal;
             }
          }
          
          rows += `<td class="value-cell ${isHighlight ? 'value-highlight' : ''}">${displayVal}</td>`;
        });
        
        rows += `</tr>`;
      });
      return rows;
    };

    // Categorize
    // Balance General: Starts with 1, 2, 3
    // Estado Resultados: Starts with 4, 5, 6, 7
    // Otros: Starts with 8, 9, etc.
    const isBalance = (c) => ['1','2','3'].includes(c.charAt(0));
    const isResultados = (c) => ['4','5','6','7'].includes(c.charAt(0));
    const isOtros = (c) => !isBalance(c) && !isResultados(c);

    const balanceRows = buildRowsForCategory(isBalance);
    const resultadosRows = buildRowsForCategory(isResultados);
    const otrosRows = buildRowsForCategory(isOtros);

    let tableHeaders = `<th>Cód. Cuenta</th><th>Nombre Cuenta</th>`;
    years.forEach(year => {
       tableHeaders += `<th style="text-align: right;">${year}</th>`;
    });

    const buildSection = (title, rows) => {
      if (!rows) return '';
      return `
        <div class="category-header">
          <h3>${title}</h3>
        </div>
        <div class="year-section top-scrollbar">
          <table class="report-table">
            <thead>
              <tr>${tableHeaders}</tr>
            </thead>
            <tbody>
              ${rows}
            </tbody>
          </table>
        </div>
      `;
    };

    let htmlOutput = buildSection('Balance General (Activo, Pasivo, Patrimonio)', balanceRows)
                   + buildSection('Estado de Resultados (Ingresos, Gastos, Costos)', resultadosRows)
                   + buildSection('Cuentas de Orden / Otros', otrosRows);

    if (sortedCodes.length === 0) {
       htmlOutput = '<p style="text-align:center;">No hay información financiera estructurada con fecha de corte.</p>';
    }

    detailBody.innerHTML = htmlOutput;

    // Attach Toggle Listeners
    const toggleRows = detailBody.querySelectorAll('.has-children');
    toggleRows.forEach(row => {
      row.addEventListener('click', function(e) {
        // Prevent click if clicking on the table cells themselves (only toggle on code cell)
        if (e.target.closest('td') && e.target.closest('td').cellIndex > 1) return;
        
        const id = this.getAttribute('data-id');
        const isExpanded = this.classList.contains('expanded');
        
        if (isExpanded) {
          this.classList.remove('expanded');
          this.querySelector('.toggle-icon').textContent = '▶';
          hideChildren(id);
        } else {
          this.classList.add('expanded');
          this.querySelector('.toggle-icon').textContent = '▼';
          showChildren(id);
        }
      });
    });

    function hideChildren(parentId) {
      const children = detailBody.querySelectorAll(`tr[data-parent="${parentId}"]`);
      children.forEach(child => {
        child.classList.add('hidden-row');
        // If this child is also a parent, recursively hide its children to maintain state logic
        const childId = child.getAttribute('data-id');
        if (child.classList.contains('has-children')) {
          hideChildren(childId);
        }
      });
    }

    function showChildren(parentId) {
      const children = detailBody.querySelectorAll(`tr[data-parent="${parentId}"]`);
      children.forEach(child => {
        child.classList.remove('hidden-row');
        // If this child is expanded, recursively show its children
        const childId = child.getAttribute('data-id');
        if (child.classList.contains('has-children') && child.classList.contains('expanded')) {
          showChildren(childId);
        }
      });
    }

  } catch (error) {
    detailBody.innerHTML = `<div class="error-container" style="display: flex;">
      <p>Error: ${error.message}</p>
    </div>`;
  }
}

// UI Helpers
function showLoading() {
  loadingIndicator.classList.remove('hidden');
}

function hideLoading() {
  loadingIndicator.classList.add('hidden');
}

function showError(msg) {
  errorMessage.textContent = msg;
  errorContainer.classList.remove('hidden');
}

function hideError() {
  errorContainer.classList.add('hidden');
}

function hideResults() {
  resultsContainer.classList.add('hidden');
}
