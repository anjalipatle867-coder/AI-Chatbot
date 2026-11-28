
const chatBox = document.getElementById("chat-box");
const userInput = document.getElementById("user-input");
const sendBtn = document.getElementById("send-btn");
const newChatBtn = document.getElementById("new-chat-btn");
const clearChatBtn = document.getElementById("clear-chat-btn");
const downloadChatBtn = document.getElementById("download-chat-btn");
const chatHistory = document.getElementById("chat-history");

const STORAGE_KEY = "myAIChatConversations";
const ACTIVE_KEY = "chatConversationId";

const welcomeMessage = {
    role: "bot",
    text: "Hello! 👋 How can I help you today?"
};

// Load saved conversations
let conversations = JSON.parse(
    localStorage.getItem(STORAGE_KEY) || "[]"
);

// Get active conversation
let conversationId = localStorage.getItem(ACTIVE_KEY);

// Create a new conversation
function createConversation() {
    conversationId = crypto.randomUUID();

    const conversation = {
        id: conversationId,
        title: "New Chat",
        messages: [welcomeMessage],
        updatedAt: Date.now()
    };

    conversations.unshift(conversation);

    saveConversations();

    localStorage.setItem(ACTIVE_KEY, conversationId);

    renderMessages();
    renderHistory();
}

// Save conversations
function saveConversations() {
    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(conversations)
    );
}

// Find active conversation
function getActiveConversation() {
    return conversations.find(
        chat => chat.id === conversationId
    );
}

// Display messages
function renderMessages() {
    chatBox.innerHTML = "";

    const conversation = getActiveConversation();

    if (!conversation) return;

    conversation.messages.forEach(message => {
        const messageElement = document.createElement("div");

        messageElement.className =
            message.role === "user"
                ? "message user-message"
                : "message bot-message";

        const messageText = document.createElement("div");
messageText.textContent = message.text;

const messageTime = document.createElement("small");
messageTime.className = "message-time";
messageTime.textContent = message.time || "";

messageElement.appendChild(messageText);
messageElement.appendChild(messageTime);
if (message.role === "bot") {
    const copyButton = document.createElement("button");

    copyButton.textContent = "📋 Copy";
    copyButton.className = "copy-btn";

    copyButton.addEventListener("click", async () => {
        await navigator.clipboard.writeText(message.text);

        copyButton.textContent = "✓ Copied!";

        setTimeout(() => {
            copyButton.textContent = "📋 Copy";
        }, 2000);
    });

    messageElement.appendChild(copyButton);
}
        chatBox.appendChild(messageElement);
    });

    chatBox.scrollTop = chatBox.scrollHeight;
}

// Display chat history
function renderHistory() {
    chatHistory.innerHTML = "";

    conversations.forEach(conversation => {
        const item = document.createElement("div");
        item.className = "history-item";

        const openButton = document.createElement("button");
        openButton.className = "history-open";
        openButton.textContent = conversation.title;

        openButton.addEventListener("click", () => {
            conversationId = conversation.id;

            localStorage.setItem(
                ACTIVE_KEY,
                conversationId
            );

            renderMessages();
            renderHistory();
        });

        const deleteButton = document.createElement("button");
        deleteButton.className = "delete-chat-btn";
        deleteButton.textContent = "✕";
        deleteButton.title = "Delete conversation";

        deleteButton.addEventListener("click", () => {
            const confirmed = confirm(
                "Delete this conversation?"
            );

            if (!confirmed) return;

            conversations = conversations.filter(
                chat => chat.id !== conversation.id
            );

            if (conversationId === conversation.id) {
                conversationId = null;
                localStorage.removeItem(ACTIVE_KEY);

                if (conversations.length > 0) {
                    conversationId = conversations[0].id;
                    localStorage.setItem(
                        ACTIVE_KEY,
                        conversationId
                    );
                }
            }

            saveConversations();

            if (!conversationId) {
                createConversation();
            } else {
                renderMessages();
                renderHistory();
            }
        });

        item.appendChild(openButton);
        item.appendChild(deleteButton);

        chatHistory.appendChild(item);
    });
}

// Start a new chat
newChatBtn.addEventListener("click", () => {
    createConversation();
});
// Clear current chat
clearChatBtn.addEventListener("click", () => {
    const confirmed = confirm("Are you sure you want to clear this chat?");

    if (!confirmed) return;

    const conversation = getActiveConversation();

    if (!conversation) return;

    conversation.messages = [welcomeMessage];
    conversation.title = "New Chat";
    conversation.updatedAt = Date.now();

    saveConversations();
    renderMessages();
    renderHistory();
});

// Download current chat
downloadChatBtn.addEventListener("click", () => {
    const conversation = getActiveConversation();

    if (!conversation) return;

    const chatText = conversation.messages
        .map(message => {
            return `${message.role.toUpperCase()}:\n${message.text}`;
        })
        .join("\n\n");

    const file = new Blob([chatText], {
        type: "text/plain"
    });

    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = "my-chat.txt";

    link.click();

    URL.revokeObjectURL(link.href);
});
// Send message
async function sendMessage() {
    const message = userInput.value.trim();

    if (message === "" || sendBtn.disabled) return;

    let conversation = getActiveConversation();

    if (!conversation) {
        createConversation();
        conversation = getActiveConversation();
    }

    // Save user message
    conversation.messages.push({
    role: "user",
    text: message,
    time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit"
    })
});

    if (conversation.title === "New Chat") {
        conversation.title =
            message.length > 25
                ? message.substring(0, 25) + "..."
                : message;
    }

    conversation.updatedAt = Date.now();

    saveConversations();
    renderMessages();
    renderHistory();

    userInput.value = "";
    sendBtn.disabled = true;

    // Display animated typing indicator
const loadingMessage = document.createElement("div");
loadingMessage.className = "message bot-message typing-indicator";

loadingMessage.innerHTML = `
    <span></span>
    <span></span>
    <span></span>
`;

chatBox.appendChild(loadingMessage);
chatBox.scrollTop = chatBox.scrollHeight;

    try {
        const response = await fetch("https://ai-chatbot-wviz.onrender.com/api/chat", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                message: message,
                conversationId: conversationId
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Something went wrong");
        }

        // Save AI response
        conversation.messages.push({
    role: "bot",
    text: data.reply,
    time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit"
    })
});

        conversation.updatedAt = Date.now();

        saveConversations();

        loadingMessage.textContent = data.reply;

    } catch (error) {
        console.error("Chat error:", error);

        loadingMessage.textContent =
            "Sorry! Unable to connect to AI. Please try again.";
    }

    sendBtn.disabled = false;
    chatBox.scrollTop = chatBox.scrollHeight;
}

// Send button
sendBtn.addEventListener("click", sendMessage);

// Enter key
userInput.addEventListener("keydown", event => {
    if (event.key === "Enter") {
        sendMessage();
    }
});

// Restore previous conversations
if (conversationId && conversations.some(
    chat => chat.id === conversationId
)) {
    renderMessages();
} else {
    createConversation();
}

renderHistory();
