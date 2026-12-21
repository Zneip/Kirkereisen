const {ipcRenderer,contextBridge}=require('electron')
contextBridge.exposeInMainWorld('capture',{save:(name,buffer)=>ipcRenderer.invoke('save',name,buffer),done:e=>ipcRenderer.send('finish',e)})