let pending = false;
export function confirmStudy(message: string): Promise<boolean> {
  if (pending) return Promise.resolve(false);
  pending = true;
  return new Promise(resolve => {
    const dialog = document.createElement("dialog");
    dialog.className = "fixed inset-0 m-auto w-[min(92vw,380px)] rounded-3xl border-0 bg-white p-6 text-slate-900 shadow-2xl backdrop:bg-slate-950/50 backdrop:backdrop-blur-sm dark:bg-slate-900 dark:text-white";
    dialog.setAttribute("aria-labelledby","study-confirm-title");
    dialog.setAttribute("aria-describedby","study-confirm-description");
    const heading = document.createElement("h2");
    heading.id = "study-confirm-title";
    const action = /^(Delete|Clear|Discard|Reset|Remove)/i.exec(message)?.[1]
      || "Remove";
    heading.className = "text-xl font-bold";
    heading.textContent = action === "Discard" ? "Discard changes?" : action + " this item?";
    if (action === "Clear") heading.textContent = "Clear history?";
    if (action === "Reset") heading.textContent = "Reset reading progress?";
    const text = document.createElement("p");
    text.id = "study-confirm-description";
    text.className = "mt-3 max-h-[40dvh] overflow-auto break-words text-sm leading-6 text-slate-600 dark:text-slate-300";
    text.textContent = message;
    const controls = document.createElement("div");
    controls.className = "mt-6 flex justify-end gap-3";
    const cancel = document.createElement("button"), ok = document.createElement("button");
    cancel.type = ok.type = "button";
    cancel.textContent = "Cancel";
    cancel.autofocus = true;
    cancel.className = "rounded-xl border px-4 py-2 font-semibold";
    ok.className = "rounded-xl bg-rose-600 px-4 py-2 font-semibold text-white hover:bg-rose-700";
    ok.textContent = action;
    controls.append(cancel,ok);
    dialog.append(heading,text,controls);
    document.body.append(dialog);
    const previous = location.href;
    function finish(allowed=false) {
      window.removeEventListener("pagehide",stop);
      window.removeEventListener("popstate",stop);
      if (dialog.open) dialog.close();
      dialog.remove();
      pending = false;
      resolve(allowed && previous === location.href);
    }
    function stop() { finish(); }
    cancel.onclick = stop;
    ok.onclick = () => finish(true);
    dialog.oncancel = e => {e.preventDefault(); stop();};
    dialog.onkeydown = e => e.stopPropagation();
    window.addEventListener("pagehide",stop);
    window.addEventListener("popstate",stop);
    try { dialog.showModal(); } catch { stop(); }
  });
}
