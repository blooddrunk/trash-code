<!--
CSWID-2026-00SE2R

let scale = 1, offsetX = 0, offsetY = 0;

function applyTransform(ctx) {
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
}

// 在 render 中调用：
applyTransform(context);
drawGrid(); // 绘制 10m×10m 网格

class Annotation {
    constructor(type, x, y, props = {}) {
        this.type = type; // 'marker', 'rectangle', 'label'
        this.x = x;
        this.y = y;
        this.props = props;
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        switch (this.type) {
            case 'marker':
                ctx.fillStyle = this.props.color || 'red';
                ctx.beginPath();
                ctx.arc(0, 0, 8, 0, Math.PI * 2);
                ctx.fill();
                break;
            case 'label':
                ctx.font = '14px sans-serif';
                ctx.fillStyle = 'black';
                ctx.fillText(this.props.text, 0, -10);
                break;
        }
        ctx.restore();
    }
}

你提出的“离线地图标注工具（无需真实地图）”需求非常清晰，结合提供的代码片段，我们可以系统性地分析现有实现与目标功能的匹配度，并给出专业的技术建议。

✅ 当前代码片段分析与功能对齐
1. Canvas-based 真实网格地图（伪地图）
代码片段3 提供了一个基于 <canvas> 的绘图板（J_brushBoard），支持手绘、颜色选择、画笔粗细调整，符合“伪地图”基础交互。
但当前是纯绘图板，未构建地理坐标系或网格系统。需自行扩展为带坐标的网格画布。
✅ 建议实现方式：
在 canvas 上叠加一个可缩放、可拖拽的「虚拟坐标系」，通过 transform 实现平移（pan）与缩放（zoom）。例如：

js
复制代码
let scale = 1, offsetX = 0, offsetY = 0;

function applyTransform(ctx) {
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
}

// 在 render 中调用：
applyTransform(context);
drawGrid(); // 绘制 10m×10m 网格
let scale = 1, offsetX = 0, offsetY = 0;

function applyTransform(ctx) {
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
}

// 在 render 中调用：
applyTransform(context);
drawGrid(); // 绘制 10m×10m 网格

2. 标注物（标记、形状、标签）
代码片段2 使用 Loca 库在高德地图上绘制建筑轮廓、标签、灯光效果，但依赖真实地图。
代码片段3 支持绘制线条、点、图像，可模拟“标记”和“标签”。
✅ 建议改造方案： 将 canvas 的绘图逻辑抽象为「图层对象」，如：

js
复制代码
class Annotation {
    constructor(type, x, y, props = {}) {
        this.type = type; // 'marker', 'rectangle', 'label'
        this.x = x;
        this.y = y;
        this.props = props;
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        switch (this.type) {
            case 'marker':
                ctx.fillStyle = this.props.color || 'red';
                ctx.beginPath();
                ctx.arc(0, 0, 8, 0, Math.PI * 2);
                ctx.fill();
                break;
            case 'label':
                ctx.font = '14px sans-serif';
                ctx.fillStyle = 'black';
                ctx.fillText(this.props.text, 0, -10);
                break;
        }
        ctx.restore();
    }
}
class Annotation {
    constructor(type, x, y, props = {}) {
        this.type = type; // 'marker', 'rectangle', 'label'
        this.x = x;
        this.y = y;
        this.props = props;
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        switch (this.type) {
            case 'marker':
                ctx.fillStyle = this.props.color || 'red';
                ctx.beginPath();
                ctx.arc(0, 0, 8, 0, Math.PI * 2);
                ctx.fill();
                break;
            case 'label':
                ctx.font = '14px sans-serif';
                ctx.fillStyle = 'black';
                ctx.fillText(this.props.text, 0, -10);
                break;
        }
        ctx.restore();
    }
}

3. 拖拽与缩放
代码片段2 中 AMap 支持 dragend 和 zoom，但依赖真实地图。
代码片段3 没有实现交互逻辑。
✅ 建议方案： 在 canvas 上添加事件监听器：

js
复制代码
let isDragging = false;
let dragStartX, dragStartY;

canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    dragStartX = e.clientX - rect.left;
    dragStartY = e.clientY - rect.top;
    isDragging = true;
});

canvas.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - rect.left - dragStartX;
    const dy = e.clientY - rect.top - dragStartY;
    offsetX += dx;
    offsetY += dy;
    dragStartX = e.clientX - rect.left;
    dragStartY = e.clientY - rect.top;
    redraw(); // 重绘所有图层
});

canvas.addEventListener('mouseup', () => {
    isDragging = false;
});

// 缩放：使用滚轮事件 + transform
canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const zoomFactor = 1.1;
    const delta = e.deltaY > 0 ? 1 / zoomFactor : zoomFactor;
    scale *= delta;
    redraw();
});

const layers = [
    { id: '1', name: '建筑', visible: true, annotations: [] },
    { id: '2', name: '道路', visible: false, annotations: [] }
];

// 保存所有注释
function exportAnnotations() {
    const data = layers.map(layer => ({
        id: layer.id,
        name: layer.name,
        visible: layer.visible,
        annotations: layer.annotations.map(a => ({
            type: a.type,
            x: a.x,
            y: a.y,
            props: a.props
        }))
    }));
    return JSON.stringify(data, null, 2);
}

// 本地存储
localStorage.setItem('annotations', exportAnnotations());

// 导出文件
function downloadJSON() {
    const blob = new Blob([exportAnnotations()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'annotations.json';
    a.click();
}

let points = [];
canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    points.push({ x, y });
    if (points.length === 2) {
        const dx = points[1].x - points[0].x;
        const dy = points[1].y - points[0].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        alert(`距离：${dist.toFixed(2)} 像素`);
        // 可加单位换算（如 1px = 0.5m）
        points = [];
    }
});

const history = [];
let historyIndex = -1;

function pushHistory() {
    const state = JSON.parse(JSON.stringify(layers));
    history.splice(historyIndex + 1);
    history.push(state);
    historyIndex++;
}

// undo
function undo() {
    if (historyIndex <= 0) return;
    historyIndex--;
    restoreFromHistory();
}

// redo
function redo() {
    if (historyIndex >= history.length - 1) return;
    historyIndex++;
    restoreFromHistory();
}

const history = [];
let historyIndex = -1;

function pushHistory() {
    const state = JSON.parse(JSON.stringify(layers));
    history.splice(historyIndex + 1);
    history.push(state);
    historyIndex++;
}

// undo
function undo() {
    if (historyIndex <= 0) return;
    historyIndex--;
    restoreFromHistory();
}

// redo
function redo() {
    if (historyIndex >= history.length - 1) return;
    historyIndex++;
    restoreFromHistory();
}

你提出的“离线地图标注工具（无需真实地图）”需求非常清晰，结合提供的代码片段，我们可以系统性地分析现有实现与目标功能的匹配度，并给出专业的技术建议。

✅ 当前代码片段分析与功能对齐
1. Canvas-based 真实网格地图（伪地图）
代码片段3 提供了一个基于 <canvas> 的绘图板（J_brushBoard），支持手绘、颜色选择、画笔粗细调整，符合“伪地图”基础交互。
但当前是纯绘图板，未构建地理坐标系或网格系统。需自行扩展为带坐标的网格画布。
✅ 建议实现方式：
在 canvas 上叠加一个可缩放、可拖拽的「虚拟坐标系」，通过 transform 实现平移（pan）与缩放（zoom）。例如：

js
复制代码
let scale = 1, offsetX = 0, offsetY = 0;

function applyTransform(ctx) {
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
}

// 在 render 中调用：
applyTransform(context);
drawGrid(); // 绘制 10m×10m 网格
let scale = 1, offsetX = 0, offsetY = 0;

function applyTransform(ctx) {
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
}

// 在 render 中调用：
applyTransform(context);
drawGrid(); // 绘制 10m×10m 网格

2. 标注物（标记、形状、标签）
代码片段2 使用 Loca 库在高德地图上绘制建筑轮廓、标签、灯光效果，但依赖真实地图。
代码片段3 支持绘制线条、点、图像，可模拟“标记”和“标签”。
✅ 建议改造方案： 将 canvas 的绘图逻辑抽象为「图层对象」，如：

js
复制代码
class Annotation {
    constructor(type, x, y, props = {}) {
        this.type = type; // 'marker', 'rectangle', 'label'
        this.x = x;
        this.y = y;
        this.props = props;
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        switch (this.type) {
            case 'marker':
                ctx.fillStyle = this.props.color || 'red';
                ctx.beginPath();
                ctx.arc(0, 0, 8, 0, Math.PI * 2);
                ctx.fill();
                break;
            case 'label':
                ctx.font = '14px sans-serif';
                ctx.fillStyle = 'black';
                ctx.fillText(this.props.text, 0, -10);
                break;
        }
        ctx.restore();
    }
}
class Annotation {
    constructor(type, x, y, props = {}) {
        this.type = type; // 'marker', 'rectangle', 'label'
        this.x = x;
        this.y = y;
        this.props = props;
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        switch (this.type) {
            case 'marker':
                ctx.fillStyle = this.props.color || 'red';
                ctx.beginPath();
                ctx.arc(0, 0, 8, 0, Math.PI * 2);
                ctx.fill();
                break;
            case 'label':
                ctx.font = '14px sans-serif';
                ctx.fillStyle = 'black';
                ctx.fillText(this.props.text, 0, -10);
                break;
        }
        ctx.restore();
    }
}

3. 拖拽与缩放
代码片段2 中 AMap 支持 dragend 和 zoom，但依赖真实地图。
代码片段3 没有实现交互逻辑。
✅ 建议方案： 在 canvas 上添加事件监听器：

js
复制代码
let isDragging = false;
let dragStartX, dragStartY;

canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    dragStartX = e.clientX - rect.left;
    dragStartY = e.clientY - rect.top;
    isDragging = true;
});

canvas.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - rect.left - dragStartX;
    const dy = e.clientY - rect.top - dragStartY;
    offsetX += dx;
    offsetY += dy;
    dragStartX = e.clientX - rect.left;
    dragStartY = e.clientY - rect.top;
    redraw(); // 重绘所有图层
});

canvas.addEventListener('mouseup', () => {
    isDragging = false;
});

// 缩放：使用滚轮事件 + transform
canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const zoomFactor = 1.1;
    const delta = e.deltaY > 0 ? 1 / zoomFactor : zoomFactor;
    scale *= delta;
    redraw();
});
let isDragging = false;
let dragStartX, dragStartY;

canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    dragStartX = e.clientX - rect.left;
    dragStartY = e.clientY - rect.top;
    isDragging = true;
});

canvas.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - rect.left - dragStartX;
    const dy = e.clientY - rect.top - dragStartY;
    offsetX += dx;
    offsetY += dy;
    dragStartX = e.clientX - rect.left;
    dragStartY = e.clientY - rect.top;
    redraw(); // 重绘所有图层
});

canvas.addEventListener('mouseup', () => {
    isDragging = false;
});

// 缩放：使用滚轮事件 + transform
canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const zoomFactor = 1.1;
    const delta = e.deltaY > 0 ? 1 / zoomFactor : zoomFactor;
    scale *= delta;
    redraw();
});

4. 图层管理（可切换）
当前代码无图层结构。
可在 Annotation 系统中加入 layerId 字段，并维护一个 layers 数组。
✅ 示例：

js
复制代码
const layers = [
    { id: '1', name: '建筑', visible: true, annotations: [] },
    { id: '2', name: '道路', visible: false, annotations: [] }
];
const layers = [
    { id: '1', name: '建筑', visible: true, annotations: [] },
    { id: '2', name: '道路', visible: false, annotations: [] }
];

渲染时按 layer.visible 决定是否绘制。

5. 本地存储与导出为 JSON
代码片段3 的 drawStep 实现了 undo/redo，但只保存图像快照。
可改为保存结构化数据：
✅ 建议：

js
复制代码
// 保存所有注释
function exportAnnotations() {
    const data = layers.map(layer => ({
        id: layer.id,
        name: layer.name,
        visible: layer.visible,
        annotations: layer.annotations.map(a => ({
            type: a.type,
            x: a.x,
            y: a.y,
            props: a.props
        }))
    }));
    return JSON.stringify(data, null, 2);
}

// 本地存储
localStorage.setItem('annotations', exportAnnotations());

// 导出文件
function downloadJSON() {
    const blob = new Blob([exportAnnotations()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'annotations.json';
    a.click();
}
// 保存所有注释
function exportAnnotations() {
    const data = layers.map(layer => ({
        id: layer.id,
        name: layer.name,
        visible: layer.visible,
        annotations: layer.annotations.map(a => ({
            type: a.type,
            x: a.x,
            y: a.y,
            props: a.props
        }))
    }));
    return JSON.stringify(data, null, 2);
}

// 本地存储
localStorage.setItem('annotations', exportAnnotations());

// 导出文件
function downloadJSON() {
    const blob = new Blob([exportAnnotations()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'annotations.json';
    a.click();
}

6. 测量工具（距离/面积模拟）
可在 canvas 上实现“两点间距离”测量：
js
复制代码
let points = [];
canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    points.push({ x, y });
    if (points.length === 2) {
        const dx = points[1].x - points[0].x;
        const dy = points[1].y - points[0].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        alert(`距离：${dist.toFixed(2)} 像素`);
        // 可加单位换算（如 1px = 0.5m）
        points = [];
    }
});
let points = [];
canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    points.push({ x, y });
    if (points.length === 2) {
        const dx = points[1].x - points[0].x;
        const dy = points[1].y - points[0].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        alert(`距离：${dist.toFixed(2)} 像素`);
        // 可加单位换算（如 1px = 0.5m）
        points = [];
    }
});

🔍 面积模拟：可通过多边形顶点计算（使用 shoelace formula）。

7. Undo/Redo
代码片段3 已实现基于 drawStep 的 undo/redo，但仅保存图像快照。
改为保存 操作记录 更高效：
js
复制代码
const history = [];
let historyIndex = -1;

function pushHistory() {
    const state = JSON.parse(JSON.stringify(layers));
    history.splice(historyIndex + 1);
    history.push(state);
    historyIndex++;
}

// undo
function undo() {
    if (historyIndex <= 0) return;
    historyIndex--;
    restoreFromHistory();
}

// redo
function redo() {
    if (historyIndex >= history.length - 1) return;
    historyIndex++;
    restoreFromHistory();
}
const history = [];
let historyIndex = -1;

function pushHistory() {
    const state = JSON.parse(JSON.stringify(layers));
    history.splice(historyIndex + 1);
    history.push(state);
    historyIndex++;
}

// undo
function undo() {
    if (historyIndex <= 0) return;
    historyIndex--;
    restoreFromHistory();
}

// redo
function redo() {
    if (historyIndex >= history.length - 1) return;
    historyIndex++;
    restoreFromHistory();
}

8. 动画与风格（轻量 GIS 风格）
使用 requestAnimationFrame 实现平滑缩放、移动：
js
复制代码
function animateZoom(targetScale, targetX, targetY) {
    const start = Date.now();
    const duration = 300;
    const startScale = scale;
    const startX = offsetX;
    const startY = offsetY;

    function step() {
        const elapsed = Date.now() - start;
        const progress = Math.min(elapsed / duration, 1);
        const ease = 1 - Math.pow(1 - progress, 3); // 缓动
        scale = startScale + (targetScale - startScale) * ease;
        offsetX = startX + (targetX - startX) * ease;
        offsetY = startY + (targetY - startY) * ease;
        redraw();
        if (progress < 1) requestAnimationFrame(step);
    }
    step();
}
function animateZoom(targetScale, targetX, targetY) {
    const start = Date.now();
    const duration = 300;
    const startScale = scale;
    const startX = offsetX;
    const startY = offsetY;

    function step() {
        const elapsed = Date.now() - start;
        const progress = Math.min(elapsed / duration, 1);
        const ease = 1 - Math.pow(1 - progress, 3); // 缓动
        scale = startScale + (targetScale - startScale) * ease;
        offsetX = startX + (targetX - startX) * ease;
        offsetY = startY + (targetY - startY) * ease;
        redraw();
        if (progress < 1) requestAnimationFrame(step);
    }
    step();
}

✅ 样式建议：

使用深色背景 + 白色/浅灰网格
标注使用圆角矩形、图标化标签
支持主题切换（白天/夜间模式）
📌 总结：如何构建你的离线地图标注工具？
功能	推荐实现方式
网格画布	<canvas> + transform 实现坐标系
标注物	定义 Annotation 类，支持 marker/label/shape
拖拽/缩放	事件监听 + offsetX/Y, scale 控制
图层管理	layers 数组 + visible 字段
本地存储	localStorage 存 JSON 数据
导出 JSON	JSON.stringify() + download
测量工具	点击记录坐标，计算距离/面积
Undo/Redo	记录操作历史（非图像快照）
动画效果	requestAnimationFrame + 缓动函数
轻量 GIS 风格	深色主题、网格线、图标标签
✅ 最终建议项目结构
复制代码
offline-map-annotation/
├── index.html
├── style.css
├── main.js
│   ├── CanvasMap.js         // 核心画布与坐标管理
│   ├── AnnotationManager.js  // 注释对象与图层管理
│   ├── UndoRedo.js           // 撤销重做栈
│   ├── MeasurementTool.js    // 测距/测面
│   └── Exporter.js           // JSON 导出与本地存储
└── assets/
    └── icons/                // 图标资源（可选）
-->
