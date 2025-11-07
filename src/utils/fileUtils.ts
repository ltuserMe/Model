import { useModelStore } from '@/stores'

/**
 * 将 Buffer/Uint8Array/数组转换为 Blob URL
 */
export function convertToBlobUrl(buffer: Uint8Array | number[] | ArrayLike<number>): string {
  let uint8Array: Uint8Array
  
  if (buffer instanceof Uint8Array) {
    uint8Array = buffer
  } else if (Array.isArray(buffer)) {
    uint8Array = new Uint8Array(buffer)
  } else {
    uint8Array = new Uint8Array(buffer as ArrayLike<number>)
  }
  
  const blob = new Blob([uint8Array as unknown as BlobPart])
  return URL.createObjectURL(blob)
}

/**
 * 从文件创建 Blob URL 并添加到模型列表
 */
export async function loadFileFromInput(file: File): Promise<void> {
  const store = useModelStore.getState()
  try {
    store.setLoading(true)
    const arrayBuffer = await file.arrayBuffer()
    const uint8Array = new Uint8Array(arrayBuffer)
    const blob = new Blob([uint8Array])
    const blobUrl = URL.createObjectURL(blob)
    store.addModel(blobUrl, file.name)
    store.setLoading(false)
  } catch (error) {
    console.error('加载文件失败:', error)
    store.setError('加载文件失败')
    store.setLoading(false)
  }
}

/**
 * 打开文件（Electron 环境）
 */
export async function openFileElectron(): Promise<void> {
  if (!window.ipcRenderer) {
    throw new Error('IPC Renderer 不可用')
  }

  const store = useModelStore.getState()
  try {
    store.setLoading(true)
    const fileData = await window.ipcRenderer.invoke('open-model-file')
    if (fileData) {
      const blobUrl = convertToBlobUrl(fileData.buffer as Uint8Array | number[])
      store.addModel(blobUrl, fileData.path)
    }
    store.setLoading(false)
  } catch (error) {
    console.error('打开文件失败:', error)
    store.setError('打开文件失败')
    store.setLoading(false)
  }
}

/**
 * 打开文件（浏览器环境）
 */
export function openFileBrowser(): void {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = '.gltf,.glb,.obj,.fbx,.dae'
  input.onchange = async (e) => {
    const file = (e.target as HTMLInputElement).files?.[0]
    if (file) {
      await loadFileFromInput(file)
    }
  }
  input.click()
}

/**
 * 打开文件（自动检测环境）
 */
export async function openFile(): Promise<void> {
  if (window.ipcRenderer) {
    await openFileElectron()
  } else {
    openFileBrowser()
  }
}

/**
 * 保存文件（Electron 环境）
 */
export async function saveFileElectron(modelPath: string, fileName: string): Promise<boolean> {
  if (!window.ipcRenderer) {
    throw new Error('IPC Renderer 不可用')
  }

  try {
    const response = await fetch(modelPath)
    const blob = await response.blob()
    const arrayBuffer = await blob.arrayBuffer()
    const uint8Array = new Uint8Array(arrayBuffer)

    const result = await window.ipcRenderer.invoke('save-model-file', {
      defaultPath: fileName,
      buffer: Array.from(uint8Array),
    })

    if (result && result.success) {
      console.log('文件保存成功:', result.path)
      return true
    }
    return false
  } catch (error) {
    console.error('保存文件失败:', error)
    useModelStore.getState().setError('保存文件失败')
    return false
  }
}

/**
 * 保存文件（浏览器环境）
 */
export async function saveFileBrowser(modelPath: string, fileName: string): Promise<void> {
  try {
    const response = await fetch(modelPath)
    const blob = await response.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  } catch (error) {
    console.error('保存文件失败:', error)
    useModelStore.getState().setError('保存文件失败')
  }
}

/**
 * 保存文件（自动检测环境）
 */
export async function saveFile(modelPath: string, fileName: string): Promise<boolean> {
  if (window.ipcRenderer) {
    return await saveFileElectron(modelPath, fileName)
  } else {
    await saveFileBrowser(modelPath, fileName)
    return true
  }
}

