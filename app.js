// AI x Emotional Design Command Center
// Core state management and application logic

const STORAGE_KEY = 'rcc_v1_state';

const defaultState = {
    mode: 'owner', // owner, class, public
    theme: 'dark', // dark, light
    lastSaved: Date.now(),
    data: {
        projectSetup: {
            workingTitle: "AI x Emotional Design",
            focusStatement: "Investigating how AI influences emotional expression and visual decision-making in design.",
            researchQuestion: "How does AI influence emotional expression and visual decision-making in design, and where do the boundaries between human intuition and machine generation emerge?",
            keywords: "AI, Artificial Intelligence, Emotion, Design, Visual Decision-Making, Collaboration",
            successCriteria: "Identify key interaction patterns where human intuition overrides AI suggestions.",
            hypothesis: "AI accelerates divergent ideation but flattens emotional resonance unless specifically guided by human subjective constraints.",
            nextSteps: "Conduct user testing on AI-generated UI vs Human-generated UI."
        },
        readings: [
            { id: "r1", title: "The Emotional Machine", author: "Marvin Minsky", year: 2006, type: "paper", url: "", notes: "Foundational reading on AI and emotion.", tags: "theory, ai", quote: "Emotions are not distinct from reason, but are ways of thinking." }
        ],
        tasks: [
            { id: "t1", title: "Setup Project Scope", status: "done", priority: "high", day: "Monday", notes: "Define the main research question." },
            { id: "t2", title: "Design Dashboard UI", status: "doing", priority: "high", day: "Tuesday", notes: "Use glassmorphism and neon aesthetics." }
        ],
        prompts: [
            { id: "p1", promptText: "Generate a color palette that feels nostalgic yet futuristic.", model: "Midjourney v6", intent: "ideation", emotionalTarget: "Nostalgic, Electric", rating: 4, date: new Date().toISOString() }
        ],
        experiments: [
            { id: "e1", hypothesis: "Neon colors induce higher engagement times.", variables: "Color palette, blur radius", method: "A/B testing", result: "supported", date: new Date().toISOString() }
        ],
        links: [
            { id: "l1", category: "Inspiration", label: "Glassmorphism Generator", url: "https://ui.glass", notes: "Useful for CSS backing." }
        ],
        announcements: [
            { id: "a1", title: "Welcome to the Command Center", body: "We are initializing the research dashboard. A central place to view all findings.", date: new Date().toISOString(), pinned: true }
        ],
        music: [
            { id: "m1", title: "Electric Dreams vs Human Touch", creator: "Suno AI vs Local Artist", type: "AI", emotionalTarget: "Melancholic", usedInTest: true, notes: "AI tracks sound mathematically perfect but emotionally flat to humans." }
        ],
        results: [],
        timelineEvents: []
    },
    publicPublishedSubset: {
        prompts: ["p1"],
        experiments: ["e1"]
    }
};

const app = {
    state: null,
    activeSection: 'overview',
    weeklyView: 'kanban', // kanban | grid | list

    init() {
        this.loadState();
        this.setupEventListeners();
        this.applyTheme();
        this.applyMode();
        this.renderNavigation();
        this.showSection(this.activeSection);
        this.updateSaveTimestamp();
    },

    loadState() {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
            try {
                this.state = JSON.parse(raw);
                // Basic schema migration/merge empty keys
                for (const key in defaultState.data) {
                    if (!this.state.data[key]) this.state.data[key] = defaultState.data[key];
                }
                if (this.state.data.results && !Array.isArray(this.state.data.results)) {
                    this.state.data.results = [];
                }
                if (!this.state.data.timelineEvents) {
                    this.state.data.timelineEvents = [];
                }
            } catch (e) {
                console.error("State parse error", e);
                this.state = JSON.parse(JSON.stringify(defaultState));
            }
        } else {
            this.state = JSON.parse(JSON.stringify(defaultState));
            this.saveState(true);
        }
    },

    saveState: debounce(function (silent = false) {
        this.state.lastSaved = Date.now();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
        this.updateSaveTimestamp();
        if (!silent) this.showToast('Progress saved', 'success');
    }, 600),

    updateSaveTimestamp() {
        const el = document.getElementById('save-status');
        if (el) {
            const d = new Date(this.state.lastSaved);
            el.textContent = `Last saved: ${d.toLocaleTimeString()}`;
        }
    },

    setupEventListeners() {
        // Nav delegation
        document.getElementById('nav-menu').addEventListener('click', (e) => {
            const item = e.target.closest('.nav-item');
            if (item) {
                const target = item.getAttribute('data-target');
                this.showSection(target);
            }
        });

        // Topbar actions
        const modeSelect = document.getElementById('mode-select');
        modeSelect.value = this.state.mode;
        modeSelect.addEventListener('change', (e) => {
            this.state.mode = e.target.value;
            this.saveState(true);
            this.applyMode();
            this.renderCurrentSection(); // Re-render to enforce visibility
            this.showToast(`Switched to ${this.state.mode.toUpperCase()} mode`, 'info');
        });

        document.getElementById('theme-toggle').addEventListener('click', () => {
            this.state.theme = this.state.theme === 'dark' ? 'light' : 'dark';
            this.applyTheme();
            this.saveState(true);
        });

        document.getElementById('data-export').addEventListener('click', () => this.exportData());
        document.getElementById('data-import').addEventListener('click', () => {
            // Create a hidden file input and click it
            let input = document.createElement('input');
            input.type = 'file';
            input.accept = '.json';
            input.onchange = (e) => {
                const file = e.target.files[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = (event) => {
                    try {
                        const imported = JSON.parse(event.target.result);
                        if (imported.data) {
                            this.state = imported;
                            this.saveState(true);
                            this.init(); // Reboot UI
                            this.showToast('Data imported successfully', 'success');
                        } else {
                            this.showToast('Invalid JSON structure', 'error');
                        }
                    } catch (err) {
                        this.showToast('Error parsing JSON', 'error');
                    }
                };
                reader.readAsText(file);
            };
            input.click();
        });

        document.getElementById('data-reset').addEventListener('click', () => {
            if (confirm("Are you sure you want to reset all data to default? This cannot be undone.")) {
                localStorage.removeItem(STORAGE_KEY);
                this.state = JSON.parse(JSON.stringify(defaultState));
                this.saveState(true);
                this.init();
                this.showToast('Data reset to factory defaults', 'info');
            }
        });

        // Global Search
        const searchInput = document.getElementById('global-search');
        searchInput.addEventListener('input', debounce((e) => {
            // Will implement search logic to filter current view
            console.log('Searching:', e.target.value);
        }, 400));

        // Modal forms bindings
        const btnAddReading = document.getElementById('btn-add-reading');
        if (btnAddReading) {
            btnAddReading.addEventListener('click', () => {
                const content = `
          <div class="form-group"><label>Title (Or paste URL)</label><input type="text" id="read-title" placeholder="To simulate metadata fetch..."></div>
          <div class="form-group"><label>Author / Source</label><input type="text" id="read-author"></div>
          <div class="grid-2">
            <div class="form-group"><label>Year</label><input type="number" id="read-year" value="${new Date().getFullYear()}"></div>
            <div class="form-group">
              <label>Type</label>
              <select id="read-type">
                <option value="paper">Paper</option>
                <option value="article">Article</option>
                <option value="video">Video</option>
                <option value="podcast">Podcast</option>
                <option value="book">Book</option>
              </select>
            </div>
          </div>
          <div class="form-group"><label>URL</label><input type="url" id="read-url"></div>
          <div class="form-group"><label>Key Quote</label><textarea id="read-quote"></textarea></div>
          <div class="form-group"><label>Notes</label><textarea id="read-notes"></textarea></div>
          <div class="form-group"><label>Tags (comma separated)</label><input type="text" id="read-tags"></div>
        `;
                const footer = `
          <button class="btn btn-secondary" onclick="app.closeModal()">Cancel</button>
          <button class="btn btn-primary" onclick="app.saveNewReading()">Save</button>
        `;
                this.openModal('Add Reading to Library', content, footer);
            });
        }
        const btnAddPrompt = document.getElementById('btn-add-prompt');
        if (btnAddPrompt) btnAddPrompt.addEventListener('click', () => this.openPromptModal());

        const btnAddExperiment = document.getElementById('btn-add-experiment');
        if (btnAddExperiment) btnAddExperiment.addEventListener('click', () => this.openExperimentModal());

        const btnAddTask = document.getElementById('btn-add-task');
        if (btnAddTask) btnAddTask.addEventListener('click', () => this.openTaskModal());

        const btnAddResult = document.getElementById('btn-add-result');
        if (btnAddResult) btnAddResult.addEventListener('click', () => this.openResultModal());

        const btnAddComparison = document.getElementById('btn-add-comparison-graph');
        if (btnAddComparison) btnAddComparison.addEventListener('click', () => this.openComparisonModal());

        const btnAddTimeline = document.getElementById('btn-add-timeline');
        if (btnAddTimeline) btnAddTimeline.addEventListener('click', () => this.openTimelineModal());
    },

    applyTheme() {
        document.body.setAttribute('data-theme', this.state.theme);
        const icon = document.querySelector('#theme-toggle i');
        if (this.state.theme === 'dark') {
            icon.className = 'fa-solid fa-sun';
        } else {
            icon.className = 'fa-solid fa-moon';
        }
    },

    applyMode() {
        document.body.setAttribute('data-mode', this.state.mode);
        const modeSelect = document.getElementById('mode-select');
        modeSelect.value = this.state.mode;

        // Disable inputs that don't belong to current mode
        document.querySelectorAll('input, select, textarea, button').forEach(el => {
            if (el.id === 'mode-select') return; // except the mode switcher itself

            const requiresOwner = el.classList.contains('requires-owner') || el.closest('.requires-owner');

            if (this.state.mode !== 'owner') {
                if (requiresOwner) {
                    el.style.display = 'none';
                }
                if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') {
                    // We'll manage readonly in the render layer to be safe
                }
            } else {
                if (requiresOwner) {
                    el.style.display = ''; // Reset
                }
            }
        });
    },

    showSection(target) {
        this.activeSection = target;

        // Update nav classes
        document.querySelectorAll('.nav-item').forEach(el => {
            el.classList.toggle('active', el.getAttribute('data-target') === target);
        });

        // Hide all, show target
        document.querySelectorAll('.section-container').forEach(el => {
            el.classList.remove('active');
        });
        const sec = document.getElementById(`sec-${target}`);
        if (sec) sec.classList.add('active');

        this.renderCurrentSection();
    },

    renderCurrentSection() {
        // Dynamic rendering of specific sections
        switch (this.activeSection) {
            case 'overview': this.renderOverview(); break;
            case 'library': this.renderLibrary(); break;
            case 'weekly': this.renderWeekly(); break;
            case 'prompts': this.renderPrompts(); break;
            case 'experiments': this.renderExperiments(); break;
            case 'links': this.renderLinks(); break;
            case 'announcements': this.renderAnnouncements(); break;
            case 'results': this.renderResults(); break;
            case 'music': this.renderMusic(); break;
            case 'timeline': this.renderTimeline(); break;
        }
        this.enforcePermissions();
    },

    renderOverview() {
        const container = document.getElementById('overview-content');
        if (!container) return;
        const s = this.state.data.projectSetup;
        const isOwner = this.state.mode === 'owner';
        const readonlyAttr = isOwner ? '' : 'disabled';

        const buildField = (id, label, value, type = 'text') => `
      <div class="form-group">
        <label>${label}</label>
        ${type === 'text'
                ? `<input type="text" id="${id}" value="${this.escapeHtml(value)}" oninput="app.updateOverview('${id}', this.value)" ${readonlyAttr}>`
                : `<textarea id="${id}" oninput="app.updateOverview('${id}', this.value)" ${readonlyAttr}>${this.escapeHtml(value)}</textarea>`
            }
      </div>
    `;

        if (this.state.mode === 'public' || this.state.mode === 'class') {
            container.innerHTML = `
        <div class="card glass-panel" style="grid-column: 1 / -1;">
          <h2 style="font-size: 2rem; margin-bottom: 8px;">${this.escapeHtml(s.workingTitle)}</h2>
          <p style="font-size: 1.2rem; margin-bottom: 24px;"><i>${this.escapeHtml(s.focusStatement)}</i></p>
          <div style="padding: 16px; background: rgba(255,255,255,0.05); border-left: 4px solid var(--accent-magenta); border-radius: 4px; margin-bottom: 24px;">
            <strong>Research Question:</strong> ${this.escapeHtml(s.researchQuestion)}
          </div>
          <div class="grid-2">
            <div>
              <h3>Hypothesis</h3>
              <p style="color:var(--text-muted); margin-top:8px;">${this.escapeHtml(s.hypothesis)}</p>
            </div>
            <div>
              <h3>Tags / Keywords</h3>
              <p style="color:var(--accent-cyan); margin-top:8px;">${this.escapeHtml(s.keywords)}</p>
            </div>
          </div>
        </div>
      `;
        } else {
            container.innerHTML = `
        <div class="card glass-panel" style="grid-column: 1 / -1; display: grid; grid-template-columns: 1fr 1fr; gap: 24px;">
          <div>
            ${buildField('workingTitle', 'Working Title', s.workingTitle)}
            ${buildField('focusStatement', 'Focus Statement', s.focusStatement, 'textarea')}
            ${buildField('researchQuestion', 'Research Question (Prefilled)', s.researchQuestion, 'textarea')}
            ${buildField('keywords', 'Keywords / Tags', s.keywords)}
          </div>
          <div>
            ${buildField('successCriteria', 'Success Criteria', s.successCriteria, 'textarea')}
            ${buildField('hypothesis', 'Current Hypothesis', s.hypothesis, 'textarea')}
            ${buildField('nextSteps', 'What I am testing next / unsure about', s.nextSteps, 'textarea')}
          </div>
        </div>
      `;
        }
    },

    updateOverview(key, value) {
        this.state.data.projectSetup[key] = value;
        this.saveState();
    },

    renderLibrary() {
        const container = document.getElementById('library-content');
        if (!container) return;

        let readings = this.state.data.readings;

        container.innerHTML = readings.map(r => `
      <div class="card glass-panel">
        <div class="card-header">
          <span class="tag">${this.escapeHtml(r.type)}</span>
          ${this.state.mode === 'owner' ? `<button class="icon-btn btn-danger" onclick="app.deleteReading('${r.id}')" style="width:24px;height:24px;font-size:0.8rem;"><i class="fa-solid fa-trash"></i></button>` : ''}
        </div>
        <h3 class="card-title" style="margin-top:8px;">${this.escapeHtml(r.title)}</h3>
        <p class="card-meta">${this.escapeHtml(r.author)} • ${this.escapeHtml(r.year)}</p>
        ${r.url ? `<a href="${this.escapeHtml(r.url)}" target="_blank" style="color:var(--accent-cyan); font-size:0.85rem; text-decoration:none; margin: 8px 0; display:inline-block;"><i class="fa-solid fa-external-link-alt"></i> View Source</a>` : ''}
        
        ${r.quote ? `
          <blockquote style="border-left: 2px solid var(--accent-purple); padding-left: 12px; margin: 12px 0; font-style: italic; color: var(--text-muted); font-size:0.9rem;">
            "${this.escapeHtml(r.quote)}"
          </blockquote>
        ` : ''}
        ${this.state.mode === 'owner' ? `
          <div style="font-size:0.85rem; margin-top: 8px; color: var(--text-primary);">${this.escapeHtml(r.notes || '')}</div>
        ` : ''}
        <div style="margin-top: 12px; display:flex; gap:6px; flex-wrap:wrap;">
          ${(r.tags || '').split(',').filter(t => t.trim()).map(t => `<span class="tag" style="background:rgba(0,255,255,0.1); color:var(--accent-cyan);">${this.escapeHtml(t.trim())}</span>`).join('')}
        </div>
      </div>
    `).join('');

        if (readings.length === 0) {
            container.innerHTML = `<div style="grid-column: 1/-1; text-align:center; color:var(--text-muted); padding: 40px;">No readings added yet.</div>`;
        }
    },

    deleteReading(id) {
        if (confirm('Delete this reading?')) {
            this.state.data.readings = this.state.data.readings.filter(r => r.id !== id);
            this.saveState();
            this.renderLibrary();
        }
    },

    saveNewReading() {
        const title = document.getElementById('read-title').value.trim();
        if (!title) return this.showToast('Title is required', 'error');

        const newReading = {
            id: this.generateId(),
            title: title,
            author: document.getElementById('read-author').value,
            year: document.getElementById('read-year').value,
            type: document.getElementById('read-type').value,
            url: document.getElementById('read-url').value,
            quote: document.getElementById('read-quote').value,
            notes: document.getElementById('read-notes').value,
            tags: document.getElementById('read-tags').value
        };

        if (title.startsWith('http')) {
            newReading.url = title;
            try { newReading.title = new URL(title).hostname + " Page"; } catch (e) { newReading.title = "Extracted Title"; }
            this.showToast('URL Metadata simulated', 'info');
        }

        this.state.data.readings.unshift(newReading);
        this.saveState();
        this.closeModal();
        this.renderLibrary();
        this.showToast('Added reading', 'success');
    },

    renderWeekly() {
        const container = document.getElementById('weekly-content');
        if (!container) return;
        const tasks = this.state.data.tasks;
        const isOwner = this.state.mode === 'owner';

        if (!isOwner) {
            // Class/Public mode: Just a summary list of non-done or recently done
            container.innerHTML = `
                <div class="card glass-panel" style="grid-column: 1/-1;">
                    <h3 style="margin-bottom: 16px;">This Week's Focus</h3>
                    <ul style="list-style-type:none; padding:0; display:flex; flex-direction:column; gap:12px;">
                        ${tasks.map(t => `
                            <li style="display:flex; justify-content:space-between; align-items:center; padding: 12px; background: rgba(255,255,255,0.02); border-left: 3px solid ${t.status === 'done' ? '#4caf50' : t.status === 'doing' ? 'var(--accent-cyan)' : 'var(--text-muted)'}; border-radius:4px;">
                                <div>
                                    <strong>${this.escapeHtml(t.title)}</strong> <span style="font-size:0.8rem; color:var(--text-muted); margin-left:8px;">${t.day}</span>
                                    <p style="font-size:0.85rem; color:var(--text-muted); margin-top:4px;">${this.escapeHtml(t.notes)}</p>
                                </div>
                                <span class="tag" style="background:transparent; border:1px solid var(--glass-border);">${t.status.toUpperCase()}</span>
                            </li>
                        `).join('')}
                    </ul>
                </div>
            `;
            return;
        }

        if (this.weeklyView === 'kanban') {
            const cols = { todo: [], doing: [], done: [] };
            tasks.forEach(t => { if (cols[t.status]) cols[t.status].push(t); else cols.todo.push(t); });

            const buildCol = (title, items, statusId) => `
                <div class="glass-panel" style="padding:16px; min-height:400px; display:flex; flex-direction:column; gap:12px;">
                    <h3 style="font-size:1.1rem; border-bottom:1px solid var(--glass-border); padding-bottom:8px; margin-bottom:8px;">${title} (${items.length})</h3>
                    ${items.map(t => `
                        <div class="card glass-panel" style="padding:12px; cursor:pointer;" onclick="app.editTask('${t.id}')">
                            <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
                                <span class="tag" style="font-size:0.6rem;">${t.day}</span>
                                <span style="font-size:0.7rem; color:${t.priority === 'high' ? '#ff6b6b' : 'var(--text-muted)'}">★ ${t.priority}</span>
                            </div>
                            <strong style="font-size:0.95rem;">${this.escapeHtml(t.title)}</strong>
                        </div>
                    `).join('')}
                </div>
            `;
            container.innerHTML = `<div class="grid-3">${buildCol('To Do', cols.todo, 'todo')}${buildCol('Doing', cols.doing, 'doing')}${buildCol('Done', cols.done, 'done')}</div>`;
        } else if (this.weeklyView === 'list') {
            container.innerHTML = `
                <div class="card glass-panel" style="grid-column: 1/-1;">
                    <table style="width:100%; border-collapse:collapse; text-align:left;">
                        <thead><tr style="border-bottom:1px solid var(--glass-border);">
                            <th style="padding:12px;">Title</th><th style="padding:12px;">Status</th><th style="padding:12px;">Day</th><th style="padding:12px;">Priority</th><th style="padding:12px;">Actions</th>
                        </tr></thead>
                        <tbody>
                            ${tasks.map(t => `
                                <tr style="border-bottom:1px solid rgba(255,255,255,0.05);">
                                    <td style="padding:12px;"><strong>${this.escapeHtml(t.title)}</strong></td>
                                    <td style="padding:12px;"><span class="tag">${t.status}</span></td>
                                    <td style="padding:12px;">${t.day}</td>
                                    <td style="padding:12px; color:${t.priority === 'high' ? '#ff6b6b' : ''}">${t.priority}</td>
                                    <td style="padding:12px;">
                                        <button class="btn btn-secondary" style="padding:4px 8px; font-size:0.8rem;" onclick="app.editTask('${t.id}')">Edit</button>
                                        <button class="btn btn-danger" style="padding:4px 8px; font-size:0.8rem;" onclick="app.deleteTask('${t.id}')">Del</button>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        } else {
            // Grid view - simplified by day
            const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Weekend'];
            container.innerHTML = `<div class="grid-3">
                ${days.map(d => {
                const dayTasks = tasks.filter(t => t.day === d);
                return `
                    <div class="card glass-panel" style="padding:16px;">
                        <h3 style="border-bottom:1px solid var(--glass-border); padding-bottom:8px; margin-bottom:12px; color:var(--accent-cyan);">${d}</h3>
                        ${dayTasks.length === 0 ? '<p style="color:var(--text-muted); font-size:0.8rem;">No tasks</p>' : ''}
                        <div style="display:flex; flex-direction:column; gap:8px;">
                            ${dayTasks.map(t => `<div style="font-size:0.85rem; padding:8px; background:rgba(0,0,0,0.2); border-radius:4px; border-left:2px solid ${t.status === 'done' ? '#4caf50' : 'var(--accent-magenta)'};">${this.escapeHtml(t.title)}</div>`).join('')}
                        </div>
                    </div>`;
            }).join('')}
            </div>`;
        }
    },

    deleteTask(id) {
        if (confirm('Delete task?')) {
            this.state.data.tasks = this.state.data.tasks.filter(t => t.id !== id);
            this.saveState();
            this.renderWeekly();
        }
    },

    editTask(id) {
        const t = this.state.data.tasks.find(x => x.id === id);
        if (!t) return;
        this.openTaskModal(t);
    },

    openTaskModal(existingTask = null) {
        const t = existingTask || { id: this.generateId(), title: '', status: 'todo', priority: 'medium', day: 'Monday', notes: '', link: '', tags: '' };

        const content = `
          <input type="hidden" id="task-id" value="${t.id}">
          <input type="hidden" id="task-is-new" value="${existingTask ? 'false' : 'true'}">
          <div class="form-group"><label>Title</label><input type="text" id="task-title" value="${this.escapeHtml(t.title)}"></div>
          <div class="grid-2">
            <div class="form-group"><label>Status</label>
              <select id="task-status">
                <option value="todo" ${t.status === 'todo' ? 'selected' : ''}>To Do</option>
                <option value="doing" ${t.status === 'doing' ? 'selected' : ''}>Doing</option>
                <option value="done" ${t.status === 'done' ? 'selected' : ''}>Done</option>
              </select>
            </div>
            <div class="form-group"><label>Priority</label>
              <select id="task-priority">
                <option value="low" ${t.priority === 'low' ? 'selected' : ''}>Low</option>
                <option value="medium" ${t.priority === 'medium' ? 'selected' : ''}>Medium</option>
                <option value="high" ${t.priority === 'high' ? 'selected' : ''}>High</option>
              </select>
            </div>
          </div>
          <div class="grid-2">
              <div class="form-group"><label>Day</label>
                <select id="task-day">
                  <option value="Monday" ${t.day === 'Monday' ? 'selected' : ''}>Monday</option>
                  <option value="Tuesday" ${t.day === 'Tuesday' ? 'selected' : ''}>Tuesday</option>
                  <option value="Wednesday" ${t.day === 'Wednesday' ? 'selected' : ''}>Wednesday</option>
                  <option value="Thursday" ${t.day === 'Thursday' ? 'selected' : ''}>Thursday</option>
                  <option value="Friday" ${t.day === 'Friday' ? 'selected' : ''}>Friday</option>
                  <option value="Weekend" ${t.day === 'Weekend' ? 'selected' : ''}>Weekend</option>
                </select>
              </div>
              <div class="form-group"><label>Tags</label><input type="text" id="task-tags" value="${this.escapeHtml(t.tags || '')}"></div>
          </div>
          <div class="form-group"><label>Notes</label><textarea id="task-notes">${this.escapeHtml(t.notes || '')}</textarea></div>
          <div class="form-group"><label>Related Link</label><input type="url" id="task-link" value="${this.escapeHtml(t.link || '')}"></div>
        `;
        const footer = `
          <button class="btn btn-secondary" onclick="app.closeModal()">Cancel</button>
          <button class="btn btn-primary" onclick="app.saveTask()">Save Task</button>
        `;
        this.openModal(existingTask ? 'Edit Task' : 'Add Task', content, footer);
    },

    saveTask() {
        const id = document.getElementById('task-id').value;
        const isNew = document.getElementById('task-is-new').value === 'true';
        const title = document.getElementById('task-title').value.trim();
        if (!title) return this.showToast('Title required', 'error');

        const taskData = {
            id, title,
            status: document.getElementById('task-status').value,
            priority: document.getElementById('task-priority').value,
            day: document.getElementById('task-day').value,
            tags: document.getElementById('task-tags').value,
            notes: document.getElementById('task-notes').value,
            link: document.getElementById('task-link').value
        };

        if (isNew) {
            this.state.data.tasks.push(taskData);
        } else {
            const idx = this.state.data.tasks.findIndex(x => x.id === id);
            if (idx > -1) this.state.data.tasks[idx] = taskData;
        }

        this.saveState();
        this.closeModal();
        this.renderWeekly();
        this.showToast('Task saved', 'success');
    },

    renderPrompts() {
        const container = document.getElementById('prompts-content');
        if (!container) return;

        let prompts = this.state.data.prompts;

        if (this.state.mode === 'public') {
            prompts = prompts.filter(p => this.state.publicPublishedSubset.prompts.includes(p.id));
        }

        container.innerHTML = prompts.map(p => `
            <div class="card glass-panel">
                <div class="card-header">
                    <div>
                        <span class="tag" style="background:rgba(255,0,255,0.1); color:var(--accent-magenta); border:1px solid var(--accent-magenta);">${this.escapeHtml(p.model)}</span>
                        <span class="tag">${this.escapeHtml(p.intent)}</span>
                    </div>
                    ${this.state.mode === 'owner' ? `
                        <div>
                            <button class="icon-btn" onclick="app.togglePublic('${p.id}', 'prompts')" title="Toggle Public" style="color:${this.state.publicPublishedSubset.prompts.includes(p.id) ? 'var(--accent-cyan)' : 'var(--text-muted)'}"><i class="fa-solid fa-globe"></i></button>
                            <button class="icon-btn btn-danger" onclick="app.deletePrompt('${p.id}')"><i class="fa-solid fa-trash"></i></button>
                        </div>
                    ` : ''}
                </div>
                <div style="background:rgba(0,0,0,0.3); padding:16px; border-radius:8px; margin: 12px 0; border:1px solid var(--glass-border); font-family:monospace; color:var(--text-primary); position:relative;">
                    ${this.escapeHtml(p.promptText)}
                </div>
                <div class="grid-2" style="font-size:0.85rem; color:var(--text-muted);">
                    <div><strong>Target:</strong> ${this.escapeHtml(p.emotionalTarget)}</div>
                    <div><strong>Rating:</strong> ${'★'.repeat(p.rating)}${'☆'.repeat(5 - p.rating)}</div>
                </div>
                ${p.outputLink ? `<div style="margin-top:12px;"><a href="${this.escapeHtml(p.outputLink)}" target="_blank" style="color:var(--accent-cyan); text-decoration:none;"><i class="fa-solid fa-image"></i> View Generative Output</a></div>` : ''}
            </div>
        `).join('');

        if (prompts.length === 0) container.innerHTML = `<div style="grid-column: 1/-1; padding:40px; text-align:center; color:var(--text-muted);">No prompts logged${this.state.mode === 'public' ? ' for public view' : ''}.</div>`;
    },

    deletePrompt(id) {
        if (confirm('Delete this prompt log?')) {
            this.state.data.prompts = this.state.data.prompts.filter(p => p.id !== id);
            // remove from public subset
            this.state.publicPublishedSubset.prompts = this.state.publicPublishedSubset.prompts.filter(pid => pid !== id);
            this.saveState();
            this.renderPrompts();
        }
    },

    openPromptModal() {
        const content = `
          <div class="form-group"><label>Prompt Text</label><textarea id="pr-text" style="min-height:100px; font-family:monospace;" placeholder="/imagine prompt:..."></textarea></div>
          <div class="grid-2">
            <div class="form-group"><label>Model / Tool</label><input type="text" id="pr-model" placeholder="Midjourney, Claude, etc."></div>
            <div class="form-group"><label>Intent</label>
              <select id="pr-intent">
                  <option value="ideation">Ideation</option>
                  <option value="testing">Testing</option>
                  <option value="synthesis">Synthesis</option>
                  <option value="refinement">Refinement</option>
              </select>
            </div>
          </div>
          <div class="grid-2">
            <div class="form-group"><label>Emotional Target</label><input type="text" id="pr-emotion" placeholder="e.g. Melancholy, Excitement"></div>
            <div class="form-group"><label>Rating (1-5)</label><input type="number" id="pr-rating" min="1" max="5" value="3"></div>
          </div>
          <div class="form-group"><label>Output Link (Image URL / Post)</label><input type="url" id="pr-link"></div>
          <div class="form-group"><label>Tags</label><input type="text" id="pr-tags"></div>
        `;
        const footer = `<button class="btn btn-secondary" onclick="app.closeModal()">Cancel</button><button class="btn btn-primary" onclick="app.savePrompt()">Save Prompt</button>`;
        this.openModal('Log Prompt', content, footer);
    },

    savePrompt() {
        const promptText = document.getElementById('pr-text').value.trim();
        if (!promptText) return this.showToast('Prompt text required', 'error');

        this.state.data.prompts.unshift({
            id: this.generateId(),
            promptText,
            model: document.getElementById('pr-model').value,
            intent: document.getElementById('pr-intent').value,
            emotionalTarget: document.getElementById('pr-emotion').value,
            rating: parseInt(document.getElementById('pr-rating').value) || 3,
            outputLink: document.getElementById('pr-link').value,
            tags: document.getElementById('pr-tags').value,
            date: new Date().toISOString()
        });

        this.saveState();
        this.closeModal();
        this.renderPrompts();
        this.showToast('Prompt logged', 'success');
    },

    renderExperiments() {
        const container = document.getElementById('experiments-content');
        if (!container) return;

        let experiments = this.state.data.experiments;
        if (this.state.mode === 'public') {
            experiments = experiments.filter(e => this.state.publicPublishedSubset.experiments.includes(e.id));
        }

        container.innerHTML = experiments.map(e => `
            <div class="card glass-panel" style="${e.isMilestone ? 'border-left: 4px solid var(--accent-magenta);' : ''}">
                <div class="card-header">
                    <div>
                        <span class="tag" style="background:var(--highlight);">${this.escapeHtml(e.method)}</span>
                        ${e.isMilestone ? '<span class="tag" style="background:rgba(255,0,255,0.2); color:var(--accent-magenta);">MILESTONE</span>' : ''}
                    </div>
                    ${this.state.mode === 'owner' ? `
                        <div>
                            <button class="icon-btn" onclick="app.togglePublic('${e.id}', 'experiments')" title="Toggle Public" style="color:${this.state.publicPublishedSubset.experiments.includes(e.id) ? 'var(--accent-cyan)' : 'var(--text-muted)'}"><i class="fa-solid fa-globe"></i></button>
                            <button class="icon-btn btn-danger" onclick="app.deleteExperiment('${e.id}')"><i class="fa-solid fa-trash"></i></button>
                        </div>
                    ` : ''}
                </div>
                <div style="margin-top:12px;">
                    <h3 style="font-size:1.1rem; color:var(--text-primary);">Hypothesis</h3>
                    <p style="color:var(--text-muted); font-size:0.95rem; margin-top:4px;">${this.escapeHtml(e.hypothesis)}</p>
                </div>
                <div style="margin-top:12px; padding:12px; border-radius:8px; background:rgba(0,0,0,0.2);">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <strong>Result:</strong> 
                        <span class="tag" style="background:${e.result === 'supported' ? 'rgba(76,175,80,0.2)' : 'rgba(244,67,54,0.2)'}; color:${e.result === 'supported' ? '#4caf50' : '#f44336'};">${e.result.toUpperCase()}</span>
                    </div>
                </div>
                <div style="margin-top:12px; font-size:0.9rem;">
                    <strong>Takeaway:</strong> ${this.escapeHtml(e.takeaway)}
                </div>
            </div>
        `).join('');

        if (experiments.length === 0) container.innerHTML = `<div style="grid-column: 1/-1; padding:40px; text-align:center; color:var(--text-muted);">No experiments logged.</div>`;
    },

    deleteExperiment(id) {
        if (confirm('Delete experiment?')) {
            this.state.data.experiments = this.state.data.experiments.filter(e => e.id !== id);
            this.state.publicPublishedSubset.experiments = this.state.publicPublishedSubset.experiments.filter(pid => pid !== id);
            this.saveState();
            this.renderExperiments();
        }
    },

    openExperimentModal() {
        const content = `
          <div class="form-group"><label>Hypothesis</label><textarea id="exp-hyp"></textarea></div>
          <div class="grid-2">
              <div class="form-group"><label>Variables</label><input type="text" id="exp-var" placeholder="Color, Speed"></div>
              <div class="form-group"><label>Method</label><input type="text" id="exp-met" placeholder="A/B Test, Survey"></div>
          </div>
          <div class="form-group"><label>Takeaway / Learning</label><textarea id="exp-takeaway"></textarea></div>
          <div class="grid-2">
            <div class="form-group"><label>Result</label>
                <select id="exp-result">
                    <option value="supported">Supported</option>
                    <option value="mixed">Mixed</option>
                    <option value="not supported">Not Supported</option>
                </select>
            </div>
            <div class="form-group"><label>Milestone</label>
                <select id="exp-milestone"><option value="false">No</option><option value="true">Yes</option></select>
            </div>
          </div>
        `;
        const footer = `<button class="btn btn-secondary" onclick="app.closeModal()">Cancel</button><button class="btn btn-primary" onclick="app.saveExperiment()">Save Experiment</button>`;
        this.openModal('Add Experiment', content, footer);
    },

    saveExperiment() {
        const hypothesis = document.getElementById('exp-hyp').value.trim();
        if (!hypothesis) return this.showToast('Hypothesis required', 'error');

        this.state.data.experiments.unshift({
            id: this.generateId(),
            hypothesis,
            variables: document.getElementById('exp-var').value,
            method: document.getElementById('exp-met').value,
            takeaway: document.getElementById('exp-takeaway').value,
            result: document.getElementById('exp-result').value,
            isMilestone: document.getElementById('exp-milestone').value === 'true',
            date: new Date().toISOString()
        });

        this.saveState();
        this.closeModal();
        this.renderExperiments();
        this.showToast('Experiment logged', 'success');
    },

    togglePublic(id, collection) {
        let subset = this.state.publicPublishedSubset[collection];
        if (!subset) {
            subset = [];
            this.state.publicPublishedSubset[collection] = subset;
        }

        if (subset.includes(id)) {
            this.state.publicPublishedSubset[collection] = subset.filter(x => x !== id);
            this.showToast('Removed from public view', 'info');
        } else {
            this.state.publicPublishedSubset[collection].push(id);
            this.showToast('Added to public view', 'success');
        }
        this.saveState();
        this.renderCurrentSection(); // re-render to update icon color
    },
    renderLinks() {
        const container = document.getElementById('links-content');
        if (!container) return;
        const links = this.state.data.links;
        container.innerHTML = links.map(l => `
            <div class="card glass-panel flex-row">
                <div style="flex:1;">
                    <span class="tag" style="margin-bottom:8px;">${this.escapeHtml(l.category)}</span>
                    <h3 style="font-size:1.1rem; margin-bottom:4px;"><a href="${this.escapeHtml(l.url)}" target="_blank" style="color:var(--text-primary); text-decoration:none;">${this.escapeHtml(l.label)}</a></h3>
                    <p style="font-size:0.85rem; color:var(--text-muted);">${this.escapeHtml(l.notes)}</p>
                </div>
                ${this.state.mode === 'owner' ? `
                    <button class="icon-btn btn-danger" onclick="app.deleteLink('${l.id}')"><i class="fa-solid fa-trash"></i></button>
                ` : ''}
            </div>
        `).join('');
        if (links.length === 0) container.innerHTML = `<div style="grid-column: 1/-1; text-align:center; color:var(--text-muted); padding:24px;">No links</div>`;
    },

    deleteLink(id) {
        if (confirm('Delete link?')) {
            this.state.data.links = this.state.data.links.filter(x => x.id !== id);
            this.saveState();
            this.renderLinks();
        }
    },

    openLinkModal() {
        const content = `
          <div class="form-group"><label>Category</label><input type="text" id="lnk-cat" placeholder="e.g. Inspiration, Tool"></div>
          <div class="form-group"><label>Label</label><input type="text" id="lnk-lbl"></div>
          <div class="form-group"><label>URL</label><input type="url" id="lnk-url"></div>
          <div class="form-group"><label>Notes</label><textarea id="lnk-notes"></textarea></div>
        `;
        const footer = `<button class="btn btn-secondary" onclick="app.closeModal()">Cancel</button><button class="btn btn-primary" onclick="app.saveLink()">Save Link</button>`;
        this.openModal('Add Link', content, footer);
    },

    saveLink() {
        if (!document.getElementById('lnk-lbl').value || !document.getElementById('lnk-url').value) return this.showToast('Label and URL required', 'error');
        this.state.data.links.unshift({
            id: this.generateId(),
            category: document.getElementById('lnk-cat').value || 'Uncategorized',
            label: document.getElementById('lnk-lbl').value,
            url: document.getElementById('lnk-url').value,
            notes: document.getElementById('lnk-notes').value
        });
        this.saveState();
        this.closeModal();
        this.renderLinks();
        this.showToast('Link added', 'success');
    },

    renderAnnouncements() {
        const container = document.getElementById('announcements-content');
        if (!container) return;
        const items = this.state.data.announcements;
        container.innerHTML = items.sort((a, b) => new Date(b.date) - new Date(a.date)).map(a => `
            <div class="card glass-panel" style="${a.pinned ? 'border-left: 4px solid var(--accent-cyan);' : ''}">
                <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                    <div>
                        <div style="font-size:0.75rem; color:var(--text-muted); margin-bottom:4px;">${new Date(a.date).toLocaleDateString()} ${a.pinned ? ' • <span style="color:var(--accent-cyan)"><i class="fa-solid fa-thumbtack"></i> Pinned</span>' : ''}</div>
                        <h3 style="font-size:1.2rem; color:var(--text-primary); margin-bottom:8px;">${this.escapeHtml(a.title)}</h3>
                    </div>
                    ${this.state.mode === 'owner' ? `
                        <button class="icon-btn btn-danger" onclick="app.deleteAnnouncement('${a.id}')"><i class="fa-solid fa-trash"></i></button>
                    ` : ''}
                </div>
                <div style="color:var(--text-muted); line-height:1.5; font-size:0.95rem;">${this.escapeHtml(a.body)}</div>
            </div>
        `).join('');
        if (items.length === 0) container.innerHTML = `<div style="text-align:center; color:var(--text-muted); padding:24px;">No announcements</div>`;
    },

    deleteAnnouncement(id) {
        if (confirm('Delete announcement?')) {
            this.state.data.announcements = this.state.data.announcements.filter(x => x.id !== id);
            this.saveState();
            this.renderAnnouncements();
        }
    },

    openAnnouncementModal() {
        const content = `
          <div class="form-group"><label>Title</label><input type="text" id="ann-title"></div>
          <div class="form-group"><label>Body</label><textarea id="ann-body" style="height:120px;"></textarea></div>
          <div class="form-group"><label>Pin to Top</label><select id="ann-pin"><option value="false">No</option><option value="true">Yes</option></select></div>
        `;
        const footer = `<button class="btn btn-secondary" onclick="app.closeModal()">Cancel</button><button class="btn btn-primary" onclick="app.saveAnnouncement()">Post</button>`;
        this.openModal('New Announcement', content, footer);
    },

    saveAnnouncement() {
        if (!document.getElementById('ann-title').value) return this.showToast('Title required', 'error');
        this.state.data.announcements.unshift({
            id: this.generateId(),
            title: document.getElementById('ann-title').value,
            body: document.getElementById('ann-body').value,
            pinned: document.getElementById('ann-pin').value === 'true',
            date: new Date().toISOString()
        });
        this.saveState();
        this.closeModal();
        this.renderAnnouncements();
        this.showToast('Announcement posted', 'success');
    },
    // === Results & Case Study Section ===
    renderResults() {
        const container = document.getElementById('results-content');
        if (!container) return;
        const results = this.state.data.results;
        container.innerHTML = results.map(r => {
            if (r.type === 'comparisonGraph') {
                return `
                <div class="card glass-panel" style="grid-column: span 2;">
                    <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                        <div>
                            <span class="tag" style="margin-bottom:8px; background:rgba(0,255,255,0.1); color:var(--accent-cyan); border:1px solid rgba(0,255,255,0.2);">AI vs Human Comparison</span>
                            <h3 style="font-size:1.4rem; color:var(--text-primary); margin-bottom:8px;">${this.escapeHtml(r.experiment)}</h3>
                        </div>
                        ${this.state.mode === 'owner' ? `
                            <button class="icon-btn btn-danger" onclick="app.deleteResult('${r.id}')"><i class="fa-solid fa-trash"></i></button>
                        ` : ''}
                    </div>
                    
                    <div style="margin: 32px 0;">
                        <div style="display:flex; justify-content:space-between; margin-bottom:12px; font-weight:600;">
                            <span style="color:var(--accent-cyan); font-size:1.1rem;">Human Preference (${parseFloat(r.humanPreference).toFixed(0)}%)</span>
                            <span style="color:var(--accent-magenta); font-size:1.1rem;">AI Preference (${parseFloat(r.aiPreference).toFixed(0)}%)</span>
                        </div>
                        <div style="width:100%; height:32px; display:flex; border-radius:16px; overflow:hidden; box-shadow:0 0 16px rgba(0,0,0,0.5); background:rgba(255,255,255,0.05); border:1px solid var(--glass-border);">
                            <div style="width:0%; background:linear-gradient(90deg, rgba(0,255,255,0.6), var(--accent-cyan)); transition: width 1.2s cubic-bezier(0.175, 0.885, 0.32, 1.275);" class="graph-bar" data-width="${r.humanPreference}%"></div>
                            <div style="width:0%; background:linear-gradient(90deg, var(--accent-magenta), rgba(255,0,255,0.6)); transition: width 1.2s cubic-bezier(0.175, 0.885, 0.32, 1.275);" class="graph-bar" data-width="${r.aiPreference}%"></div>
                        </div>
                    </div>
                    
                    <div class="grid-2" style="margin-top:24px; padding-top:24px; border-top:1px solid var(--glass-border);">
                        <div>
                            <h4 style="margin-bottom:8px; color:var(--text-muted);">Interpretation / Notes</h4>
                            <p style="font-size:0.95rem; line-height:1.5;">${this.escapeHtml(r.notes)}</p>
                        </div>
                        <div style="text-align: right;">
                            <span style="color:var(--text-muted); font-size:0.9rem;">Total Participants:</span>
                            <span style="color:var(--text-primary); font-size:1.4rem; font-weight:bold; margin-left:8px;">${parseFloat(r.participants)}</span>
                        </div>
                    </div>
                </div>
                `;
            }

            return `
            <div class="card glass-panel" style="grid-column: span 2;">
                <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                    <div>
                        <span class="tag" style="margin-bottom:8px;">${this.escapeHtml(r.date ? new Date(r.date).toLocaleDateString() : '')}</span>
                        <h3 style="font-size:1.4rem; color:var(--text-primary); margin-bottom:8px;">${this.escapeHtml(r.title)}</h3>
                        <div style="font-size:0.85rem; color:var(--accent-cyan); margin-bottom:16px;">Related Exp: ${this.escapeHtml(r.relatedExp)}</div>
                    </div>
                    ${this.state.mode === 'owner' ? `
                        <button class="icon-btn btn-danger" onclick="app.deleteResult('${r.id}')"><i class="fa-solid fa-trash"></i></button>
                    ` : ''}
                </div>
                
                <div class="grid-2">
                    <div>
                        <h4 style="margin-bottom:8px; color:var(--text-muted);">Summary of Findings</h4>
                        <p style="font-size:0.95rem; line-height:1.5; margin-bottom:16px;">${this.escapeHtml(r.summary)}</p>
                        
                        <h4 style="margin-bottom:8px; color:var(--text-muted);">Key Insight / Takeaway</h4>
                        <div style="padding:12px; background:rgba(255,255,255,0.05); border-left:3px solid var(--accent-magenta); border-radius:4px; font-size:0.95rem;">
                            ${this.escapeHtml(r.takeaway)}
                        </div>
                    </div>
                    
                    <div>
                        ${r.chartType !== 'none' ? `
                            <h4 style="margin-bottom:12px; color:var(--text-muted);">Audience Test Results</h4>
                            <div style="margin-bottom:20px; padding:16px; background:rgba(0,0,0,0.2); border-radius:8px;">
                                ${this.renderChart(r.chartType, r.chartData)}
                            </div>
                        ` : ''}
                        
                        ${r.evidenceUrl ? `
                            <h4 style="margin-bottom:8px; color:var(--text-muted);">Evidence / Artifact</h4>
                            <a href="${this.escapeHtml(r.evidenceUrl)}" target="_blank" class="btn btn-secondary" style="font-size:0.8rem;"><i class="fa-solid fa-external-link-alt"></i> View Artifact</a>
                        ` : ''}
                    </div>
                </div>
                
                ${r.tags ? `<div style="margin-top:16px; padding-top:16px; border-top:1px solid var(--glass-border);">${r.tags.split(',').map(t => `<span class="tag" style="background:rgba(255,0,255,0.1); color:var(--accent-magenta); border:1px solid rgba(255,0,255,0.2); margin-right:8px;">${this.escapeHtml(t.trim())}</span>`).join('')}</div>` : ''}
            </div>
            `;
        }).join('');

        // Trigger graph animations
        setTimeout(() => {
            document.querySelectorAll('#results-content .graph-bar').forEach(bar => {
                bar.style.width = bar.getAttribute('data-width');
            });
        }, 50);

        if (results.length === 0) container.innerHTML = `<div style="grid-column: 1/-1; text-align:center; color:var(--text-muted); padding:24px;">No results recorded yet.</div>`;
    },

    deleteResult(id) {
        if (confirm('Delete result entry?')) {
            this.state.data.results = this.state.data.results.filter(x => x.id !== id);
            this.saveState();
            this.renderResults();
        }
    },

    openResultModal() {
        const content = `
          <div class="form-group"><label>Title</label><input type="text" id="res-title"></div>
          <div class="form-group"><label>Related Experiment</label><input type="text" id="res-exp" placeholder="e.g. Exp #04 - Neon UI"></div>
          <div class="form-group"><label>Summary of Findings</label><textarea id="res-summary"></textarea></div>
          <div class="form-group"><label>Key Insight / Takeaway</label><textarea id="res-takeaway" style="height:60px;"></textarea></div>
          <div class="form-group"><label>Evidence Link (URL)</label><input type="url" id="res-url"></div>
          
          <h4 style="margin:20px 0 10px; padding-bottom:10px; border-bottom:1px solid var(--glass-border);">Results Visualization</h4>
          <div class="form-group"><label>Chart Type</label>
            <select id="res-chart">
              <option value="none">None</option>
              <option value="percentage">Simple Percentage</option>
              <option value="comparison">Comparison (AI vs Human)</option>
              <option value="bar">Bar Chart</option>
            </select>
          </div>
          <div class="form-group"><label>Chart Data (Format carefully)</label>
            <input type="text" id="res-chart-data" placeholder="Percentage: '78%' | Others: 'AI: 40, Human: 60'">
          </div>
          
          <div class="form-group" style="margin-top:16px;"><label>Tags (comma separated)</label><input type="text" id="res-tags"></div>
        `;
        const footer = `<button class="btn btn-secondary" onclick="app.closeModal()">Cancel</button><button class="btn btn-primary" onclick="app.saveResult()">Save Result</button>`;
        this.openModal('Add Result & Case Study', content, footer);
    },

    saveResult() {
        if (!document.getElementById('res-title').value) return this.showToast('Title required', 'error');
        this.state.data.results.unshift({
            id: this.generateId(),
            title: document.getElementById('res-title').value,
            relatedExp: document.getElementById('res-exp').value,
            summary: document.getElementById('res-summary').value,
            takeaway: document.getElementById('res-takeaway').value,
            evidenceUrl: document.getElementById('res-url').value,
            chartType: document.getElementById('res-chart').value,
            chartData: document.getElementById('res-chart-data').value,
            tags: document.getElementById('res-tags').value,
            date: new Date().toISOString()
        });
        this.saveState();
        this.closeModal();
        this.renderResults();
        this.showToast('Result added', 'success');
    },

    openComparisonModal() {
        const content = `
          <div class="form-group"><label>Experiment Name</label><input type="text" id="cmp-exp" placeholder="e.g. Emotional Perception Music Test"></div>
          <div class="grid-2">
            <div class="form-group"><label>Human Preference (%)</label><input type="number" id="cmp-human" placeholder="72" min="0" max="100"></div>
            <div class="form-group"><label>AI Preference (%)</label><input type="number" id="cmp-ai" placeholder="28" min="0" max="100"></div>
          </div>
          <div class="form-group"><label>Total Participants</label><input type="number" id="cmp-participants" placeholder="34" min="0"></div>
          <div class="form-group"><label>Notes / Interpretation</label><textarea id="cmp-notes" placeholder="Most listeners described the human song as more emotionally authentic."></textarea></div>
        `;
        const footer = `<button class="btn btn-secondary" onclick="app.closeModal()">Cancel</button><button class="btn btn-primary" onclick="app.saveComparison()">Save Graph</button>`;
        this.openModal('Add AI vs Human Comparison', content, footer);
    },

    saveComparison() {
        if (!document.getElementById('cmp-exp').value) return this.showToast('Experiment name required', 'error');
        this.state.data.results.unshift({
            id: this.generateId(),
            type: 'comparisonGraph',
            experiment: document.getElementById('cmp-exp').value,
            humanPreference: document.getElementById('cmp-human').value || 0,
            aiPreference: document.getElementById('cmp-ai').value || 0,
            participants: document.getElementById('cmp-participants').value || 0,
            notes: document.getElementById('cmp-notes').value,
            date: new Date().toISOString()
        });
        this.saveState();
        this.closeModal();
        this.renderResults();
        this.showToast('Comparison Graph added', 'success');
    },

    renderChart(type, dataStr) {
        if (!dataStr) return '<div style="color:var(--text-muted); font-size:0.85rem;">No data</div>';

        if (type === 'percentage') {
            return `<div style="display:flex; align-items:center; justify-content:center; height:100px;">
                <div style="font-size:3.5rem; font-weight:700; background:linear-gradient(135deg, var(--accent-cyan), var(--accent-magenta)); -webkit-background-clip:text; -webkit-text-fill-color:transparent;">${this.escapeHtml(dataStr)}</div>
            </div>`;
        }

        // Parse pairs: "AI: 40, Human: 60"
        let pairs = [];
        try {
            pairs = dataStr.split(',').map(s => {
                const parts = s.split(':');
                return { label: parts[0].trim(), val: parseFloat(parts[1]) };
            });
        } catch (e) { return 'Invalid data format'; }

        if (pairs.length === 0) return '';

        if (type === 'comparison') {
            const sum = pairs.reduce((acc, p) => acc + p.val, 0) || 100;
            const p1 = pairs[0];
            const p2 = pairs[1] || { label: 'Other', val: sum - p1.val };
            const pct1 = (p1.val / sum) * 100;
            const pct2 = (p2.val / sum) * 100;

            return `
            <div style="display:flex; justify-content:space-between; margin-bottom:8px; font-size:0.9rem;">
                <span style="font-weight:600; color:var(--accent-cyan);">${this.escapeHtml(p1.label)} (${pct1.toFixed(0)}%)</span>
                <span style="font-weight:600; color:var(--accent-magenta);">${this.escapeHtml(p2.label)} (${pct2.toFixed(0)}%)</span>
            </div>
            <div style="width:100%; height:24px; display:flex; border-radius:12px; overflow:hidden; box-shadow:0 0 10px rgba(0,0,0,0.5);">
                <div style="width:${pct1}%; background:linear-gradient(90deg, rgba(0,255,255,0.6), var(--accent-cyan)); display:flex; align-items:center; padding-left:12px; font-size:0.75rem; color:#000; font-weight:bold;">${p1.val}</div>
                <div style="width:${pct2}%; background:linear-gradient(90deg, var(--accent-magenta), rgba(255,0,255,0.6)); display:flex; align-items:center; justify-content:flex-end; padding-right:12px; font-size:0.75rem; color:#fff; font-weight:bold;">${p2.val}</div>
            </div>`;
        }

        if (type === 'bar') {
            const max = Math.max(...pairs.map(p => p.val));
            return `<div style="display:flex; flex-direction:column; gap:12px;">
                ${pairs.map((p, i) => {
                const width = (p.val / max) * 100;
                const color = i % 2 === 0 ? 'var(--accent-purple)' : 'var(--accent-cyan)';
                return `
                    <div>
                        <div style="display:flex; justify-content:space-between; font-size:0.8rem; margin-bottom:4px; color:var(--text-muted);">
                            <span>${this.escapeHtml(p.label)}</span>
                            <span>${p.val}</span>
                        </div>
                        <div style="width:100%; height:12px; background:rgba(255,255,255,0.05); border-radius:6px; overflow:hidden;">
                            <div style="width:${width}%; height:100%; background:${color}; box-shadow:0 0 8px ${color};"></div>
                        </div>
                    </div>`;
            }).join('')}
            </div>`;
        }

        return '';
    },

    // === Project Timeline Section ===
    renderTimeline() {
        const container = document.getElementById('timeline-content');
        if (!container) return;
        const events = this.state.data.timelineEvents;

        container.innerHTML = events.sort((a, b) => new Date(a.date) - new Date(b.date)).map(e => `
            <div style="position:relative; padding-bottom:32px;">
                <div style="position:absolute; left:-30px; top:4px; width:12px; height:12px; border-radius:50%; background:${e.type === 'Milestone' ? 'var(--accent-magenta)' : 'var(--accent-cyan)'}; box-shadow:0 0 10px ${e.type === 'Milestone' ? 'var(--glow-magenta)' : 'rgba(0,255,255,0.5)'}; border:2px solid var(--bg-color);"></div>
                <div class="card glass-panel" style="padding:16px 20px;">
                    <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                        <div>
                            <div style="font-size:0.75rem; color:var(--text-muted); margin-bottom:6px; display:flex; gap:12px;">
                                <span><i class="fa-regular fa-calendar" style="margin-right:4px;"></i> ${new Date(e.date).toLocaleDateString()}</span>
                                <span style="color:${e.type === 'Milestone' ? 'var(--accent-magenta)' : 'var(--accent-cyan)'}; font-weight:600; text-transform:uppercase;">${this.escapeHtml(e.type)}</span>
                            </div>
                            <h3 style="font-size:1.1rem; color:var(--text-primary); margin-bottom:8px;">${this.escapeHtml(e.title)}</h3>
                            <p style="font-size:0.9rem; color:var(--text-muted); line-height:1.4;">${this.escapeHtml(e.description)}</p>
                        </div>
                        ${this.state.mode === 'owner' ? `
                            <button class="icon-btn btn-danger" onclick="app.deleteTimeline('${e.id}')"><i class="fa-solid fa-trash"></i></button>
                        ` : ''}
                    </div>
                    ${e.relatedExp ? `<div style="margin-top:12px; padding-top:12px; border-top:1px dashed var(--glass-border); font-size:0.8rem; color:var(--text-muted);">Related: <span style="color:var(--text-primary);">${this.escapeHtml(e.relatedExp)}</span></div>` : ''}
                </div>
            </div>
        `).join('');

        if (events.length === 0) {
            container.innerHTML = `<div style="text-align:center; color:var(--text-muted); padding:24px;">No timeline events recorded yet.</div>`;
            container.style.borderLeft = 'none';
        } else {
            container.style.borderLeft = '2px solid var(--glass-border)';
        }
    },

    deleteTimeline(id) {
        if (confirm('Delete timeline event?')) {
            this.state.data.timelineEvents = this.state.data.timelineEvents.filter(x => x.id !== id);
            this.saveState();
            this.renderTimeline();
        }
    },

    openTimelineModal() {
        const content = `
          <div class="form-group"><label>Title</label><input type="text" id="tl-title"></div>
          <div class="form-group"><label>Type</label>
            <select id="tl-type">
                <option value="Milestone">Milestone</option>
                <option value="Experiment">Experiment Start/End</option>
                <option value="Announcement">Announcement</option>
            </select>
          </div>
          <div class="form-group"><label>Description</label><textarea id="tl-desc"></textarea></div>
          <div class="form-group"><label>Related Experiment (Optional)</label><input type="text" id="tl-exp" placeholder="e.g. Exp #01"></div>
          <div class="form-group"><label>Date Override (Leave blank for today)</label><input type="date" id="tl-date"></div>
          <div class="form-group"><label>Tags (comma separated)</label><input type="text" id="tl-tags"></div>
        `;
        const footer = `<button class="btn btn-secondary" onclick="app.closeModal()">Cancel</button><button class="btn btn-primary" onclick="app.saveTimeline()">Add Event</button>`;
        this.openModal('Add Timeline Event', content, footer);
    },

    saveTimeline() {
        if (!document.getElementById('tl-title').value) return this.showToast('Title required', 'error');

        const dateInput = document.getElementById('tl-date').value;
        const dateVal = dateInput ? new Date(dateInput).toISOString() : new Date().toISOString();

        this.state.data.timelineEvents.push({
            id: this.generateId(),
            title: document.getElementById('tl-title').value,
            type: document.getElementById('tl-type').value,
            description: document.getElementById('tl-desc').value,
            relatedExp: document.getElementById('tl-exp').value,
            tags: document.getElementById('tl-tags').value,
            date: dateVal
        });

        this.saveState();
        this.closeModal();
        this.renderTimeline();
        this.showToast('Event added to timeline', 'success');
    },

    renderMusic() { document.getElementById('music-content').innerHTML = '<div style="color:var(--text-muted)">Music showcase rendering placeholder...</div>'; },

    escapeHtml(unsafe) {
        if (!unsafe) return '';
        return unsafe.toString()
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    },

    setWeeklyView(view) {
        this.weeklyView = view;
        this.renderCurrentSection();
    },

    enforcePermissions() {
        // Dynamic permissions applied after a render cycle
        const isOwner = this.state.mode === 'owner';
        const dynamicInputs = document.querySelectorAll('.section-container.active input, .section-container.active textarea');
        dynamicInputs.forEach(input => {
            input.disabled = !isOwner;
        });

        document.querySelectorAll('.requires-owner').forEach(el => {
            el.style.display = isOwner ? '' : 'none';
        });
    },

    // Utilities
    exportData() {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(this.state, null, 2));
        const dlAnchorElem = document.createElement('a');
        dlAnchorElem.setAttribute("href", dataStr);
        dlAnchorElem.setAttribute("download", `rcc_export_${new Date().getTime()}.json`);
        dlAnchorElem.click();
        this.showToast('Export triggered', 'success');
    },

    showToast(msg, type = 'info') {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.textContent = msg;
        container.appendChild(toast);

        // trigger reflow
        toast.offsetHeight;
        toast.classList.add('show');

        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    },

    openModal(title, contentHtml, footerHtml = '') {
        document.getElementById('modal-title').textContent = title;
        document.getElementById('modal-body').innerHTML = contentHtml;
        document.getElementById('modal-footer').innerHTML = footerHtml;
        document.getElementById('global-modal').classList.add('active');
    },

    closeModal() {
        document.getElementById('global-modal').classList.remove('active');
    },

    // Auto-generate UUID
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }
};

// Helpers
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func.apply(this, args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

document.addEventListener('DOMContentLoaded', () => {
    app.init();
});
