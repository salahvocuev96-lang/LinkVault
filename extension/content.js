if (location.origin === libraryOrigin && location.pathname === "/") {
  chrome.runtime.onMessage.addListener((message, sender, reply) => {
    if (sender.id !== chrome.runtime.id || message.type !== "linkvault:add")
      return;
    if (!document.documentElement.dataset.linkvault) {
      reply({ waiting: true });
      return;
    }
    const receive = (e) => {
      if (
        e.source !== window ||
        e.origin !== libraryOrigin ||
        e.data?.id !== message.id ||
        e.data.type !== "linkvault:result"
      )
        return;
      clearTimeout(timeout);
      window.removeEventListener("message", receive);
      reply(e.data);
    };
    const timeout = setTimeout(() => {
      window.removeEventListener("message", receive);
      reply({ error: true });
    }, 8000);
    window.addEventListener("message", receive);
    window.postMessage(message, libraryOrigin);
    return true;
  });
}
