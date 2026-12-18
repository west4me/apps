document.addEventListener('DOMContentLoaded', function () {
    const centerShape = document.getElementById('centerShape');
    const leftShape = document.getElementById('leftShape');
    const rightShape = document.getElementById('rightShape');
    const gameContainer = document.getElementById('gameContainer');
    const checkButton = document.getElementById('checkButton');
    const shapeClasses = ['square', 'circle', 'triangle'];

    let currentScore = parseInt(localStorage.getItem('currentScore') || 0);
    let highScore = parseInt(localStorage.getItem('highScore') || 0);
    let scores = JSON.parse(localStorage.getItem('scores')) || [];
    let attempts = parseInt(localStorage.getItem('attempts') || 0);

    const centerIndicator = document.createElement('div');
    centerIndicator.style.position = 'absolute';
    centerIndicator.style.height = '200vh';
    centerIndicator.style.width = '2px';
    centerIndicator.style.backgroundColor = '#00f6ff30';
    centerIndicator.style.display = 'none';
    gameContainer.appendChild(centerIndicator);

    updateDisplay();

    // Initially, let the user know they must move the shape
    checkButton.disabled = true;
    checkButton.title = "Move the center shape before checking alignment.";

    // Track whether the user has moved the shape
    let hasMovedShape = false;

    // Mouse events for dragging the center shape
    centerShape.addEventListener('mousedown', function (event) {
        event.preventDefault();
        let shiftX = event.clientX - centerShape.getBoundingClientRect().left;

        // Once the user starts to drag, we can enable the check button (if not already)
        function onMouseMove(event) {
            let newLeft = event.clientX - shiftX - gameContainer.getBoundingClientRect().left;
            newLeft = Math.max(0, Math.min(gameContainer.clientWidth - centerShape.clientWidth, newLeft));
            centerShape.style.left = newLeft + 'px';

            // If the user moves the shape, enable the Check button (if it was disabled)
            if (!hasMovedShape) {
                hasMovedShape = true;
                checkButton.disabled = false;
                checkButton.title = "";
            }
        }

        document.addEventListener('mousemove', onMouseMove);

        function onMouseUp() {
            document.removeEventListener('mousemove', onMouseMove);
        }

        centerShape.addEventListener('mouseup', onMouseUp);
        document.addEventListener('mouseup', onMouseUp);
    });

    // "Check Centering" button
    checkButton.addEventListener('click', function () {
        checkAlignment();
        setTimeout(setupNewShapes, 1500);
        // Disable the button again until the user moves the shape next time
        checkButton.disabled = true;
        checkButton.title = "Wait for the new shapes, then move the center shape again.";
        hasMovedShape = false;
    });

    // "New Game" button
    document.getElementById('newGameButton').addEventListener('click', function () {
        resetGame();
    });

    // Reset Attempts button
    const resetAttemptsButton = document.getElementById('resetAttemptsButton');
    resetAttemptsButton.addEventListener('click', function () {
        attempts = 0;
        localStorage.setItem('attempts', attempts);
        document.getElementById('attemptsDisplay').innerText = 'Attempts: ' + attempts;
    });

    function checkAlignment() {
        attempts++;
        localStorage.setItem('attempts', attempts);
        document.getElementById('attemptsDisplay').innerText = 'Attempts: ' + attempts;

        const leftRect = leftShape.getBoundingClientRect();
        const rightRect = rightShape.getBoundingClientRect();
        const centerRect = centerShape.getBoundingClientRect();
        const idealCenter = (leftRect.right + rightRect.left) / 2;
        const centerPos = (centerRect.left + centerRect.right) / 2;
        const distance = Math.abs(centerPos - idealCenter);
        currentScore = Math.max(100 - distance, 0);
        updateScores(currentScore);
        updateDisplay();

        // Show the center line indicator at the ideal center
        centerIndicator.style.left = `${idealCenter - gameContainer.getBoundingClientRect().left}px`;
        centerIndicator.style.display = 'block';

        if (currentScore > highScore) {
            highScore = currentScore;
            localStorage.setItem('highScore', highScore);
            document.getElementById('highScoreDisplay').innerText = 'High Score: ' + highScore;
        }
    }

    function setupNewShapes() {
        // Hide the center line after it's been shown
        centerIndicator.style.display = 'none';

        // Reposition shapes
        const containerWidth = gameContainer.offsetWidth;
        const shapeWidth = 50; // Assuming shape width for simplicity
        leftShape.style.left = `${Math.random() * (containerWidth / 3 - shapeWidth)}px`;
        rightShape.style.left = `${2 * containerWidth / 3 + Math.random() * (containerWidth / 3 - shapeWidth)}px`;
        centerShape.style.left = `${containerWidth / 3 + Math.random() * (containerWidth / 3 - shapeWidth)}px`;

        shapeClasses.forEach(shape => {
            leftShape.classList.remove(shape);
            rightShape.classList.remove(shape);
            centerShape.classList.remove(shape);
        });

        const randomShape = shapeClasses[Math.floor(Math.random() * shapeClasses.length)];
        leftShape.classList.add(randomShape);
        rightShape.classList.add(randomShape);
        centerShape.classList.add(shapeClasses[Math.floor(Math.random() * shapeClasses.length)]);

        // Disable check button until user moves the new shape
        checkButton.disabled = true;
        checkButton.title = "Move the center shape before checking alignment.";
        hasMovedShape = false;
    }

    function resetGame() {
        currentScore = 0;
        attempts = 0;
        localStorage.setItem('currentScore', currentScore);
        localStorage.setItem('attempts', attempts);
        setupNewShapes();
        updateDisplay();
    }

    function updateScores(newScore) {
        scores.push(newScore);
        if (scores.length > 100) scores.shift(); // Keep only the last 100
        localStorage.setItem('scores', JSON.stringify(scores));
        const averageScore = scores.reduce((acc, score) => acc + score, 0) / scores.length;
        document.getElementById('scoreAverageDisplay').innerText = 'Average Score: ' + averageScore.toFixed(2);
    }

    function updateDisplay() {
        document.getElementById('attemptsDisplay').innerText = 'Attempts: ' + attempts;
        document.getElementById('scoreDisplay').innerText = 'Score: ' + currentScore;
        document.getElementById('highScoreDisplay').innerText = 'High Score: ' + highScore;

        if (scores.length > 0) {
            const averageScore = scores.reduce((acc, score) => acc + score, 0) / scores.length;
            document.getElementById('scoreAverageDisplay').innerText = 'Average Score: ' + averageScore.toFixed(2);
        } else {
            document.getElementById('scoreAverageDisplay').innerText = 'Average Score: 0';
        }
    }

    // Initial setup
    setupNewShapes();
});
