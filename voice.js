// ============================================
// VOICE.JS - AI Voice Assistant Module
// Uses Web Speech API (SpeechRecognition + SpeechSynthesis)
// ============================================

let recognition = null;
let isListening = false;

// Keyword to food suggestion map
const voiceKeywords = {
    'tired': {
        mood: 'tired',
        response: 'I can see you are tired. Let me suggest some energizing food for you! High-protein meals and fresh juices will boost your energy.',
        avoid: 'heavy food',
        suggest: 'protein bowls, fresh juices, fruits'
    },
    'exhausted': {
        mood: 'tired',
        response: 'You sound exhausted! Here are some energy-boosting meals for you.',
        avoid: 'heavy carbs',
        suggest: 'protein meals, smoothies'
    },
    'stomach pain': {
        mood: 'sick',
        response: 'Oh no, stomach pain! You should avoid spicy and oily food. Let me suggest some light and soothing options.',
        avoid: 'spicy food, oily food',
        suggest: 'soups, light meals, plain rice'
    },
    'stomach ache': {
        mood: 'sick',
        response: 'I am sorry about your stomach ache. Let me find gentle food options for you.',
        avoid: 'spicy, fried food',
        suggest: 'soups, porridge, light meals'
    },
    'headache': {
        mood: 'sick',
        response: 'Headaches can be tough. Stay hydrated! Let me suggest some soothing options.',
        avoid: 'heavy meals',
        suggest: 'soups, juices, light snacks'
    },
    'cold': {
        mood: 'sick',
        response: 'Having a cold? Warm soups and hot beverages will make you feel better!',
        avoid: 'cold drinks, ice cream',
        suggest: 'hot soups, tea, warm meals'
    },
    'fever': {
        mood: 'sick',
        response: 'Take care! With a fever, you need light and nutritious food. Let me help you.',
        avoid: 'heavy food, spicy food',
        suggest: 'soups, porridge, fresh juice'
    },
    'stressed': {
        mood: 'stressed',
        response: 'I understand you are stressed. Comfort food can help! Let me find something nice for you.',
        avoid: 'nothing specific',
        suggest: 'comfort food, chocolate, warm meals'
    },
    'happy': {
        mood: 'happy',
        response: 'Great to hear you are happy! Let us celebrate with some amazing food!',
        avoid: 'nothing',
        suggest: 'premium meals, desserts, party food'
    },
    'hungry': {
        mood: 'hungry',
        response: 'Very hungry? Let me find the most filling and delicious meals for you right away!',
        avoid: 'nothing',
        suggest: 'biryani, burgers, pizza, full meals'
    },
    'sad': {
        mood: 'stressed',
        response: 'I am sorry you are feeling sad. Some comfort food might cheer you up!',
        avoid: 'nothing',
        suggest: 'desserts, pizza, ice cream, chocolate'
    },
    'gym': {
        mood: 'happy',
        response: 'Post workout meal? Let me find high-protein options for you!',
        avoid: 'junk food',
        suggest: 'protein bowls, grilled chicken, salads'
    },
    'diet': {
        mood: 'happy',
        response: 'On a diet? Great discipline! Here are healthy and low-calorie options.',
        avoid: 'junk food, high calorie',
        suggest: 'salads, grilled food, light meals'
    }
};

// ===== Initialize Voice Assistant =====
function initVoiceAssistant() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
        console.warn('Speech Recognition not supported in this browser');
        return;
    }

    recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript.toLowerCase();
        updateVoiceUI('processing', `You said: "${transcript}"`);
        processVoiceCommand(transcript);
    };

    recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        updateVoiceUI('idle', 'Could not understand. Please try again.');
        isListening = false;
    };

    recognition.onend = () => {
        isListening = false;
        const btn = document.getElementById('voice-btn');
        if (btn) btn.classList.remove('listening');
    };
}

// ===== Speak Text =====
function speak(text) {
    if (!window.speechSynthesis) return;

    // Cancel any ongoing speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    utterance.pitch = 1;
    utterance.volume = 1;

    // Try to use a friendly voice
    const voices = window.speechSynthesis.getVoices();
    const preferredVoice = voices.find(v => v.lang.startsWith('en') && v.name.includes('Female')) || voices[0];
    if (preferredVoice) utterance.voice = preferredVoice;

    window.speechSynthesis.speak(utterance);
}

// ===== Start Listening =====
function startListening() {
    if (!recognition) {
        initVoiceAssistant();
    }

    if (!recognition) {
        showToast('Voice assistant is not supported in your browser', 'error');
        return;
    }

    if (isListening) {
        recognition.stop();
        isListening = false;
        return;
    }

    isListening = true;
    const btn = document.getElementById('voice-btn');
    if (btn) btn.classList.add('listening');

    updateVoiceUI('listening', 'Listening... Tell me how you feel!');
    speak('Hello! I am your food assistant. Tell me, how are you feeling today?');

    // Start listening after the greeting
    setTimeout(() => {
        try {
            recognition.start();
        } catch (e) {
            console.error('Recognition start error:', e);
        }
    }, 2500);
}

// ===== Process Voice Command =====
function processVoiceCommand(transcript) {
    let matchedKeyword = null;
    let bestMatch = '';

    // Find the best matching keyword
    for (const keyword of Object.keys(voiceKeywords)) {
        if (transcript.includes(keyword) && keyword.length > bestMatch.length) {
            matchedKeyword = voiceKeywords[keyword];
            bestMatch = keyword;
        }
    }

    if (matchedKeyword) {
        // Respond with food suggestion
        speak(matchedKeyword.response);
        updateVoiceUI('result', `
            <strong>${matchedKeyword.response}</strong><br>
            <span class="voice-suggest">✅ Suggested: ${matchedKeyword.suggest}</span><br>
            <span class="voice-avoid">❌ Avoid: ${matchedKeyword.avoid}</span>
        `);

        // Trigger mood-based suggestions
        setTimeout(() => {
            getMoodSuggestions(matchedKeyword.mood);
        }, 1000);
    } else {
        // Default response
        const defaultResponse = 'I did not quite catch that. You can tell me if you are tired, sick, hungry, stressed, or happy, and I will suggest the perfect food for you!';
        speak(defaultResponse);
        updateVoiceUI('idle', defaultResponse);
    }
}

// ===== Toggle Voice Assistant Panel =====
function toggleVoiceAssistant() {
    const panel = document.getElementById('voice-panel');
    if (!panel) {
        createVoicePanel();
        return;
    }
    panel.classList.toggle('voice-panel-open');

    if (panel.classList.contains('voice-panel-open')) {
        startListening();
    }
}

// ===== Create Voice Panel =====
function createVoicePanel() {
    const panel = document.createElement('div');
    panel.id = 'voice-panel';
    panel.className = 'voice-panel voice-panel-open';
    panel.innerHTML = `
        <div class="voice-panel-header">
            <h4>🎙️ Food Assistant</h4>
            <button class="voice-panel-close" onclick="toggleVoiceAssistant()">✕</button>
        </div>
        <div class="voice-panel-body">
            <div id="voice-status" class="voice-status">
                <p>Click the microphone and tell me how you feel!</p>
                <p class="voice-hint">Try: "I am tired", "stomach pain", "I am hungry"</p>
            </div>
            <div id="voice-result" class="voice-result"></div>
        </div>
        <div class="voice-panel-actions">
            <button class="btn btn-primary" onclick="startListening()">
                🎤 Speak Now
            </button>
            <div class="quick-moods">
                <button onclick="quickMood('tired')">😴 Tired</button>
                <button onclick="quickMood('sick')">🤒 Sick</button>
                <button onclick="quickMood('hungry')">🤤 Hungry</button>
                <button onclick="quickMood('happy')">😊 Happy</button>
                <button onclick="quickMood('stressed')">😰 Stressed</button>
            </div>
        </div>
    `;
    document.body.appendChild(panel);
    startListening();
}

// ===== Quick Mood Button =====
function quickMood(mood) {
    const keyword = voiceKeywords[mood];
    if (keyword) {
        speak(keyword.response);
        updateVoiceUI('result', `
            <strong>${keyword.response}</strong><br>
            <span class="voice-suggest">✅ Suggested: ${keyword.suggest}</span><br>
            <span class="voice-avoid">❌ Avoid: ${keyword.avoid}</span>
        `);
        setTimeout(() => getMoodSuggestions(keyword.mood), 500);
    }
}

// ===== Update Voice UI =====
function updateVoiceUI(state, message) {
    const statusEl = document.getElementById('voice-status');
    const resultEl = document.getElementById('voice-result');

    if (state === 'listening') {
        if (statusEl) statusEl.innerHTML = `<div class="voice-listening-indicator"><span></span><span></span><span></span></div><p>${message}</p>`;
    } else if (state === 'processing') {
        if (statusEl) statusEl.innerHTML = `<p>🔄 ${message}</p>`;
    } else if (state === 'result') {
        if (resultEl) resultEl.innerHTML = message;
    } else {
        if (statusEl) statusEl.innerHTML = `<p>${message}</p>`;
    }
}

// ===== Initialize on Load =====
document.addEventListener('DOMContentLoaded', () => {
    // Load voices
    if (window.speechSynthesis) {
        window.speechSynthesis.getVoices();
        window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
    }

    initVoiceAssistant();
});
