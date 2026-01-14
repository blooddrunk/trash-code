<template>
  <div class="workflow-builder">
    <!-- 左侧节点库 -->
    <div class="node-panel">
      <h3>节点库</h3>
      <draggable
        :list="nodeTypes"
        :group="{ name: 'nodes', pull: 'clone', put: false }"
        :clone="cloneNode"
        :sort="false"
        :handle="'.node-handle'"
        class="node-list"
      >
        <div
          v-for="nodeType in nodeTypes"
          :key="nodeType.type"
          class="node-item"
        >
          <div class="node-handle">
            <span>{{ nodeType.label }}</span>
          </div>
        </div>
      </draggable>
    </div>

    <!-- 中央画布 -->
    <div class="canvas-container">
      <vue-flow
        v-model="elements"
        :nodes="nodes"
        :edges="edges"
        :default-edge-options="{ animated: true }"
        :snap-to-grid="true"
        :snap-grid="[20, 20]"
        :zoom-on-scroll="true"
        :pan-on-scroll="true"
        :min-zoom="0.1"
        :max-zoom="4"
        @node-click="onNodeClick"
        @edge-click="onEdgeClick"
        @connect="onConnect"
        @elements-change="onElementsChange"
        class="canvas"
      >
        <!-- 自定义节点模板 -->
        <template #node="props">
          <div class="node" :class="props.node.type">
            <div class="node-header">
              <span>{{ props.node.data.label }}</span>
              <button @click="deleteNode(props.node.id)">✕</button>
            </div>
            <div class="node-body">
              <div v-if="props.node.data.config" class="config">
                <label>{{ props.node.data.config.label }}</label>
                <input v-model="props.node.data.config.value" />
              </div>
            </div>
          </div>
        </template>

        <!-- 执行路径动画 -->
        <template #edge="props">
          <path
            :id="`edge-${props.edge.id}`"
            :d="props.edgePath"
            stroke="#3b82f6"
            stroke-width="2"
            fill="none"
            :class="{ 'edge-animated': props.edge.data?.executing }"
            :style="{ strokeDasharray: props.edge.data?.executing ? '5,5' : '0' }"
          />
          <circle
            :cx="props.edgePathMidpoint.x"
            :cy="props.edgePathMidpoint.y"
            r="3"
            fill="#3b82f6"
            :class="{ 'edge-dot': props.edge.data?.executing }"
          />
        </template>
      </vue-flow>
    </div>

    <!-- 右侧配置面板 -->
    <div class="config-panel" v-if="selectedNode">
      <h3>配置: {{ selectedNode.data.label }}</h3>
      <div v-for="(config, key) in selectedNode.data.config" :key="key">
        <label>{{ config.label }}</label>
        <input v-model="selectedNode.data.config[key].value" />
      </div>
      <button @click="saveNodeConfig">保存</button>
      <button @click="cancelEdit">取消</button>
    </div>

    <!-- 工具栏 -->
    <div class="toolbar">
      <button @click="saveWorkflow">保存到 IndexedDB</button>
      <button @click="loadWorkflow">从 IndexedDB 加载</button>
      <button @click="exportWorkflow">导出 JSON</button>
      <button @click="importWorkflow">导入 JSON</button>
      <button @click="validateWorkflow">验证工作流</button>
      <button @click="simulateExecution">模拟执行</button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { VueFlow, useVueFlow } from '@vue-flow/core'
import { useNodes } from '@vue-flow/node'
import draggable from 'vuedraggable'

// 节点类型定义
const nodeTypes = [
  { type: 'trigger', label: '触发器' },
  { type: 'condition', label: '条件判断' },
  { type: 'action', label: '执行动作' }
]

// 画布数据
const elements = ref([])
const nodes = ref([])
const edges = ref([])
const selectedNode = ref(null)

// 模拟执行状态
const executionPath = ref([])

// 创建节点克隆
const cloneNode = (node) => ({
  id: `${node.type}-${Date.now()}`,
  type: node.type,
  position: { x: 100, y: 100 },
  data: {
    label: node.label,
    config: node.type === 'condition' ? {
      label: '条件表达式',
      value: 'true'
    } : node.type === 'action' ? {
      label: '执行脚本',
      value: 'console.log("执行")'
    } : null
  }
})

// 事件处理
const onNodeClick = (event, node) => {
  selectedNode.value = node
}

const onEdgeClick = (event, edge) => {
  // 可添加删除边逻辑
}

const onConnect = (params) => {
  edges.value.push(params)
}

const onElementsChange = (changes) => {
  if (changes.nodes) {
    nodes.value = changes.nodes
  }
  if (changes.edges) {
    edges.value = changes.edges
  }
}

// 删除节点
const deleteNode = (id) => {
  nodes.value = nodes.value.filter(n => n.id !== id)
  edges.value = edges.value.filter(e => e.source !== id && e.target !== id)
  if (selectedNode.value?.id === id) {
    selectedNode.value = null
  }
}

// 保存节点配置
const saveNodeConfig = () => {
  if (selectedNode.value) {
    alert(`已保存节点 ${selectedNode.value.id} 配置`)
  }
}

const cancelEdit = () => {
  selectedNode.value = null
}

// 保存到 IndexedDB
const saveWorkflow = async () => {
  const workflow = {
    id: Date.now(),
    name: 'My Workflow',
    nodes: nodes.value,
    edges: edges.value,
    createdAt: new Date().toISOString()
  }
  await window.indexedDB.put('workflows', workflow, workflow.id)
  alert('工作流已保存到 IndexedDB')
}

// 从 IndexedDB 加载
const loadWorkflow = async () => {
  const workflow = await window.indexedDB.get('workflows', Date.now())
  if (workflow) {
    nodes.value = workflow.nodes
    edges.value = workflow.edges
    alert('工作流已加载')
  } else {
    alert('未找到工作流')
  }
}

// 导出 JSON
const exportWorkflow = () => {
  const data = { nodes: nodes.value, edges: edges.value }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'workflow.json'
  a.click()
}

// 导入 JSON
const importWorkflow = async (event) => {
  const file = event.target.files[0]
  if (!file) return
  const text = await file.text()
  try {
    const data = JSON.parse(text)
    nodes.value = data.nodes || []
    edges.value = data.edges || []
    alert('工作流已导入')
  } catch (e) {
    alert('导入失败：无效的 JSON')
  }
}

// 验证工作流
const validateWorkflow = () => {
  const hasStart = nodes.value.some(n => n.type === 'trigger')
  const hasEnd = nodes.value.some(n => n.type === 'action')

  if (!hasStart) {
    alert('❌ 缺少触发器节点')
    return false
  }
  if (!hasEnd) {
    alert('❌ 缺少动作节点')
    return false
  }

  // 检查是否有断开连接的节点
  const connectedIds = new Set()
  edges.value.forEach(e => {
    connectedIds.add(e.source)
    connectedIds.add(e.target)
  })

  const unconnected = nodes.value.filter(n => !connectedIds.has(n.id))
  if (unconnected.length > 0) {
    alert(`⚠️ 存在未连接的节点：${unconnected.map(n => n.data.label).join(', ')}`)
  }

  alert('✅ 工作流验证通过')
  return true
}

// 模拟执行
const simulateExecution = async () => {
  if (!validateWorkflow()) return

  // 清除动画状态
  edges.value.forEach(e => {
    e.data = { ...e.data, executing: false }
  })

  const startNode = nodes.value.find(n => n.type === 'trigger')
  if (!startNode) return

  const queue = [startNode.id]
  const visited = new Set()
  const path = []

  while (queue.length > 0) {
    const id = queue.shift()
    if (visited.has(id)) continue
    visited.add(id)
    path.push(id)

    // 模拟延迟
    await new Promise(r => setTimeout(r, 800))

    // 更新路径高亮
    edges.value.forEach(e => {
      if (e.source === id) {
        e.data = { ...e.data, executing: true }
      }
    })

    // 查找所有出边目标节点
    const outEdges = edges.value.filter(e => e.source === id)
    outEdges.forEach(e => {
      queue.push(e.target)
    })
  }

  executionPath.value = path
  alert('✅ 执行模拟完成')
}
</script>

<style scoped>
.workflow-builder {
  display: flex;
  height: 100vh;
  font-family: 'Segoe UI', sans-serif;
}

.node-panel {
  width: 200px;
  background: #f0f2f5;
  padding: 16px;
  border-right: 1px solid #ddd;
}

.node-list {
  margin-top: 16px;
}

.node-item {
  padding: 8px 12px;
  margin-bottom: 8px;
  background: #fff;
  border: 1px solid #ccc;
  border-radius: 6px;
  cursor: grab;
  font-size: 14px;
  text-align: center;
}

.node-item:hover {
  background: #e0e0e0;
}

.node-handle {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 32px;
  background: #3b82f6;
  color: white;
  border-radius: 4px;
  font-weight: 500;
}

.canvas-container {
  flex: 1;
  position: relative;
  background: #f8f9fa;
}

.canvas {
  height: 100%;
  background: #f8f9fa;
}

.config-panel {
  width: 300px;
  background: #ffffff;
  border-left: 1px solid #ddd;
  padding: 16px;
  box-shadow: -2px 0 6px rgba(0,0,0,0.1);
}

.config-panel h3 {
  margin-top: 0;
  font-size: 16px;
  color: #1f2937;
}

.config-panel label {
  display: block;
  margin-top: 10px;
  font-weight: 500;
  color: #4b5563;
}

.config-panel input {
  width: 100%;
  padding: 6px;
  margin-top: 4px;
  border: 1px solid #d1d5db;
  border-radius: 4px;
}

.toolbar {
  position: absolute;
  bottom: 20px;
  right: 20px;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  z-index: 10;
}

.toolbar button {
  padding: 8px 16px;
  background: #3b82f6;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
}

.toolbar button:hover {
  background: #2563eb;
}

.node {
  border: 1px solid #ccc;
  border-radius: 8px;
  background: #ffffff;
  padding: 8px;
  min-width: 120px;
  box-shadow: 0 2px 6px rgba(0,0,0,0.1);
}

.node-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
  font-weight: 600;
  font-size: 14px;
}

.node-header button {
  background: #ef4444;
  color: white;
  border: none;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  font-size: 12px;
  cursor: pointer;
}

.node-body {
  font-size: 12px;
  color: #6b7280;
}

.edge-animated {
  stroke-dasharray: 5,5;
}

.edge-dot {
  fill: #10b981;
}
</style>
