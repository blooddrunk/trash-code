<!--CSWID-2026-00S1EB-->

<!-- ChatSimulator.vue -->
<template>
  <div class="chat-simulator">
    <!-- 顶部导航栏：选择聊天室/用户 -->
    <header class="chat-header">
      <h2>💬 实时聊天模拟器</h2>
      <select v-model="currentRoomId" @change="loadChatHistory">
        <option v-for="room in rooms" :key="room.id" :value="room.id">
          {{ room.name }} ({{ room.memberCount }}人)
        </option>
      </select>
    </header>

    <!-- 消息区域 -->
    <main class="chat-content" ref="contentContainer">
      <div v-for="msg in displayedMessages" :key="msg.id" class="message-bubble"
           :class="{ 'sent': msg.sender === 'self', 'received': msg.sender !== 'self' }">
        
        <!-- 头像 -->
        <img :src="getAvatar(msg.sender)" class="avatar" />

        <!-- 消息内容 -->
        <div class="bubble-content">
          <span v-html="formatMessageContent(msg.content)"></span>
          
          <!-- 状态标签 -->
          <small class="status" v-if="msg.status">
            {{ getStatusText(msg.status) }}
          </small>
        </div>
      </div>

      <!-- 滚动锚点（自动滚动到底部） -->
      <div ref="scrollAnchor"></div>
    </main>

    <!-- 输入栏 -->
    <footer class="chat-footer">
      <input
        v-model="newMessage"
        @keyup.enter="sendMessage"
        placeholder="输入消息... (支持 emoji: 😊, GIF: /cat)"
        type="text"
        class="message-input"
      />
      
      <button @click="sendGif">🖼️ GIF</button>
      <button @click="addEmoji">😊 Emoji</button>
      <button @click="sendMessage" class="send-btn">📤 发送</button>
    </footer>
  </div>
</template>

<script setup>
import { ref, onMounted, watch, nextTick } from 'vue';
import { useIndexedDB } from '@/composables/useIndexedDB'; // 自定义 Hook
import { generateUUID } from '@/utils/idUtils';

// ==================== 状态管理 ====================
const currentRoomId = ref('room1');
const newMessage = ref('');
const messages = ref([]); // 存储所有消息（含历史）
const rooms = ref([
  { id: 'room1', name: '技术讨论组', memberCount: 5 },
  { id: 'room2', name: '生活分享圈', memberCount: 3 }
]);

// ==================== 数据持久化 ====================
const db = useIndexedDB('ChatSimulatorDB', {
  version: 1,
  stores: {
    messages: { keyPath: 'id' },
    history: { keyPath: 'roomId' }
  }
});

// 加载聊天历史
const loadChatHistory = async () => {
  const history = await db.get('messages', currentRoomId.value);
  if (history) {
    messages.value = history;
    await scrollToBottom();
  }
};

// 保存消息到 IndexedDB
const saveMessage = async (msg) => {
  const store = db.getStore('messages');
  await store.put({ id: msg.id, roomId: currentRoomId.value, ...msg });
  // 同步更新本地缓存
  messages.value.push(msg);
};

// ==================== 消息处理逻辑 ====================
const sendMessage = async () => {
  if (!newMessage.value.trim()) return;

  const selfMsg = {
    id: generateUUID(),
    sender: 'self',
    content: newMessage.value,
    timestamp: new Date().toISOString(),
    status: 'sent' // sent → delivered → seen
  };

  await saveMessage(selfMsg);
  newMessage.value = '';

  // 模拟 Bot 延迟响应（1.5s）
  setTimeout(async () => {
    const botResponse = await simulateBotResponse(newMessage.value);
    const botMsg = {
      id: generateUUID(),
      sender: 'bot',
      content: botResponse,
      timestamp: new Date().toISOString(),
      status: 'delivered'
    };
    
    await saveMessage(botMsg);

    // 模拟“已读”状态
    setTimeout(() => {
      const msgIndex = messages.value.findIndex(m => m.id === botMsg.id);
      if (msgIndex !== -1) {
        messages.value[msgIndex].status = 'seen';
      }
    }, 2000);
  }, 1500);
};

// 模拟 Bot 回复逻辑
const simulateBotResponse = (userText) => {
  const responses = [
    "你好！我是智能助手，正在学习中～",
    "收到你的消息了！稍等我思考一下...",
    "这个想法很棒！我来帮你扩展一下。",
    "嗯...让我查一下相关资料。",
    "感谢分享！期待更多交流！"
  ];
  
  return responses[Math.floor(Math.random() * responses.length)];
};

// ==================== UI 辅助方法 ====================
const getAvatar = (sender) => {
  if (sender === 'self') return '/assets/images/avatar-self.png';
  return `/assets/images/bot-avatars/${Math.floor(Math.random() * 5)}.png`;
};

const formatMessageContent = (content) => {
  // 替换 emoji 表情
  content = content.replace(/:(\w+):/g, (_, emojiName) => {
    const emojis = {
      smile: '😊', heart: '❤️', cat: '🐱', dog: '🐶', fire: '🔥'
    };
    return emojis[emojiName] || `:${emojiName}:`;
  });

  // 替换 GIF 指令
  content = content.replace(/\/(\w+)/g, (_, gifName) => {
    const gifs = {
      cat: '<img src="/assets/gifs/cat.gif" alt="cat" class="gif-preview">',
      dog: '<img src="/assets/gifs/dog.gif" alt="dog" class="gif-preview">'
    };
    return gifs[gifName] || `/${gifName}`;
  });

  return content;
};

const getStatusText = (status) => {
  const map = { sent: '已发送', delivered: '已送达', seen: '已读' };
  return map[status] || status;
};

// ==================== 滚动与搜索 ====================
const scrollToBottom = async () => {
  await nextTick();
  const container = document.querySelector('.chat-content');
  if (container) {
    container.scrollTop = container.scrollHeight;
  }
};

// 搜索历史消息
const searchMessages = (keyword) => {
  return messages.value.filter(msg =>
    msg.content.toLowerCase().includes(keyword.toLowerCase())
  );
};

// ==================== 生命周期 ====================
onMounted(async () => {
  await loadChatHistory();
  scrollToBottom();
});

watch(messages, async () => {
  // 实时保存到数据库
  await db.getStore('messages').put({
    roomId: currentRoomId.value,
    messages: messages.value
  });
}, { deep: true });
</script>

<style scoped>
.chat-simulator {
  height: 100vh;
  display: flex;
  flex-direction: column;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

.chat-header {
  padding: 12px 16px;
  background: #f0f2f5;
  border-bottom: 1px solid #ddd;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.chat-header h2 {
  margin: 0;
  font-size: 1.2em;
  color: #333;
}

.chat-header select {
  padding: 6px 10px;
  border-radius: 4px;
  border: 1px solid #ccc;
}

.chat-content {
  flex: 1;
  overflow-y: auto;
  padding: 12px 16px;
  background: #f5f7fa;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.message-bubble {
  display: flex;
  align-items: flex-start;
  max-width: 80%;
  margin-bottom: 8px;
  word-break: break-word;
}

.message-bubble.sent {
  justify-content: flex-end;
}

.message-bubble.received {
  justify-content: flex-start;
}

.avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  margin-right: 8px;
  object-fit: cover;
}

.bubble-content {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.bubble-content .status {
  font-size: 0.7em;
  color: #888;
  margin-top: 2px;
}

.gif-preview {
  max-width: 150px;
  border-radius: 8px;
  margin-top: 4px;
}

.chat-footer {
  padding: 12px 16px;
  background: #fff;
  border-top: 1px solid #eee;
  display: flex;
  gap: 8px;
  align-items: center;
}

.message-input {
  flex: 1;
  padding: 10px 12px;
  border: 1px solid #ccc;
  border-radius: 24px;
  font-size: 14px;
  outline: none;
}

.send-btn, button {
  background: #007bff;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 18px;
  cursor: pointer;
  font-size: 14px;
}

.send-btn:hover {
  background: #0056b3;
}
</style>
