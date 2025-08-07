document.addEventListener('DOMContentLoaded', () => {
    // URL del nuevo CSV publicado desde Google Sheets
    const CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQvQ74myyBum1lWhgvmNIUO5E5WtPNmlYYE8FQx2BEeULCrZN5PshS9f23fms97PgUvCxJFKN-HjZUD/pub?gid=1514981348&single=true&output=csv';

    // --- Mapa de estilos revisado con nueva paleta e iconos ---
    const TYPE_STYLES = {
        'inteligencia artificial': { color: '#2196F3', icon: 'fas fa-brain' },
        'imágenes': { color: '#FF9800', icon: 'fas fa-image' },
        'vídeos': { color: '#F44336', icon: 'fas fa-video' },
        'gamificación': { color: '#4CAF50', icon: 'fas fa-gamepad' },
        'diseño gráfico': { color: '#9C27B0', icon: 'fas fa-palette' },
        'presentaciones': { color: '#00BCD4', icon: 'fas fa-person-chalkboard' },
        'ofimática': { color: '#607D8B', icon: 'fas fa-file-word' },
        'actividades autocorregibles': { color: '#8BC34A', icon: 'fas fa-check-double' },
        'evaluación': { color: '#3F51B5', icon: 'fas fa-chart-bar' },
        'gestión de aula': { color: '#9E9E9E', icon: 'fas fa-users-viewfinder' },
        'organización': { color: '#795548', icon: 'fas fa-sitemap' },
        'idiomas': { color: '#E91E63', icon: 'fas fa-language' },
        'inglés': { color: '#E91E63', icon: 'fas fa-language' },
        'utilidades': { color: '#03A9F4', icon: 'fas fa-wrench' },
        'pizarra colaborativa': { color: '#FF5722', icon: 'fas fa-users' },
        'mapas mentales': { color: '#009688', icon: 'fas fa-project-diagram' },
        'líneas de tiempo': { color: '#FFC107', icon: 'fas fa-timeline' },
        'audio': { color: '#CDDC39', icon: 'fas fa-volume-up' },
        'lectura': { color: '#673AB7', icon: 'fas fa-book-open' },
        'cómic': { color: '#FFEB3B', icon: 'fas fa-comment-dots' },
        'seguridad': { color: '#33691E', icon: 'fas fa-shield-halved' },
        'programación': { color: '#263238', icon: 'fas fa-code' },
        'ciencias': { color: '#00796B', icon: 'fas fa-microscope' },
        'matemáticas': { color: '#C2185B', icon: 'fas fa-calculator' },
        'geografía': { color: '#512DA8', icon: 'fas fa-globe-americas' },
        'default': { color: '#BDBDBD', icon: 'fas fa-star' }
    };

    // El resto del código JavaScript permanece sin cambios...

    // Elementos del DOM
    const UIElements = {
        grid: document.getElementById('cardsGrid'),
        spinner: document.getElementById('spinner'),
        stats: document.getElementById('stats'),
        omittedSection: document.getElementById('omittedSection'),
        omittedList: document.getElementById('omittedList'),
        noResults: document.getElementById('noResults'),
        filterTipo: document.getElementById('filterTipo'),
        filterDepto: document.getElementById('filterDepto'),
        filterSearch: document.getElementById('filterSearch'),
        sortOrder: document.getElementById('sortOrder'),
        btnClear: document.getElementById('btnClear')
    };
    
    let allData = [];

    /**
     * Parsea texto en formato CSV, manejando comillas.
     */
    function parseCSV(text) {
        const rows = [];
        const lines = text.split('\n');
        for (const line of lines) {
            if (!line.trim()) continue;
            const cells = [];
            let current = '';
            let inQuotes = false;
            for (let i = 0; i < line.length; i++) {
                const char = line[i];
                if (char === '"' && line[i + 1] === '"') {
                    current += '"';
                    i++;
                } else if (char === '"') {
                    inQuotes = !inQuotes;
                } else if (char === ',' && !inQuotes) {
                    cells.push(current.trim());
                    current = '';
                } else {
                    current += char;
                }
            }
            cells.push(current.trim());
            rows.push(cells);
        }
        return rows;
    }
    
    /**
     * Procesa las filas del CSV, valida y gestiona duplicados.
     */
    function parseRows(rows) {
        const headers = rows.shift().map(h => h.trim().toLowerCase());
        const col = (name) => headers.findIndex(h => h.includes(name.toLowerCase()));

        const idx = {
            id: col("id"),
            titulo: col("título"),
            descripcion: col("descripción"),
            tipo: col("tipo"),
            depto: col("departamento"),
            enlace: col("enlace")
        };

        const dataMap = new Map();
        const omitted = [];

        for (let i = 0; i < rows.length; i++) {
            const r = rows[i];
            if (r.length < Math.max(...Object.values(idx)) + 1 || r.every(c => c.trim() === '')) continue;
            
            const pill = parseInt(r[idx.id], 10);
            const titulo = r[idx.titulo]?.trim();
            const descripcion = r[idx.descripcion]?.trim();
            const tipo = r[idx.tipo]?.trim();
            const depto = r[idx.depto]?.trim();
            const url = r[idx.enlace]?.trim();

            const info = `${titulo ? `<strong>${titulo}</strong><br>` : ''}${descripcion || 'Sin información adicional.'}`;

            const errors = [];
            if (isNaN(pill)) errors.push('Id inválido');
            if (!tipo) errors.push('Tipo vacío');
            if (!depto) errors.push('Departamento vacío');
            if (!url || !/^https?:\/\/\S+$/i.test(url)) errors.push('URL inválida');
            
            const fecha = new Date();

            if (errors.length > 0) {
                omitted.push(`Fila ${i + 2}: ${r.join(', ')} -> Errores: ${errors.join(', ')}`);
                continue;
            }
            
            const newItem = { pill, tipo, depto, url, fecha, info };

            if (dataMap.has(url)) {
                omitted.push(`URL duplicada (id ${pill}). Se conserva el primer registro encontrado.`);
            } else {
                dataMap.set(url, newItem);
            }
        }

        return [Array.from(dataMap.values()), omitted];
    }
    
    /**
     * Popula los filtros desplegables.
     */
    function renderFilters(items) {
        const tipoSet = new Set();
        const deptoSet = new Set();
        items.forEach(r => {
            r.tipo.split(',').forEach(t => tipoSet.add(t.trim()));
            r.depto.split(',').forEach(d => deptoSet.add(d.trim()));
        });
        
        const populateSelect = (element, options) => {
            const sortedOptions = Array.from(options).sort((a, b) => a.localeCompare(b));
            element.innerHTML = `<option value="">Todos</option>` + sortedOptions.map(o => `<option value="${o}">${o}</option>`).join('');
        };
        
        populateSelect(UIElements.filterTipo, tipoSet);
        populateSelect(UIElements.filterDepto, deptoSet);
    }
    
    /**
     * Renderiza las tarjetas de recursos en el grid.
     */
    function renderCards(items) {
        UIElements.grid.innerHTML = '';
        if (items.length === 0) {
            UIElements.noResults.classList.remove('hidden');
            return;
        }
        UIElements.noResults.classList.add('hidden');
        
        items.forEach(r => {
            const f = r.fecha.toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' });
            
            // --- Lógica para obtener color e icono ---
            const mainType = r.tipo.split(',')[0].trim().toLowerCase();
            const style = TYPE_STYLES[mainType] || TYPE_STYLES['default'];
            
            const card = document.createElement('div');
            card.className = 'card';
            card.style.borderColor = style.color; // Aplicar color al borde superior
            
            card.innerHTML = `
                <div>
                    <div class="card-header">
                        <i class="${style.icon} card-icon" style="color: ${style.color};"></i>
                        <h4>Píldora Nº ${String(r.pill).padStart(3, '0')}</h4>
                    </div>
                    <p>${r.info || 'Sin información adicional.'}</p>
                    <hr style="border: 0; border-top: 1px solid #eee; margin: 0.8rem 0;">
                    <p><strong>Tipo:</strong> ${r.tipo}</p>
                    <p><strong>Departamento:</strong> ${r.depto}</p>
                </div>
                <a href="${r.url}" target="_blank" rel="noopener noreferrer">Ver recurso</a>
            `;
            UIElements.grid.appendChild(card);
        });
    }
    
    /**
     * Aplica los filtros y la ordenación seleccionados.
     */
    function updateView() {
        const selectedTipo = UIElements.filterTipo.value;
        const selectedDepto = UIElements.filterDepto.value;
        const search = UIElements.filterSearch.value.toLowerCase().trim();
        const sortValue = UIElements.sortOrder.value;
        
        let filteredData = allData.filter(r => {
            const matchesTipo = !selectedTipo || r.tipo.split(',').map(t => t.trim()).includes(selectedTipo);
            const matchesDepto = !selectedDepto || r.depto.split(',').map(d => d.trim()).includes(selectedDepto);
            const matchesSearch = !search ||
                r.pill.toString().includes(search) ||
                r.tipo.toLowerCase().includes(search) ||
                r.depto.toLowerCase().includes(search) ||
                (r.info && r.info.toLowerCase().includes(search));
            
            return matchesTipo && matchesDepto && matchesSearch;
        });

        switch (sortValue) {
            case 'newest':
                filteredData.sort((a, b) => b.fecha - a.fecha);
                break;
            case 'oldest':
                filteredData.sort((a, b) => a.fecha - b.fecha);
                break;
            case 'pill_asc':
                filteredData.sort((a, b) => a.pill - b.pill);
                break;
            case 'pill_desc':
                filteredData.sort((a, b) => b.pill - a.pill);
                break;
        }
        
        renderCards(filteredData);
    }
    
    /**
     * Función principal asíncrona que inicia la aplicación.
     */
    async function main() {
        try {
            UIElements.spinner.classList.remove('hidden');
            const response = await fetch(CSV_URL);
            if (!response.ok) {
                throw new Error(`Error al cargar el CSV: ${response.statusText}`);
            }
            const csvText = await response.text();
            const rawRows = parseCSV(csvText);
            const [validData, omittedRows] = parseRows(rawRows);
            
            allData = validData;
            
            const uniquePills = new Set(validData.map(r => r.pill)).size;
            UIElements.stats.textContent = `${validData.length} recursos válidos | ${uniquePills} píldoras distintas publicadas.`;
            
            renderFilters(allData);
            
            UIElements.spinner.classList.add('hidden');
            
            updateView(); // Primera renderización

            // Configurar Listeners
            UIElements.filterTipo.onchange = updateView;
            UIElements.filterDepto.onchange = updateView;
            UIElements.sortOrder.onchange = updateView;
            UIElements.filterSearch.oninput = updateView;

            UIElements.btnClear.onclick = () => {
                UIElements.filterTipo.value = '';
                UIElements.filterDepto.value = '';
                UIElements.filterSearch.value = '';
                UIElements.sortOrder.value = 'newest';
                updateView();
            };

            if (omittedRows.length > 0) {
                UIElements.omittedSection.classList.remove('hidden');
                UIElements.omittedList.innerHTML = omittedRows.map(msg => `<li>${msg}</li>`).join('');
            }

        } catch (error) {
            UIElements.spinner.classList.add('hidden');
            UIElements.grid.innerHTML = `<p class="error">Error fatal al cargar los datos: ${error.message}. Revisa la URL del CSV y la conexión.</p>`;
            console.error(error);
        }
    }

    // Iniciar la aplicación
    main();
});