import {localStore, storageKeys, approvedProposal} from './privacy-store.mjs';
let storage;
try {storage=window.localStorage;} catch {}
export const store = localStore(storage);
export function bindStorage(onChange=()=>{}) {
  const status=document.querySelector('[data-storage-status]'), enable=document.querySelector('[data-storage-enable]'), clear=document.querySelector('[data-storage-clear]'), fresh=document.querySelector('[data-storage-fresh]');
  const update=()=>{if(status)status.textContent=store.enabled()?'Browser saving is enabled.':'Browser saving is off.'; if(enable)enable.disabled=store.enabled(); if(fresh)fresh.disabled=store.enabled();};
  const changed=()=>{update();onChange();};
  enable?.addEventListener('click',()=>{if(store.enable())changed();else if(status)status.textContent='This browser does not permit saving.';});
  fresh?.addEventListener('click',()=>{
    if(!window.confirm('Delete older Build4Real tasks and shortlist on this browser and start fresh?'))return;
    const ok=store.startFresh();changed();
    if(status)status.textContent=ok?'Previous local saves cleared. Browser saving is enabled.':'Could not start fresh. Check your browser’s site-data settings.';
  });
  clear?.addEventListener('click',()=>{
    if(!window.confirm('Clear all Build4Real saved tasks, shortlist and browser-saving preference on this browser?'))return;
    const ok=store.clear();changed();
    if(status)status.textContent=ok?'Local tasks and shortlist cleared. Browser saving is off.':'Could not clear all data. Use your browser’s site-data settings.';
  });
  window.addEventListener('storage',event=>{if(event.key===null||Object.values(storageKeys).includes(event.key))changed();});
  update();
}
export function bindProposal(form, destination) {
  form?.addEventListener('submit',event=>{
    event.preventDefault();
    if(!approvedProposal(form)){form.reportValidity();return;}
    // No user-entered text or affirmation is transmitted. GitHub handles the public draft.
    window.location.assign(destination);
  });
}
