<!--
CSWID-2026-00S4RB

const openDB = () => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('FormBuilderDB', 1)
    request.onupgradeneeded = (event) => {
      const db = event.target.result
      if (!db.objectStoreNames.contains('forms')) {
        db.createObjectStore('forms', { keyPath: 'id' })
      }
    }
    request.onsuccess = () => resolve(request.result)
  })
}

:group="{ name: 'components', pull: 'clone', put: false }"

@update:value="val => updatePreviewValue(field.id, val)"

const validateForm = () => {
  let isValid = true
  Object.keys(errors).forEach(key => delete errors[key])
  
  currentForm.fields.forEach(field => {
    if (field.required && (!previewData[field.id] || previewData[field.id].trim() === '')) {
      errors[field.id] = `${field.label || field.type} is required`
      isValid = false
    }
  })
  return isValid
}

const exportForm = () => {
  const dataStr = JSON.stringify(currentForm, null, 2)
  // 触发浏览器下载
}

{
  "id": "field_123456",
  "type": "text",
  "label": "姓名",
  "placeholder": "请输入您的姓名",
  "required": true
}
-->
