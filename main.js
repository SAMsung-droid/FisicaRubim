document.addEventListener('DOMContentLoaded', () => {
    // State management
    let state = {
        unit: 'ms',
        cars: [],
        currentTime: 0,
        isSimulating: false,
        chart: null,
        animationFrame: null,
        colors: ['#6366f1', '#ec4899', '#0ea5e9', '#f59e0b', '#10b981'],
        cities: [
            { id: 'A', pos: 0, label: 'Cidade A' },
            { id: 'B', pos: 100, label: 'Cidade B' },
            { id: 'C', pos: 200, label: 'Cidade C' },
            { id: 'D', pos: 300, label: 'Cidade D' }
        ],
        pairDistances: {},
        pairMetDuringRun: new Set(),
        questions: [
            { q: "Um carro em MRU percorre 150m em 5s. Qual sua velocidade?", options: ["20 m/s", "30 m/s", "15 m/s", "10 m/s"], correct: 1 },
            { q: "No MRU, a aceleração é sempre:", options: ["Positiva", "Negativa", "Variável", "Nula"], correct: 3 },
            { q: "Se a velocidade de um objeto é negativa, o movimento é classificado como:", options: ["Progressivo", "Retrógrado", "Acelerado", "Retardado"], correct: 1 },
            { q: "Qual a função horária da posição no MRU?", options: ["S = S₀ + vt", "V = V₀ + at", "S = vt²", "S = S₀ + at²"], correct: 0 },
            { q: "Um objeto sai da posição 20m e chega na posição 100m em 4s. Qual sua velocidade?", options: ["25 m/s", "20 m/s", "15 m/s", "30 m/s"], correct: 1 },
            { q: "O gráfico da posição pelo tempo (S x t) no MRU é uma:", options: ["Parábola", "Círculo", "Reta inclinada", "Reta vertical"], correct: 2 },
            { q: "Se um carro viaja a 72 km/h, qual sua velocidade em m/s?", options: ["10 m/s", "20 m/s", "25 m/s", "15 m/s"], correct: 1 },
            { q: "No gráfico V x t do MRU, a área sob a reta representa:", options: ["A aceleração", "A velocidade", "O deslocamento", "O tempo"], correct: 2 },
            { q: "Se um móvel está em repouso em relação a um referencial, sua velocidade é:", options: ["Infinita", "Positiva", "Negativa", "Zero"], correct: 3 },
            { q: "O que significa dizer que um movimento é uniforme?", options: ["Trajetória reta", "Velocidade constante", "Aceleração constante", "Sempre no mesmo sentido"], correct: 1 }
        ],
        usedQuestions: [],
        lastLoggedMeetings: []
    };

    // DOM Elements
    const getEl = (id) => document.getElementById(id);
    const carsList = getEl('cars-list');
    const citiesConfig = getEl('cities-config');
    const btnAddCar = getEl('btn-add-car');
    const btnSimulate = getEl('btn-simulate');
    const btnReset = getEl('btn-reset');
    const unitMsBtn = getEl('unit-ms');
    const unitKmhBtn = getEl('unit-kmh');
    const carsVisualLayer = getEl('cars-visual-layer');
    const multiStats = getEl('multi-stats');
    const quizContent = getEl('quiz-content');
    const btnGenerateQuestion = getEl('btn-generate-question');

    // AI Quiz Logic
    const generateQuestion = () => {
        if (state.usedQuestions.length === state.questions.length) {
            state.usedQuestions = []; // Reset if all used
        }

        let available = state.questions.filter((_, i) => !state.usedQuestions.includes(i));
        let randomIndex = Math.floor(Math.random() * available.length);
        let qIndex = state.questions.indexOf(available[randomIndex]);
        state.usedQuestions.push(qIndex);

        const question = state.questions[qIndex];
        
        quizContent.innerHTML = `
            <div class="question-box">
                <h3>${question.q}</h3>
                <div class="options-grid">
                    ${question.options.map((opt, i) => `
                        <button class="option-btn" onclick="window.checkAnswer(${i}, ${question.correct}, this)">
                            ${opt}
                        </button>
                    `).join('')}
                </div>
                <div id="quiz-feedback"></div>
                <button class="btn btn-secondary" style="margin-top: 1.5rem" onclick="window.resetQuiz()">Próxima Pergunta</button>
            </div>
        `;
    };

    window.checkAnswer = (selected, correct, btn) => {
        const buttons = document.querySelectorAll('.option-btn');
        buttons.forEach(b => b.style.pointerEvents = 'none');

        const feedback = getEl('quiz-feedback');
        if (selected === correct) {
            btn.classList.add('correct');
            feedback.innerHTML = `<div class="feedback-msg" style="color: #10b981">Correto! Você domina a física!</div>`;
        } else {
            btn.classList.add('wrong');
            buttons[correct].classList.add('correct');
            feedback.innerHTML = `<div class="feedback-msg" style="color: #ef4444">Ops! A resposta correta era: ${state.questions[state.usedQuestions[state.usedQuestions.length-1]].options[correct]}</div>`;
        }
    };

    window.resetQuiz = () => {
        generateQuestion();
    };

    if (btnGenerateQuestion) btnGenerateQuestion.addEventListener('click', generateQuestion);

    // Initialize Chart.js
    const initChart = () => {
        const canvas = getEl('mruChart');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        state.chart = new Chart(ctx, {
            type: 'line',
            data: { labels: [], datasets: [] },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: { title: { display: true, text: 'Tempo (s)', color: '#94a3b8' }, grid: { color: 'rgba(255, 255, 255, 0.05)' }, ticks: { color: '#94a3b8' } },
                    y: { title: { display: true, text: 'Posição (m)', color: '#94a3b8' }, grid: { color: 'rgba(255, 255, 255, 0.05)' }, ticks: { color: '#94a3b8' } }
                },
                plugins: { legend: { display: true, labels: { color: '#f8fafc' } } }
            }
        });
    };

    // City Management
    const renderCityConfigs = () => {
        if (!citiesConfig) return;
        citiesConfig.innerHTML = state.cities.map(city => `
            <input type="text" class="city-input" value="${city.label}" onchange="window.updateCityName('${city.id}', this.value)" placeholder="Cidade ${city.id}">
        `).join('');
    };

    window.updateCityName = (id, newName) => {
        const city = state.cities.find(c => c.id === id);
        if (city) {
            city.label = newName;
            const labels = document.querySelectorAll('.city span');
            const idx = state.cities.findIndex(c => c.id === id);
            if (labels[idx]) labels[idx].textContent = newName;
            state.cars.forEach(car => {
                const card = document.querySelector(`[data-car-id="${car.id}"]`);
                if (card) {
                    const oS = card.querySelector('.select-origin'), tS = card.querySelector('.select-target');
                    if (oS && tS) {
                        const cO = oS.value, cT = tS.value, opts = state.cities.map(c => `<option value="${c.id}">${c.label}</option>`).join('');
                        oS.innerHTML = opts; tS.innerHTML = opts; oS.value = cO; tS.value = cT;
                    }
                }
            });
        }
    };

    // Car Management
    const addCar = (origin = 'A', target = 'D', v = 20) => {
        try {
            const id = Date.now() + Math.random();
            const color = state.colors[state.cars.length % state.colors.length];
            const originCity = state.cities.find(c => c.id === origin) || state.cities[0];
            const car = {
                id,
                name: `Veículo ${state.cars.length + 1}`,
                origin, target, v,
                s0: originCity.pos, color,
                currentPos: originCity.pos, history: [], stopped: false
            };
            state.cars.push(car);
            renderCarControls(car);
            renderCarVisual(car);
            updateChartDatasets();
        } catch (e) { console.error(e); }
    };

    const renderCarControls = (car) => {
        if (!carsList) return;
        const card = document.createElement('div');
        card.className = 'car-control-card';
        card.dataset.carId = car.id;
        const opts = state.cities.map(c => `<option value="${c.id}">${c.label}</option>`).join('');
        card.innerHTML = `
            <div class="car-card-header">
                <span class="car-name">
                    <span class="car-dot" style="background: ${car.color}"></span>
                    <input type="text" class="car-name-input" value="${car.name}" onchange="window.updateCarName('${car.id}', this.value)">
                </span>
                <button class="btn-remove-car" onclick="window.removeCar('${car.id}')">Remover</button>
            </div>
            <div class="car-inputs-grid">
                <div class="control-group"><label>Sai de:</label><select class="select-origin" onchange="window.updateCarConfig('${car.id}')">${opts}</select></div>
                <div class="control-group"><label>Vai para:</label><select class="select-target" onchange="window.updateCarConfig('${car.id}')">${opts}</select></div>
                <div class="control-group">
                    <label>Velocidade</label>
                    <div class="input-with-unit">
                        <input type="number" class="input-v" value="${car.v}" onchange="window.updateCarConfig('${car.id}')">
                        <span class="unit-label">${state.unit === 'ms' ? 'm/s' : 'km/h'}</span>
                    </div>
                </div>
            </div>
        `;
        card.querySelector('.select-origin').value = car.origin;
        card.querySelector('.select-target').value = car.target;
        carsList.appendChild(card);
    };

    window.updateCarName = (id, newName) => {
        const car = state.cars.find(c => c.id == id);
        if (car) { car.name = newName; updateChartDatasets(); }
    };

    window.updateCarConfig = (id) => {
        const car = state.cars.find(c => c.id == id), card = document.querySelector(`[data-car-id="${id}"]`);
        if (!car || !card) return;
        car.origin = card.querySelector('.select-origin').value;
        car.target = card.querySelector('.select-target').value;
        car.v = parseFloat(card.querySelector('.input-v').value);
        car.s0 = state.cities.find(c => c.id === car.origin).pos;
        car.currentPos = car.s0;
        updateCarVisualPosition(car);
        updateChartDatasets();
    };

    const renderCarVisual = (car) => {
        if (!carsVisualLayer) return;
        const visual = document.createElement('div');
        visual.className = 'car';
        visual.id = `visual-${car.id}`;
        visual.style.color = car.color;
        visual.innerHTML = `<i data-lucide="car"></i>`;
        carsVisualLayer.appendChild(visual);
        if (window.lucide) window.lucide.createIcons();
        setTimeout(() => updateCarVisualPosition(car), 50);
    };

    const updateCarVisualPosition = (car) => {
        const visual = document.getElementById(`visual-${car.id}`), road = document.querySelector('.road-container');
        if (!visual || !road) return;
        const w = road.offsetWidth - 80;
        if (w <= 0) { setTimeout(() => updateCarVisualPosition(car), 100); return; }
        const xPos = (car.currentPos / 300) * w;
        const dir = state.cities.find(c => c.id === car.target).pos >= state.cities.find(c => c.id === car.origin).pos ? 1 : -1;
        visual.style.transform = `translateY(50%) translateX(${xPos}px) scaleX(${dir})`;
    };

    const updateChartDatasets = () => {
        if (!state.chart) return;
        state.chart.data.datasets = state.cars.map(car => ({
            label: car.name, data: car.history, borderColor: car.color,
            backgroundColor: car.color + '22', borderWidth: 3, pointRadius: 0, fill: false, tension: 0.1
        }));
        state.chart.update();
    };

    window.removeCar = (id) => {
        state.cars = state.cars.filter(c => c.id == id);
        document.querySelector(`[data-car-id="${id}"]`)?.remove();
        document.getElementById(`visual-${id}`)?.remove();
        updateChartDatasets();
    };

    // Simulation Loop
    const startSimulation = () => {
        if (state.isSimulating) return;
        state.cars.forEach(car => {
            const oP = state.cities.find(c => c.id === car.origin).pos, tP = state.cities.find(c => c.id === car.target).pos;
            car.currentPos = oP; car.history = []; car.stopped = false;
            car.actualV = Math.abs(car.v) * (tP >= oP ? 1 : -1);
            if (oP === tP) car.actualV = 0;
        });
        state.isSimulating = true;
        btnSimulate.disabled = true;
        btnSimulate.innerHTML = '<i data-lucide="loader"></i> Simulando...';
        if (window.lucide) window.lucide.createIcons();
        
        const mR = getEl('meeting-results'), mI = getEl('meeting-info');
        if (mR) mR.style.display = 'none';
        if (mI) mI.innerHTML = '';
        
        state.pairDistances = {};
        state.pairMetDuringRun = new Set(); // Reset the 'already met' set
        if (state.chart) { state.chart.data.labels = []; updateChartDatasets(); }
        
        const start = performance.now();
        const animate = (now) => {
            if (!state.isSimulating) return;
            const t = (now - start) / 1000;
            let allStopped = true;
            let statsHtml = '';
            state.cars.forEach(car => {
                const targetPos = state.cities.find(c => c.id === car.target).pos;
                if (!car.stopped) {
                    const nextPos = car.s0 + (car.actualV * t);
                    const dir = car.actualV >= 0 ? 1 : -1;
                    if ((dir === 1 && nextPos >= targetPos) || (dir === -1 && nextPos <= targetPos) || car.actualV === 0) {
                        car.currentPos = targetPos;
                        car.stopped = true;
                    } else { car.currentPos = nextPos; allStopped = false; }
                }
                car.history.push(car.currentPos);
                updateCarVisualPosition(car);
                
                // Neon gauge dynamic speedometer widget
                const maxV = state.unit === 'ms' ? 50 : 120;
                const currentV = Math.abs(car.actualV);
                const speedPercentage = Math.min((currentV / maxV) * 100, 100);
                const directionText = car.actualV > 0 ? 'Progressivo (➔)' : car.actualV < 0 ? 'Retrógrado (⬅)' : 'Parado';
                
                statsHtml += `
                    <div class="stat speedometer-card" style="--speed-color: ${car.color}; border-left: none;">
                        <div class="stat-header">
                            <span class="speedometer-title" style="color: ${car.color}; font-weight: 700;">${car.name}</span>
                            <span>t: ${t.toFixed(1)}s</span>
                        </div>
                        <div class="speedometer-value">${car.currentPos.toFixed(1)}${state.unit === 'ms' ? 'm' : 'km'}</div>
                        <div class="speedometer-gauge">
                            <div class="speedometer-bar" style="width: ${speedPercentage}%"></div>
                        </div>
                        <div class="speedometer-meta" style="display: flex; justify-content: space-between; font-size: 0.7rem; color: var(--text-muted); width: 100%;">
                            <span>Vel: ${car.actualV.toFixed(1)} ${state.unit === 'ms' ? 'm/s' : 'km/h'}</span>
                            <span>${directionText}</span>
                        </div>
                    </div>
                `;
            });
            if (multiStats) multiStats.innerHTML = statsHtml;
            if (state.chart) { state.chart.data.labels.push(t.toFixed(1)); if (Math.floor(t * 10) % 2 === 0) state.chart.update('none'); }

            if (state.cars.length >= 2 && t > 0.1) {
                for (let i = 0; i < state.cars.length; i++) {
                    for (let j = i + 1; j < state.cars.length; j++) {
                        const c1 = state.cars[i], c2 = state.cars[j];
                        if (!c1.stopped || !c2.stopped) {
                            const pairId = `${c1.id}-${c2.id}`, d = c1.currentPos - c2.currentPos;
                            // Check if they met and haven't met before in this specific run
                            if (state.pairDistances[pairId] !== undefined) {
                                if ((state.pairDistances[pairId] * d <= 0 || Math.abs(d) < 1.0) && !state.pairMetDuringRun.has(pairId)) {
                                    state.pairMetDuringRun.add(pairId);
                                    showMeetingResult(t, c1.currentPos, c1, c2);
                                }
                            }
                            state.pairDistances[pairId] = d;
                        }
                    }
                }
            }
            if (allStopped || t > 20) stopSimulation();
            else state.animationFrame = requestAnimationFrame(animate);
        };
        state.animationFrame = requestAnimationFrame(animate);
    };

    const showMeetingResult = (t, pos, c1, c2) => {
        const panel = getEl('meeting-results'), info = getEl('meeting-info'), solver = getEl('meeting-math-solver');
        if (!panel || !info) return;
        panel.style.display = 'block';
        const entry = document.createElement('div');
        entry.className = 'meeting-entry';
        entry.innerHTML = `<strong>${c1.name}</strong> e <strong>${c2.name}</strong> se encontraram em <strong>${t.toFixed(1)}s</strong> na posição <strong>${pos.toFixed(1)}${state.unit === 'ms' ? 'm' : 'km'}</strong>.`;
        info.appendChild(entry);

        if (solver) {
            solver.innerHTML = generateMathSolverSteps(c1, c2, t, pos);
            if (window.lucide) window.lucide.createIcons();
        }
    };

    const generateMathSolverSteps = (c1, c2, t, pos) => {
        const unitT = state.unit === 'ms' ? 's' : 'h';
        const unitS = state.unit === 'ms' ? 'm' : 'km';
        const unitV = state.unit === 'ms' ? 'm/s' : 'km/h';
        
        const s0_1 = c1.s0;
        const s0_2 = c2.s0;
        const v1 = c1.actualV;
        const v2 = c2.actualV;
        
        const v1Str = v1 >= 0 ? `+ ${v1.toFixed(1)}` : `- ${Math.abs(v1).toFixed(1)}`;
        const v2Str = v2 >= 0 ? `+ ${v2.toFixed(1)}` : `- ${Math.abs(v2).toFixed(1)}`;
        
        return `
            <h5 style="color: var(--primary); margin-bottom: 0.8rem; font-size: 0.95rem; display: flex; align-items: center; gap: 0.4rem; font-weight: 700;">
                <i data-lucide="calculator" style="width: 16px; height: 16px;"></i> Resolução Algébrica (Passo a Passo)
            </h5>
            
            <div class="math-step">
                <div class="math-explanation"><strong>Passo 1: Determinar as Funções Horárias da Posição (S = S<sub>0</sub> + vt)</strong></div>
                Para o <strong>${c1.name}</strong> (<span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:${c1.color}"></span>):
                <div class="math-formula-display">S<sub>${c1.name.replace(/\s+/g, '')}</sub> = ${s0_1.toFixed(1)} ${v1Str} · t</div>
                <br>Para o <strong>${c2.name}</strong> (<span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:${c2.color}"></span>):
                <div class="math-formula-display">S<sub>${c2.name.replace(/\s+/g, '')}</sub> = ${s0_2.toFixed(1)} ${v2Str} · t</div>
            </div>
            
            <div class="math-step">
                <div class="math-explanation"><strong>Passo 2: Igualar as posições para o instante de encontro (S<sub>${c1.name.replace(/\s+/g, '')}</sub> = S<sub>${c2.name.replace(/\s+/g, '')}</sub>)</strong></div>
                <div class="math-formula-display">${s0_1.toFixed(1)} ${v1Str} · t = ${s0_2.toFixed(1)} ${v2Str} · t</div>
            </div>
            
            <div class="math-step">
                <div class="math-explanation"><strong>Passo 3: Agrupar os termos e isolar o tempo (t)</strong></div>
                <div class="math-formula-display">${v1 >= 0 ? v1.toFixed(1) : `(${v1.toFixed(1)})`} · t ${v2 >= 0 ? `- ${v2.toFixed(1)}` : `+ ${Math.abs(v2).toFixed(1)}`} · t = ${s0_2.toFixed(1)} - ${s0_1.toFixed(1)}</div>
                <br><div class="math-formula-display">(${(v1 - v2).toFixed(1)}) · t = ${(s0_2 - s0_1).toFixed(1)}</div>
                <br>Isolando t:
                <br><div class="math-formula-display">t = ${(s0_2 - s0_1).toFixed(1)} / ${(v1 - v2).toFixed(1)} = ${t.toFixed(1)}${unitT}</div>
            </div>
            
            <div class="math-step">
                <div class="math-explanation"><strong>Passo 4: Confirmar a posição de encontro (S)</strong></div>
                Substituindo t no ${c1.name}:
                <br><div class="math-formula-display">S = ${s0_1.toFixed(1)} ${v1Str} · (${t.toFixed(1)}) = ${pos.toFixed(1)}${unitS}</div>
                <br>Substituindo t no ${c2.name}:
                <br><div class="math-formula-display">S = ${s0_2.toFixed(1)} ${v2Str} · (${t.toFixed(1)}) = ${pos.toFixed(1)}${unitS}</div>
            </div>
        `;
    };

    const stopSimulation = () => {
        state.isSimulating = false;
        if (btnSimulate) { btnSimulate.disabled = false; btnSimulate.innerHTML = '<i data-lucide="play"></i> Iniciar Simulação'; }
        if (window.lucide) window.lucide.createIcons();
        if (state.animationFrame) cancelAnimationFrame(state.animationFrame);
        if (state.chart) state.chart.update();
    };

    const resetSimulation = () => {
        stopSimulation();
        state.cars.forEach(car => { car.currentPos = state.cities.find(c => c.id === car.origin).pos; car.history = []; car.stopped = false; updateCarVisualPosition(car); });
        if (multiStats) multiStats.innerHTML = '';
        const mr = getEl('meeting-results'), mi = getEl('meeting-info');
        if (mr) mr.style.display = 'none'; if (mi) mi.innerHTML = '';
        if (state.chart) { state.chart.data.labels = []; updateChartDatasets(); }
    };

    // Unit Toggles
    const updateUnitUI = (unit) => {
        state.unit = unit;
        const ls = unit === 'ms' ? 'm/s' : 'km/h', us = unit === 'ms' ? 'm' : 'km';
        document.querySelectorAll('.unit-label').forEach(el => el.textContent = ls);
        document.querySelectorAll('.city small').forEach((el, idx) => el.textContent = (idx * 100) + us);
        if (state.chart) { state.chart.options.scales.x.title.text = unit === 'ms' ? 'Tempo (s)' : 'Tempo (h)'; state.chart.options.scales.y.title.text = unit === 'ms' ? 'Posição (m)' : 'Posição (km)'; state.chart.update(); }
    };

    if (unitMsBtn) unitMsBtn.addEventListener('click', () => { unitMsBtn.classList.add('active'); unitKmhBtn.classList.remove('active'); updateUnitUI('ms'); });
    if (unitKmhBtn) unitKmhBtn.addEventListener('click', () => { unitKmhBtn.classList.add('active'); unitMsBtn.classList.remove('active'); updateUnitUI('kmh'); });
    if (btnAddCar) btnAddCar.addEventListener('click', () => addCar());
    if (btnSimulate) btnSimulate.addEventListener('click', startSimulation);
    if (btnReset) btnReset.addEventListener('click', resetSimulation);

    // Modal Logic
    const modals = {
        privacy: {
            title: "Política de Privacidade",
            content: `
                <h2>Política de Privacidade</h2>
                <p>A sua privacidade é importante para nós. Esta política explica como lidamos com as informações no SightPhysics.</p>
                <h3>1. Coleta de Dados</h3>
                <p>O SightPhysics é uma ferramenta educacional estática. Não coletamos, armazenamos ou compartilhamos dados pessoais dos usuários. Todas as configurações de simulação e respostas do quiz são processadas localmente no seu navegador.</p>
                <h3>2. Uso de Cookies</h3>
                <p>Podemos utilizar cookies técnicos apenas para o funcionamento básico da aplicação e para lembrar suas preferências de unidade de medida, sem qualquer rastreamento externo.</p>
                <h3>3. Links Externos</h3>
                <p>Nosso site pode conter links para bibliotecas externas (como Chart.js ou Lucide Icons) para fins de funcionamento. Não nos responsabilizamos pela política de privacidade desses serviços terceiros.</p>
            `
        },
        terms: {
            title: "Termos e Condições",
            content: `
                <h2>Termos e Condições de Uso</h2>
                <p>Ao utilizar o SightPhysics, você concorda com os termos abaixo.</p>
                <h3>1. Uso Educacional</h3>
                <p>Esta ferramenta foi desenvolvida para fins estritamente educativos, visando auxiliar no aprendizado de física (MRU).</p>
                <h3>2. Isenção de Responsabilidade</h3>
                <p>Embora busquemos a máxima precisão nos cálculos e simulações, o SightPhysics é uma ferramenta de demonstração. Não nos responsabilizamos por eventuais divergências em cálculos complexos ou uso indevido da ferramenta.</p>
                <h3>3. Propriedade Intelectual</h3>
                <p>O design e o código foram desenvolvidos por Álvaro Samuel sob orientação do Prof. Augusto Rubim. O uso para fins não comerciais é livre e incentivado.</p>
            `
        }
    };

    window.openModal = (type) => {
        const modal = modals[type];
        if (modal) {
            getEl('modal-body').innerHTML = modal.content;
            getEl('modal-overlay').style.display = 'flex';
            document.body.style.overflow = 'hidden';
            if (window.lucide) window.lucide.createIcons();
        }
    };

    window.closeModal = () => {
        getEl('modal-overlay').style.display = 'none';
        document.body.style.overflow = 'auto';
    };

    // Hamburger Menu Mobile Logic
    const btnHamburger = getEl('btn-hamburger');
    const btnCloseMobile = getEl('btn-close-mobile');
    const mobileMenu = getEl('mobile-menu');
    
    const openMobileMenu = () => {
        if (mobileMenu) mobileMenu.classList.add('open');
    };
    
    const closeMobileMenu = () => {
        if (mobileMenu) mobileMenu.classList.remove('open');
    };
    
    if (btnHamburger) btnHamburger.addEventListener('click', openMobileMenu);
    if (btnCloseMobile) btnCloseMobile.addEventListener('click', closeMobileMenu);
    
    // Close drawer when mobile nav link is clicked
    document.querySelectorAll('.mobile-link').forEach(link => {
        link.addEventListener('click', closeMobileMenu);
    });

    // Window Resize Observer for dynamic road resizing & car re-positioning
    window.addEventListener('resize', () => {
        state.cars.forEach(car => {
            updateCarVisualPosition(car);
        });
    });

    initChart();
    renderCityConfigs();
    setTimeout(() => { addCar('A', 'D', 20); }, 100);
});
