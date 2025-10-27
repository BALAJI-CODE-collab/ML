const API_BASE_URL = 'http://localhost:5000';
let testResults = {};
let spiralCanvas, spiralCtx;
let isDrawing = false;
let drawingPath = [];
let currentTest = null;
let charts = {};

// Utility functions
function showElement(id) {
    document.getElementById(id).classList.remove('hidden');
}

function hideElement(id) {
    document.getElementById(id).classList.add('hidden');
}

function setFeedback(message, isError = false) {
    const feedback = document.querySelector('.feedback');
    feedback.textContent = message;
    feedback.style.color = isError ? 'var(--danger-color)' : 'var(--primary-color)';
}

async function checkAPIHealth() {
    try {
        const response = await fetch(`${API_BASE_URL}/health`);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        const data = await response.json();
        return data.status === 'healthy';
    } catch (error) {
        console.error('Health check failed:', error);
        return false;
    }
}

function updateConnectionStatus(isConnected) {
    const statusDiv = document.getElementById('connection-status');
    if (isConnected) {
        statusDiv.className = 'status-indicator success';
        statusDiv.textContent = 'Connected to API';
    } else {
        statusDiv.className = 'status-indicator error';
        statusDiv.textContent = 'API Connection Failed';
    }
}

async function retryConnection() {
    const statusDiv = document.getElementById('connection-status');
    statusDiv.className = 'status-indicator loading';
    statusDiv.textContent = 'Checking connection...';
    
    const isHealthy = await checkAPIHealth();
    updateConnectionStatus(isHealthy);
    return isHealthy;
}

function cleanupChart(chartId) {
    if (charts[chartId]) {
        charts[chartId].destroy();
        delete charts[chartId];
    }
}

// Tapping Test
let tapCount = 0;
let tapStartTime = 0;
let tapInterval;
const TAP_TEST_DURATION = 10000;

function startTapTest() {
    currentTest = 'tapping';
    hideElement('test-selection');
    showElement('tap-test');
    showElement('tap-results');
    
    tapCount = 0;
    const tapButton = document.getElementById('tapButton');
    tapButton.disabled = false;
    
    // Show countdown
    let countdown = 3;
    const countdownElement = document.createElement('div');
    countdownElement.className = 'countdown visible';
    document.getElementById('tap-test').appendChild(countdownElement);
    
    const countdownInterval = setInterval(() => {
        countdownElement.textContent = countdown;
        if (countdown <= 0) {
            clearInterval(countdownInterval);
            countdownElement.remove();
            startTapTracking();
        }
        countdown--;
    }, 1000);
}

function startTapTracking() {
    tapStartTime = Date.now();
    setFeedback('Start tapping!');
    
    tapInterval = setTimeout(() => {
        endTapTest();
    }, TAP_TEST_DURATION);
}

function recordTap() {
    if (!tapStartTime) return;
    tapCount++;
    const elapsedTime = Date.now() - tapStartTime;
    const remainingTime = Math.max(0, Math.round((TAP_TEST_DURATION - elapsedTime) / 1000));
    setFeedback(`Taps: ${tapCount} | Time remaining: ${remainingTime}s`);
}

async function endTapTest() {
    const tapButton = document.getElementById('tapButton');
    tapButton.disabled = true;
    clearTimeout(tapInterval);
    
    const tappingSpeed = (tapCount / (TAP_TEST_DURATION / 1000)).toFixed(2);
    testResults.tapping = {
        taps: tapCount,
        duration: TAP_TEST_DURATION / 1000,
        speed: tappingSpeed
    };
    
    try {
        cleanupChart('tapChart');
        const ctx = document.getElementById('tapChart').getContext('2d');
        charts.tapChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['Your Tapping Speed'],
                datasets: [{
                    label: 'Taps per second',
                    data: [tappingSpeed],
                    backgroundColor: 'rgba(33, 150, 243, 0.6)',
                    borderColor: 'rgba(33, 150, 243, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                scales: {
                    y: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: 'Taps per Second'
                        }
                    }
                }
            }
        });
        
        showElement('test-selection');
    } catch (error) {
        console.error('Error creating tap test chart:', error);
        setFeedback('Error displaying results', true);
    }
}

// Tremor Test
let targetMoves = [];
const TREMOR_TEST_DURATION = 15000;
let tremorStartTime;
let tremorTimeout;

function startTremorTest() {
    currentTest = 'tremor';
    hideElement('test-selection');
    showElement('tremor-test');
    showElement('tremor-results');
    
    targetMoves = [];
    const target = document.getElementById('target');
    target.style.display = 'none';
    
    // Show countdown
    let countdown = 3;
    const countdownElement = document.createElement('div');
    countdownElement.className = 'countdown visible';
    document.getElementById('tremor-test').appendChild(countdownElement);
    
    const countdownInterval = setInterval(() => {
        countdownElement.textContent = countdown;
        if (countdown <= 0) {
            clearInterval(countdownInterval);
            countdownElement.remove();
            startTremorTracking();
        }
        countdown--;
    }, 1000);
}

function startTremorTracking() {
    tremorStartTime = Date.now();
    moveTarget();
    setFeedback('Follow the target!');
    
    tremorTimeout = setTimeout(() => {
        endTremorTest();
    }, TREMOR_TEST_DURATION);
}

function moveTarget() {
    const target = document.getElementById('target');
    const container = document.getElementById('tremor-test');
    const maxX = container.clientWidth - target.clientWidth;
    const maxY = container.clientHeight - target.clientHeight;
    
    const x = Math.random() * maxX;
    const y = Math.random() * maxY;
    
    target.style.display = 'block';
    target.style.left = `${x}px`;
    target.style.top = `${y}px`;
}

function recordTargetHit(event) {
    if (!tremorStartTime) return;
    
    const target = event.target;
    const rect = target.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    
    targetMoves.push({
        time: Date.now() - tremorStartTime,
        x: x / target.clientWidth,
        y: y / target.clientHeight
    });
    
    // Add trail effect
    const trailDot = document.createElement('div');
    trailDot.className = 'trail-dot';
    trailDot.style.left = `${event.clientX - document.getElementById('tremor-test').getBoundingClientRect().left}px`;
    trailDot.style.top = `${event.clientY - document.getElementById('tremor-test').getBoundingClientRect().top}px`;
    document.getElementById('tremor-test').appendChild(trailDot);
    
    setTimeout(() => trailDot.remove(), 1000);
    
    moveTarget();
}

async function endTremorTest() {
    clearTimeout(tremorTimeout);
    document.getElementById('target').style.display = 'none';
    
    const accuracy = calculateTremorAccuracy();
    testResults.tremor = {
        moves: targetMoves.length,
        duration: TREMOR_TEST_DURATION / 1000,
        accuracy: accuracy
    };
    
    try {
        cleanupChart('tremorChart');
        const ctx = document.getElementById('tremorChart').getContext('2d');
        charts.tremorChart = new Chart(ctx, {
            type: 'scatter',
            data: {
                datasets: [{
                    label: 'Movement Path',
                    data: targetMoves.map(move => ({
                        x: move.x,
                        y: move.y
                    })),
                    backgroundColor: 'rgba(33, 150, 243, 0.6)',
                    borderColor: 'rgba(33, 150, 243, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                scales: {
                    x: {
                        beginAtZero: true,
                        max: 1
                    },
                    y: {
                        beginAtZero: true,
                        max: 1
                    }
                }
            }
        });
        
        showElement('test-selection');
    } catch (error) {
        console.error('Error creating tremor test chart:', error);
        setFeedback('Error displaying results', true);
    }
}

function calculateTremorAccuracy() {
    if (targetMoves.length < 2) return 0;
    
    let totalDeviation = 0;
    for (let i = 1; i < targetMoves.length; i++) {
        const dx = targetMoves[i].x - targetMoves[i-1].x;
        const dy = targetMoves[i].y - targetMoves[i-1].y;
        totalDeviation += Math.sqrt(dx*dx + dy*dy);
    }
    
    const avgDeviation = totalDeviation / (targetMoves.length - 1);
    return Math.max(0, 100 - (avgDeviation * 100));
}

// Spiral Test
function initSpiralTest() {
    currentTest = 'spiral';
    hideElement('test-selection');
    showElement('spiral-test');
    showElement('spiral-results');
    
    spiralCanvas = document.getElementById('spiral-canvas');
    spiralCtx = spiralCanvas.getContext('2d');
    
    // Set canvas size
    spiralCanvas.width = spiralCanvas.offsetWidth;
    spiralCanvas.height = spiralCanvas.offsetHeight;
    
    // Draw template spiral
    drawTemplatePiral();
    
    // Clear drawing path
    drawingPath = [];
    
    // Show countdown
    let countdown = 3;
    const countdownElement = document.createElement('div');
    countdownElement.className = 'countdown visible';
    document.getElementById('spiral-test').appendChild(countdownElement);
    
    const countdownInterval = setInterval(() => {
        countdownElement.textContent = countdown;
        if (countdown <= 0) {
            clearInterval(countdownInterval);
            countdownElement.remove();
            startSpiralDrawing();
        }
        countdown--;
    }, 1000);
}

function drawTemplatePiral() {
    const centerX = spiralCanvas.width / 2;
    const centerY = spiralCanvas.height / 2;
    const maxRadius = Math.min(centerX, centerY) * 0.8;
    
    spiralCtx.beginPath();
    spiralCtx.strokeStyle = 'rgba(33, 150, 243, 0.3)';
    spiralCtx.lineWidth = 2;
    
    for (let angle = 0; angle < 6 * Math.PI; angle += 0.1) {
        const radius = (angle / (6 * Math.PI)) * maxRadius;
        const x = centerX + radius * Math.cos(angle);
        const y = centerY + radius * Math.sin(angle);
        
        if (angle === 0) {
            spiralCtx.moveTo(x, y);
        } else {
            spiralCtx.lineTo(x, y);
        }
    }
    
    spiralCtx.stroke();
}

function startSpiralDrawing() {
    setFeedback('Trace the spiral!');
    
    spiralCanvas.addEventListener('mousedown', startDrawing);
    spiralCanvas.addEventListener('mousemove', draw);
    spiralCanvas.addEventListener('mouseup', endDrawing);
    spiralCanvas.addEventListener('mouseleave', endDrawing);
    
    // Touch events
    spiralCanvas.addEventListener('touchstart', handleTouch);
    spiralCanvas.addEventListener('touchmove', handleTouch);
    spiralCanvas.addEventListener('touchend', endDrawing);
}

function handleTouch(event) {
    event.preventDefault();
    const touch = event.touches[0];
    const mouseEvent = new MouseEvent(event.type === 'touchstart' ? 'mousedown' : 'mousemove', {
        clientX: touch.clientX,
        clientY: touch.clientY
    });
    spiralCanvas.dispatchEvent(mouseEvent);
}

function startDrawing(event) {
    isDrawing = true;
    const rect = spiralCanvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    
    drawingPath.push({ x, y, time: Date.now() });
    
    spiralCtx.beginPath();
    spiralCtx.strokeStyle = 'rgba(244, 67, 54, 0.8)';
    spiralCtx.lineWidth = 2;
    spiralCtx.moveTo(x, y);
}

function draw(event) {
    if (!isDrawing) return;
    
    const rect = spiralCanvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    
    drawingPath.push({ x, y, time: Date.now() });
    
    spiralCtx.lineTo(x, y);
    spiralCtx.stroke();
}

function endDrawing() {
    if (!isDrawing) return;
    isDrawing = false;
    
    if (drawingPath.length > 10) {
        analyzeSpiralDrawing();
    } else {
        setFeedback('Please draw a complete spiral', true);
        // Clear and restart
        spiralCtx.clearRect(0, 0, spiralCanvas.width, spiralCanvas.height);
        drawTemplatePiral();
        drawingPath = [];
    }
}

function analyzeSpiralDrawing() {
    const accuracy = calculateSpiralAccuracy();
    testResults.spiral = {
        points: drawingPath.length,
        duration: (drawingPath[drawingPath.length-1].time - drawingPath[0].time) / 1000,
        accuracy: accuracy
    };
    
    try {
        cleanupChart('spiralChart');
        const ctx = document.getElementById('spiralChart').getContext('2d');
        charts.spiralChart = new Chart(ctx, {
            type: 'scatter',
            data: {
                datasets: [{
                    label: 'Drawing Path',
                    data: drawingPath.map(point => ({
                        x: point.x / spiralCanvas.width,
                        y: point.y / spiralCanvas.height
                    })),
                    backgroundColor: 'rgba(244, 67, 54, 0.6)',
                    borderColor: 'rgba(244, 67, 54, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                scales: {
                    x: {
                        beginAtZero: true,
                        max: 1
                    },
                    y: {
                        beginAtZero: true,
                        max: 1
                    }
                }
            }
        });
        
        // Update accuracy meter
        const accuracyBar = document.querySelector('.accuracy-bar');
        accuracyBar.style.width = `${accuracy}%`;
        accuracyBar.style.backgroundColor = accuracy > 80 ? 'var(--success-color)' : 
                                          accuracy > 60 ? 'var(--warning-color)' : 
                                          'var(--danger-color)';
        
        showElement('test-selection');
    } catch (error) {
        console.error('Error creating spiral test chart:', error);
        setFeedback('Error displaying results', true);
    }
}

function calculateSpiralAccuracy() {
    if (drawingPath.length < 2) return 0;
    
    // Calculate smoothness and consistency
    let totalDeviation = 0;
    const velocities = [];
    
    for (let i = 1; i < drawingPath.length; i++) {
        // Position deviation
        const dx = drawingPath[i].x - drawingPath[i-1].x;
        const dy = drawingPath[i].y - drawingPath[i-1].y;
        const distance = Math.sqrt(dx*dx + dy*dy);
        
        // Velocity
        const dt = (drawingPath[i].time - drawingPath[i-1].time) / 1000;
        const velocity = distance / dt;
        velocities.push(velocity);
        
        totalDeviation += Math.abs(distance - (spiralCanvas.width * 0.01));
    }
    
    // Calculate velocity consistency
    const avgVelocity = velocities.reduce((a, b) => a + b) / velocities.length;
    const velocityDeviation = velocities.reduce((acc, vel) => 
        acc + Math.abs(vel - avgVelocity), 0) / velocities.length;
    
    // Combine metrics
    const positionScore = Math.max(0, 100 - (totalDeviation / drawingPath.length));
    const velocityScore = Math.max(0, 100 - (velocityDeviation / avgVelocity * 100));
    
    return Math.round((positionScore * 0.6 + velocityScore * 0.4));
}

// Results and API Integration
async function submitResults() {
    setFeedback('Analyzing results...');
    
    const gameResults = {
        tapping: testResults.tapping || null,
        tremor: testResults.tremor || null,
        spiral: testResults.spiral || null
    };
    
    try {
        const response = await fetch(`${API_BASE_URL}/predict/game`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(gameResults)
        });
        
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        
        const result = await response.json();
        displayFinalResults(result);
    } catch (error) {
        console.error('Error submitting results:', error);
        setFeedback('Error analyzing results. Please try again.', true);
        
        // Show retry button
        const retryButton = document.createElement('button');
        retryButton.className = 'retry-button';
        retryButton.textContent = 'Retry Analysis';
        retryButton.onclick = submitResults;
        document.querySelector('.feedback').appendChild(retryButton);
    }
}

function displayFinalResults(result) {
    const resultsDiv = document.getElementById('final-results');
    const probability = result.probability[0];
    let riskLevel;
    
    if (probability < 0.3) {
        riskLevel = 'low-risk';
    } else if (probability < 0.7) {
        riskLevel = 'medium-risk';
    } else {
        riskLevel = 'high-risk';
    }
    
    resultsDiv.innerHTML = `
        <div class="result-card ${riskLevel}">
            <h3>Analysis Results</h3>
            <p>Probability of Parkinson's indicators: ${(probability * 100).toFixed(1)}%</p>
            <p>Risk Level: ${riskLevel.replace('-', ' ').toUpperCase()}</p>
        </div>
    `;
    
    showElement('final-results');
}

function resetTests() {
    // Clear all test results
    testResults = {};
    
    // Reset UI elements
    hideElement('final-results');
    hideElement('tap-results');
    hideElement('tremor-results');
    hideElement('spiral-results');
    
    // Clear charts
    Object.keys(charts).forEach(chartId => {
        cleanupChart(chartId);
    });
    
    // Reset feedback
    setFeedback('');
    
    // Show test selection
    showElement('test-selection');
}

// Initialize
window.onload = async function() {
    // Check API connection
    const isHealthy = await checkAPIHealth();
    updateConnectionStatus(isHealthy);
    
    if (!isHealthy) {
        const retryButton = document.createElement('button');
        retryButton.className = 'retry-button';
        retryButton.textContent = 'Retry Connection';
        retryButton.onclick = retryConnection;
        document.getElementById('connection-status').appendChild(retryButton);
    }
    
    // Setup event listeners
    document.getElementById('tapButton').addEventListener('click', recordTap);
    document.getElementById('target').addEventListener('click', recordTargetHit);
    document.getElementById('saveResults').addEventListener('click', submitResults);
    document.getElementById('startOver').addEventListener('click', resetTests);
};