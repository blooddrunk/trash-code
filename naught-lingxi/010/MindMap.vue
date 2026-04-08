<!--
// 代码片段 1 - saveMap / loadMap
function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    // ...
  });
}

<!-- 代码片段 2 -->
<g v-for="line in connectionLines" :key="`${line.from}-${line.to}`">
  <line 
    :x1="line.x1" 
    :y1="line.y1" 
    :x2="line.x2" 
    :y2="line.y2" 
    stroke="var(--connection-color)" 
    stroke-width="2"
    marker-end="url(#arrowhead)"
  />
</g>

startDrag(event, node) {
  this.draggedNode = node;
  this.dragOffset.x = event.clientX - node.x;
  // ...
}

:style="{ transform: `scale(${zoom}) translate(${offset.x}px, ${offset.y}px)` }"

.dark .node {
  box-shadow: 0 0 15px rgba(139, 92, 246, 0.5);
}
-->
