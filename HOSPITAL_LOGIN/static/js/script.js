// static/js/script.js

document.addEventListener('DOMContentLoaded', () => {
    // Solo si estamos en el dashboard
    if (document.querySelector('.dashboard-layout')) {
        loadPacientes();
        loadAnaliticas();
        setupModal();
    }
});

// --- Función para Alternar Secciones ---
window.showSection = function(sectionId) {
    document.querySelectorAll('.active-section').forEach(s => s.classList.remove('active-section'));
    document.querySelectorAll('.hidden-section').forEach(s => s.classList.remove('hidden-section'));
    
    const targetSection = document.getElementById(sectionId);
    if (targetSection) {
        targetSection.classList.add('active-section');
        targetSection.classList.remove('hidden-section');
    }
};

// --- Carga de Pacientes Asignados ---
async function loadPacientes() {
    const tableBody = document.querySelector('#pacientes-table tbody');
    tableBody.innerHTML = '<tr><td colspan="5">Cargando pacientes...</td></tr>';

    try {
        const response = await fetch('/api/pacientes');
        if (!response.ok) throw new Error('Error al cargar pacientes');
        
        const pacientes = await response.json();
        tableBody.innerHTML = ''; 

        pacientes.forEach(p => {
            const row = tableBody.insertRow();
            row.insertCell().textContent = p.paciente_id;
            row.insertCell().textContent = p.nombre;
            // Cálculo simple de edad (asumiendo que la fecha de nacimiento es un string)
            const edad = new Date().getFullYear() - new Date(p.fecha_nacimiento).getFullYear();
            row.insertCell().textContent = `${edad} años`;
            row.insertCell().textContent = p.diagnostico_principal || 'N/A';
            
            const actionCell = row.insertCell();
            const btn = document.createElement('button');
            btn.textContent = 'Ver Detalle';
            btn.classList.add('btn-secondary');
            btn.onclick = () => showPacienteDetail(p.paciente_id);
            actionCell.appendChild(btn);
        });

    } catch (error) {
        console.error("Error al cargar pacientes:", error);
        tableBody.innerHTML = '<tr><td colspan="5" class="error-message">No se pudieron cargar los datos de pacientes.</td></tr>';
    }
}

// --- Detalle del Paciente (Modal) ---
async function showPacienteDetail(pacienteId) {
    const modal = document.getElementById('detalle-modal');
    modal.style.display = 'block';

    const nombreElement = document.getElementById('modal-paciente-nombre');
    const idElement = document.getElementById('modal-paciente-id');
    const diagList = document.getElementById('modal-diagnosticos-list');
    const tratList = document.getElementById('modal-tratamientos-list');
    const pruebasList = document.getElementById('modal-pruebas-list');

    nombreElement.textContent = 'Cargando...';
    idElement.textContent = pacienteId;
    diagList.innerHTML = tratList.innerHTML = pruebasList.innerHTML = '<li>Cargando...</li>';

    try {
        const response = await fetch(`/api/paciente/${pacienteId}`);
        if (!response.ok) throw new Error('Error al cargar detalle');
        
        const data = await response.json();
        
        nombreElement.textContent = `Detalle de ${data.paciente.nombre}`;
        diagList.innerHTML = data.diagnosticos.map(d => `<li>${d.diagnostico_texto} (${d.gravedad}, ${d.fecha_registro})</li>`).join('');
        tratList.innerHTML = data.tratamientos.map(t => `<li>${t.tipo_tratamiento} (${t.dosis}, ${t.medicamento})</li>`).join('');
        pruebasList.innerHTML = data.pruebas.map(p => `<li>${p.nombre_prueba} (${p.estado}, ${p.fecha_programada})</li>`).join('');

    } catch (error) {
        nombreElement.textContent = 'Error al cargar detalles';
        console.error("Error al cargar el detalle del paciente:", error);
    }
}

// Configuración del Modal
function setupModal() {
    const modal = document.getElementById('detalle-modal');
    const closeBtn = document.querySelector('.close-button');
    
    closeBtn.onclick = () => modal.style.display = 'none';
    window.onclick = (event) => {
        if (event.target == modal) {
            modal.style.display = 'none';
        }
    };
}

// --- Carga de Analíticas (IA y Big Data) ---
async function loadAnaliticas() {
    try {
        const response = await fetch('/api/analiticas');
        if (!response.ok) throw new Error('Error al cargar analíticas');
        
        const data = await response.json();
        
        // GRÁFICA 1: Diagnósticos más Comunes (BIG DATA)
        const diagCtx = document.getElementById('diagnosticos-chart').getContext('2d');
        new Chart(diagCtx, {
            type: 'bar',
            data: {
                labels: Object.keys(data.diagnosticos),
                datasets: [{
                    label: 'Número de Pacientes',
                    data: Object.values(data.diagnosticos),
                    backgroundColor: '#007bff',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                scales: { y: { beginAtZero: true } }
            }
        });

        // GRÁFICA 2: Riesgo de Reingreso (IA SIMULACIÓN)
        const riesgoCtx = document.getElementById('riesgo-chart').getContext('2d');
        new Chart(riesgoCtx, {
            type: 'pie',
            data: {
                labels: Object.keys(data.riesgo_reingreso),
                datasets: [{
                    data: Object.values(data.riesgo_reingreso),
                    backgroundColor: [
                        '#28a745', // Bajo (Verde)
                        '#ffc107', // Medio (Amarillo)
                        '#dc3545'  // Alto (Rojo)
                    ],
                }]
            },
            options: {
                responsive: true,
                plugins: { legend: { position: 'top' } }
            }
        });

    } catch (error) {
        console.error("Error al cargar analíticas:", error);
        document.getElementById('analiticas').innerHTML = '<p class="error-message">Error al mostrar gráficas.</p>';
    }
}