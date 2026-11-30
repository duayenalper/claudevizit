export async function storageStatus(manager:StorageManager|undefined=navigator.storage){
  const estimate=typeof manager?.estimate==='function'?await manager.estimate().catch(()=>undefined):undefined
  const persisted=typeof manager?.persisted==='function'?await manager.persisted().catch(()=>undefined):undefined
  return {usage:estimate?.usage,quota:estimate?.quota,persisted,supported:typeof manager?.persist==='function'}
}
export async function requestPersistence(manager:StorageManager|undefined=navigator.storage){
  return typeof manager?.persist==='function'?await manager.persist().catch(()=>false):false
}
