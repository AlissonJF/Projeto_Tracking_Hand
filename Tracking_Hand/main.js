const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const statusText = document.getElementById("status");

// Ajusta canvas ao tamanho da tela
function resize() {
    canvas.width = video.videoWidth || window.innerWidth;
    canvas.height = video.videoHeight || window.innerHeight;
}
resize();
video.addEventListener("loadeddata", resize);

// Inicializa MediaPipe Hands
const hands = new Hands({
    locateFile: file =>
        `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
});

hands.setOptions({
    maxNumHands: 1,
    modelComplexity: 1,
    minDetectionConfidence: 0.7,
    minTrackingConfidence: 0.7
});

// Gesto de "pinch" (polegar + indicador)
function isPinching(landmarks) {
    const thumb = landmarks[4];
    const index = landmarks[8];

    const distance = Math.hypot(
        thumb.x - index.x,
        thumb.y - index.y
    );

    const baseDist = Math.hypot(
        landmarks[9].x - landmarks[0].x,
        landmarks[9].y - landmarks[0].y
    );

    return distance < baseDist * 0.4;
}

// Lógica de mão aberta vs fechada
function isHandClosed(landmarks) {
    const fingerTips = [8, 12, 16, 20];
    const palmBase = landmarks[0];

    let foldedFingers = 0;

    fingerTips.forEach(tipIndex => {
        const tip = landmarks[tipIndex];

        const distance = Math.hypot(
            tip.x - palmBase.x,
            tip.y - palmBase.y
        );

        const baseDist = Math.hypot(
            landmarks[9].x - landmarks[0].x,
            landmarks[9].y - landmarks[0].y
        );

        if (distance < baseDist * 0.6) foldedFingers++;
    });

    return foldedFingers >= 3;
}

// Callback de resultados
hands.onResults(results => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (results.image) {
        ctx.drawImage(results.image, 0, 0, canvas.width, canvas.height);
    }

    // 🔥 Desenha o vídeo
    ctx.drawImage(results.image, 0, 0, canvas.width, canvas.height);

    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        const landmarks = results.multiHandLandmarks[0];

        drawConnectors(ctx, landmarks, HAND_CONNECTIONS, {
            color: "#00FF00",
            lineWidth: 3
        });

        drawLandmarks(ctx, landmarks, {
            color: "#FF0000",
            lineWidth: 2
        });

        const closed = isHandClosed(landmarks);
        const pinching = isPinching(landmarks);

        if (pinching) {
            statusText.textContent = "🤏 PINCH (Clique)";
        } else if (closed) {
            statusText.textContent = "✊ MÃO FECHADA";
        } else {
            statusText.textContent = "✋ MÃO ABERTA";
        }
    } else {
        statusText.textContent = "Nenhuma mão detectada";
    }
});

// Inicializa câmera do iPhone
const camera = new Camera(video, {
    onFrame: async () => {
        await hands.send({ image: video });
    },
    width: 1280,
    height: 720
});

camera.start().then(() => {
    statusText.textContent = "Câmera iniciada";
});