import { WebR } from 'https://webr.r-wasm.org/latest/webr.mjs';

// ==========================================
// 1. CONFIGURATION SUPABASE
// ==========================================
// REMPLACEZ CES VALEURS PAR CELLES DE VOTRE PROJET SUPABASE 
// (Trouvables dans Supabase Project Settings > API)
const SUPABASE_URL = 'https://pslwvnyauxngwnxwlhqr.supabase.co'; // Ex: 'https://xyz.supabase.co'
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBzbHd2bnlhdXhuZ3dueHdsaHFyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI1NDI4ODgsImV4cCI6MjA4ODExODg4OH0.zm0BDcuUZllMLuDwvTvhYEGY9GE6hbFt7zdeYUjeRcM';

// Initialisation du client Supabase
// window.supabase est disponible grâce au script CDN dans index.html
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);


// ==========================================
// 2. DOM ELEMENTS
// ==========================================
const btnStudent = document.getElementById('btn-student');
const btnAdmin = document.getElementById('btn-admin');
const btnScores = document.getElementById('btn-scores');
const viewStudent = document.getElementById('view-student');
const viewAdmin = document.getElementById('view-admin');
const viewScores = document.getElementById('view-scores');
const viewHome = document.getElementById('view-home');
const modeToggle = document.getElementById('mode-toggle');
const btnHomeStudent = document.getElementById('btn-home-student');
const btnHomeAdmin = document.getElementById('btn-home-admin');

const codeEditorTextarea = document.getElementById('code-editor');
const btnRun = document.getElementById('btn-run');
const btnReset = document.getElementById('btn-reset');
const btnSubmit = document.getElementById('btn-submit');
const exerciseFeedback = document.getElementById('exercise-feedback');
const consoleOutput = document.getElementById('r-console-text');
const webrStatus = document.getElementById('webr-status');

const btnLogin = document.getElementById('btn-login');
const btnLogout = document.getElementById('btn-logout');
const userInfo = document.getElementById('user-info');
const userEmail = document.getElementById('user-email');

const loginModal = document.getElementById('login-modal');
const btnCancelLogin = document.getElementById('btn-cancel-login');
const btnSendCode = document.getElementById('btn-send-code');
const btnVerifyCode = document.getElementById('btn-verify-code');
const inputLoginEmail = document.getElementById('login-email');
const inputLoginCode = document.getElementById('login-code');
const step1 = document.getElementById('modal-step-1');
const step2 = document.getElementById('modal-step-2');
const step1Footer = document.getElementById('modal-footer-1');
const step2Footer = document.getElementById('modal-footer-2');
const loginError1 = document.getElementById('login-error-1');
const loginError2 = document.getElementById('login-error-2');
const adminLoginSection = document.getElementById('admin-login-section');
const toggleAdminLogin = document.getElementById('toggle-admin-login');

const btnSaveExercise = document.getElementById('btn-save-exercise');
const saveStatus = document.getElementById('save-status');
const btnSeedDb = document.getElementById('btn-seed-db');
const seedStatus = document.getElementById('seed-status');
const exerciseSelector = document.getElementById('exercise-selector');
const courseContent = document.getElementById('course-content');
const currentBadge = document.getElementById('current-badge');
const plotContainer = document.getElementById('plot-container');
const outputTabs = document.querySelectorAll('.output-tab');
const outputContents = document.querySelectorAll('.output-content');
const chronoContainer = document.getElementById('chrono-container');
const chronoTime = document.getElementById('chrono-time');
const btnThemeToggle = document.getElementById('btn-theme-toggle');
const themeIcon = document.getElementById('theme-icon');

// New Admin Sub-nav Elements
const adminSubNavBtns = document.querySelectorAll('.sub-tab-btn');
const adminSubPanels = document.querySelectorAll('.admin-sub-panels');
const qaContainer = document.getElementById('qa-container');
const btnAddQA = document.getElementById('btn-add-qa');
const btnPreviewExercise = document.getElementById('btn-preview-exercise');
const adminExercisesList = document.getElementById('admin-exercises-list');

let exercicesList = [];
let editingExerciseId = null; // Tracks if we are editing an existing exercise


// ==========================================
// 3. EDITOR & WEBR INITIALIZATION
// ==========================================

CodeMirror.registerHelper("hint", "r", function (editor, options) {
    const cursor = editor.getCursor();
    const token = editor.getTokenAt(cursor);
    const start = token.start;
    const end = cursor.ch;
    const word = token.string.slice(0, end - start);

    if (!/^[a-zA-Z_0-9\\.]+$/.test(word)) return null;

    const rFunctions = [
        "mean", "median", "var", "sd", "quantile", "summary", "print", "hist",
        "boxplot", "t.test", "plot", "c", "data.frame", "list", "matrix",
        "length", "sum", "min", "max", "seq", "rep", "head", "tail", "str",
        "class", "typeof", "ls", "rm", "library", "require", "install.packages",
        "setwd", "getwd", "paste", "paste0", "gsub", "grep", "if", "else",
        "for", "while", "function", "return"
    ];

    const list = rFunctions.filter(f => f.startsWith(word));

    return {
        list: list,
        from: CodeMirror.Pos(cursor.line, start),
        to: CodeMirror.Pos(cursor.line, end)
    };
});

const editor = CodeMirror.fromTextArea(codeEditorTextarea, {
    mode: 'r',
    theme: 'material-ocean',
    lineNumbers: true,
    tabSize: 4,
    indentUnit: 4,
    matchBrackets: true,
    extraKeys: { "Ctrl-Space": "autocomplete" }
});

editor.setSize(null, '100%');

editor.on("inputRead", function (editor, change) {
    if (change.origin === "+input" && /^[a-zA-Z_0-9]+$/.test(change.text[0])) {
        editor.showHint({ completeSingle: false });
    }
});

let webRInstance = null;
let currentUser = null;
let studentProgress = {};       // Stores code and console per exercise index
let currentExerciseIndex = "";  // Tracks the active exercise index

// ==========================================
// 3.B. THEME & CHRONO
// ==========================================
let currentTheme = localStorage.getItem('theme') || 'dark';

function applyTheme(theme) {
    if (theme === 'light') {
        document.body.setAttribute('data-theme', 'light');
        themeIcon.classList.replace('fa-sun', 'fa-moon');
        if (editor) editor.setOption('theme', 'default');
    } else {
        document.body.removeAttribute('data-theme');
        themeIcon.classList.replace('fa-moon', 'fa-sun');
        if (editor) editor.setOption('theme', 'material-ocean');
    }
    localStorage.setItem('theme', theme);
}

// Initial application
applyTheme(currentTheme);

btnThemeToggle.addEventListener('click', () => {
    currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
    applyTheme(currentTheme);
});

// CHRONO
let chronoDuration = 60 * 60; // 1 heure d'examen par défaut (60 mins = 3600 secondes)
let timeRemaining = chronoDuration;
let chronoInterval = null;

function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function updateChronoDisplay() {
    chronoTime.textContent = formatTime(timeRemaining);
    if (timeRemaining <= 300) { // < 5 minutes (Animation rouge d'urgence)
        chronoContainer.classList.add('chrono-urgent');
    } else {
        chronoContainer.classList.remove('chrono-urgent');
    }
}

function startChrono() {
    timeRemaining = chronoDuration;
    updateChronoDisplay();

    if (chronoInterval) clearInterval(chronoInterval);

    chronoInterval = setInterval(() => {
        if (timeRemaining > 0) {
            timeRemaining--;
            updateChronoDisplay();
        } else {
            clearInterval(chronoInterval);
            chronoTime.textContent = "00:00";
            alert("L'examen est terminé ! Le temps imparti est écoulé. Le code est auto-verrouillé.");
            editor.setOption('readOnly', 'nocursor');
            if (btnSubmit) btnSubmit.disabled = true;
            if (btnRun) btnRun.disabled = true;
        }
    }, 1000);
}

// Le lancement auto du chrono se fait désormais uniquement si on est connecté en tant qu'étudiant.

// ==========================================
// 4. AUTHENTICATION (SUPABASE)
// ==========================================

// 💡 AJOUTEZ ICI VOTRE OU VOS EMAILS DE PROFESSEUR
// Ces emails auront automatiquement accès à l'onglet Admin ET Étudiant sans être bloqués
const ADMIN_EMAILS = [
    'ferdaous.boughattas@unilasalle.fr',
    'votre.nom@unilasalle.fr'
];

async function checkUser() {
    const { data: { user } } = await supabase.auth.getUser();
    currentUser = user;

    // Fallback: Check if a simplified student session exists
    if (!currentUser) {
        const storedEmail = localStorage.getItem('student_session_email');
        if (storedEmail) {
            currentUser = { email: storedEmail, isSimpleStudent: true };
        }
    }

    updateAuthUI();
}

function updateAuthUI() {
    if (currentUser) {
        btnLogin.style.display = 'none';
        userInfo.style.display = 'flex';
        userEmail.textContent = currentUser.email;

        // Si l'utilisateur est un admin déclaré dans ADMIN_EMAILS
        if (currentUser.email && ADMIN_EMAILS.includes(currentUser.email)) {
            btnAdmin.style.display = 'inline-block';
            switchMode('admin');
        } else {
            btnAdmin.style.display = 'none'; // Les étudiants ne verront pas le bouton Admin
            switchMode('student');
            if (!chronoInterval) startChrono(); // Démarre le chrono de l'examen
        }
    } else {
        btnLogin.style.display = 'inline-block';
        userInfo.style.display = 'none';
        btnAdmin.style.display = 'none'; // Caché si déconnecté
        switchMode('home');
    }
}

btnHomeStudent.addEventListener('click', () => btnLogin.click());
btnHomeAdmin.addEventListener('click', () => btnLogin.click());

btnLogin.addEventListener('click', () => {
    loginModal.style.display = 'flex';
    inputLoginEmail.value = '';
    document.getElementById('login-password').value = '';
    loginError1.style.display = 'none';

    // Reset admin login visibility
    if (adminLoginSection && toggleAdminLogin) {
        adminLoginSection.style.display = 'none';
        toggleAdminLogin.style.display = 'inline';
    }
});

if (toggleAdminLogin) {
    toggleAdminLogin.addEventListener('click', (e) => {
        e.preventDefault();
        adminLoginSection.style.display = 'block';
        toggleAdminLogin.style.display = 'none';
    });
}

btnCancelLogin.addEventListener('click', () => {
    loginModal.style.display = 'none';
});

btnSendCode.addEventListener('click', async () => {
    const email = inputLoginEmail.value.trim().toLowerCase();
    const passwordOrCode = document.getElementById('login-password').value.trim();

    if (!email) {
        loginError1.textContent = "Veuillez entrer votre email.";
        loginError1.style.display = 'block';
        return;
    }

    btnSendCode.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Connexion...';
    loginError1.style.display = 'none';

    // 1. ADMIN CASE: Fixed Code check
    const ADMIN_FIXED_CODE = "apex2026R";
    if (ADMIN_EMAILS.includes(email)) {
        if (passwordOrCode === ADMIN_FIXED_CODE) {
            // Log in as admin (try Auth first, fallback to mock)
            const { data: authData } = await supabase.auth.signInWithPassword({
                email: email, password: passwordOrCode
            });
            currentUser = authData?.user || { email: email, isAdmin: true };
            updateAuthUI();
            loginModal.style.display = 'none';
            btnSendCode.innerHTML = 'Se connecter';
            return;
        } else if (!passwordOrCode) {
            btnSendCode.innerHTML = 'Se connecter';
            loginError1.textContent = "Code requis pour l'accès administrateur.";
            loginError1.style.display = 'block';
            return;
        }
    }

    // 2. STUDENT CASE: Simpified login (Email only)
    // Check if email exists in allowed_students
    const { data, error } = await supabase
        .from('allowed_students')
        .select('*')
        .eq('email', email);

    if (error || !data || data.length === 0) {
        btnSendCode.innerHTML = 'Se connecter';
        loginError1.textContent = "Cet email n'est pas autorisé pour l'examen.";
        loginError1.style.display = 'block';
        return;
    }

    // Success: Set session locally
    currentUser = { email: email, isSimpleStudent: true };
    localStorage.setItem('student_session_email', email);

    btnSendCode.innerHTML = 'Se connecter';
    loginModal.style.display = 'none';
    updateAuthUI();
});

btnLogout.addEventListener('click', async () => {
    await supabase.auth.signOut();
    localStorage.removeItem('student_session_email');
    currentUser = null;
    alert("Vous êtes déconnecté.");

    // Arrêter le chrono s'il tournait
    if (chronoInterval) {
        clearInterval(chronoInterval);
        chronoInterval = null;
        chronoTime.textContent = "00:00";
    }

    updateAuthUI();
});

// Appeler la vérification initiale
checkUser();


// ==========================================
// 5. DATABASE OPERATIONS (SUPABASE)
// ==========================================

async function fetchExercices() {
    try {
        const { data, error } = await supabase
            .from('exercices')
            .select('*')
            .order('id', { ascending: true });

        if (error) throw error;
        exercicesList = data || [];

        // Update student selector
        exerciseSelector.innerHTML = '<option value="">-- Sélectionnez un exercice --</option>';
        exercicesList.forEach((ex, index) => {
            const option = document.createElement('option');
            option.value = index;
            option.textContent = ex.title || `Exercice ${ex.id}`;
            exerciseSelector.appendChild(option);
        });

        // Update Admin Bank View
        if (adminExercisesList) {
            adminExercisesList.innerHTML = '';
            exercicesList.forEach((ex, index) => {
                const item = document.createElement('div');
                item.className = 'exercise-bank-item';
                item.style = 'padding: 1rem; background: rgba(255,255,255,0.03); border: 1px solid var(--panel-border); border-radius: 8px; display: flex; justify-content: space-between; align-items: center;';
                item.innerHTML = `
                    <div>
                        <strong style="display: block;">${ex.title}</strong>
                        <span style="font-size: 0.75rem; color: var(--text-secondary);">${ex.theme || 'Statistiques'}</span>
                    </div>
                    <div style="display: flex; gap: 0.5rem;">
                         <button class="action-btn secondary" style="padding: 0.3rem 0.6rem; font-size: 0.75rem;" onclick="window.loadExerciseToEdit(${ex.id})">
                            <i class="fa-solid fa-pen"></i> Modifier
                        </button>
                         <button class="action-btn secondary" style="padding: 0.3rem 0.6rem; font-size: 0.75rem; color: #ff7b72;" onclick="window.deleteExercise(${ex.id})">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </div>
                `;
                adminExercisesList.appendChild(item);
            });
        }

    } catch (e) {
        console.error("Erreur chargement:", e);
        exerciseSelector.innerHTML = '<option value="">Erreur Supabase</option>';
    }
}

exerciseSelector.addEventListener('change', async (e) => {
    const newIndex = e.target.value;

    // 1. Sauvegarder l'état actuel avant de changer (si un exercice était déjà sélectionné)
    if (currentExerciseIndex !== "") {
        studentProgress[currentExerciseIndex] = {
            code: editor.getValue(),
            console: document.getElementById('r-console-text').innerHTML,
            feedbackHtml: exerciseFeedback.innerHTML,
            feedbackDisplay: exerciseFeedback.style.display,
            feedbackBg: exerciseFeedback.style.backgroundColor,
            feedbackCol: exerciseFeedback.style.color
        };

        // Sauvegarder la mémoire R de cet exercice dans le VFS (Virtual File System de WebR)
        if (webRInstance) {
            try {
                await webRInstance.evalRVoid(`save.image('/tmp/env_${currentExerciseIndex}.RData')`);
            } catch (err) { console.error("Erreur sauvegarde RData:", err); }
        }
    }

    if (newIndex === "") {
        currentExerciseIndex = "";
        return;
    }

    // Nettoyer l'environnement global R pour le nouvel exercice
    if (webRInstance) {
        try {
            await webRInstance.evalRVoid(`rm(list = ls(all.names = TRUE))`);
        } catch (err) { }
    }

    const ex = exercicesList[newIndex];
    if (ex) {
        courseContent.innerHTML = ex.description;
        currentBadge.textContent = ex.level ? `Niveau: ${ex.level}` : '';
        currentBadge.style.display = ex.level ? 'inline-block' : 'none';

        // 2. Déverrouiller en cas de changement d'exercice par défaut
        editor.setOption('readOnly', false);
        if (btnSubmit) btnSubmit.disabled = false;
        if (btnRun) btnRun.disabled = false;

        // 3. Restaurer l'état précédent de cet exercice, ou charger ses données par défaut
        if (studentProgress[newIndex]) {
            const saved = studentProgress[newIndex];
            editor.setValue(saved.code);
            document.getElementById('r-console-text').innerHTML = saved.console;

            exerciseFeedback.innerHTML = saved.feedbackHtml || '';
            exerciseFeedback.style.display = saved.feedbackDisplay || 'none';
            exerciseFeedback.style.backgroundColor = saved.feedbackBg || '';
            exerciseFeedback.style.color = saved.feedbackCol || '';

            // Si la réponse était correcte ou verrouillée, re-verrouiller l'éditeur
            if (saved.feedbackHtml && (saved.feedbackHtml.includes('verrouillé') || saved.feedbackHtml.includes('verrouillée'))) {
                editor.setOption('readOnly', 'nocursor');
                btnSubmit.disabled = true;
            }

        } else {
            // Premier chargement de l'exercice - nettoyer la console et le feedback
            editor.setValue(ex.start_code || "# Tapez votre code R ici");
            document.getElementById('r-console-text').innerHTML = '';
            if (exerciseFeedback) exerciseFeedback.style.display = 'none';

            // Si le plot existait, on nettoie aussi pour le nouvel exercice (optionnel)
            plotContainer.innerHTML = '';
            const placeholder = document.querySelector('.placeholder-text');
            if (placeholder) placeholder.style.display = 'block';
        }

        // Charger l'environnement R de cet exercice s'il existe
        if (webRInstance && studentProgress[newIndex]) {
            try {
                await webRInstance.evalRVoid(`if(file.exists('/tmp/env_${newIndex}.RData')) load('/tmp/env_${newIndex}.RData')`);
            } catch (err) { console.error("Erreur chargement RData:", err); }
        }

        currentExerciseIndex = newIndex;
    }
});

// Chargement initial
fetchExercices();

// Abonnement Temps Réel Supabase (Mise à jour automatique quand la base change)
supabase
    .channel('public:exercices')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'exercices' }, payload => {
        // Si n'importe quel exercice est créé, modifié, ou supprimé depuis Supabase, 
        // l'application Web re-télécharge la liste à jour automatiquement en arrière plan.
        fetchExercices();
    })
    .subscribe();

btnSaveExercise.addEventListener('click', async () => {
    if (!currentUser) {
        alert("Vous devez être connecté en tant qu'administrateur pour sauvegarder.");
        return;
    }

    const title = document.getElementById('ex-title').value;
    const theme = "Statistiques";
    const desc = document.getElementById('ex-desc').value;

    // Collect Q&A pairs and merge them into start_code and solution_code
    const startLines = [];
    const solutionLines = [];

    const qaPairs = document.querySelectorAll('.qa-pair-container');
    qaPairs.forEach((pair, index) => {
        const start = pair.querySelector('.ex-qa-start').value;
        const solution = pair.querySelector('.ex-qa-solution').value;

        if (start.trim() || solution.trim()) {
            startLines.push(`# Étape ${index + 1}\n${start}`);
            solutionLines.push(`# Étape ${index + 1}\n${solution}`);
        }
    });

    const startCode = startLines.join('\n\n');
    const solution = solutionLines.join('\n\n');

    if (!title || !desc || !solution) {
        alert("Veuillez remplir au moins le titre, la description et une solution.");
        return;
    }

    btnSaveExercise.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> En cours...';

    // Calculation of points
    let dbTotalPoints = 0;
    let dbPointsPerQuestion = [];
    let dbCurrentPoints = 1;

    solution.split('\n').forEach(line => {
        const match = line.match(/@p(?:oin)?ts?\s*=\s*(\d+)/i);
        if (match) dbCurrentPoints = parseInt(match[1], 10);

        const cLine = line.replace(/#.*/g, '').replace(/\s+/g, '');
        if (cLine !== '') {
            dbPointsPerQuestion.push(dbCurrentPoints);
            dbTotalPoints += dbCurrentPoints;
            dbCurrentPoints = 1;
        }
    });
    if (dbTotalPoints === 0) dbTotalPoints = 1;

    let result;
    if (editingExerciseId) {
        // UPDATE MODE
        result = await supabase
            .from('exercices')
            .update({
                theme: theme,
                title: title,
                description: desc,
                start_code: startCode,
                solution_code: solution,
                total_points: dbTotalPoints,
                points_per_question: dbPointsPerQuestion
            })
            .eq('id', editingExerciseId);
    } else {
        // INSERT MODE
        result = await supabase
            .from('exercices')
            .insert([{
                theme: theme,
                title: title,
                description: desc,
                start_code: startCode,
                solution_code: solution,
                level: 'Expert',
                total_points: dbTotalPoints,
                points_per_question: dbPointsPerQuestion
            }]);
    }

    btnSaveExercise.innerHTML = editingExerciseId ? '<i class="fa-solid fa-check"></i> Mis à jour' : '<i class="fa-solid fa-save"></i> Sauvegarder';

    if (result.error) {
        alert("Erreur: " + result.error.message);
    } else {
        saveStatus.style.display = 'inline-block';
        saveStatus.textContent = editingExerciseId ? "Modifications enregistrées !" : "Nouvel exercice créé !";

        setTimeout(() => {
            saveStatus.style.display = 'none';
            btnSaveExercise.innerHTML = '<i class="fa-solid fa-save"></i> Sauvegarder';
        }, 3000);

        editingExerciseId = null; // Reset mode
        fetchExercices();
    }
});

// Admin Sub-nav Logic
adminSubNavBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        adminSubNavBtns.forEach(b => b.classList.remove('active'));
        adminSubPanels.forEach(p => p.style.display = 'none');

        btn.classList.add('active');
        const targetId = btn.getAttribute('data-admin-view');
        document.getElementById(targetId).style.display = 'block';
    });
});

// Dynamic QA Pairs
btnAddQA.addEventListener('click', (e) => {
    if (e) e.preventDefault();
    const count = qaContainer.querySelectorAll('.qa-pair-container').length + 1;
    const div = document.createElement('div');
    div.className = 'qa-pair-container';
    div.style = 'background: rgba(10, 114, 98, 0.03); border: 1px solid #0A726244; border-radius: 12px; overflow: hidden; margin-bottom: 1.5rem;';
    div.innerHTML = `
        <div class="qa-header" style="background: #0A7262; color: white; padding: 0.8rem 1.2rem; display: flex; justify-content: space-between; align-items: center; cursor: pointer;">
            <span style="font-weight: 600;"><i class="fa-solid fa-chevron-down"></i> Étape ${count}</span>
            <button class="tab-btn remove-qa-btn" style="color: #ff7b72; padding: 0; background:none; border:none;" onclick="event.stopPropagation(); this.closest('.qa-pair-container').remove()"><i class="fa-solid fa-trash"></i></button>
        </div>
        <div class="qa-body" style="padding: 1.5rem; display: flex; flex-direction: column; gap: 1.5rem; background: #ffffff;">
            <div style="width: 100%;">
                <label style="font-size: 0.85rem; color: #0A7262; font-weight: 600; display: block; margin-bottom: 0.5rem;">
                    <i class="fa-solid fa-code"></i> Question (Code de départ pour l'étudiant)
                </label>
                <textarea class="textarea-field font-code ex-qa-start" rows="4" style="width: 100%; border-color: #0A726233; background: #fdfdfd; color: #333;" placeholder="# Écrivez ici les commentaires et le code..."></textarea>
            </div>
            <div style="width: 100%;">
                <label style="font-size: 0.85rem; color: #0A7262; font-weight: 600; display: block; margin-bottom: 0.5rem;">
                    <i class="fa-solid fa-check-double"></i> Réponse (Code solution attendu)
                </label>
                <textarea class="textarea-field font-code ex-qa-solution" rows="4" style="width: 100%; border-color: #0A726233; background: #fdfdfd; color: #333;" placeholder="# Écrivez ici la solution exacte..."></textarea>
            </div>
        </div>
    `;
    qaContainer.appendChild(div);
    setupCollapse(div);
});

function setupCollapse(container) {
    const header = container.querySelector('.qa-header');
    const body = container.querySelector('.qa-body');
    const icon = header.querySelector('i');

    // Initial state: ensure it's visible if not explicitly hidden
    if (!body.style.display) body.style.display = 'flex';

    header.onclick = (e) => {
        e.preventDefault();
        if (body.style.display === 'none') {
            body.style.display = 'flex';
            icon.className = 'fa-solid fa-chevron-down';
        } else {
            body.style.display = 'none';
            icon.className = 'fa-solid fa-chevron-right';
        }
    };
}

// Initial setup for the first one if it exists
document.querySelectorAll('.qa-pair-container').forEach(setupCollapse);

// Preview Logic
btnPreviewExercise.addEventListener('click', () => {
    const title = document.getElementById('ex-title').value;
    const desc = document.getElementById('ex-desc').value;

    const startLines = [];
    const qaPairs = document.querySelectorAll('.qa-pair-container');
    qaPairs.forEach((pair, index) => {
        const start = pair.querySelector('.ex-qa-start').value;
        if (start.trim()) startLines.push(`# Étape ${index + 1}\n${start}`);
    });

    const startCode = startLines.join('\n\n');

    // Mettre à jour l'affichage étudiant temporairement (sans sauver en BDD)
    courseContent.innerHTML = desc;
    editor.setValue(startCode || "# Aperçu de l'exercice");

    // Basculer vers le mode étudiant
    switchMode('student');
    alert("Mode Aperçu activé : Voici comment l'étudiant verra votre exercice.");
});

// Function to load an exercise from the bank into the Edit form
window.loadExerciseToEdit = (id) => {
    const ex = exercicesList.find(e => e.id === id);
    if (!ex) return;

    editingExerciseId = id;

    // Switch to Add/Edit tab
    const addTabBtn = document.querySelector('[data-admin-view="view-admin-add"]');
    addTabBtn.click();

    // Fill main fields
    document.getElementById('ex-title').value = ex.title;
    document.getElementById('ex-desc').value = ex.description;

    // Split the codes back into pairs
    // Logic: Look for "# Étape X" headers
    const startBlocks = ex.start_code.split(/# Étape \d+\n/).filter(b => b.trim() !== '');
    const solutionBlocks = ex.solution_code.split(/# Étape \d+\n/).filter(b => b.trim() !== '');

    // Clear existing pairs
    qaContainer.innerHTML = '';

    const maxSteps = Math.max(startBlocks.length, solutionBlocks.length);
    for (let i = 0; i < maxSteps; i++) {
        const startVal = (startBlocks[i] || '').trim();
        const solVal = (solutionBlocks[i] || '').trim();

        const div = document.createElement('div');
        div.className = 'qa-pair-container';
        div.style = 'background: rgba(10, 114, 98, 0.03); border: 1px solid #0A726244; border-radius: 12px; overflow: hidden; margin-bottom: 1.5rem;';
        div.innerHTML = `
            <div class="qa-header" style="background: #0A7262; color: white; padding: 0.8rem 1.2rem; display: flex; justify-content: space-between; align-items: center; cursor: pointer;">
                <span style="font-weight: 600;"><i class="fa-solid fa-chevron-down"></i> Étape ${i + 1}</span>
                <div style="display:flex; gap: 10px; align-items:center;">
                    ${i > 0 ? `<button class="tab-btn remove-qa-btn" style="color: #ff7b72; padding: 0; background:none; border:none;" onclick="event.stopPropagation(); this.closest('.qa-pair-container').remove()"><i class="fa-solid fa-trash"></i></button>` : ''}
                </div>
            </div>
            <div class="qa-body" style="padding: 1.5rem; display: flex; flex-direction: column; gap: 1.5rem; background: #ffffff;">
                <div style="width: 100%;">
                    <label style="font-size: 0.85rem; color: #0A7262; font-weight: 600; display: block; margin-bottom: 0.5rem;">
                        <i class="fa-solid fa-code"></i> Question (Code de départ pour l'étudiant)
                    </label>
                    <textarea class="textarea-field font-code ex-qa-start" rows="4" style="width: 100%; border-color: #0A726233; background: #fdfdfd; color: #333;" placeholder="# Code de départ...">${startVal}</textarea>
                </div>
                <div style="width: 100%;">
                    <label style="font-size: 0.85rem; color: #0A7262; font-weight: 600; display: block; margin-bottom: 0.5rem;">
                        <i class="fa-solid fa-check-double"></i> Réponse (Solution attendue)
                    </label>
                    <textarea class="textarea-field font-code ex-qa-solution" rows="4" style="width: 100%; border-color: #0A726233; background: #fdfdfd; color: #333;" placeholder="# Code solution...">${solVal}</textarea>
                </div>
            </div>
        `;
        qaContainer.appendChild(div);
        setupCollapse(div);
    }

    btnSaveExercise.innerHTML = '<i class="fa-solid fa-save"></i> Mettre à jour';
};

// Reset editing mode when manually clicking "Nouvel Exercice"
document.querySelector('[data-admin-view="view-admin-add"]').addEventListener('click', () => {
    if (!editingExerciseId) {
        document.getElementById('ex-title').value = '';
        document.getElementById('ex-desc').value = '';
        qaContainer.innerHTML = `
            <div class="qa-pair-container" style="background: rgba(10, 114, 98, 0.03); border: 1px solid #0A726244; border-radius: 12px; overflow: hidden;">
                <div class="qa-header" style="background: #0A7262; color: white; padding: 0.8rem 1.2rem; display: flex; justify-content: space-between; align-items: center; cursor: pointer;">
                    <span style="font-weight: 600;"><i class="fa-solid fa-chevron-down"></i> Étape 1</span>
                </div>
                <div class="qa-body" style="padding: 1.5rem; display: flex; flex-direction: column; gap: 1.5rem; background: #ffffff;">
                    <div style="width: 100%;">
                        <label style="font-size: 0.85rem; color: #0A7262; font-weight: 600; display: block; margin-bottom: 0.5rem;">
                            <i class="fa-solid fa-code"></i> Question (Code de départ)
                        </label>
                        <textarea class="textarea-field font-code ex-qa-start" rows="4" style="width: 100%; border-color: #0A726233; background: #fdfdfd; color: #333;" placeholder="# Code de départ..."></textarea>
                    </div>
                    <div style="width: 100%;">
                        <label style="font-size: 0.85rem; color: #0A7262; font-weight: 600; display: block; margin-bottom: 0.5rem;">
                            <i class="fa-solid fa-check-double"></i> Réponse (Solution attendue)
                        </label>
                        <textarea class="textarea-field font-code ex-qa-solution" rows="4" style="width: 100%; border-color: #0A726233; background: #fdfdfd; color: #333;" placeholder="# Code solution..."></textarea>
                    </div>
                </div>
            </div>
        `;
        setupCollapse(qaContainer.querySelector('.qa-pair-container'));
        btnSaveExercise.innerHTML = '<i class="fa-solid fa-save"></i> Sauvegarder';
    }
});

// Delete Function exposed globally for onclick
window.deleteExercise = async (id) => {
    if (!confirm("Supprimer cet exercice définitivement ?")) return;
    const { error } = await supabase.from('exercices').delete().eq('id', id);
    if (error) alert(error.message);
    else fetchExercices();
};

btnSeedDb.addEventListener('click', async () => {
    if (!currentUser) return alert("Action réservée aux administrateurs");

    btnSeedDb.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Importation...';

    const banque = [
        {
            "theme": "Paramètres de Tendance Centrale",
            "title": "Calculs de base (Moyenne et Médiane)",
            "level": "Débutant",
            "description": "<h3>Paramètres de tendance centrale</h3><p>La tendance centrale décrit le 'centre' ou le 'milieu' d'une distribution de données. Les deux mesures les plus courantes sont la <strong>moyenne</strong> (la somme divisée par le nombre) et la <strong>médiane</strong> (la valeur centrale qui coupe le jeu de données en deux moitiés égales).</p><h4>Exercice</h4><div class=\"exercise-box\"><p>Nous utilisons la variable de consommation de carburant <code>mpg</code> du jeu de données <code>mtcars</code>.</p><ol><li>Calculez la moyenne exacte de la variable <code>mpg</code> à l'aide de la fonction <code>mean()</code>.</li><li>Calculez la médiane exacte de cette même variable avec <code>median()</code>.</li></ol></div>",
            "start_code": "# 1. Calcul de la moyenne de mpg\nmoyenne <- \n\n# 2. Calcul de la médiane de mpg\nmediane <- \n\n# Affichage des résultats\nprint(moyenne)\nprint(mediane)",
            "solution_code": "# 1. Calcul de la moyenne de mpg\nmoyenne <- mean(mtcars$mpg)\n\n# 2. Calcul de la médiane de mpg\nmediane <- median(mtcars$mpg)\n\n# Affichage des résultats\nprint(moyenne)\nprint(mediane)"
        },
        {
            "theme": "Paramètres de Dispersion",
            "title": "Évaluer la variabilité (Écart-type et Variance)",
            "level": "Débutant",
            "description": "<h3>Paramètres de Dispersion</h3><p>Une moyenne ne suffit pas pour décrire des données. Il faut savoir si les valeurs sont regroupées autour de cette moyenne (faible dispersion) ou très étalées (forte dispersion). La <strong>variance</strong> (<code>var()</code>) et l'<strong>écart-type</strong> (<code>sd()</code>) sont les mesures reines pour cela.</p><h4>Exercice</h4><div class=\"exercise-box\"><p>Étudiez la dispersion de la puissance des moteurs (variable <code>hp</code>) dans <code>mtcars</code>.</p><ol><li>Calculez la variance de <code>mtcars$hp</code>.</li><li>Calculez l'écart-type de <code>mtcars$hp</code>.</li></ol></div>",
            "start_code": "# 1. Variante (variance) de la puissance (hp)\nvariance_hp <- \n\n# 2. Écart-type (standard deviation)\necart_type_hp <- \n\nprint(variance_hp)\nprint(ecart_type_hp)",
            "solution_code": "# 1. Variante (variance) de la puissance (hp)\nvariance_hp <- var(mtcars$hp)\n\n# 2. Écart-type (standard deviation)\necart_type_hp <- sd(mtcars$hp)\n\nprint(variance_hp)\nprint(ecart_type_hp)"
        },
        {
            "theme": "Paramètres de Position",
            "title": "Division des données (Quartiles & Déciles)",
            "level": "Intermédiaire",
            "description": "<h3>Paramètres de Position</h3><p>Les quartiles divisent votre jeu de données ordonné en 4 parties égales. En R, la fonction <code>quantile()</code> est extrêmement puissante.</p><h4>Exercice</h4><div class=\"exercise-box\"><p>Toujours sur le jeu de données <code>mtcars</code> :</p><ol><li>Utilisez la fonction <code>quantile()</code> pour obtenir les 4 quartiles de la variable poids (<code>wt</code>).</li><li>Affichez spécifiquement le 9ème décile de cette même variable (<code>probs = 0.90</code>).</li></ol></div>",
            "start_code": "# 1. Les 4 quartiles standards du poids (wt)\nquartiles <- \n\n# 2. Le 9ème décile (90%)\ndecile_9 <- \n\nprint(quartiles)\nprint(decile_9)",
            "solution_code": "# 1. Les 4 quartiles standards du poids (wt)\nquartiles <- quantile(mtcars$wt)\n\n# 2. Le 9ème décile (90%)\ndecile_9 <- quantile(mtcars$wt, probs = 0.90)\n\nprint(quartiles)\nprint(decile_9)"
        },
        {
            "theme": "Tests Statistiques",
            "title": "Comparaison de moyennes (Test de Student)",
            "level": "Avancé",
            "description": "<h3>Le T-Test (Test de Student)</h3><p>Le test t de Student permet de déterminer si la moyenne de deux groupes sont statistiquement différentes.</p><h4>Exercice</h4><div class=\"exercise-box\"><p>Nous voulons savoir si la consommation de carburant (<code>mpg</code>) diffère significativement entre les voitures automatiques (<code>am=0</code>) et manuelles (<code>am=1</code>).</p><ol><li>Réalisez un t-test comparant <code>mpg</code> en fonction de la transmission <code>am</code>.</li></ol></div>",
            "start_code": "# Réalisez le t-test pour comparer la consommation (mpg) selon la transmission (am)\nresultat_test <- \n\nprint(resultat_test)",
            "solution_code": "# Réalisez le t-test pour comparer la consommation (mpg) selon la transmission (am)\nresultat_test <- t.test(mpg ~ am, data = mtcars)\n\nprint(resultat_test)"
        },
        {
            "theme": "Graphiques & Visualisation",
            "title": "Répartition (Histogramme & Boîte à moustaches)",
            "level": "Débutant",
            "description": "<h3>Visualisations Statistiques</h3><p>L'œil humain repère mieux les formes et les anomalies en visualisant les données.</p><h4>Exercice</h4><div class=\"exercise-box\"><p>Utilisons le jeu de données <code>iris</code>.</p><ol><li>Affichez un histogramme de <code>Sepal.Length</code> avec la fonction <code>hist()</code>.</li><li>Ajoutez une boîte à moustaches avec <code>boxplot()</code>.</li></ol></div>",
            "start_code": "# 1. Histogramme de la longueur des sépales\n\n\n# 2. Boîte à moustaches de la longueur des sépales\n\n",
            "solution_code": "# 1. Histogramme de la longueur des sépales\nhist(iris$Sepal.Length, main=\"Histogramme des Sépales\", col=\"lightblue\")\n\n# 2. Boîte à moustaches de la longueur des sépales\nboxplot(iris$Sepal.Length, main=\"Boxplot des Sépales\", horizontal=TRUE, col=\"lightgreen\")"
        },
        {
            "theme": "Statistiques descriptives",
            "title": "Moyenne et médiane (Food Consumption)",
            "level": "Débutant",
            "description": "<h3>Moyenne et médiane</h3><p>Dans ce chapitre, vous travaillerez avec l'ensemble de données <code>food_consumption</code> de <a href=\"#\">l'indice 2018 sur l'empreinte carbone alimentaire</a> de nu3. L'ensemble de données <code>food_consumption</code> contient le nombre de kilogrammes de nourriture consommés par personne et par an dans chaque pays, la colonne de catégorie alimentaire <code>food_category</code>, le volume de consommation <code>consumption</code>, et son empreinte carbone (<code>co2_emissions</code>) mesurée en kilogrammes de dioxyde de carbone, ou CO2.</p><p><code>dplyr</code> est chargé pour vous et <code>food_consumption</code> est disponible.</p><h4>Instructions 1/3</h4><div class=\"exercise-box\"><ol><li>Calculez la moyenne des aliments <code>consumption</code> en kilogrammes pour tous les pays de l'ensemble de données <code>food_consumption</code>.</li><li>Calculez la médiane de la consommation de nourriture (<code>consumption</code>) en kilogrammes pour tous les pays de l'ensemble de données <code>food_consumption</code>. Est-ce la même chose que la moyenne ?</li><li>Calculez le mode de <code>consumption</code> pour tous les pays de l'ensemble de données <code>food_consumption</code> en comptant et en triant les valeurs par ordre décroissant.</li></ol></div>",
            "start_code": "# 1. Calculez la moyenne de consumption\nmoyenne_cons <- \n\n# 2. Calculez la médiane de consumption\nmediane_cons <- \n\n# 3. Calculez le mode de consumption (avec count)\n# Indice: food_consumption %>% count(consumption, sort = TRUE)\nmode_cons <- ",
            "solution_code": "# 1. Calculez la moyenne de consumption\nmoyenne_cons <- mean(food_consumption$consumption)\n\n# 2. Calculez la médiane de consumption\nmediane_cons <- median(food_consumption$consumption)\n\n# 3. Calculez le mode de consumption (avec count)\nmode_cons <- food_consumption %>% count(consumption, sort = TRUE)"
        }
    ];

    const { error } = await supabase.from('exercices').insert(banque);

    btnSeedDb.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> Importer la banque d\'exercices';

    if (error) {
        alert("Erreur: " + error.message);
    } else {
        seedStatus.style.display = 'inline-block';
        setTimeout(() => seedStatus.style.display = 'none', 3000);
        fetchExercices();
    }
});


// ==========================================
// 6. UI LOGIC
// ==========================================
function switchMode(mode) {
    btnAdmin.classList.remove('active');
    btnStudent.classList.remove('active');
    btnScores.classList.remove('active');

    // Cacher par défaut l'accueil
    viewHome.classList.add('hidden-view');
    viewHome.classList.remove('active-view');

    // On suppose qu'on est connecté si on passe par ici, sauf si mode === 'home'
    if (mode === 'home') {
        viewHome.classList.add('active-view');
        viewHome.classList.remove('hidden-view');
        viewStudent.classList.add('hidden-view');
        viewStudent.classList.remove('active-view');
        modeToggle.style.display = 'none';
        chronoContainer.style.display = 'none';
        return;
    }

    // Le workspace principal ('view-student', renommé dans le HTML comme main working area) est toujours affiché.
    viewStudent.classList.add('active-view');
    viewStudent.classList.remove('hidden-view');
    modeToggle.style.display = 'flex';

    // Dom Elements pour le panneau de gauche
    const headerStudent = document.getElementById('header-student');
    const headerAdmin = document.getElementById('header-admin');
    const headerScores = document.getElementById('header-scores');

    const contentStudent = document.getElementById('content-student');
    const contentAdmin = document.getElementById('content-admin');
    const contentScores = document.getElementById('content-scores');

    // Cacher tout le contenu du panneau gauche par défaut
    headerStudent.style.display = 'none';
    headerAdmin.style.display = 'none';
    headerScores.style.display = 'none';
    contentStudent.style.display = 'none';
    contentAdmin.style.display = 'none';
    contentScores.style.display = 'none';

    if (mode === 'admin') {
        btnAdmin.classList.add('active');
        headerAdmin.style.display = 'flex';
        contentAdmin.style.display = 'block';
        chronoContainer.style.display = 'none'; // Cacher chrono de l'admin
        document.getElementById('btn-submit').style.display = 'none'; // Pas de soumission à la BDD pour l'admin !
    } else if (mode === 'scores') {
        btnScores.classList.add('active');
        headerScores.style.display = 'flex';
        contentScores.style.display = 'block';
        fetchScores();
        chronoContainer.style.display = 'none'; // Cacher chrono pour scores
        document.getElementById('btn-submit').style.display = 'none'; // Pas de soumission ici
    } else if (mode === 'student') {
        btnStudent.classList.add('active');
        headerStudent.style.display = 'flex';
        contentStudent.style.display = 'block';
        chronoContainer.style.display = 'inline-flex'; // Afficher chrono pour l'étudiant
        document.getElementById('btn-submit').style.display = 'inline-flex'; // Afficher bouton d'envoi
    }
    setTimeout(() => editor.refresh(), 10);
}

btnAdmin.addEventListener('click', () => switchMode('admin'));
btnStudent.addEventListener('click', () => switchMode('student'));
btnScores.addEventListener('click', () => switchMode('scores'));

async function fetchScores() {
    const tableBody = document.getElementById('scores-table-body');
    tableBody.innerHTML = `<tr><td colspan="5" style="padding: 2rem; text-align: center; color: var(--text-secondary);"><i class="fa-solid fa-spinner fa-spin"></i> Chargement des scores...</td></tr>`;

    try {
        const { data, error } = await supabase
            .from('scores')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(50);

        if (error) throw error;

        if (!data || data.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="5" style="padding: 2rem; text-align: center; color: var(--text-secondary);">Aucun score enregistré pour l'instant.</td></tr>`;
            return;
        }

        tableBody.innerHTML = '';
        data.forEach(score => {
            const date = new Date(score.created_at).toLocaleString('fr-FR');
            const row = `
                <tr style="border-bottom: 1px solid var(--panel-border);">
                    <td style="padding: 1rem;"><i class="fa-solid fa-user-circle"></i> ${score.student_name || 'Anonyme'}</td>
                    <td style="padding: 1rem;">${score.exercise_title || 'Exercice inconnu'}</td>
                    <td style="padding: 1rem; font-weight: bold; color: ${score.score_pct >= 50 ? 'var(--success)' : '#ff7b72'};">${score.score_pct}%</td>
                    <td style="padding: 1rem;">${score.earned_points} / ${score.total_points}</td>
                    <td style="padding: 1rem; color: var(--text-secondary); font-size: 0.9em;">${date}</td>
                </tr>
             `;
            tableBody.innerHTML += row;
        });
    } catch (e) {
        console.error("Erreur chargement scores:", e);
        tableBody.innerHTML = `<tr><td colspan="5" style="padding: 2rem; text-align: center; color: #ff7b72;">Erreur lors du chargement des scores.</td></tr>`;
    }
}

function appendConsole(html) {
    consoleOutput.innerHTML += html + '\n';
    consoleOutput.parentElement.scrollTop = consoleOutput.parentElement.scrollHeight;
}

outputTabs.forEach(tab => {
    tab.addEventListener('click', () => {
        outputTabs.forEach(t => t.classList.remove('active'));
        outputContents.forEach(c => c.classList.remove('active-content'));

        tab.classList.add('active');
        const target = tab.getAttribute('data-target');
        document.getElementById(`${target}-output`).classList.add('active-content');
    });
});


// ==========================================
// 7. WEBR ENGINE (R Execution)
// ==========================================
async function initWebR() {
    try {
        webrStatus.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Initialisation de R...';
        webRInstance = new WebR();
        await webRInstance.init();

        webrStatus.innerHTML = '<i class="fa-solid fa-check text-success" style="color:var(--success)"></i> Moteur R prêt !';
        btnRun.disabled = false;

        // Initialiser webr pour supporter nativement le mode canvas
        await webRInstance.evalRVoid('webr::canvas(width = 504, height = 504)');

        // Initialisation des données pour les exercices (Food Consumption)
        await webRInstance.evalRVoid(`
            food_consumption <- data.frame(
                food_category = c("Boeuf", "Porc", "Volaille", "Produits laitiers", "Oeufs", "Riz", "Légumineuses", "Boeuf", "Riz", "Boeuf"),
                consumption = c(12.1, 25.4, 18.2, 110.5, 10.2, 35.1, 5.4, 12.1, 35.1, 12.1),
                co2_emissions = c(312.5, 95.2, 24.1, 150.8, 12.3, 40.5, 3.2, 312.5, 40.5, 312.5)
            )
            # Simulation simplifiée de dplyr pour l'exercice si le package n'est pas installé
            if (!require("dplyr", quietly = TRUE)) {
                # Définition du pipe
                \`%>\` <- function(lhs, rhs) {
                    call <- substitute(rhs)
                    call[[2]] <- substitute(lhs)
                    eval(call, parent.frame())
                }
                # Fonction count simulant celle de dplyr
                count <- function(df, ..., sort = FALSE) {
                    vars <- as.character(substitute(list(...))[-1])
                    res <- as.data.frame(table(df[vars]))
                    names(res) <- c(vars, "n")
                    if(sort) res <- res[order(-res$n),]
                    res
                }
            }
        `);
    } catch (e) {
        webrStatus.innerHTML = `<i class="fa-solid fa-triangle-exclamation" style="color:#ff7b72"></i> Erreur: ${e.message}`;
    }
}

initWebR();

btnRun.addEventListener('click', async () => {
    if (!webRInstance) return;

    const code = editor.getValue();
    if (!code.trim()) return;

    btnRun.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Exécution...';
    btnRun.disabled = true;

    appendConsole(`<span class="r-code-input">> ${code.split('\n').join('\n> ')}</span>`);

    try {
        let sheltr = await new webRInstance.Shelter();

        try {
            // Nettoyer l'ancien graphique
            plotContainer.innerHTML = '';

            // 1. Exécuter le code normalement pour récupérer la sortie Console
            const result = await sheltr.captureR(code, {
                withAutoprint: true,
                captureStreams: true,
                captureConditions: false
            });

            let finalOutput = '';
            if (result.output && result.output.length > 0) {
                result.output.forEach(out => {
                    if (out.type === 'stdout' || out.type === 'stderr') {
                        finalOutput += escapeHtml(out.data) + '\n';
                    }
                });
            }

            if (finalOutput) {
                appendConsole(`<span class="r-code-output">${finalOutput}</span>`);
            } else {
                appendConsole(`<span class="r-code-output">[Code exécuté]</span>`);
            }

            // 2. Tentons une méthode alternative puissante pour le graphique
            await webRInstance.evalRVoid(`
                    local({
                       plotStr <- paste0(
                           "tryCatch({",
                           "png('/tmp/plot.png', width=500, height=500);",
                           "eval(parse(text='", gsub("'", "\\\\'", ${JSON.stringify(code)}), "'));",
                           "; dev.off()",
                           "}, error=function(e){})"
                       )
                       eval(parse(text=plotStr))
                    })
                 `);

            try {
                const imgData = await webRInstance.FS.readFile('/tmp/plot.png');
                if (imgData && imgData.length > 100) {
                    const blob = new Blob([imgData], { type: "image/png" });
                    const url = URL.createObjectURL(blob);

                    let img = document.createElement("img");
                    img.src = url;
                    img.style.maxWidth = '100%';
                    img.style.borderRadius = '5px';
                    img.style.border = '1px solid var(--panel-border)';
                    plotContainer.appendChild(img);

                    // Basculer sur l'onglet Graphiques
                    document.querySelector('[data-target="plots"]').click();
                    const placeholder = document.querySelector('.placeholder-text');
                    if (placeholder) placeholder.style.display = 'none';

                    // Nettoyage interne R
                    await webRInstance.evalRVoid(`if(file.exists('/tmp/plot.png')) file.remove('/tmp/plot.png')`);
                }
            } catch (e) {
                // Pas grave, pas de plot png créé (sans doute aucun code graphique exécuté)
            }

        } catch (e) {
            appendConsole(`<span class="r-error">Erreur: ${e.message}</span>`);
        } finally {
            await sheltr.purge();
        }

    } catch (error) {
        appendConsole(`<span class="r-error">${error.message}</span>`);
    }

    btnRun.innerHTML = '<i class="fa-solid fa-play"></i> Exécuter';
    btnRun.disabled = false;
});

btnSubmit.addEventListener('click', async () => {
    const code = editor.getValue();
    if (!code.trim() || !webRInstance) return;

    // Verrouiller l'éditeur dans les 2 cas
    editor.setOption('readOnly', 'nocursor');
    btnRun.disabled = true;
    btnSubmit.disabled = true;

    btnSubmit.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Correction...';

    // Récupérer la solution attendue
    const index = exerciseSelector.value;
    let expectedCode = '';
    if (index !== "" && exercicesList[index]) {
        expectedCode = exercicesList[index].solution_code || "";
    }

    if (expectedCode === '') {
        exerciseFeedback.style.display = 'block';
        exerciseFeedback.style.backgroundColor = 'rgba(210, 153, 34, 0.2)';
        exerciseFeedback.style.color = '#d29922';
        exerciseFeedback.innerHTML = "<i class=\"fa-solid fa-circle-info\"></i> Exercice libre : il n'y a pas de solution spécifique à valider. Le code est verrouillé.";
        btnSubmit.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Soumettre';
        return;
    }

    let sheltr = await new webRInstance.Shelter();
    try {
        // Exécuter la solution de l'étudiant en bloc unique d'abord (pour vérifier si TOUT est bon d'un coup)
        const resultStudent = await sheltr.captureR(code, { withAutoprint: true });
        let outStudent = resultStudent.output.filter(o => o.type === 'stdout' || o.type === 'stderr').map(o => o.data).join('').trim();

        // Idem pour la solution attendue entière
        const resultExpected = await sheltr.captureR(expectedCode, { withAutoprint: true });
        let outExpected = resultExpected.output.filter(o => o.type === 'stdout' || o.type === 'stderr').map(o => o.data).join('').trim();

        // 1. Analyse pour voir si on peut découper en "questions"
        // On suppose que l'auteur divise ses questions par de simples retours à la ligne doubles (\n\n) ou par des commentaires `# X. ` 
        const studentBlocks = code.split(/\n\s*\n/).filter(b => b.trim() !== '');
        const expectedBlocks = expectedCode.split(/\n\s*\n/).filter(b => b.trim() !== '');

        // 2. Variable Score
        let totalPoints = 0;
        let earnedPoints = 0;
        let isPerfect = false;

        // 3. Vérification globale d'abord
        const codeClean = code.replace(/\s+/g, '');
        const expectedClean = expectedCode.replace(/\s+/g, '');

        // Analyse granulaire (Ligne par Ligne avec Barème manuel)
        const expectedLinesRaw = expectedCode.split('\n');
        const studentLines = code.split('\n').map(l => l.replace(/#.*/g, '').replace(/\s+/g, '')).filter(l => l !== '');

        let currentPoints = 1;
        let expectedSteps = [];

        expectedLinesRaw.forEach(line => {
            const match = line.match(/@p(?:oin)?ts?\s*=\s*(\d+)/i);
            if (match) currentPoints = parseInt(match[1], 10);

            const cLine = line.replace(/#.*/g, '').replace(/\s+/g, '');
            if (cLine !== '') {
                expectedSteps.push({ codeClean: cLine, points: currentPoints });
                totalPoints += currentPoints;
                currentPoints = 1; // par défaut 1 pt pour la ligne R suivante
            }
        });
        if (totalPoints === 0) totalPoints = 1;

        if (outExpected !== "" && outStudent === outExpected) {
            isPerfect = true;
            earnedPoints = totalPoints;
        } else if (codeClean === expectedClean) {
            isPerfect = true;
            earnedPoints = totalPoints;
        } else {
            // Évaluation Ligne par Ligne et distribution des points
            let sLinesCopy = [...studentLines];
            expectedSteps.forEach(step => {
                const indexTrouve = sLinesCopy.indexOf(step.codeClean);
                if (indexTrouve !== -1) {
                    earnedPoints += step.points;
                    sLinesCopy.splice(indexTrouve, 1);
                }
            });
        }

        const scorePct = Math.round((earnedPoints / totalPoints) * 100);

        // Envoyer le score sur Supabase
        let studentStr = "Étudiant Anonyme";
        if (currentUser && currentUser.email) {
            studentStr = currentUser.email;
        } else {
            studentStr = prompt("Quel est votre Prénom et Nom pour enregistrer votre note ?") || "Étudiant Anonyme";
        }

        const titleEx = exercicesList[index] ? exercicesList[index].title : "Exercice";

        // Insertion invisible dans 'scores'
        await supabase.from('scores').insert([{
            student_name: studentStr,
            exercise_id: index,
            exercise_title: titleEx,
            score_pct: scorePct,
            earned_points: earnedPoints,
            total_points: totalPoints
        }]);

        // Afficher la console pour le résultat final
        document.querySelector('[data-target="console"]').click();

        exerciseFeedback.style.display = 'block';
        if (isPerfect || scorePct === 100) {
            exerciseFeedback.style.backgroundColor = 'rgba(35, 134, 54, 0.2)';
            exerciseFeedback.style.color = '#3fb950';
            exerciseFeedback.innerHTML = `<i class="fa-solid fa-circle-check"></i> Succès parfait ! Score : 100% (${totalPoints}/${totalPoints} pts). Le code est verrouillé.`;
            appendConsole(`<span class="r-code-output" style="color:var(--success)">[CORRECTION : EXACT ! Score 100%]</span>`);
        } else if (earnedPoints > 0) {
            exerciseFeedback.style.backgroundColor = 'rgba(210, 153, 34, 0.2)';
            exerciseFeedback.style.color = '#d29922';
            exerciseFeedback.innerHTML = `<i class="fa-solid fa-circle-info"></i> Partiellement correct. Score: ${scorePct}% (${earnedPoints}/${totalPoints} pts).`;
            appendConsole(`<span class="r-code-output" style="color:#d29922">[CORRECTION : INCOMPLET. Score : ${scorePct}%]</span>`);
        } else {
            exerciseFeedback.style.backgroundColor = 'rgba(248, 81, 73, 0.2)';
            exerciseFeedback.style.color = '#ff7b72';
            exerciseFeedback.innerHTML = '<i class="fa-solid fa-circle-xmark"></i> Incorrect. Point de validation (0%). Le code est verrouillé.';
            appendConsole(`<span class="r-error">[CORRECTION : FAUX !]</span>`);
        }
    } catch (e) {
        exerciseFeedback.style.display = 'block';
        exerciseFeedback.style.backgroundColor = 'rgba(248, 81, 73, 0.2)';
        exerciseFeedback.style.color = '#ff7b72';
        exerciseFeedback.innerHTML = "<i class=\"fa-solid fa-triangle-exclamation\"></i> Erreur lors de l'exécution. La réponse est verrouillée.";
    } finally {
        await sheltr.purge();
    }

    btnSubmit.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Soumis';
});

btnReset.addEventListener('click', async () => {
    const i = exerciseSelector.value;

    // Nettoyer la console et le feedback visuel
    document.getElementById('r-console-text').innerHTML = '';
    if (exerciseFeedback) exerciseFeedback.style.display = 'none';
    plotContainer.innerHTML = '';
    const placeholder = document.querySelector('.placeholder-text');
    if (placeholder) placeholder.style.display = 'block';

    // Déverrouiller
    editor.setOption('readOnly', false);
    if (btnSubmit) btnSubmit.disabled = false;
    if (btnRun) btnRun.disabled = false;

    // Vider la mémoire R
    if (webRInstance) {
        try {
            await webRInstance.evalRVoid(`rm(list = ls(all.names = TRUE))`);
            if (i !== "") {
                await webRInstance.evalRVoid(`if(file.exists('/tmp/env_${i}.RData')) file.remove('/tmp/env_${i}.RData')`);
            }
        } catch (err) { }
    }

    if (i !== "" && exercicesList[i]) {
        editor.setValue(exercicesList[i].start_code || "");
        delete studentProgress[i]; // Effacer la mémoire pour cet exercice
    } else {
        editor.setValue('# Tapez votre code R ici\n# Exemple: summary(mtcars)\nmean(mtcars$mpg)');
    }
});

function escapeHtml(unsafe) {
    return unsafe
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}
