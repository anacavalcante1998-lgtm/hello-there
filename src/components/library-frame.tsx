import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
type LibraryWindow = Window & { libraryClient?: typeof supabase; libraryRecovery?: boolean; init?: () => Promise<void> };

export function LibraryFrame({ initialHash = "#/", recovery = false }: { initialHash?: string; recovery?: boolean }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const prompt = useRef<InstallPrompt | null>(null);
  const [installHelp, setInstallHelp] = useState(false);
  const [error, setError] = useState("");
  const [installError, setInstallError] = useState("");
  function syncInstallation() {
    const installed = window.matchMedia("(display-mode: standalone)").matches || (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    frame.current?.contentWindow?.postMessage({ type: "library-install-state", installed }, window.location.origin);
  }
  useEffect(() => {
    const capture = (event: Event) => { event.preventDefault(); prompt.current = event as InstallPrompt; };
    const installed = () => {
      prompt.current = null;
      setInstallHelp(false);
      frame.current?.contentWindow?.postMessage({ type: "library-install-state", installed: true }, window.location.origin);
    };
    const install = async (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow || event.data?.type !== "library-install") return;
      const pending = prompt.current;
      prompt.current = null;
      setInstallError("");
      if (!pending) { setInstallHelp(true); return; }
      try {
        await pending.prompt();
        const choice = await pending.userChoice;
        if (choice.outcome === "accepted") installed();
      } catch {
        setInstallError("Não foi possível abrir a instalação automática. Use o menu do navegador abaixo.");
        setInstallHelp(true);
      }
    };
    const mode = window.matchMedia("(display-mode: standalone)");
    mode.addEventListener("change", syncInstallation);
    window.addEventListener("beforeinstallprompt", capture);
    window.addEventListener("appinstalled", installed);
    window.addEventListener("message", install);
    return () => { mode.removeEventListener("change", syncInstallation); window.removeEventListener("beforeinstallprompt", capture); window.removeEventListener("appinstalled", installed); window.removeEventListener("message", install); };
  }, []);
  async function initialize() {
    const child = frame.current?.contentWindow as LibraryWindow | null;
    if (!child?.init) return;
    child.libraryClient = supabase;
    child.libraryRecovery = recovery;
    try { await child.init(); syncInstallation(); } catch { setError("Não foi possível abrir a biblioteca. Tente novamente."); }
  }
  return <>
    <iframe ref={frame} src={`/biblioteca.html${initialHash}`} title="Minha Biblioteca" onLoad={initialize} className="fixed inset-0 h-dvh w-full border-0" />
    {error && <div role="alert" className="fixed inset-0 grid place-items-center bg-background p-6 text-foreground"><div>{error}<Button onClick={initialize} className="ml-3">Tentar novamente</Button></div></div>}
    <Dialog open={installHelp} onOpenChange={setInstallHelp}>
      <DialogContent className="max-w-sm rounded-lg text-foreground">
        <DialogTitle>Baixar app</DialogTitle>
        <DialogDescription>Instale a Minha Biblioteca pelo navegador no endereço publicado.</DialogDescription>
        {installError && <p role="alert" className="text-sm text-destructive">{installError}</p>}
        <a href="https://minha-cozy-book-nook.lovable.app" target="_blank" rel="noopener noreferrer" className="break-all text-sm text-primary underline">Abrir Minha Biblioteca</a>
        <dl className="space-y-4 text-sm leading-6">
          <div><dt className="font-semibold">iPhone e iPad</dt><dd>Abra no Safari, toque em Compartilhar e escolha Adicionar à Tela de Início.</dd></div>
          <div><dt className="font-semibold">Android</dt><dd>Abra no Chrome, toque no menu ⋮ e escolha Instalar app ou Adicionar à tela inicial.</dd></div>
          <div><dt className="font-semibold">Computador</dt><dd>No Chrome ou Edge, clique no ícone de instalação na barra de endereço ou procure Instalar app no menu. No Safari do Mac, escolha Arquivo → Adicionar ao Dock.</dd></div>
        </dl>
        <p className="text-xs text-muted-foreground">As opções dependem do navegador. O app precisa de internet para acessar os livros.</p>
        <Button onClick={() => setInstallHelp(false)}>Entendi</Button>
      </DialogContent>
    </Dialog>
  </>;
}