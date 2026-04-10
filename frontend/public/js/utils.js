/* Utility functions for IntrusionX */
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerText = message;
    
    document.body.appendChild(toast);
    
    // Trigger animation
    setTimeout(() => toast.classList.add('show'), 100);
    
    // Remove after 3 seconds
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function addBehaviorLog(message, isCritical = false) {
    const log = document.getElementById('behaviorLog');
    if (!log) return;
    
    const p = document.createElement('p');
    p.innerText = `[${new Date().toLocaleTimeString()}] ${message}`;
    if (isCritical) p.classList.add('critical');
    
    log.appendChild(p);
    log.scrollTop = log.scrollHeight; // Auto-scroll
}
