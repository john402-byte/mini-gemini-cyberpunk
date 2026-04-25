// EXTRAEMOS LA LLAVE DE FORMA SEGURA DESDE EL .ENV
const API_KEY = import.meta.env.VITE_GEMINI_API_KEY; 

const chatContainer = document.getElementById('chat-container');
const userInput = document.getElementById('user-input');
const imageInput = document.getElementById('image-input');
const sendBtn = document.getElementById('send-btn');

let selectedImageBase64 = null;

imageInput.onchange = function(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function() {
        selectedImageBase64 = reader.result.split(',')[1];
        appendMessage('user', 'Imagen cargada para análisis...', reader.result);
    };
    reader.readAsDataURL(file);
};

function appendMessage(role, text, imgSrc = null) {
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${role}-msg`;
    msgDiv.innerHTML = `<strong>${role.toUpperCase()}:</strong><br>${text}`;
    
    if (imgSrc) {
        const img = document.createElement('img');
        img.src = imgSrc;
        img.className = 'preview-img';
        msgDiv.appendChild(img);
    }
    
    chatContainer.appendChild(msgDiv);
    chatContainer.scrollTop = chatContainer.scrollHeight;
}

async function sendMessage() {
    const text = userInput.value.trim();
    if (!text && !selectedImageBase64) return;

    if (text) appendMessage('user', text);
    userInput.value = '';

    const loadingMsg = document.createElement('div');
    loadingMsg.className = 'message ai-msg loading';
    loadingMsg.innerText = 'PROCESANDO_NEURONAS...';
    chatContainer.appendChild(loadingMsg);

    const model = "gemini-2.5-flash";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${API_KEY}`;

    const payload = {
        contents: [{
            parts: [{ text: text || "Describe esta imagen con detalle, por favor." }]
        }]
    };

    if (selectedImageBase64) {
        payload.contents[0].parts.push({
            inline_data: { mime_type: "image/jpeg", data: selectedImageBase64 }
        });
    }

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (chatContainer.contains(loadingMsg)) {
            chatContainer.removeChild(loadingMsg);
        }

        if (data.error) {
            appendMessage('ai', `ERROR_DE_API: ${data.error.message}`);
        } else if (data.candidates && data.candidates.length > 0) {
            let aiText = data.candidates[0].content.parts[0].text;
            aiText = aiText.replace(/\*\*(.*?)\*\*/g, '$1'); 
            appendMessage('ai', aiText);
        } else {
            appendMessage('ai', "ERROR: Respuesta vacía de los servidores.");
        }

        selectedImageBase64 = null;
        imageInput.value = '';

    } catch (error) {
        console.error("Error completo:", error);
        if (chatContainer.contains(loadingMsg)) chatContainer.removeChild(loadingMsg);
        appendMessage('ai', `ERROR_DE_RED: Verifica tu conexión a internet. Detalles: ${error.message}`);
    }
}

// Configuración de los eventos (clics y Enter)
sendBtn.addEventListener('click', sendMessage);
userInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") sendMessage();
});