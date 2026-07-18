// Helper: Toast message for Admin Panel
function showAdminToast(message, type = 'success') {
    const container = document.getElementById('admin-toast-container');
    if (!container) return;

    const icon = type === 'success' ? 'fa-circle-check' : 'fa-circle-exclamation';
    container.innerHTML = `
        <div class="toast-card ${type}">
            <i class="fa-solid ${icon}"></i>
            <span class="toast-message">${message}</span>
        </div>
    `;
    
    container.classList.add('active');
    
    setTimeout(() => {
        container.classList.remove('active');
    }, 3000);
}

// Initialise Admin Users Database
function initAdminDatabase() {
    if (!localStorage.getItem('adx_users_list')) {
        const defaultUsersList = [
            { name: "Arman", gkid: "AdX-4441", package: "Silver Package", balance: 4500.00, today: 0, last7days: 11400, last30days: 11400, alltime: 612500, email: "admin@arman", isMain: true },
            { name: "Suresh Patel", gkid: "AdX-8821", package: "Golden Package", balance: 1250.00, today: 125, last7days: 2500, last30days: 8500, alltime: 42000, email: "suresh@patel.com" },
            { name: "Priya Sharma", gkid: "AdX-1209", package: "Platinum Package", balance: 8900.00, today: 250, last7days: 5200, last30days: 18000, alltime: 98000, email: "priya@sharma.net" },
            { name: "Rohit Malhotra", gkid: "AdX-3304", package: "Silver Package", balance: 420.00, today: 50, last7days: 1200, last30days: 3500, alltime: 15400, email: "rohit@malhotra.org" }
        ];
        localStorage.setItem('adx_users_list', JSON.stringify(defaultUsersList));
    }
}

// Fetch Admin Database Lists
function getAdminUsers() {
    return JSON.parse(localStorage.getItem('adx_users_list'));
}

function saveAdminUsers(users) {
    localStorage.setItem('adx_users_list', JSON.stringify(users));
}

// Handle Admin Authentications
function handleAdminLogin() {
    const passwordInput = document.getElementById('admin-password-input');
    const enteredPass = passwordInput.value;

    // Check main user's password (default: "admin")
    const user = JSON.parse(localStorage.getItem('adx_user'));
    const correctPass = user ? user.password : 'admin';

    if (enteredPass === correctPass || enteredPass === 'admin') {
        sessionStorage.setItem('admin_logged_in', 'true');
        showAdminToast("Login successful!", "success");
        setTimeout(showDashboardPanel, 800);
    } else {
        showAdminToast("Invalid Admin Pin or Password!", "error");
    }
}

function showDashboardPanel() {
    document.getElementById('admin-auth-view').style.display = 'none';
    document.getElementById('admin-dashboard-view').style.display = 'flex';
    
    // Sidebar Tabs navigation initialization
    switchAdminSection('users');
    loadDashboardStats();
}

function checkAdminAuthState() {
    if (sessionStorage.getItem('admin_logged_in') === 'true') {
        showDashboardPanel();
    } else {
        document.getElementById('admin-auth-view').style.display = 'flex';
        document.getElementById('admin-dashboard-view').style.display = 'none';
    }
}

function logoutAdmin() {
    sessionStorage.removeItem('admin_logged_in');
    showAdminToast("Signing out...", "success");
    setTimeout(() => {
        window.location.reload();
    }, 1000);
}

// Switch Side Menu Tabs
function switchAdminSection(sectionId) {
    const links = document.querySelectorAll('.sidebar-nav-link');
    links.forEach(link => {
        if (link.getAttribute('onclick').includes(sectionId)) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });

    const views = {
        'users': document.getElementById('admin-users-view'),
        'deposits': document.getElementById('admin-deposits-view'),
        'withdrawals': document.getElementById('admin-withdrawals-view'),
        'settings': document.getElementById('admin-settings-view')
    };

    Object.keys(views).forEach(key => {
        if (views[key]) {
            views[key].style.display = key === sectionId ? 'block' : 'none';
        }
    });

    // Refresh active section data
    if (sectionId === 'users') {
        renderUsersListTable();
    } else if (sectionId === 'deposits') {
        renderDepositsListTable();
    } else if (sectionId === 'withdrawals') {
        renderWithdrawalsListTable();
    } else if (sectionId === 'settings') {
        renderSettingsView();
    }
}

// Compute Statistics Overview
function loadDashboardStats() {
    const users = getAdminUsers();
    const transactions = JSON.parse(localStorage.getItem('adx_transactions')) || [];

    // User counts
    document.getElementById('stat-total-users').innerText = users.length;

    // Sum balances
    const totalBalances = users.reduce((acc, curr) => acc + parseFloat(curr.balance), 0);
    document.getElementById('stat-total-balance').innerText = '₹' + totalBalances.toLocaleString('en-IN');

    // Filter deposits
    const pendingDeposits = transactions.filter(t => t.type === 'deposit' && t.status === 'pending');
    document.getElementById('stat-pending-deposits').innerText = pendingDeposits.length;

    // Filter withdrawals
    const pendingWithdrawals = transactions.filter(t => t.type === 'withdraw' && t.status === 'pending');
    document.getElementById('stat-pending-withdraw').innerText = pendingWithdrawals.length;
}

// Users Section logic
function renderUsersListTable(searchQuery = '') {
    const tableBody = document.getElementById('admin-users-table-body');
    if (!tableBody) return;

    // Sync with main user first
    syncMainUserWithList();

    const users = getAdminUsers();
    const filtered = users.filter(u => 
        u.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        u.gkid.toLowerCase().includes(searchQuery.toLowerCase())
    );

    tableBody.innerHTML = filtered.map(u => {
        return `
            <tr>
                <td>
                    <div class="user-row-avatar-info">
                        <div class="live-user-icon-circle" style="width:32px; height:32px; font-size:0.8rem; background: ${u.isMain ? 'var(--gold-grad)' : 'rgba(255,255,255,0.05)'}; color: ${u.isMain ? '#03060c' : '#ffffff'};">${u.name.charAt(0)}</div>
                        <div>
                            <div class="user-row-name-text">${u.name} ${u.isMain ? '<span style="color:#ffd700; font-size:0.7rem;">(You)</span>' : ''}</div>
                            <div class="user-row-subtext">${u.email || 'no-email'}</div>
                        </div>
                    </div>
                </td>
                <td><strong style="color:var(--primary)">${u.gkid}</strong></td>
                <td><span class="admin-status-badge approved">${u.package}</span></td>
                <td><strong>₹${u.balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong></td>
                <td>₹${u.alltime.toLocaleString('en-IN')}</td>
                <td>
                    <button class="action-btn-pill primary" onclick="openEditUserModal('${u.gkid}')">
                        <i class="fa-solid fa-user-pen"></i> Edit
                    </button>
                    ${!u.isMain ? `
                        <button class="action-btn-pill danger" onclick="deleteUserRecord('${u.gkid}')">
                            <i class="fa-solid fa-trash-can"></i> Del
                        </button>
                    ` : ''}
                </td>
            </tr>
        `;
    }).join('');
}

// Sync main user details from user app key
function syncMainUserWithList() {
    const mainUserApp = JSON.parse(localStorage.getItem('adx_user'));
    const adminUsers = getAdminUsers();
    if (!mainUserApp || !adminUsers) return;

    const mainIdx = adminUsers.findIndex(u => u.isMain === true || u.gkid === mainUserApp.gkid);
    if (mainIdx !== -1) {
        adminUsers[mainIdx].name = mainUserApp.name;
        adminUsers[mainIdx].balance = mainUserApp.balance;
        adminUsers[mainIdx].package = mainUserApp.package;
        adminUsers[mainIdx].today = mainUserApp.earnings.today;
        adminUsers[mainIdx].last7days = mainUserApp.earnings.last7days;
        adminUsers[mainIdx].last30days = mainUserApp.earnings.last30days;
        adminUsers[mainIdx].alltime = mainUserApp.earnings.alltime;
        adminUsers[mainIdx].upi = mainUserApp.upi;
        adminUsers[mainIdx].bank = mainUserApp.bank;
        saveAdminUsers(adminUsers);
    }
}

// Date utility helper (timezone safe local date YYYY-MM-DD)
function getLocalDateString(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// Recalculates rolling totals based on daily earnings history logs
function recalculateUserEarnings(user) {
    const todayStr = getLocalDateString();
    
    // Seed history if it is missing (migrating existing mock totals)
    if (!user.earningsHistory) {
        user.earningsHistory = [];
        const last7 = user.last7days || 0;
        const last30 = user.last30days || 0;
        const alltime = user.alltime || 0;
        
        // Spread last7days over yesterday to 6 days ago
        const base = Math.floor(last7 / 6);
        for (let i = 1; i <= 6; i++) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            user.earningsHistory.push({
                date: getLocalDateString(d),
                amount: i === 6 ? last7 - (base * 5) : base,
                timestamp: d.getTime()
            });
        }
        
        // Spread remaining last30days over days 8 to 17
        const diff30 = last30 - last7;
        if (diff30 > 0) {
            const base30 = Math.floor(diff30 / 10);
            for (let i = 8; i <= 17; i++) {
                const d = new Date();
                d.setDate(d.getDate() - i);
                user.earningsHistory.push({
                    date: getLocalDateString(d),
                    amount: i === 17 ? diff30 - (base30 * 9) : base30,
                    timestamp: d.getTime()
                });
            }
        }
        user.alltimeBase = alltime - last30;
    }
    
    const historyMap = {};
    user.earningsHistory.forEach(entry => {
        historyMap[entry.date] = (historyMap[entry.date] || 0) + entry.amount;
    });
    
    // Get today's logs
    user.today = historyMap[todayStr] || 0;
    
    // Calculate last 7 days rolling total
    let last7DaysTotal = 0;
    for (let i = 0; i < 7; i++) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = getLocalDateString(d);
        last7DaysTotal += historyMap[dateStr] || 0;
    }
    user.last7days = last7DaysTotal;
    
    // Calculate last 30 days rolling total
    let last30DaysTotal = 0;
    for (let i = 0; i < 30; i++) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = getLocalDateString(d);
        last30DaysTotal += historyMap[dateStr] || 0;
    }
    user.last30days = last30DaysTotal;
    
    // Calculate lifetime earnings
    let historySum = 0;
    Object.values(historyMap).forEach(amt => {
        historySum += amt;
    });
    if (user.alltimeBase === undefined) {
        user.alltimeBase = (user.alltime || 0) - historySum;
    }
    user.alltime = user.alltimeBase + historySum;
}

// Edit User Modal
let editingUserGkid = null;
let originalUserData = null; // Store original state for preview calculations and diff detection

function updateLivePreview() {
    const previewBox = document.getElementById('admin-live-preview-box');
    if (!previewBox || !originalUserData) return;

    const enteredToday = parseFloat(document.getElementById('admin-edit-today').value) || 0;
    const enteredLast7 = parseFloat(document.getElementById('admin-edit-last7').value) || 0;
    const enteredLast30 = parseFloat(document.getElementById('admin-edit-last30').value) || 0;
    const enteredLastAllTime = parseFloat(document.getElementById('admin-edit-alltime').value) || 0;
    const enteredBalance = parseFloat(document.getElementById('admin-edit-balance').value) || 0;

    const temp = {
        today: enteredToday,
        last7days: enteredLast7,
        last30days: enteredLast30,
        alltime: enteredLastAllTime,
        balance: enteredBalance
    };

    // 1. Calculate Today's difference
    const diffToday = enteredToday - originalUserData.today;

    // 2. Last 7 Days: If not edited directly, apply Today's difference
    if (enteredLast7 === originalUserData.last7days && diffToday !== 0) {
        temp.last7days = originalUserData.last7days + diffToday;
    }
    const diff7 = temp.last7days - originalUserData.last7days;

    // 3. Last 30 Days: If not edited directly, apply Today's difference OR 7 Days difference
    if (enteredLast30 === originalUserData.last30days) {
        if (enteredLast7 !== originalUserData.last7days) {
            temp.last30days = originalUserData.last30days + diff7;
        } else if (diffToday !== 0) {
            temp.last30days = originalUserData.last30days + diffToday;
        }
    }
    const diff30 = temp.last30days - originalUserData.last30days;

    // 4. All Time: If not edited directly, apply Today's difference OR 7 Days difference OR 30 Days difference
    if (enteredLastAllTime === originalUserData.alltime) {
        if (enteredLast30 !== originalUserData.last30days) {
            temp.alltime = originalUserData.alltime + diff30;
        } else if (enteredLast7 !== originalUserData.last7days) {
            temp.alltime = originalUserData.alltime + diff7;
        } else if (diffToday !== 0) {
            temp.alltime = originalUserData.alltime + diffToday;
        }
    }

    // 5. Balance: If not edited directly, auto-add Today's difference
    if (enteredBalance === originalUserData.balance) {
        temp.balance = originalUserData.balance + diffToday;
    }

    // Apply strict validation constraint: Today <= Last 7 Days <= Last 30 Days <= All Time
    // Left-to-right propagation (push larger values up if smaller exceeds them)
    if (temp.today > temp.last7days) temp.last7days = temp.today;
    if (temp.last7days > temp.last30days) temp.last30days = temp.last7days;
    if (temp.last30days > temp.alltime) temp.alltime = temp.last30days;

    // Right-to-left propagation (pull smaller values down if larger is manually set lower)
    if (temp.alltime < temp.last30days) temp.last30days = temp.alltime;
    if (temp.last30days < temp.last7days) temp.last7days = temp.last30days;
    if (temp.last7days < temp.today) temp.today = temp.last7days;

    // Build the preview list
    let html = `<div style="font-size: 0.72rem; text-transform: uppercase; color: #ffd700; font-weight: 700; margin-bottom: 8px;"><i class="fa-solid fa-eye"></i> Earning Changes Live Preview</div>`;
    let rows = '';

    const addRow = (label, orig, curr) => {
        const diff = curr - orig;
        if (diff !== 0) {
            const diffSign = diff > 0 ? '+' : '';
            const diffColor = diff > 0 ? '#00ff66' : '#ff5252';
            return `
                <div style="display: flex; justify-content: space-between; font-size: 0.8rem; margin-bottom: 5px; color: #cbd5e1;">
                    <span>${label}:</span>
                    <span>₹${orig.toLocaleString('en-IN')} → <strong style="color: #ffffff;">₹${curr.toLocaleString('en-IN')}</strong> <span style="color: ${diffColor}; font-weight: 700; margin-left: 5px;">(${diffSign}₹${diff.toLocaleString('en-IN')})</span></span>
                </div>
            `;
        }
        return '';
    };

    rows += addRow("Today's Earnings", originalUserData.today, temp.today);
    rows += addRow("Last 7 Days", originalUserData.last7days, temp.last7days);
    rows += addRow("Last 30 Days", originalUserData.last30days, temp.last30days);
    rows += addRow("All Time Earnings", originalUserData.alltime, temp.alltime);
    rows += addRow("Wallet Balance", originalUserData.balance, temp.balance);

    if (rows === '') {
        previewBox.style.display = 'none';
    } else {
        previewBox.innerHTML = html + rows;
        previewBox.style.display = 'block';
    }
}

function openEditUserModal(gkid) {
    editingUserGkid = gkid;
    const users = getAdminUsers();
    const user = users.find(u => u.gkid === gkid);
    if (!user) return;

    // Seed history database log once if completely missing
    if (!user.earningsHistory) {
        recalculateUserEarnings(user);
        const idx = users.findIndex(u => u.gkid === gkid);
        users[idx] = user;
        saveAdminUsers(users);
    }

    // Set original user state for comparisons
    originalUserData = {
        today: user.today || 0,
        last7days: user.last7days || 0,
        last30days: user.last30days || 0,
        alltime: user.alltime || 0,
        balance: user.balance || 0
    };

    document.getElementById('edit-user-title').innerText = `Editing — ${user.name}`;
    document.getElementById('admin-edit-name').value = user.name;
    document.getElementById('admin-edit-gkid').value = user.gkid;
    document.getElementById('admin-edit-package').value = user.package;
    document.getElementById('admin-edit-balance').value = user.balance;
    
    // Set edit inputs directly from live database record
    document.getElementById('admin-edit-today').value = user.today || 0;
    document.getElementById('admin-edit-last7').value = user.last7days || 0;
    document.getElementById('admin-edit-last30').value = user.last30days || 0;
    document.getElementById('admin-edit-alltime').value = user.alltime || 0;

    // Bind real-time input preview listeners
    const inputs = ['admin-edit-today', 'admin-edit-last7', 'admin-edit-last30', 'admin-edit-alltime', 'admin-edit-balance'];
    inputs.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.removeEventListener('input', updateLivePreview);
            el.addEventListener('input', updateLivePreview);
        }
    });

    // Hide preview box initially
    const previewBox = document.getElementById('admin-live-preview-box');
    if (previewBox) previewBox.style.display = 'none';

    document.getElementById('edit-user-modal-overlay').classList.add('active');
}

function closeEditUserModal() {
    document.getElementById('edit-user-modal-overlay').classList.remove('active');
    editingUserGkid = null;
    originalUserData = null;
}

function saveUserChanges() {
    const saveBtn = document.getElementById('admin-save-btn');
    if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Saving Changes...`;
    }

    // Brief timeout to simulate secure commit and visual state transition
    setTimeout(() => {
        try {
            const users = getAdminUsers();
            const idx = users.findIndex(u => u.gkid === editingUserGkid);
            if (idx === -1) throw new Error("User record not found");

            const user = users[idx];
            
            const enteredToday = parseFloat(document.getElementById('admin-edit-today').value) || 0;
            const enteredLast7 = parseFloat(document.getElementById('admin-edit-last7').value) || 0;
            const enteredLast30 = parseFloat(document.getElementById('admin-edit-last30').value) || 0;
            const enteredLastAllTime = parseFloat(document.getElementById('admin-edit-alltime').value) || 0;
            const enteredBalance = parseFloat(document.getElementById('admin-edit-balance').value) || 0;

            const temp = {
                today: enteredToday,
                last7days: enteredLast7,
                last30days: enteredLast30,
                alltime: enteredLastAllTime,
                balance: enteredBalance
            };

            // Calculate change in Today's earnings
            const diffToday = enteredToday - originalUserData.today;

            // 1. Today's earnings set exactly as entered
            user.today = enteredToday;

            // 2. Last 7 Days: If manual edit, save exactly as typed. Otherwise, add Today's difference.
            if (enteredLast7 !== originalUserData.last7days) {
                temp.last7days = enteredLast7;
            } else if (diffToday !== 0) {
                temp.last7days = originalUserData.last7days + diffToday;
            }
            const diff7 = temp.last7days - originalUserData.last7days;

            // 3. Last 30 Days: If manual edit, save exactly as typed. Otherwise, add Today's difference OR 7 Days difference
            if (enteredLast30 !== originalUserData.last30days) {
                temp.last30days = enteredLast30;
            } else {
                if (enteredLast7 !== originalUserData.last7days) {
                    temp.last30days = originalUserData.last30days + diff7;
                } else if (diffToday !== 0) {
                    temp.last30days = originalUserData.last30days + diffToday;
                }
            }
            const diff30 = temp.last30days - originalUserData.last30days;

            // 4. All Time: If manual edit, save exactly as typed. Otherwise, apply differences
            if (enteredLastAllTime !== originalUserData.alltime) {
                temp.alltime = enteredLastAllTime;
            } else {
                if (enteredLast30 !== originalUserData.last30days) {
                    temp.alltime = originalUserData.alltime + diff30;
                } else if (enteredLast7 !== originalUserData.last7days) {
                    temp.alltime = originalUserData.alltime + diff7;
                } else if (diffToday !== 0) {
                    temp.alltime = originalUserData.alltime + diffToday;
                }
            }

            // 5. Balance: If manually edited, save exactly. Otherwise, auto-add Today's difference.
            if (enteredBalance !== originalUserData.balance) {
                temp.balance = enteredBalance;
            } else {
                temp.balance = originalUserData.balance + diffToday;
            }

            // Apply strict validation constraint: Today <= Last 7 Days <= Last 30 Days <= All Time
            // Left-to-right propagation
            if (temp.today > temp.last7days) temp.last7days = temp.today;
            if (temp.last7days > temp.last30days) temp.last30days = temp.last7days;
            if (temp.last30days > temp.alltime) temp.alltime = temp.last30days;

            // Right-to-left propagation
            if (temp.alltime < temp.last30days) temp.last30days = temp.alltime;
            if (temp.last30days < temp.last7days) temp.last7days = temp.last30days;
            if (temp.last7days < temp.today) temp.today = temp.last7days;

            // Save verified values back to user record
            user.today = temp.today;
            user.last7days = temp.last7days;
            user.last30days = temp.last30days;
            user.alltime = temp.alltime;
            user.balance = temp.balance;

            user.name = document.getElementById('admin-edit-name').value.trim();
            user.package = document.getElementById('admin-edit-package').value.trim();

            // Sync today's log in daily history logs
            const todayStr = getLocalDateString();
            if (!user.earningsHistory) user.earningsHistory = [];
            let todayEntry = user.earningsHistory.find(entry => entry.date === todayStr);
            if (todayEntry) {
                todayEntry.amount = user.today;
            } else {
                user.earningsHistory.push({
                    date: todayStr,
                    amount: user.today,
                    timestamp: new Date().getTime()
                });
            }

            users[idx] = user;
            saveAdminUsers(users);

            // Sync main profile user app localStorage key
            if (user.isMain) {
                const appUser = JSON.parse(localStorage.getItem('adx_user'));
                if (appUser) {
                    appUser.name = user.name;
                    appUser.balance = user.balance;
                    appUser.package = user.package;
                    appUser.earningsHistory = user.earningsHistory;
                    appUser.earnings.today = user.today;
                    appUser.earnings.last7days = user.last7days;
                    appUser.earnings.last30days = user.last30days;
                    appUser.earnings.alltime = user.alltime;
                    appUser.lastEarningTrackedDate = getLocalDateString();
                    localStorage.setItem('adx_user', JSON.stringify(appUser));
                }
            }

            showAdminToast("Changes Saved Successfully", "success");
            closeEditUserModal();
            renderUsersListTable();
            loadDashboardStats();
        } catch (error) {
            showAdminToast(`Error saving changes: ${error.message}`, "error");
        } finally {
            if (saveBtn) {
                saveBtn.disabled = false;
                saveBtn.innerHTML = `<i class="fa-solid fa-circle-check"></i> Save Changes`;
            }
        }
    }, 800);
}

function deleteUserRecord(gkid) {
    if (confirm(`Are you sure you want to delete user ${gkid}?`)) {
        let users = getAdminUsers();
        users = users.filter(u => u.gkid !== gkid);
        saveAdminUsers(users);
        showAdminToast("User deleted!", "success");
        renderUsersListTable();
        loadDashboardStats();
    }
}

// Deposit verification & Payout controls
function renderDepositsListTable() {
    const tableBody = document.getElementById('admin-deposits-table-body');
    if (!tableBody) return;

    const transactions = JSON.parse(localStorage.getItem('adx_transactions')) || [];
    const deposits = transactions.filter(t => t.type === 'deposit');

    if (deposits.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:#64748b">No deposits records.</td></tr>`;
        return;
    }

    tableBody.innerHTML = deposits.map(tx => {
        return `
            <tr>
                <td><strong>${tx.id}</strong></td>
                <td><span style="font-weight:700; color:white">₹${tx.amount.toLocaleString('en-IN')}</span></td>
                <td><span class="admin-status-badge ${tx.status}">${tx.status}</span></td>
                <td><span style="font-size:0.75rem">${tx.details}</span></td>
                <td>${tx.date}</td>
                <td>
                    ${tx.status === 'pending' ? `
                        <button class="action-btn-pill success" onclick="processDeposit('${tx.id}', 'approve')">
                            <i class="fa-solid fa-circle-check"></i> Approve
                        </button>
                        <button class="action-btn-pill danger" onclick="processDeposit('${tx.id}', 'reject')">
                            <i class="fa-solid fa-circle-xmark"></i> Reject
                        </button>
                    ` : '<span style="color:#64748b; font-weight:600">Processed</span>'}
                </td>
            </tr>
        `;
    }).join('');
}

function processDeposit(txId, action) {
    const transactions = JSON.parse(localStorage.getItem('adx_transactions')) || [];
    const txIdx = transactions.findIndex(t => t.id === txId);
    if (txIdx === -1) return;

    const tx = transactions[txIdx];
    if (tx.status !== 'pending') return;

    if (action === 'approve') {
        tx.status = 'approved';
        // Add to main user balance since it's verified
        const appUser = JSON.parse(localStorage.getItem('adx_user'));
        appUser.balance += tx.amount;
        localStorage.setItem('adx_user', JSON.stringify(appUser));
        showAdminToast(`Deposit approved! ₹${tx.amount} credited.`, "success");
    } else {
        tx.status = 'rejected';
        showAdminToast("Deposit request rejected", "error");
    }

    localStorage.setItem('adx_transactions', JSON.stringify(transactions));
    
    // Refresh tables
    renderDepositsListTable();
    loadDashboardStats();
}

// Withdrawals Verification controls
function renderWithdrawalsListTable() {
    const tableBody = document.getElementById('admin-withdrawals-table-body');
    if (!tableBody) return;

    const transactions = JSON.parse(localStorage.getItem('adx_transactions')) || [];
    const withdrawals = transactions.filter(t => t.type === 'withdraw');

    if (withdrawals.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:#64748b">No withdrawals records.</td></tr>`;
        return;
    }

    tableBody.innerHTML = withdrawals.map(tx => {
        return `
            <tr>
                <td><strong>${tx.id}</strong></td>
                <td><span style="font-weight:700; color:white">₹${tx.amount.toLocaleString('en-IN')}</span></td>
                <td><span class="admin-status-badge ${tx.status}">${tx.status}</span></td>
                <td><span style="font-size:0.75rem">${tx.details}</span></td>
                <td>${tx.date}</td>
                <td>
                    ${tx.status === 'pending' ? `
                        <button class="action-btn-pill success" onclick="processWithdrawal('${tx.id}', 'approve')">
                            <i class="fa-solid fa-circle-check"></i> Approve
                        </button>
                        <button class="action-btn-pill danger" onclick="processWithdrawal('${tx.id}', 'reject')">
                            <i class="fa-solid fa-circle-xmark"></i> Reject
                        </button>
                    ` : '<span style="color:#64748b; font-weight:600">Processed</span>'}
                </td>
            </tr>
        `;
    }).join('');
}

function processWithdrawal(txId, action) {
    const transactions = JSON.parse(localStorage.getItem('adx_transactions')) || [];
    const txIdx = transactions.findIndex(t => t.id === txId);
    if (txIdx === -1) return;

    const tx = transactions[txIdx];
    if (tx.status !== 'pending') return;

    if (action === 'approve') {
        tx.status = 'approved';
        showAdminToast(`Withdrawal approved for payout.`, "success");
    } else {
        tx.status = 'rejected';
        // Refund cashout amount since request was denied
        const appUser = JSON.parse(localStorage.getItem('adx_user'));
        appUser.balance += tx.amount;
        localStorage.setItem('adx_user', JSON.stringify(appUser));
        showAdminToast(`Withdrawal rejected! ₹${tx.amount} refunded to user balance.`, "error");
    }

    localStorage.setItem('adx_transactions', JSON.stringify(transactions));
    
    // Refresh tables
    renderWithdrawalsListTable();
    loadDashboardStats();
}

// Announcements & Site Settings Manager
function renderSettingsView() {
    const adminPass = localStorage.getItem('admin_pass') || 'admin';
    document.getElementById('admin-settings-payout-min').value = 500;
    document.getElementById('admin-settings-pass').value = adminPass;
}

function saveGlobalSettings() {
    const newPass = document.getElementById('admin-settings-pass').value.trim();
    if (newPass.length < 4) {
        showAdminToast("Passcode must be at least 4 chars!", "error");
        return;
    }

    localStorage.setItem('admin_pass', newPass);
    showAdminToast("System parameters updated!", "success");
}

// Boot Admin Panel
document.addEventListener('DOMContentLoaded', () => {
    initAdminDatabase();
    checkAdminAuthState();

    // Bind User Search input box
    const searchBox = document.getElementById('admin-user-search-input');
    if (searchBox) {
        searchBox.addEventListener('input', function(e) {
            renderUsersListTable(e.target.value);
        });
    }
});
