export const storageKeys = Object.freeze({
  queue: 'build4real-task-queue-v1',
  shortlist: 'b4r-shortlist',
  permission: 'b4r-local-storage-v1'
});
export function localStore(storage) {
  const enabled = () => { try {return storage.getItem(storageKeys.permission) === 'yes';} catch {return false;} };
  return {
    enabled,
    enable() { try {storage.setItem(storageKeys.permission,'yes'); return enabled();} catch {return false;} },
    startFresh() {
      // Only called after the explicit destructive confirmation in the UI.
      if (!this.clear()) return false;
      return this.enable();
    },
    read(key) {
      if (!enabled() || ![storageKeys.queue,storageKeys.shortlist].includes(key)) return [];
      try {const items=JSON.parse(storage.getItem(key)); return Array.isArray(items) ? items.filter(item=>item && typeof item.title==='string' && typeof item.url==='string') : [];}
      catch {return [];}
    },
    write(key,items) {
      if (!enabled() || ![storageKeys.queue,storageKeys.shortlist].includes(key)) return false;
      try {storage.setItem(key,JSON.stringify(items)); return true;} catch {return false;}
    },
    clear() {
      let ok=true;
      for(const key of Object.values(storageKeys)) {try {storage.removeItem(key);} catch {ok=false;}}
      return ok;
    }
  };
}
export function approvedProposal(form) {
  return form.elements.adult.checked && form.elements.public_safe.checked;
}
