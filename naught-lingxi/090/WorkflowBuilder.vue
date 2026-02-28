<template>
  <div class="workflow-builder">
    <!-- Toolbar -->
    <div class="toolbar">
      <button @click="zoomIn" title="Zoom In">+</button>
      <button @click="zoomOut" title="Zoom Out">-</button>
      <button @click="resetView" title="Reset View">⌂</button>
      <button @click="exportWorkflow" title="Export">📤</button>
      <button @click="importWorkflow" title="Import">📥</button>
      <button @click="validateWorkflow" title="Validate">✓</button>
      <button @click="simulateExecution" title="Simulate">▶</button>
      <input type="file" ref="importInput" @change="handleImport" accept=".json" style="display: none;">
    </div>

    <div class="main-container">
      <!-- Node Palette -->
      <div class="node-palette">
        <h3>Nodes</h3>
        <div 
          v-for="nodeType in nodeTypes" 
          :key="nodeType.type"
          class="node-item"
          draggable="true"
          @dragstart="onDragStart($event, nodeType)"
        >
          {{ nodeType.label }}
        </div>
      </div>

      <!-- Canvas Area -->
      <div 
        ref="canvasContainer"
        class="canvas-container"
        @drop="onDrop"
        @dragover="onDragOver"
        @mousedown="startPan"
        @mousemove="doPan"
        @mouseup="stopPan"
        @mouseleave="stopPan"
      >
        <svg 
          ref="svgCanvas" 
          class="svg-canvas"
          :style="{ transform: `scale(${zoom}) translate(${offset.x}px, ${offset.y}px)` }"
        >
          <!-- Grid -->
          <defs>
            <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#f0f0f0" stroke-width="1"/>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />

          <!-- Connections -->
          <g v-for="edge in edges" :key="`${edge.source}-${edge.target}`">
            <path 
              :d="getEdgePath(edge)" 
              stroke="#4a90e2" 
              stroke-width="2" 
              fill="none" 
              marker-end="url(#arrowhead)"
            />
            <circle 
              v-if="executingEdges.includes(`${edge.source}-${edge.target}`)"
              :cx="(nodes.find(n => n.id === edge.source)?.x || 0) + 50"
              :cy="(nodes.find(n => n.id === edge.source)?.y || 0) + 25"
              r="5"
              fill="#4a90e2"
            >
              <animate attributeName="cx" :from="(nodes.find(n => n.id === edge.source)?.x || 0) + 50" :to="(nodes.find(n => n.id === edge.target)?.x || 0) + 10" dur="1s" repeatCount="indefinite" />
            </circle>
          </g>

          <!-- Markers -->
          <defs>
            <marker id="arrowhead" markerWidth="10" markerHeight="7" 
                    refX="9" refY="3.5" orient="auto">
              <polygon points="0 0, 10 3.5, 0 7" fill="#4a90e2"/>
            </marker>
          </defs>
        </svg>

        <!-- Nodes -->
        <div 
          v-for="node in nodes" 
          :key="node.id"
          class="node"
          :class="{ selected: selectedNode?.id === node.id }"
          :style="{ 
            left: node.x + 'px', 
            top: node.y + 'px',
            borderColor: getNodeColor(node.type)
          }"
          @mousedown="selectNode(node)"
          @dblclick="editNode(node)"
        >
          <div class="node-header" :style="{ backgroundColor: getNodeColor(node.type) }">
            {{ node.data.label }}
          </div>
          <div class="node-body">
            <div class="node-port input" @mousedown="startConnection($event, node, 'input')"></div>
            <div class="node-content">{{ node.type }}</div>
            <div class="node-port output" @mousedown="startConnection($event, node, 'output')"></div>
          </div>
        </div>

        <!-- Temporary connection line -->
        <svg v-if="tempConnection" class="temp-connection-svg">
          <line 
            :x1="tempConnection.startX" 
            :y1="tempConnection.startY" 
            :x2="tempConnection.endX" 
            :y2="tempConnection.endY" 
            stroke="#4a90e2" 
            stroke-width="2" 
            marker-end="url(#arrowhead)"
          />
        </svg>
      </div>

      <!-- Configuration Panel -->
      <div v-if="selectedNode" class="config-panel">
        <h3>{{ selectedNode.data.label }} Configuration</h3>
        <form @submit.prevent="saveNodeConfig">
          <div class="form-group">
            <label>Name:</label>
            <input v-model="selectedNode.data.label" type="text" />
          </div>
          
          <div v-if="selectedNode.type === 'trigger'" class="form-group">
            <label>Trigger Type:</label>
            <select v-model="selectedNode.data.triggerType">
              <option value="webhook">Webhook</option>
              <option value="schedule">Schedule</option>
              <option value="manual">Manual</option>
            </select>
          </div>
          
          <div v-if="selectedNode.type === 'condition'" class="form-group">
            <label>Condition:</label>
            <textarea v-model="selectedNode.data.condition" rows="3"></textarea>
          </div>
          
          <div v-if="selectedNode.type === 'action'" class="form-group">
            <label>Action Type:</label>
            <select v-model="selectedNode.data.actionType">
              <option value="email">Send Email</option>
              <option value="notification">Send Notification</option>
              <option value="api">API Call</option>
            </select>
          </div>
          
          <button type="submit">Save</button>
          <button @click="deleteNode" type="button">Delete</button>
        </form>
      </div>
    </div>

    <!-- Validation Messages -->
    <div v-if="validationMessages.length" class="validation-messages">
      <h4>Validation Issues:</h4>
      <ul>
        <li v-for="(msg, index) in validationMessages" :key="index" class="error">
          {{ msg }}
        </li>
      </ul>
    </div>

    <!-- Simulation Controls -->
    <div v-if="isSimulating" class="simulation-controls">
      <button @click="stepSimulation">Step</button>
      <button @click="stopSimulation">Stop</button>
      <span>Step: {{ simulationStep }}/{{ simulationPath.length }}</span>
    </div>
  </div>
</template>

<script>
import { v4 as uuidv4 } from 'uuid';

export default {
  name: 'WorkflowBuilder',
  data() {
    return {
      // Canvas state
      nodes: [],
      edges: [],
      zoom: 1,
      offset: { x: 0, y: 0 },
      isPanning: false,
      startPanPos: { x: 0, y: 0 },
      
      // Node creation
      nodeTypes: [
        { type: 'trigger', label: 'Trigger' },
        { type: 'condition', label: 'Condition' },
        { type: 'action', label: 'Action' }
      ],
      
      // Connection handling
      tempConnection: null,
      connectingNode: null,
      connectingPort: null,
      
      // Selection
      selectedNode: null,
      
      // Validation
      validationMessages: [],
      
      // Simulation
      isSimulating: false,
      simulationPath: [],
      simulationStep: 0,
      executingEdges: []
    };
  },
  
  methods: {
    // Node Management
    onDragStart(event, nodeType) {
      event.dataTransfer.setData('nodeType', JSON.stringify(nodeType));
    },
    
    onDragOver(event) {
      event.preventDefault();
    },
    
    onDrop(event) {
      event.preventDefault();
      const nodeType = JSON.parse(event.dataTransfer.getData('nodeType'));
      
      const containerRect = this.$refs.canvasContainer.getBoundingClientRect();
      const x = (event.clientX - containerRect.left) / this.zoom - this.offset.x;
      const y = (event.clientY - containerRect.top) / this.zoom - this.offset.y;
      
      // Snap to grid
      const snappedX = Math.round(x / 20) * 20;
      const snappedY = Math.round(y / 20) * 20;
      
      const newNode = {
        id: uuidv4(),
        type: nodeType.type,
        x: snappedX,
        y: snappedY,
        data: {
          label: `${nodeType.label} Node`,
          ...this.getDefaultDataForType(nodeType.type)
        }
      };
      
      this.nodes.push(newNode);
    },
    
    getDefaultDataForType(type) {
      switch(type) {
        case 'trigger':
          return { triggerType: 'webhook' };
        case 'condition':
          return { condition: 'value == true' };
        case 'action':
          return { actionType: 'email' };
        default:
          return {};
      }
    },
    
    // Canvas Navigation
    zoomIn() {
      this.zoom = Math.min(this.zoom * 1.2, 3);
    },
    
    zoomOut() {
      this.zoom = Math.max(this.zoom / 1.2, 0.5);
    },
    
    resetView() {
      this.zoom = 1;
      this.offset = { x: 0, y: 0 };
    },
    
    startPan(event) {
      if (event.button !== 1 && !event.ctrlKey) return; // Only middle mouse or Ctrl+left
      
      this.isPanning = true;
      this.startPanPos = {
        x: event.clientX - this.offset.x,
        y: event.clientY - this.offset.y
      };
      
      this.$refs.canvasContainer.style.cursor = 'grabbing';
    },
    
    doPan(event) {
      if (!this.isPanning) return;
      
      this.offset = {
        x: event.clientX - this.startPanPos.x,
        y: event.clientY - this.startPanPos.y
      };
    },
    
    stopPan() {
      this.isPanning = false;
      this.$refs.canvasContainer.style.cursor = 'default';
    },
    
    // Node Selection & Editing
    selectNode(node) {
      this.selectedNode = node;
    },
    
    editNode(node) {
      this.selectedNode = node;
    },
    
    saveNodeConfig() {
      // Configuration is automatically bound via v-model
      this.selectedNode = null;
    },
    
    deleteNode() {
      if (!this.selectedNode) return;
      
      // Remove connected edges
      this.edges = this.edges.filter(
        edge => edge.source !== this.selectedNode.id && edge.target !== this.selectedNode.id
      );
      
      // Remove node
      this.nodes = this.nodes.filter(node => node.id !== this.selectedNode.id);
      this.selectedNode = null;
    },
    
    // Connection Handling
    startConnection(event, node, portType) {
      event.stopPropagation();
      
      const containerRect = this.$refs.canvasContainer.getBoundingClientRect();
      const x = event.clientX - containerRect.left;
      const y = event.clientY - containerRect.top;
      
      this.connectingNode = node;
      this.connectingPort = portType;
      
      this.tempConnection = {
        startX: portType === 'output' ? node.x + 100 : node.x,
        startY: node.y + 25,
        endX: x,
        endY: y
      };
      
      document.addEventListener('mousemove', this.updateTempConnection);
      document.addEventListener('mouseup', this.finishConnection);
    },
    
    updateTempConnection(event) {
      if (!this.tempConnection) return;
      
      const containerRect = this.$refs.canvasContainer.getBoundingClientRect();
      this.tempConnection.endX = event.clientX - containerRect.left;
      this.tempConnection.endY = event.clientY - containerRect.top;
    },
    
    finishConnection(event) {
      if (!this.connectingNode || !this.tempConnection) {
        this.cancelConnection();
        return;
      }
      
      const containerRect = this.$refs.canvasContainer.getBoundingClientRect();
      const x = event.clientX - containerRect.left;
      const y = event.clientY - containerRect.top;
      
      // Find target node
      const targetNode = this.nodes.find(node => {
        return (
          x >= node.x && 
          x <= node.x + 100 && 
          y >= node.y && 
          y <= node.y + 50
        );
      });
      
      if (targetNode && targetNode.id !== this.connectingNode.id) {
        // Create edge
        const newEdge = {
          id: uuidv4(),
          source: this.connectingPort === 'output' ? this.connectingNode.id : targetNode.id,
          target: this.connectingPort === 'output' ? targetNode.id : this.connectingNode.id
        };
        
        // Avoid duplicate edges
        if (!this.edges.some(e => e.source === newEdge.source && e.target === newEdge.target)) {
          this.edges.push(newEdge);
        }
      }
      
      this.cancelConnection();
    },
    
    cancelConnection() {
      this.tempConnection = null;
      this.connectingNode = null;
      this.connectingPort = null;
      document.removeEventListener('mousemove', this.updateTempConnection);
      document.removeEventListener('mouseup', this.finishConnection);
    },
    
    getEdgePath(edge) {
      const sourceNode = this.nodes.find(n => n.id === edge.source);
      const targetNode = this.nodes.find(n => n.id === edge.target);
      
      if (!sourceNode || !targetNode) return '';
      
      const startX = sourceNode.x + 100;
      const startY = sourceNode.y + 25;
      const endX = targetNode.x;
      const endY = targetNode.y + 25;
      
      const ctrlX1 = startX + 50;
      const ctrlX2 = endX - 50;
      
      return `M ${startX} ${startY} C ${ctrlX1} ${startY}, ${ctrlX2} ${endY}, ${endX} ${endY}`;
    },
    
    // Workflow Management
    exportWorkflow() {
      const workflow = {
        nodes: this.nodes,
        edges: this.edges
      };
      
      const dataStr = JSON.stringify(workflow, null, 2);
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
      
      const exportFileDefaultName = 'workflow.json';
      
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();
    },
    
    importWorkflow() {
      this.$refs.importInput.click();
    },
    
    handleImport(event) {
      const file = event.target.files[0];
      if (!file) return;
      
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const workflow = JSON.parse(e.target.result);
          this.nodes = workflow.nodes || [];
          this.edges = workflow.edges || [];
          this.validationMessages = [];
        } catch (error) {
          this.validationMessages = ['Invalid workflow file format'];
        }
      };
      reader.readAsText(file);
      
      // Reset input
      event.target.value = '';
    },
    
    // Validation
    validateWorkflow() {
      this.validationMessages = [];
      
      // Check for orphaned nodes (except triggers)
      const connectedNodeIds = new Set();
      this.edges.forEach(edge => {
        connectedNodeIds.add(edge.source);
        connectedNodeIds.add(edge.target);
      });
      
      this.nodes.forEach(node => {
        if (node.type !== 'trigger' && !connectedNodeIds.has(node.id)) {
          this.validationMessages.push(`Orphaned node: ${node.data.label}`);
        }
      });
      
      // Check for triggers
      const triggers = this.nodes.filter(n => n.type === 'trigger');
      if (triggers.length === 0) {
        this.validationMessages.push('Workflow must have at least one trigger');
      }
      
      // Check for cycles
      if (this.hasCycles()) {
        this.validationMessages.push('Workflow contains cycles which are not allowed');
      }
      
      if (this.validationMessages.length === 0) {
        this.validationMessages.push('Workflow is valid');
      }
    },
    
    hasCycles() {
      // Simple cycle detection using DFS
      const visited = new Set();
      const recursionStack = new Set();
      
      const dfs = (nodeId) => {
        if (recursionStack.has(nodeId)) return true;
        if (visited.has(nodeId)) return false;
        
        visited.add(nodeId);
        recursionStack.add(nodeId);
        
        const outgoingEdges = this.edges.filter(e => e.source === nodeId);
        for (const edge of outgoingEdges) {
          if (dfs(edge.target)) return true;
        }
        
        recursionStack.delete(nodeId);
        return false;
      };
      
      return this.nodes.some(node => dfs(node.id));
    },
    
    // Simulation
    simulateExecution() {
      this.validateWorkflow();
      if (this.validationMessages.length > 1 || 
          (this.validationMessages.length === 1 && this.validationMessages[0] !== 'Workflow is valid')) {
        return;
      }
      
      this.isSimulating = true;
      this.simulationStep = 0;
      this.executingEdges = [];
      
      // Find starting point (trigger nodes)
      const triggers = this.nodes.filter(n => n.type === 'trigger');
      if (triggers.length === 0) return;
      
      // Build execution path
      this.simulationPath = this.buildExecutionPath(triggers[0]);
    },
    
    buildExecutionPath(startNode) {
      const path = [];
      const visited = new Set();
      const queue = [startNode];
      
      while (queue.length > 0) {
        const currentNode = queue.shift();
        if (visited.has(currentNode.id)) continue;
        
        visited.add(currentNode.id);
        path.push(currentNode);
        
        // Find next nodes
        const outgoingEdges = this.edges.filter(e => e.source === currentNode.id);
        outgoingEdges.forEach(edge => {
          const nextNode = this.nodes.find(n => n.id === edge.target);
          if (nextNode && !visited.has(nextNode.id)) {
            queue.push(nextNode);
          }
        });
      }
      
      return path;
    },
    
    stepSimulation() {
      if (this.simulationStep < this.simulationPath.length) {
        // Highlight current node
        const currentNode = this.simulationPath[this.simulationStep];
        
        // Highlight incoming edge if not first step
        if (this.simulationStep > 0) {
          const prevNode = this.simulationPath[this.simulationStep - 1];
          const edgeId = `${prevNode.id}-${currentNode.id}`;
          this.executingEdges = [edgeId];
        }
        
        this.simulationStep++;
      } else {
        this.stopSimulation();
      }
    },
    
    stopSimulation() {
      this.isSimulating = false;
      this.simulationStep = 0;
      this.executingEdges = [];
    },
    
    // Utility
    getNodeColor(type) {
      const colors = {
        trigger: '#4a90e2',
        condition: '#f5a623',
        action: '#7ed321'
      };
      return colors[type] || '#9b9b9b';
    }
  },
  
  mounted() {
    // Initialize with sample workflow
    this.nodes = [
      {
        id: 'trigger-1',
        type: 'trigger',
        x: 100,
        y: 100,
        data: { label: 'Webhook Trigger', triggerType: 'webhook' }
      },
      {
        id: 'condition-1',
        type: 'condition',
        x: 300,
        y: 100,
        data: { label: 'Check Status', condition: 'status == "active"' }
      },
      {
        id: 'action-1',
        type: 'action',
        x: 500,
        y: 80,
        data: { label: 'Send Email', actionType: 'email' }
      },
      {
        id: 'action-2',
        type: 'action',
        x: 500,
        y: 140,
        data: { label: 'Log Event', actionType: 'notification' }
      }
    ];
    
    this.edges = [
      { id: 'edge-1', source: 'trigger-1', target: 'condition-1' },
      { id: 'edge-2', source: 'condition-1', target: 'action-1' },
      { id: 'edge-3', source: 'condition-1', target: 'action-2' }
    ];
  }
};
</script>

<style scoped>
.workflow-builder {
  display: flex;
  flex-direction: column;
  height: 100vh;
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  background-color: #f5f7fa;
}

.toolbar {
  background-color: #ffffff;
  padding: 10px;
  border-bottom: 1px solid #e0e0e0;
  display: flex;
  gap: 10px;
}

.toolbar button {
  background: #4a90e2;
  color: white;
  border: none;
  padding: 8px 12px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
}

.toolbar button:hover {
  background: #3a7bc8;
}

.main-container {
  display: flex;
  flex: 1;
  overflow: hidden;
}

.node-palette {
  width: 200px;
  background: #ffffff;
  border-right: 1px solid #e0e0e0;
  padding: 15px;
  overflow-y: auto;
}

.node-palette h3 {
  margin-top: 0;
  color: #333;
}

.node-item {
  padding: 10px;
  margin-bottom: 10px;
  background: #f0f5ff;
  border: 1px solid #4a90e2;
  border-radius: 4px;
  cursor: grab;
  text-align: center;
  transition: all 0.2s;
}

.node-item:hover {
  background: #e1ebff;
  transform: translateY(-2px);
  box-shadow: 0 2px 5px rgba(0,0,0,0.1);
}

.canvas-container {
  flex: 1;
  position: relative;
  overflow: hidden;
  background: #fafafa;
  cursor: grab;
}

.svg-canvas {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  transform-origin: 0 0;
}

.node {
  position: absolute;
  width: 100px;
  height: 50px;
  background: white;
  border: 2px solid #4a90e2;
  border-radius: 4px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
  overflow: hidden;
  cursor: move;
  transition: box-shadow 0.2s;
}

.node.selected {
  box-shadow: 0 0 0 2px #4a90e2, 0 2px 10px rgba(0,0,0,0.2);
}

.node-header {
  height: 20px;
  background: #4a90e2;
  color: white;
  font-size: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2px;
  text-align: center;
}

.node-body {
  display: flex;
  height: 30px;
}

.node-port {
  width: 10px;
  height: 10px;
  background: #9b9b9b;
  border-radius: 50%;
  margin: 10px 0;
  cursor: crosshair;
  z-index: 10;
}

.node-port.input {
  margin-left: -5px;
}

.node-port.output {
  margin-right: -5px;
  margin-left: auto;
}

.node-content {
  flex: 1;
  font-size: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2px;
  text-align: center;
}

.config-panel {
  width: 300px;
  background: #ffffff;
  border-left: 1px solid #e0e0e0;
  padding: 15px;
  overflow-y: auto;
}

.config-panel h3 {
  margin-top: 0;
  color: #333;
}

.form-group {
  margin-bottom: 15px;
}

.form-group label {
  display: block;
  margin-bottom: 5px;
  font-weight: bold;
  color: #555;
}

.form-group input,
.form-group select,
.form-group textarea {
  width: 100%;
  padding: 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-family: inherit;
  font-size: 14px;
}

.form-group textarea {
  resize: vertical;
}

.config-panel button {
  background: #4a90e2;
  color: white;
  border: none;
  padding: 10px 15px;
  border-radius: 4px;
  cursor: pointer;
  margin-right: 10px;
  margin-top: 10px;
}

.config-panel button:hover {
  background: #3a7bc8;
}

.validation-messages {
  background: #fff8e1;
  border-top: 1px solid #ffd54f;
  padding: 15px;
  font-size: 14px;
}

.validation-messages ul {
  margin: 10px 0;
  padding-left: 20px;
}

.validation-messages .error {
  color: #f44336;
  margin-bottom: 5px;
}

.simulation-controls {
  background: #e8f5e9;
  padding: 10px;
  border-top: 1px solid #c8e6c9;
  display: flex;
  align-items: center;
  gap: 15px;
}

.simulation-controls button {
  background: #4caf50;
  color: white;
  border: none;
  padding: 8px 15px;
  border-radius: 4px;
  cursor: pointer;
}

.simulation-controls button:hover {
  background: #43a047;
}

.temp-connection-svg {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
