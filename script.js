// Default Profile Image SVG (Self-contained, premium dark gradient avatar)
const DEFAULT_AVATAR = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100"><defs><linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%2300f3ff"/><stop offset="100%" stop-color="%239d4edd"/></linearGradient></defs><circle cx="50" cy="50" r="50" fill="url(%23g)"/><path d="M50 30a15 15 0 1 0 0 30 15 15 0 0 0 0-30zm0 37c-18 0-33 11-33 23h66c0-12-15-23-33-23z" fill="%2303060c"/></svg>`;

// Timezone-safe local date utility YYYY-MM-DD
function getLocalDateString(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// Recalculates rolling totals based on history logs
function recalculateEarningsTotals(user) {
    const todayStr = getLocalDateString();
    
    if (!user.earningsHistory) {
        user.earningsHistory = [];
    }
    
    const historyMap = {};
    user.earningsHistory.forEach(entry => {
        historyMap[entry.date] = (historyMap[entry.date] || 0) + entry.amount;
    });
    
    // Set today
    user.earnings.today = historyMap[todayStr] || 0;
    
    // Calculate last 7 days
    let last7DaysTotal = 0;
    for (let i = 0; i < 7; i++) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = getLocalDateString(d);
        last7DaysTotal += historyMap[dateStr] || 0;
    }
    user.earnings.last7days = last7DaysTotal;
    
    // Calculate last 30 days
    let last30DaysTotal = 0;
    for (let i = 0; i < 30; i++) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = getLocalDateString(d);
        last30DaysTotal += historyMap[dateStr] || 0;
    }
    user.earnings.last30days = last30DaysTotal;
    
    // Lifetime earnings
    let historySum = 0;
    Object.values(historyMap).forEach(amt => {
        historySum += amt;
    });
    if (user.earnings.alltimeBase === undefined) {
        user.earnings.alltimeBase = 612500 - historySum;
    }
    user.earnings.alltime = user.earnings.alltimeBase + historySum;
}

// Check and process daily scheduler reset (at midnight 12:00 AM)
function checkDailyEarningRollover(user) {
    const todayStr = getLocalDateString();
    if (!user.lastEarningTrackedDate) {
        user.lastEarningTrackedDate = todayStr;
        saveUserData(user);
        return false;
    }
    
    if (user.lastEarningTrackedDate !== todayStr) {
        // Roll over to new day
        user.lastEarningTrackedDate = todayStr;
        
        // Recalculate totals
        recalculateEarningsTotals(user);
        saveUserData(user);
        
        // Reset daily task counts as well
        user.tasks.completedToday = 0;
        user.tasks.lastResetDate = new Date().toDateString();
        saveUserData(user);
        
        // Update any running counters on the home view instantly
        const todayEl = document.getElementById('today-earning-val');
        if (todayEl) {
            animateCounter('today-earning-val', user.earnings.today);
            animateCounter('weekly-earning-val', user.earnings.last7days);
            animateCounter('monthly-earning-val', user.earnings.last30days);
            animateCounter('alltime-earning-val', user.earnings.alltime, true);
        }
        
        // Sync with admin database list
        syncUserToAdminList(user);
        
        showToast("Daily rollover completed. Today's earnings reset to ₹0.", "success");
        return true;
    }
    return false;
}

function syncUserToAdminList(user) {
    const adminUsers = JSON.parse(localStorage.getItem('adx_users_list'));
    if (!adminUsers) return;
    const idx = adminUsers.findIndex(u => u.isMain === true || u.gkid === user.gkid);
    if (idx !== -1) {
        adminUsers[idx].balance = user.balance;
        adminUsers[idx].today = user.earnings.today;
        adminUsers[idx].last7days = user.earnings.last7days;
        adminUsers[idx].last30days = user.earnings.last30days;
        adminUsers[idx].alltime = user.earnings.alltime;
        adminUsers[idx].earningsHistory = user.earningsHistory;
        localStorage.setItem('adx_users_list', JSON.stringify(adminUsers));
    }
}

// Initialize LocalStorage Data
function initDatabase() {
    if (!localStorage.getItem('adx_user')) {
        const todayStr = getLocalDateString();
        
        // Pre-populate daily history logs to equal exactly the default ₹11,400 over the past 7 days
        const mockHistory = [];
        const baseAmounts = [1500, 2000, 1800, 2200, 1900, 2000];
        
        for (let i = 1; i <= 6; i++) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            mockHistory.push({
                date: getLocalDateString(d),
                amount: baseAmounts[i - 1],
                timestamp: d.getTime()
            });
        }
        
        const defaultUser = {
            name: "Arman",
            gkid: "AdX-4441",
            package: "Silver Package",
            profileImage: DEFAULT_AVATAR,
            balance: 4500.00,
            earnings: {
                today: 0,
                last7days: 11400,
                last30days: 11400,
                alltime: 612500,
                alltimeBase: 601100
            },
            earningsHistory: mockHistory,
            lastEarningTrackedDate: todayStr,
            bank: {
                holder: "Arman Khan",
                account: "987654321012",
                ifsc: "BARB0PRIMARY",
                bankName: "Bank of Baroda"
            },
            upi: "arman@upi",
            password: "admin",
            referrals: {
                today: 2,
                total: 48,
                income: 12500,
                commission: 15
            },
            tasks: {
                completedToday: 0,
                totalToday: 5,
                lastResetDate: new Date().toDateString()
            },
            email: "arman@gmail",
            phone: "9876543210"
        };
        localStorage.setItem('adx_user', JSON.stringify(defaultUser));
    }

    if (!localStorage.getItem('adx_users_list')) {
        const defaultUser = JSON.parse(localStorage.getItem('adx_user'));
        if (defaultUser) {
            const usersList = [{
                name: defaultUser.name,
                gkid: defaultUser.gkid,
                package: defaultUser.package,
                balance: defaultUser.balance,
                today: defaultUser.earnings.today,
                last7days: defaultUser.earnings.last7days,
                last30days: defaultUser.earnings.last30days,
                alltime: defaultUser.earnings.alltime,
                isMain: true,
                password: defaultUser.password,
                email: defaultUser.email,
                phone: defaultUser.phone,
                upi: defaultUser.upi,
                bank: defaultUser.bank,
                earningsHistory: defaultUser.earningsHistory,
                referrals: defaultUser.referrals,
                tasks: defaultUser.tasks
            }];
            localStorage.setItem('adx_users_list', JSON.stringify(usersList));
        }
    }

    if (!localStorage.getItem('adx_transactions')) {
        const defaultTransactions = [
            { id: "TX-1001", type: "deposit", amount: 2000, status: "approved", date: "2026-07-16 14:32", details: "UPI Deposit" },
            { id: "TX-1002", type: "withdraw", amount: 1500, status: "approved", date: "2026-07-15 18:20", details: "Withdraw to UPI" },
            { id: "TX-1003", type: "reward", amount: 50, status: "approved", date: "2026-07-17 09:12", details: "Daily Ad Watch Reward" },
            { id: "TX-1004", type: "deposit", amount: 3000, status: "pending", date: "2026-07-17 19:40", details: "Bank Transfer Deposit" }
        ];
        localStorage.setItem('adx_transactions', JSON.stringify(defaultTransactions));
    }
}

// Fetch database records
function getUserData() {
    return JSON.parse(localStorage.getItem('adx_user'));
}

function saveUserData(data) {
    localStorage.setItem('adx_user', JSON.stringify(data));
}

function getTransactions() {
    return JSON.parse(localStorage.getItem('adx_transactions'));
}

function saveTransactions(data) {
    localStorage.setItem('adx_transactions', JSON.stringify(data));
}

// Global Toast Messages
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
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

// Page loading animation
function initLoadingScreen() {
    const loader = document.getElementById('loading-screen');
    if (loader) {
        let loaded = false;
        const fadeOut = () => {
            if (loaded) return;
            loaded = true;
            setTimeout(() => {
                loader.style.opacity = '0';
                loader.style.pointerEvents = 'none';
            }, 600);
        };

        // Safety fallback: fade out loader after 1.5 seconds even if assets are slow
        setTimeout(fadeOut, 1500);

        if (document.readyState === 'complete') {
            fadeOut();
        } else {
            window.addEventListener('load', fadeOut);
        }
    }
}

// Floating Golden Particles Setup
function generateParticles() {
    const container = document.getElementById('particles-container');
    if (!container) return;

    const particleCount = 25;
    for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        
        // Random properties
        const x = Math.random() * 100;
        const duration = 8 + Math.random() * 12;
        const opacity = 0.2 + Math.random() * 0.5;
        const delay = Math.random() * -20;

        particle.style.setProperty('--x', `${x}%`);
        particle.style.setProperty('--duration', `${duration}s`);
        particle.style.setProperty('--opacity', opacity);
        particle.style.animationDelay = `${delay}s`;

        container.appendChild(particle);
    }
}

// Animate numbers counters helper
function animateCounter(elementId, targetVal, format = false) {
    const el = document.getElementById(elementId);
    if (!el) return;

    let startTimestamp = null;
    const duration = 1200; // Animation length in ms
    const startVal = 0;

    function step(timestamp) {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        const currentVal = Math.floor(progress * (targetVal - startVal) + startVal);
        
        if (format) {
            el.innerText = '₹' + currentVal.toLocaleString('en-IN');
        } else {
            el.innerText = '₹' + currentVal;
        }

        if (progress < 1) {
            window.requestAnimationFrame(step);
        } else {
            if (format) {
                el.innerText = '₹' + targetVal.toLocaleString('en-IN');
            } else {
                el.innerText = '₹' + targetVal;
            }
        }
    }
    window.requestAnimationFrame(step);
}

// Live Withdraw Popup simulation
function initLiveWithdrawPopup() {
    const popup = document.getElementById('live-withdraw-popup');
    if (!popup) return;

    const names = [
        "Aarav", "Amit", "Rahul", "Rohit", "Vikram", 
        "Priya", "Anjali", "Suresh", "Ramesh", "Deepak",
        "Karan", "Sneha", "Pooja", "Manish", "Sunil"
    ];
    
    const amounts = [5000, 8000, 12000, 18000, 35000, 42000, 60000];

    function triggerPopup() {
        const randomName = names[Math.floor(Math.random() * names.length)];
        const randomAmount = amounts[Math.floor(Math.random() * amounts.length)];
        const randomPhone = Math.floor(6000000000 + Math.random() * 3999999999).toString();
        const maskedPhone = randomPhone.slice(0, 5) + "*****";

        popup.querySelector('.live-user-icon-circle').innerText = randomName.charAt(0);
        popup.querySelector('.live-withdraw-text').innerHTML = `
            <span class="user">${randomName} (${maskedPhone})</span> has successfully withdrawn 
            <span class="amount">₹${randomAmount.toLocaleString('en-IN')}</span> directly to Bank.
        `;

        popup.classList.add('active');

        // Hide after 6 seconds
        setTimeout(() => {
            popup.classList.remove('active');
        }, 6000);
    }

    // Trigger every 30 seconds
    setInterval(triggerPopup, 30000);
    
    // Trigger first popup after 10 seconds
    setTimeout(triggerPopup, 10000);
}

// Setup Page Navigation highlights
function highlightBottomNav() {
    const path = window.location.pathname;
    const filename = path.substring(path.lastIndexOf('/') + 1);
    
    const navItems = document.querySelectorAll('.nav-item-btn');
    navItems.forEach(item => {
        const href = item.getAttribute('href');
        if (filename === href || (filename === '' && href === 'index.html')) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });
}

// Handle Task Reset Daily
function checkDailyTaskReset(user) {
    const todayStr = new Date().toDateString();
    if (user.tasks.lastResetDate !== todayStr) {
        user.tasks.completedToday = 0;
        user.tasks.lastResetDate = todayStr;
        saveUserData(user);
    }
}

// Setup Tab Switching logic for Home page
function initTabSwitching() {
    const urlParams = new URLSearchParams(window.location.search);
    const initialTab = urlParams.get('tab') || 'home';
    switchTab(initialTab);

    const navItems = document.querySelectorAll('.nav-item-btn');
    navItems.forEach(item => {
        item.addEventListener('click', function(e) {
            const href = this.getAttribute('href');
            if (href.startsWith('index.html?tab=')) {
                e.preventDefault();
                const tabName = href.split('=')[1];
                switchTab(tabName);
                
                // Update active navigation visual state
                navItems.forEach(btn => btn.classList.remove('active'));
                this.classList.add('active');

                // Update URL query parameter without reloading
                window.history.pushState(null, '', `index.html?tab=${tabName}`);
            }
        });
    });
}

function switchTab(tabName) {
    const sections = {
        'home': document.getElementById('home-section-view'),
        'tasks': document.getElementById('tasks-section-view'),
        'referral': document.getElementById('referral-section-view')
    };

    // Hide all tabs
    Object.values(sections).forEach(section => {
        if (section) section.style.display = 'none';
    });

    // Show selected tab
    if (sections[tabName]) {
        sections[tabName].style.display = 'block';
    }

    // Special animations or setups for specific tabs
    if (tabName === 'home') {
        const user = getUserData();
        animateCounter('today-earning-val', user.earnings.today);
        animateCounter('weekly-earning-val', user.earnings.last7days);
        animateCounter('monthly-earning-val', user.earnings.last30days);
        animateCounter('alltime-earning-val', user.earnings.alltime, true);
    } else if (tabName === 'tasks') {
        renderTasksView();
    } else if (tabName === 'referral') {
        renderReferralView();
    }
}

// Handle Tasks Tab details rendering
function renderTasksView() {
    const user = getUserData();
    checkDailyTaskReset(user);

    const total = user.tasks.totalToday;
    const completed = user.tasks.completedToday;
    const remaining = total - completed;
    const percent = (completed / total) * 100;

    // Update Progress Bar
    const progressFill = document.getElementById('task-progress-fill');
    const progressTextVal = document.getElementById('task-progress-val-text');
    if (progressFill) progressFill.style.width = `${percent}%`;
    if (progressTextVal) progressTextVal.innerText = `${completed}/${total} Completed`;

    // Update remaining count text
    const remainingText = document.getElementById('task-remaining-ads-text');
    if (remainingText) remainingText.innerText = remaining;

    // Setup Claim button state
    const claimBtn = document.getElementById('claim-reward-btn');
    if (claimBtn) {
        if (remaining <= 0) {
            claimBtn.disabled = true;
            claimBtn.innerHTML = `<i class="fa-solid fa-circle-check"></i> All Tasks Completed`;
        } else {
            claimBtn.disabled = false;
            claimBtn.innerHTML = `<i class="fa-solid fa-play"></i> Watch Ad (Claim ₹50)`;
        }
    }
}

// Watch ad and claim rewards
function watchAdAndEarn() {
    const user = getUserData();
    checkDailyTaskReset(user);

    if (user.tasks.completedToday >= user.tasks.totalToday) {
        showToast("You have completed all daily tasks!", "error");
        return;
    }

    // Modal Simulation overlay
    const modal = document.createElement('div');
    modal.className = 'modal-overlay active';
    modal.innerHTML = `
        <div class="modal-content-glass text-center" style="text-align: center;">
            <h3 class="modal-title" style="margin-bottom: 15px;">Loading Premium Advertisement...</h3>
            <div class="loading-spinner" style="margin: 25px auto;"></div>
            <p style="font-size: 0.85rem; color: #94a3b8;">Watch the advertisement to earn rewards. Do not close this popup.</p>
            <div id="ad-timer-countdown" style="font-size: 1.5rem; font-weight: 700; color: var(--primary); margin-top: 15px;">10s</div>
        </div>
    `;
    document.body.appendChild(modal);

    let timeLeft = 10;
    const countdownInterval = setInterval(() => {
        timeLeft--;
        const timerText = document.getElementById('ad-timer-countdown');
        if (timerText) timerText.innerText = `${timeLeft}s`;

        if (timeLeft <= 0) {
            clearInterval(countdownInterval);
            document.body.removeChild(modal);
            claimTaskReward();
        }
    }, 1000);
}

function claimTaskReward() {
    const user = getUserData();
    const rewardVal = 50;

    user.tasks.completedToday += 1;
    user.balance += rewardVal;

    // Log the earning in daily history log
    const todayStr = getLocalDateString();
    if (!user.earningsHistory) {
        user.earningsHistory = [];
    }
    let todayEntry = user.earningsHistory.find(entry => entry.date === todayStr);
    
    if (todayEntry) {
        todayEntry.amount += rewardVal;
    } else {
        user.earningsHistory.push({
            date: todayStr,
            amount: rewardVal,
            timestamp: new Date().getTime()
        });
    }

    // Run recalculation and save
    recalculateEarningsTotals(user);
    user.lastEarningTrackedDate = todayStr;
    saveUserData(user);

    // Sync user data to admin list
    syncUserToAdminList(user);

    // Add transaction history record
    const transactions = getTransactions();
    const txId = "TX-" + (1000 + transactions.length + 1);
    transactions.unshift({
        id: txId,
        type: "reward",
        amount: rewardVal,
        status: "approved",
        date: new Date().toISOString().replace('T', ' ').slice(0, 16),
        details: "Daily Ad Watch Reward"
    });
    saveTransactions(transactions);

    showToast(`Successfully earned ₹${rewardVal}!`, 'success');
    
    // Refresh page / view elements
    renderTasksView();
    updateBalanceDisplay();
}

// Render Referral details
function renderReferralView() {
    const user = getUserData();
    const linkEl = document.getElementById('referral-link-str');
    if (linkEl) {
        linkEl.innerText = `https://infinityadx.com/ref/${user.gkid}`;
    }

    // Set stats
    document.getElementById('ref-today-earnings').innerText = user.referrals.today;
    document.getElementById('ref-total-earnings').innerText = user.referrals.total;
    document.getElementById('ref-income-earnings').innerText = `₹${user.referrals.income.toLocaleString('en-IN')}`;
    document.getElementById('ref-commission-percent').innerText = `${user.referrals.commission}%`;
}

// Copy Referral Link helper
function copyReferralLink() {
    const linkStr = document.getElementById('referral-link-str').innerText;
    navigator.clipboard.writeText(linkStr).then(() => {
        showToast("Referral link copied!", "success");
    }).catch(err => {
        showToast("Failed to copy link.", "error");
    });
}

// Share Referral details
function shareReferralLink() {
    const user = getUserData();
    const shareText = `Join InfinityAdX & earn daily watching ads! Use my referral code: ${user.gkid}`;
    if (navigator.share) {
        navigator.share({
            title: 'InfinityAdX Affiliate',
            text: shareText,
            url: `https://infinityadx.com/ref/${user.gkid}`,
        }).then(() => {
            showToast("Referral link shared!", "success");
        }).catch(err => {});
    } else {
        // Fallback copy
        copyReferralLink();
    }
}

// Update Balance counters
function updateBalanceDisplay() {
    const user = getUserData();
    const balanceText = document.getElementById('current-balance-display-val');
    if (balanceText) {
        balanceText.innerText = `₹${user.balance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
}

// Package upgrade logic
function purchaseUpgradePackage(packageName, price) {
    const user = getUserData();
    if (user.balance < price) {
        showToast("Insufficient balance for this upgrade!", "error");
        return;
    }

    user.balance -= price;
    user.package = packageName + " Package";
    saveUserData(user);

    // Save transaction
    const transactions = getTransactions();
    const txId = "TX-" + (1000 + transactions.length + 1);
    transactions.unshift({
        id: txId,
        type: "withdraw",
        amount: price,
        status: "approved",
        date: new Date().toISOString().replace('T', ' ').slice(0, 16),
        details: `Package Upgrade: ${packageName}`
    });
    saveTransactions(transactions);

    showToast(`Successfully upgraded to ${packageName}!`, 'success');
    
    // Update visuals
    updateBalanceDisplay();
    const pkgBadge = document.getElementById('profile-package-badge-lbl');
    if (pkgBadge) pkgBadge.innerText = user.package;
}

// Hamburger menu drawer toggle logic
function openMenuDrawer() {
    const drawer = document.getElementById('menu-drawer');
    if (drawer) drawer.classList.add('active');
}

function closeMenuDrawer() {
    const drawer = document.getElementById('menu-drawer');
    if (drawer) drawer.classList.remove('active');
}

// Card highlighting logic on double click / double tap
function toggleCardHighlight(card) {
    const isHighlighted = card.classList.contains('highlighted');
    const grid = card.closest('.earnings-grid');
    
    // Remove highlight from all cards
    document.querySelectorAll('.earning-card').forEach(c => {
        c.classList.remove('highlighted');
        c.querySelectorAll('.card-particle').forEach(p => p.remove());
    });

    if (grid) grid.classList.remove('has-highlighted');

    if (!isHighlighted) {
        // Highlight clicked card
        card.classList.add('highlighted');
        if (grid) grid.classList.add('has-highlighted');
        
        // Spawn gold floating particles inside highlighted card
        for (let i = 0; i < 15; i++) {
            const particle = document.createElement('div');
            particle.className = 'card-particle';
            
            const left = Math.random() * 90;
            const delay = Math.random() * 1.8;
            const opacity = 0.3 + Math.random() * 0.6;
            
            particle.style.left = `${left}%`;
            particle.style.bottom = '10px';
            particle.style.animationDelay = `${delay}s`;
            particle.style.setProperty('--p-opacity', opacity);
            
            card.appendChild(particle);
        }
        showToast("Card selected!", "success");
    } else {
        showToast("Card deselected", "success");
    }
}

// Bind double tap/click listeners to earning cards
function bindCardHighlightEvents() {
    const cards = document.querySelectorAll('.earning-card');
    cards.forEach(card => {
        // Desktop Double Click
        card.addEventListener('dblclick', function() {
            toggleCardHighlight(this);
        });

        // Mobile Double Tap
        let lastTap = 0;
        card.addEventListener('touchend', function(e) {
            const currentTime = new Date().getTime();
            const tapLength = currentTime - lastTap;
            if (tapLength < 300 && tapLength > 0) {
                e.preventDefault();
                toggleCardHighlight(this);
            }
            lastTap = currentTime;
        });
    });
}

// Auth and Routing Control
function initAuthRouting() {
    const isLoggedIn = localStorage.getItem('adx_logged_in') === 'true';
    const landingView = document.getElementById('landing-page-view');
    const loginView = document.getElementById('login-page-view');
    const registerView = document.getElementById('register-page-view');
    const dashboardView = document.getElementById('dashboard-app-canvas');

    if (isLoggedIn) {
        if (landingView) landingView.style.display = 'none';
        if (loginView) loginView.style.display = 'none';
        if (registerView) registerView.style.display = 'none';
        if (dashboardView) dashboardView.style.display = 'block';
    } else {
        if (landingView) landingView.style.display = 'block';
        if (loginView) loginView.style.display = 'none';
        if (registerView) registerView.style.display = 'none';
        if (dashboardView) dashboardView.style.display = 'none';
    }
}

function showLoginView() {
    const landingView = document.getElementById('landing-page-view');
    const loginView = document.getElementById('login-page-view');
    const registerView = document.getElementById('register-page-view');
    const dashboardView = document.getElementById('dashboard-app-canvas');
    
    if (landingView) landingView.style.display = 'none';
    if (loginView) loginView.style.display = 'flex';
    if (registerView) registerView.style.display = 'none';
    if (dashboardView) dashboardView.style.display = 'none';
}

function showLandingView() {
    const landingView = document.getElementById('landing-page-view');
    const loginView = document.getElementById('login-page-view');
    const registerView = document.getElementById('register-page-view');
    const dashboardView = document.getElementById('dashboard-app-canvas');
    
    if (landingView) landingView.style.display = 'block';
    if (loginView) loginView.style.display = 'none';
    if (registerView) registerView.style.display = 'none';
    if (dashboardView) dashboardView.style.display = 'none';
}

function showRegisterView() {
    const landingView = document.getElementById('landing-page-view');
    const loginView = document.getElementById('login-page-view');
    const registerView = document.getElementById('register-page-view');
    const dashboardView = document.getElementById('dashboard-app-canvas');
    
    if (landingView) landingView.style.display = 'none';
    if (loginView) loginView.style.display = 'none';
    if (registerView) registerView.style.display = 'flex';
    if (dashboardView) dashboardView.style.display = 'none';
}

function togglePublicMobileMenu() {
    const panel = document.getElementById('public-mobile-nav-panel');
    if (panel) {
        panel.classList.toggle('active');
    }
}

function toggleFaq(btn) {
    const item = btn.closest('.faq-item');
    if (!item) return;
    
    const wasActive = item.classList.contains('active');
    
    // Collapse all
    document.querySelectorAll('.faq-item').forEach(i => {
        i.classList.remove('active');
        const ans = i.querySelector('.faq-answer');
        if (ans) ans.style.display = 'none';
    });
    
    if (!wasActive) {
        item.classList.add('active');
        const ans = item.querySelector('.faq-answer');
        if (ans) ans.style.display = 'block';
    }
}

function switchTestimonial(index) {
    const track = document.getElementById('testimonial-slide-track');
    const cards = document.querySelectorAll('.testimonial-glass-card');
    const indicators = document.querySelectorAll('.carousel-indicators .indicator-dot');
    
    if (!track || cards.length === 0) return;
    
    cards.forEach((card, idx) => {
        if (idx === index) {
            card.classList.add('active');
        } else {
            card.classList.remove('active');
        }
    });
    
    indicators.forEach((ind, idx) => {
        if (idx === index) {
            ind.classList.add('active');
        } else {
            ind.classList.remove('active');
        }
    });
    
    track.style.transform = `translateX(-${index * 100}%)`;
}

function initLiveFeedMarquee() {
    const track = document.getElementById('live-earnings-marquee-track');
    if (!track) return;
    
    // Duplicate marquee items once to guarantee seamless wrap
    const items = track.innerHTML;
    track.innerHTML = items + items;
    
    const firstNames = ['Amit', 'Rajesh', 'Suresh', 'Pooja', 'Sneha', 'Neha', 'Vikram', 'Anil', 'Sunita', 'Deepak', 'Aakash', 'Komal', 'Sanjay', 'Preeti', 'Vijay'];
    const lastInitials = ['K.', 'S.', 'M.', 'D.', ' Sharma', ' Verma', ' Gupta', ' R.', ' Yadav', ' Patel', ' Choudhary'];
    const packages = ['Silver Package', 'Gold Package', 'Diamond Package', 'Platinum Package'];
    const amounts = [1200, 2500, 5000, 8000, 15000, 24000, 32000];
    
    setInterval(() => {
        const isWithdrawal = Math.random() > 0.45;
        const name = firstNames[Math.floor(Math.random() * firstNames.length)] + ' ' + lastInitials[Math.floor(Math.random() * lastInitials.length)];
        const uid = 'AdX-' + Math.floor(1000 + Math.random() * 9000);
        
        let badgeText = '';
        let badgeClass = '';
        let detailText = '';
        
        if (isWithdrawal) {
            badgeText = 'Withdrawal';
            badgeClass = 'withdrawal';
            const amt = amounts[Math.floor(Math.random() * amounts.length)];
            detailText = `Withdrew ₹${amt.toLocaleString('en-IN')}`;
        } else {
            const isJoin = Math.random() > 0.5;
            if (isJoin) {
                badgeText = 'New Join';
                badgeClass = 'join';
                const pkg = packages[Math.floor(Math.random() * packages.length)];
                detailText = `Bought ${pkg}`;
            } else {
                badgeText = 'Earnings';
                badgeClass = 'income';
                const amt = Math.floor(500 + Math.random() * 4500);
                detailText = `Earned ₹${amt.toLocaleString('en-IN')}`;
            }
        }
        
        const newItem = document.createElement('div');
        newItem.className = `marquee-item card-${badgeClass === 'join' ? 'registration' : badgeClass === 'withdrawal' ? 'withdrawal' : 'earnings-feed'}`;
        newItem.innerHTML = `
            <span class="type-badge ${badgeClass}">${badgeText}</span>
            <div class="item-details">
                <span class="user-name">${name} (${uid})</span>
                <span class="payout-amt">${detailText}</span>
            </div>
            <span class="time-stamp">Just now</span>
        `;
        
        track.appendChild(newItem);
        
        const allItems = track.querySelectorAll('.marquee-item');
        if (allItems.length > 25) {
            allItems[0].remove();
        }
    }, 4500);
}


function processRegisterSubmit() {
    const name = document.getElementById('reg-name').value.trim();
    const phone = document.getElementById('reg-phone').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const pass = document.getElementById('reg-password').value.trim();
    const confirmPass = document.getElementById('reg-confirm').value.trim();
    const refCode = document.getElementById('reg-ref').value.trim();

    if (pass !== confirmPass) {
        showToast("Passwords do not match!", "error");
        return;
    }

    const regBtn = document.getElementById('reg-submit-btn');
    if (regBtn) {
        regBtn.disabled = true;
        regBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Registering...`;
    }

    setTimeout(() => {
        // Fetch current users list
        const users = JSON.parse(localStorage.getItem('adx_users_list')) || [];
        
        // Check if email already registered
        const exists = users.some(u => u.email && u.email.toLowerCase() === email.toLowerCase());
        if (exists) {
            showToast("Email is already registered!", "error");
            if (regBtn) {
                regBtn.disabled = false;
                regBtn.innerHTML = `Register Now`;
            }
            return;
        }

        // Generate a new GK ID: e.g. AdX-XXXX
        const gkid = "AdX-" + Math.floor(1000 + Math.random() * 9000);

        // Create new user object
        const newUser = {
            name: name,
            gkid: gkid,
            phone: phone,
            email: email,
            password: pass,
            package: "Silver Package",
            balance: 0.00,
            today: 0,
            last7days: 0,
            last30days: 0,
            alltime: 0,
            upi: "",
            bank: { holder: name, account: "", ifsc: "", bankName: "" },
            earningsHistory: [],
            isMain: false,
            referrals: { today: 0, total: 0, income: 0, commission: 15 },
            tasks: { completedToday: 0, totalToday: 5, lastResetDate: new Date().toDateString() }
        };

        // Save to users list
        users.push(newUser);
        localStorage.setItem('adx_users_list', JSON.stringify(users));

        showToast("Registration Successful! Please Sign In.", "success");
        setTimeout(() => {
            showLoginView();
            // Autofill the login email
            document.getElementById('login-email').value = email;
            if (regBtn) {
                regBtn.disabled = false;
                regBtn.innerHTML = `Register Now`;
            }
        }, 1000);
    }, 1200);
}

function processLoginSubmit() {
    const email = document.getElementById('login-email').value.trim();
    const pass = document.getElementById('login-password').value.trim();

    if (!email || !pass) {
        showToast("Please fill in all fields", "error");
        return;
    }

    const loginBtn = document.getElementById('login-submit-btn');
    if (loginBtn) {
        loginBtn.disabled = true;
        loginBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Authenticating...`;
    }

    setTimeout(() => {
        const mainUser = getUserData();
        const adminUsers = JSON.parse(localStorage.getItem('adx_users_list')) || [];
        
        let foundUser = null;

        // 1. Fallback / Admin credentials check
        if (email.toLowerCase() === 'arman@gmail' && pass === 'arman888') {
            // Load main user Arman's account
            if (mainUser && (mainUser.gkid === 'AdX-4441' || mainUser.name.toLowerCase() === 'arman')) {
                foundUser = mainUser;
            } else {
                foundUser = adminUsers.find(u => u.gkid === 'AdX-4441' || u.name.toLowerCase() === 'arman');
            }
            
            // If not found in database, build fallback Arman user
            if (!foundUser) {
                foundUser = {
                    name: "Arman",
                    gkid: "AdX-4441",
                    package: "Silver Package",
                    balance: 4500.00,
                    today: 0,
                    last7days: 11400,
                    last30days: 11400,
                    alltime: 612500,
                    password: "admin",
                    email: "arman@gmail"
                };
            }
        } else {
            // 2. Normal database check
            foundUser = adminUsers.find(u => u.email && u.email.toLowerCase() === email.toLowerCase() && u.password === pass);
            if (!foundUser && mainUser && mainUser.email && mainUser.email.toLowerCase() === email.toLowerCase() && mainUser.password === pass) {
                foundUser = mainUser;
            }
        }

        if (foundUser) {
            localStorage.setItem('adx_logged_in', 'true');
            
            // If logged in as another user, sync profile to adx_user!
            if (foundUser.gkid !== (mainUser ? mainUser.gkid : '')) {
                const newAppUser = {
                    name: foundUser.name,
                    gkid: foundUser.gkid,
                    package: foundUser.package,
                    profileImage: foundUser.profileImage || DEFAULT_AVATAR,
                    balance: foundUser.balance,
                    earnings: {
                        today: foundUser.today || 0,
                        last7days: foundUser.last7days || 0,
                        last30days: foundUser.last30days || 0,
                        alltime: foundUser.alltime || 0
                    },
                    earningsHistory: foundUser.earningsHistory || [],
                    lastEarningTrackedDate: getLocalDateString(),
                    bank: foundUser.bank || { holder: foundUser.name, account: '', ifsc: '', bankName: '' },
                    upi: foundUser.upi || '',
                    password: foundUser.password,
                    email: foundUser.email || '',
                    phone: foundUser.phone || '',
                    referrals: foundUser.referrals || { today: 0, total: 0, income: 0, commission: 15 },
                    tasks: foundUser.tasks || { completedToday: 0, totalToday: 5, lastResetDate: new Date().toDateString() }
                };
                saveUserData(newAppUser);
            }
            
            showToast("Login Successful!", "success");
            setTimeout(() => {
                window.location.reload();
            }, 800);
        } else {
            showToast("Invalid Email or Password!", "error");
            if (loginBtn) {
                loginBtn.disabled = false;
                loginBtn.innerHTML = `Sign In`;
            }
        }
    }, 1000);
}

// Initialization bootstrap
document.addEventListener('DOMContentLoaded', () => {
    initDatabase();
    initAuthRouting();

    const isLoggedIn = localStorage.getItem('adx_logged_in') === 'true';
    if (!isLoggedIn) {
        generateParticles();
        initLoadingScreen();
        initLiveFeedMarquee();
        return;
    }

    initLoadingScreen();
    generateParticles();
    initLiveWithdrawPopup();
    bindCardHighlightEvents();

    let user = getUserData();

    // Check daily earnings rollover on startup
    checkDailyEarningRollover(user);

    // Setup periodic scheduler (runs every 10 seconds) to detect 12:00 AM midnight rollover instantly
    setInterval(() => {
        const u = getUserData();
        if (u) {
            checkDailyEarningRollover(u);
        }
    }, 10000);

    // Set User Profile Card values
    const profileName = document.getElementById('profile-user-name-lbl');
    const profileId = document.getElementById('profile-user-id-lbl');
    const profilePkg = document.getElementById('profile-package-badge-lbl');
    const profileImg = document.getElementById('profile-avatar-img');
    const headerAvatar = document.getElementById('header-profile-avatar');

    if (profileName) profileName.innerText = user.name;
    if (profileId) profileId.innerText = user.gkid;
    if (profilePkg) profilePkg.innerText = user.package;
    if (profileImg) profileImg.src = user.profileImage;
    if (headerAvatar) headerAvatar.src = user.profileImage;

    updateBalanceDisplay();

    // Check if on home and setup tab navigation
    if (document.getElementById('home-section-view')) {
        initTabSwitching();
    }
    
    // Bind Hamburger menu links tab triggers inside index.html
    const menuLinks = document.querySelectorAll('.menu-drawer-item');
    menuLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            const href = this.getAttribute('href');
            if (href.startsWith('index.html?tab=')) {
                e.preventDefault();
                const tabName = href.split('=')[1];
                switchTab(tabName);
                
                // Set active class
                menuLinks.forEach(btn => btn.classList.remove('active'));
                this.classList.add('active');
                
                closeMenuDrawer();
                window.history.pushState(null, '', `index.html?tab=${tabName}`);
            }
        });
    });
});

