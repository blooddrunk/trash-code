
<!--
CSWID-2026-00S165
-->
<template>
  <div class="whiteboard-container">
    <!-- 工具栏 -->
    <div class="toolbar">
      <div class="tool-group">
        <label>画笔颜色：</label>
        <input type="color" v-model="brushColor" @change="updateBrush" />
      </div>

      <div class="tool-group">
        <label>画笔大小：</label>
        <input type="range" min="1" max="20" v-model.number="brushSize" @input="updateBrush" />
      </div>

      <div class="tool-group">
        <button @click="setTool('pen')">🖊️ 自由绘图</button>
        <button @click="setTool('line')">📏 直线</button>
        <button @click="setTool('rectangle')">▭ 矩形</button>
        <button @click="setTool('circle')">⭕ 圆形</button>
      </div>

      <div class="tool-group">
        <button @click="undo">↩️ 撤销</button>
        <button @click="redo">↪️ 重做</button>
      </div>

      <div class="tool-group">
        <button @click="exportAsPNG">💾 导出 PNG</button>
      </div>

      <div class="tool-group">
        <label>缩放：</label>
        <input type="range" min="0.5" max="3" step="0.1" v-model.number="scale" @input="updateScale" />
        <span>{{ Math.round(scale * 100) }}%</span>
      </div>

      <div class="tool-group">
        <button @click="resetView">🔄 重置视图</button>
      </div>
    </div>

    <!-- 白板画布 -->
    <div class="canvas-wrapper" ref="canvasWrapper" @mousedown="startDraw" @mousemove="draw" @mouseup="endDraw" @mouseleave="endDraw">
      <canvas
        ref="canvas"
        :width="canvasWidth"
        :height="canvasHeight"
        :style="{ transform: `scale(${scale})`, transformOrigin: '0 0' }"
      ></canvas>
    </div>

    <!-- 模拟远程用户延迟输入 -->
    <div class="simulation-overlay" v-if="showRemoteSim">
      <p>🔄 远程用户正在绘制...</p>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick, watch } from 'vue';

// ================== 核心状态管理 ==================
const canvas = ref(null);
const canvasWrapper = ref(null);
const brushColor = ref('#000000');
const brushSize = ref(5);
const tool = ref('pen'); // pen | line | rectangle | circle
const scale = ref(1);

// 绘图状态
const isDrawing = ref(false);
const lastX = ref(0);
const lastY = ref(0);

// 历史记录（撤销/重做）
const history = ref([]);
const historyIndex = ref(-1);

// 本地画布数据（用于 IndexedDB 持久化）
const canvasData = ref([]);

// 远程用户模拟
const showRemoteSim = ref(false);
let remoteTimeout = null;

// ================== 初始化 Canvas ==================
onMounted(() => {
  const el = canvas.value;
  el.width = 1200;
  el.height = 800;
  canvas.value.style.background = 'white';
  initCanvas();
  loadFromIndexedDB(); // 恢复上次保存
});

// 初始化画布上下文
const ctx = ref(null);
function initCanvas() {
  ctx.value = canvas.value.getContext('2d');
  ctx.value.lineCap = 'round';
  ctx.value.lineJoin = 'round';
  ctx.value.lineWidth = brushSize.value;
  ctx.value.strokeStyle = brushColor.value;
}

// ================== 工具方法 ==================
function updateBrush() {
  if (!ctx.value) return;
  ctx.value.lineWidth = brushSize.value;
  ctx.value.strokeStyle = brushColor.value;
}

function updateScale() {
  nextTick(() => {
    const wrapper = canvasWrapper.value;
    if (wrapper) {
      wrapper.style.transform = `scale(${scale.value})`;
    }
  });
}

// ================== 绘图逻辑 ==================
function startDraw(e) {
  isDrawing.value = true;
  const rect = canvas.value.getBoundingClientRect();
  lastX.value = e.clientX - rect.left;
  lastY.value = e.clientY - rect.top;

  // 开始记录历史
  if (historyIndex.value < history.length - 1) {
    history.splice(historyIndex.value + 1);
  }
  history.push(JSON.parse(JSON.stringify(canvasData.value)));
  historyIndex.value++;
}

function draw(e) {
  if (!isDrawing.value) return;
  const rect = canvas.value.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;

  ctx.value.beginPath();
  ctx.value.moveTo(lastX.value, lastY.value);
  ctx.value.lineTo(x, y);
  ctx.value.stroke();

  // 记录路径数据
  const path = {
    type: 'line',
    x1: lastX.value,
    y1: lastY.value,
    x2: x,
    y2: y,
    color: brushColor.value,
    size: brushSize.value,
    tool: tool.value
  };

  // 根据工具类型添加形状
  if (tool.value === 'line') {
    // 线条：已画好，无需额外处理
  } else if (tool.value === 'rectangle') {
    // 模拟矩形（实际为边框）
    const w = x - lastX.value;
    const h = y - lastY.value;
    ctx.value.strokeRect(lastX.value, lastY.value, w, h);
    path.type = 'rect';
    path.width = Math.abs(w);
    path.height = Math.abs(h);
  } else if (tool.value === 'circle') {
    // 模拟圆形
    const radius = Math.sqrt(Math.pow(x - lastX.value, 2) + Math.pow(y - lastY.value, 2));
    ctx.value.beginPath();
    ctx.value.arc(lastX.value, lastY.value, radius, 0, 2 * Math.PI);
    ctx.value.stroke();
    path.type = 'circle';
    path.radius = radius;
  }

  canvasData.value.push(path);
  lastX.value = x;
  lastY.value = y;
}

function endDraw() {
  isDrawing.value = false;
}

// ================== 工具切换 ==================
function setTool(t) {
  tool.value = t;
  if (t === 'pen') {
    ctx.value.lineCap = 'round';
    ctx.value.lineJoin = 'round';
  } else {
    ctx.value.lineCap = 'square';
    ctx.value.lineJoin = 'bevel';
  }
}

// ================== 撤销/重做 ==================
function undo() {
  if (historyIndex.value > 0) {
    historyIndex.value--;
    restoreCanvas(history[historyIndex.value]);
  }
}

function redo() {
  if (historyIndex.value < history.length - 1) {
    historyIndex.value++;
    restoreCanvas(history[historyIndex.value]);
  }
}

function restoreCanvas(data) {
  ctx.value.clearRect(0, 0, canvas.value.width, canvas.value.height);
  data.forEach(item => {
    ctx.value.beginPath();
    if (item.type === 'line') {
      ctx.value.moveTo(item.x1, item.y1);
      ctx.value.lineTo(item.x2, item.y2);
      ctx.value.strokeStyle = item.color;
      ctx.value.lineWidth = item.size;
      ctx.value.stroke();
    } else if (item.type === 'rect') {
      ctx.value.strokeStyle = item.color;
      ctx.value.lineWidth = item.size;
      ctx.value.strokeRect(item.x1, item.y1, item.width, item.height);
    } else if (item.type === 'circle') {
      ctx.value.beginPath();
      ctx.value.arc(item.x1, item.y1, item.radius, 0, 2 * Math.PI);
      ctx.value.strokeStyle = item.color;
      ctx.value.lineWidth = item.size;
      ctx.value.stroke();
    }
  });
}

// ================== 导出 PNG ==================
function exportAsPNG() {
  const link = document.createElement('a');
  link.download = `whiteboard-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.png`;
  link.href = canvas.value.toDataURL('image/png');
  link.click();
}

// ================== 模拟远程用户协作（延迟）==================
function simulateRemoteDraw() {
  if (showRemoteSim.value) return;
  showRemoteSim.value = true;

  // 模拟延迟
  remoteTimeout = setTimeout(() => {
    const actions = [
      { type: 'line', x1: 100, y1: 100, x2: 200, y2: 200, color: '#ff0000', size: 8 },
      { type: 'rect', x1: 300, y1: 100, width: 100, height: 80, color: '#00ff00', size: 4 },
      { type: 'circle', x1: 500, y1: 150, radius: 60, color: '#0000ff', size: 6 }
    ];

    actions.forEach(action => {
      if (action.type === 'line') {
        ctx.value.beginPath();
        ctx.value.moveTo(action.x1, action.y1);
        ctx.value.lineTo(action.x2, action.y2);
        ctx.value.strokeStyle = action.color;
        ctx.value.lineWidth = action.size;
        ctx.value.stroke();
      } else if (action.type === 'rect') {
        ctx.value.strokeStyle = action.color;
        ctx.value.lineWidth = action.size;
        ctx.value.strokeRect(action.x1, action.y1, action.width, action.height);
      } else if (action.type === 'circle') {
        ctx.value.beginPath();
        ctx.value.arc(action.x1, action.y1, action.radius, 0, 2 * Math.PI);
        ctx.value.strokeStyle = action.color;
        ctx.value.lineWidth = action.size;
        ctx.value.stroke();
      }
    });

    canvasData.value.push(...actions);
    showRemoteSim.value = false;
  }, 2000 + Math.random() * 3000); // 2-5秒延迟
}

// ================== IndexedDB 持久化 ==================
async function saveToIndexedDB() {
  const db = await openDB();
  const tx = db.transaction('whiteboard', 'readwrite');
  const store = tx.objectStore('whiteboard');
  await store.put(canvasData.value, 'latest');
  await tx.done;
}

async function loadFromIndexedDB() {
  try {
    const db = await openDB();
    const tx = db.transaction('whiteboard', 'readonly');
    const store = tx.objectStore('whiteboard');
    const data = await store.get('latest');
    if (data) {
      canvasData.value = data;
      restoreCanvas(data);
    }
    await tx.done;
  } catch (e) {
    console.warn('IndexedDB 加载失败:', e);
  }
}

async function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('WhiteboardDB', 1);

    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('whiteboard')) {
        db.createObjectStore('whiteboard');
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// ================== 重置视图 ==================
function resetView() {
  ctx.value.clearRect(0, 0, canvas.value.width, canvas.value.height);
  canvasData.value = [];
  history.value = [];
  historyIndex.value = -1;
}

// ================== 监听画布变化，自动保存 ==================
watch(
  () => canvasData.value,
  (newData) => {
    saveToIndexedDB();
    // 模拟远程用户
    if (Math.random() > 0.8) {
      simulateRemoteDraw();
    }
  },
  { deep: true }
);

// ================== 响应式尺寸（可选）==================
const canvasWidth = ref(1200);
const canvasHeight = ref(800);

watch(() => scale.value, () => {
  // 可在此添加响应式逻辑
});

// ================== 生命周期清理 ==================
onUnmounted(() => {
  if (remoteTimeout) clearTimeout(remoteTimeout);
});
</script>

<style scoped>
.whiteboard-container {
  font-family: 'Segoe UI', sans-serif;
  background-color: #f5f7fa;
  min-height: 100vh;
  padding: 20px;
}

.toolbar {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 16px;
  padding: 12px;
  background-color: #ffffff;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.tool-group {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  color: #333;
}

.tool-group button,
.tool-group input[type="color"],
.tool-group input[type="range"] {
  padding: 6px 12px;
  border: 1px solid #ccc;
  border-radius: 4px;
  background-color: #fff;
  font-size: 13px;
  cursor: pointer;
}

.tool-group button:hover {
  background-color: #f0f0f0;
}

.canvas-wrapper {
  position: relative;
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  border: 1px solid #ddd;
  border-radius: 8px;
  overflow: hidden;
  background-color: white;
  box-shadow: 0 4px 16px rgba(0,0,0,0.1);
}

.canvas-wrapper canvas {
  display: block;
  background-color: white;
}

.simulation-overlay {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background-color: rgba(255,255,255,0.9);
  padding: 16px 24px;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.15);
  text-align: center;
  z-index: 10;
  font-size: 16px;
  color: #333;
}
</style>

<!--
<template>
  <RealTimeCollaborativeWhiteboard />
</template>
<script setup>
import RealTimeCollaborativeWhiteboard from './components/RealTimeCollaborativeWhiteboard.vue';
</script>
-->
