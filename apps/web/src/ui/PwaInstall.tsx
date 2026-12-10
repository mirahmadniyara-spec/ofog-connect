import { useEffect, useState } from 'react';
type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }> };
export function PwaInstall() {
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [ios, setIos] = useState(false);
  const [showIosHelp, setShowIosHelp] = useState(false);
  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
    setInstalled(standalone);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent) && !standalone);
    const onPrompt = (event: Event) => { event.preventDefault(); setPromptEvent(event as InstallPromptEvent); };
    const onInstalled = () => { setInstalled(true); setPromptEvent(null); setShowIosHelp(false); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => { window.removeEventListener('beforeinstallprompt', onPrompt); window.removeEventListener('appinstalled', onInstalled); };
  }, []);
  if (installed || (!promptEvent && !ios)) return null;
  const install = async () => {
    if (promptEvent) { await promptEvent.prompt(); const choice = await promptEvent.userChoice; if (choice.outcome === 'accepted') setPromptEvent(null); }
    else setShowIosHelp((value) => !value);
  };
  return <aside className="pwa-install" aria-label="نصب افق کانکت"><div className="pwa-install-copy"><strong>افق کانکت را نصب کنید</strong><span>دسترسی سریع، تمام‌صفحه و مستقل از تب مرورگر</span>{showIosHelp && <small>در Safari دکمهٔ Share را بزنید و سپس «Add to Home Screen» را انتخاب کنید.</small>}</div><button type="button" onClick={install}>{ios ? 'راهنمای نصب' : 'نصب برنامه'}</button></aside>;
}
