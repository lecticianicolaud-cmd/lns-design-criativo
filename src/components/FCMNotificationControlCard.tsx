import React from "react";
import {
  Bell,
  Sparkles,
  Check,
  Copy,
  Volume2,
  ShieldCheck,
  Zap,
  Send,
  Radio,
  Trash2,
  Megaphone,
  BellOff,
  Users,
  AlertTriangle,
  Info,
  CheckCircle2,
  RefreshCw
} from "lucide-react";
import {
  initializeFCM,
  playNotificationChime,
  sendPushAnnouncement,
  fetchPushAnnouncements,
  deletePushAnnouncementFromFirestore,
  setupFirestoreRealtimeAnnouncementsListener,
  PushAnnouncement
} from "../lib/fcm";
import { sendDesktopNotification, getNotificationPermission } from "../lib/notifications";

interface FCMNotificationControlCardProps {
  onShowToast: (message: string, type: "info" | "success" | "warning" | "error") => void;
}

export const FCMNotificationControlCard: React.FC<FCMNotificationControlCardProps> = ({ onShowToast }) => {
  const [fcmToken, setFcmToken] = React.useState<string | null>(() => {
    try {
      return localStorage.getItem("lns_fcm_token");
    } catch {
      return null;
    }
  });

  // Master Push Notifications Toggle State
  const [pushEnabled, setPushEnabled] = React.useState<boolean>(() => {
    try {
      const saved = localStorage.getItem("lns_push_notifications_enabled");
      return saved === null ? true : saved === "true";
    } catch {
      return true;
    }
  });

  const [isInitializing, setIsInitializing] = React.useState(false);
  const [copied, setCopied] = React.useState(false);

  // Announcement Form State
  const [announcementTitle, setAnnouncementTitle] = React.useState("");
  const [announcementBody, setAnnouncementBody] = React.useState("");
  const [announcementCategory, setAnnouncementCategory] = React.useState<
    "Normal" | "Urgente" | "Promocional" | "Informativo"
  >("Informativo");
  const [announcementAudience, setAnnouncementAudience] = React.useState<"all" | "clients" | "admins">("all");
  const [isSendingAnnouncement, setIsSendingAnnouncement] = React.useState(false);

  // Announcements List
  const [announcements, setAnnouncements] = React.useState<PushAnnouncement[]>([]);
  const [isLoadingAnnouncements, setIsLoadingAnnouncements] = React.useState(false);

  // Toggle Push Notifications Master Switch
  const handleTogglePushNotifications = (enabled: boolean) => {
    setPushEnabled(enabled);
    localStorage.setItem("lns_push_notifications_enabled", String(enabled));
    if (enabled) {
      onShowToast("⚡ Notificações Push FCM e Alertas em Tempo Real ATIVADOS!", "success");
      if (!fcmToken) {
        handleEnableFCM();
      }
    } else {
      onShowToast("⏸️ Notificações Push FCM DESATIVADAS temporariamente.", "warning");
    }
  };

  const handleEnableFCM = async () => {
    setIsInitializing(true);
    try {
      const token = await initializeFCM((payload) => {
        if (pushEnabled) {
          onShowToast(
            `📩 FCM Push Recebido: ${payload.notification?.title || "Notificação do Sistema"}`,
            "info"
          );
        }
      });

      if (token) {
        setFcmToken(token);
        onShowToast("✅ Firebase Cloud Messaging (FCM) ativado e token registado no Firestore!", "success");
      } else {
        onShowToast("ℹ️ Notificações ativas ou suporte FCM condicionado pelo navegador.", "info");
      }
    } catch (err: any) {
      console.error("FCM activation failed:", err);
      onShowToast("Erro ao ativar FCM. Verifique as permissões de notificação no seu navegador.", "error");
    } finally {
      setIsInitializing(false);
    }
  };

  const handleTestPushNotification = () => {
    if (!pushEnabled) {
      onShowToast("Ative o Master Toggle 'Push Notifications' para executar disparos de teste.", "warning");
      return;
    }
    playNotificationChime();
    
    const title = "🚨 [TESTE FCM] Novo Orçamento Detetado!";
    const body = "Cliente: Empresa Exemplo Lda. | Valor: 250.000 Kz | Escopo: Branding Completo";
    
    sendDesktopNotification(title, { body });
    onShowToast("⚡ Disparo de Teste FCM em Tempo Real executado! (Som + Notificação Desktop)", "warning");
  };

  const handleCopyToken = () => {
    if (fcmToken) {
      navigator.clipboard.writeText(fcmToken);
      setCopied(true);
      onShowToast("Token FCM copiado para a área de transferência!", "success");
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Broadcast Custom Announcement Handler
  const handleSendAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!announcementTitle.trim() || !announcementBody.trim()) {
      onShowToast("Por favor preencha o título e o conteúdo do anúncio push.", "error");
      return;
    }

    if (!pushEnabled) {
      onShowToast("Não é possível enviar anúncios com o Push Notifications desativado. Ative o toggle acima.", "warning");
      return;
    }

    setIsSendingAnnouncement(true);
    try {
      const created = await sendPushAnnouncement({
        title: announcementTitle.trim(),
        body: announcementBody.trim(),
        category: announcementCategory,
        targetAudience: announcementAudience
      });

      setAnnouncements((prev) => [created, ...prev.filter((a) => a.id !== created.id)]);
      setAnnouncementTitle("");
      setAnnouncementBody("");
      onShowToast(`🚀 Anúncio Push "${created.title}" disparado com sucesso para todos os clientes!`, "success");
    } catch (err: any) {
      console.error("Erro ao disparar anúncio push:", err);
      onShowToast(`Erro ao enviar anúncio push: ${err.message}`, "error");
    } finally {
      setIsSendingAnnouncement(false);
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    if (!window.confirm("Tem a certeza que deseja eliminar este registo de anúncio push enviado?")) {
      return;
    }
    setAnnouncements((prev) => prev.filter((a) => a.id !== id));
    await deletePushAnnouncementFromFirestore(id).catch(() => {});
    onShowToast("Anúncio push removido com sucesso.", "info");
  };

  const loadAnnouncements = async () => {
    setIsLoadingAnnouncements(true);
    try {
      const data = await fetchPushAnnouncements();
      setAnnouncements(data);
    } catch (err) {
      console.error("Error loading announcements:", err);
    } finally {
      setIsLoadingAnnouncements(false);
    }
  };

  React.useEffect(() => {
    loadAnnouncements();
    const unsub = setupFirestoreRealtimeAnnouncementsListener((newAnn) => {
      if (pushEnabled) {
        onShowToast(`📢 ANÚNCIO PUSH EM TEMPO REAL: ${newAnn.title}`, "info");
      }
      setAnnouncements((prev) => [newAnn, ...prev.filter((a) => a.id !== newAnn.id)]);
    });
    return () => unsub();
  }, [pushEnabled]);

  const perm = getNotificationPermission();

  return (
    <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-950 p-6 space-y-6 shadow-xl relative overflow-hidden">
      {/* Background ambient glow */}
      <div className="absolute top-0 right-0 h-48 w-48 rounded-full bg-amber-500/5 blur-3xl pointer-events-none" />

      {/* Header & Master Push Toggle */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 border-b border-zinc-800/80 pb-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-amber-400 font-mono text-xs font-bold uppercase tracking-wider">
            <Zap className="h-4 w-4 text-amber-400 animate-pulse" />
            <span>Firebase Cloud Messaging (FCM) & Real-Time Push Engine</span>
          </div>
          <h3 className="text-xl font-extrabold text-white flex items-center gap-2">
            <span>Notificações Push & Anúncios para Clientes</span>
            {pushEnabled ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                <CheckCircle2 className="h-3 w-3" />
                Ativo
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/30">
                <BellOff className="h-3 w-3" />
                Desativado
              </span>
            )}
          </h3>
          <p className="text-xs text-zinc-400 max-w-3xl leading-relaxed">
            Monitorização em tempo real do Firestore 24/7. Controle os alertas push nativos e envie anúncios personalizados diretamente para os navegadores e dispositivos de todos os clientes conectados.
          </p>
        </div>

        {/* Master Toggle Switch */}
        <div className="flex items-center gap-4 bg-zinc-900/90 p-4 rounded-2xl border border-zinc-800 shrink-0">
          <div className="text-right">
            <span className="block text-xs font-bold text-white">Push Notifications</span>
            <span className="block text-[10px] font-mono text-zinc-400">
              {pushEnabled ? "Alertas Ativos em Tempo Real" : "Notificações Pausadas"}
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={pushEnabled}
            onClick={() => handleTogglePushNotifications(!pushEnabled)}
            className={`relative inline-flex h-7 w-14 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
              pushEnabled ? "bg-emerald-500" : "bg-zinc-700"
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                pushEnabled ? "translate-x-7" : "translate-x-0"
              }`}
            />
          </button>
        </div>
      </div>

      {/* Grid of Status Indicators */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Item 1: Browser Web Push API */}
        <div className="p-4 rounded-xl bg-zinc-900/90 border border-zinc-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-wider">Permissão Web Push</span>
            <span className={`h-2 w-2 rounded-full ${perm === 'granted' ? 'bg-emerald-400 animate-ping' : 'bg-amber-400'}`} />
          </div>
          <div className="text-sm font-bold text-white flex items-center gap-2">
            <Bell className="h-4 w-4 text-amber-400" />
            <span>{perm === 'granted' ? 'Concedida (Desktop Push)' : 'Pendente / Bloqueada'}</span>
          </div>
          <p className="text-[11px] text-zinc-400">Notificações nativas do browser autorizadas no dispositivo.</p>
        </div>

        {/* Item 2: Firestore Real-time Listener */}
        <div className="p-4 rounded-xl bg-zinc-900/90 border border-zinc-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-wider">Firestore Engine</span>
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          </div>
          <div className="text-sm font-bold text-white flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span>Listener Ativo em Tempo Real</span>
          </div>
          <p className="text-[11px] text-zinc-400">Escuta instantânea nas coleções `budgets`, `clients` e `announcements`.</p>
        </div>

        {/* Item 3: Sound Alert Synthesizer */}
        <div className="p-4 rounded-xl bg-zinc-900/90 border border-zinc-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-wider">Alerta Sonoro (Dual-Tone)</span>
            <span className="h-2 w-2 rounded-full bg-amber-400" />
          </div>
          <div className="text-sm font-bold text-white flex items-center gap-2">
            <Volume2 className="h-4 w-4 text-amber-400" />
            <span>Web Audio Synthesizer OK</span>
          </div>
          <p className="text-[11px] text-zinc-400">Chime acústico cristalino ao detetar entradas ou comunicados.</p>
        </div>
      </div>

      {/* FCM Token Details & Activation Controls */}
      <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-850 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="space-y-1 w-full md:w-auto overflow-hidden">
          <span className="text-[10px] font-mono font-bold text-zinc-500 uppercase tracking-wider block">
            Registo de Token FCM no Firestore (`fcm_tokens`)
          </span>
          <div className="text-xs font-mono text-zinc-300 truncate max-w-md bg-zinc-900 px-3 py-1.5 rounded-lg border border-zinc-800">
            {fcmToken ? `${fcmToken.substring(0, 45)}...` : "Nenhum token gerado ainda. Clique em 'Ativar Push FCM & Som' para inicializar."}
          </div>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto shrink-0">
          <button
            type="button"
            disabled={isInitializing}
            onClick={handleEnableFCM}
            className={`px-4 py-2 rounded-lg font-mono text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
              fcmToken
                ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25"
                : "bg-amber-500 text-zinc-950 hover:bg-amber-400 font-bold"
            }`}
          >
            {isInitializing ? (
              <span>A Registar...</span>
            ) : fcmToken ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span>Token Registado</span>
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                <span>Ativar Push FCM</span>
              </>
            )}
          </button>

          {fcmToken && (
            <button
              type="button"
              onClick={handleCopyToken}
              className="px-3 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-mono text-zinc-200 font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5 text-amber-400" />
              <span>{copied ? "Copiado!" : "Copiar Token"}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleTestPushNotification}
            className="px-4 py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-400 text-xs font-mono font-bold flex items-center gap-2 transition-all cursor-pointer shadow-sm"
          >
            <Volume2 className="h-3.5 w-3.5" />
            <span>Testar Disparo Push</span>
          </button>
        </div>
      </div>

      {/* DISPARAR ANÚNCIO PUSH PARA TODOS OS CLIENTES */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-950/80 p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <Megaphone className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-base font-bold text-white">Disparar Anúncio Push para Todos os Clientes</h4>
              <p className="text-xs text-zinc-400">
                Transmita comunicados, ofertas de serviços ou avisos em tempo real via FCM para os dispositivos conectados.
              </p>
            </div>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-mono text-zinc-400 bg-zinc-900 px-3 py-1 rounded-lg border border-zinc-800">
            <Radio className="h-3.5 w-3.5 text-amber-400 animate-pulse" />
            Broadcast FCM Engine
          </span>
        </div>

        <form onSubmit={handleSendAnnouncement} className="space-y-4 font-sans">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-zinc-300 mb-1">
                Título do Anúncio Push <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="Ex: 🚀 Promoção Especial de Branding / Manutenção no Portal"
                value={announcementTitle}
                onChange={(e) => setAnnouncementTitle(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-xs text-white outline-none focus:border-amber-500 transition-colors"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1">Categoria</label>
                <select
                  value={announcementCategory}
                  onChange={(e) => setAnnouncementCategory(e.target.value as any)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-xs text-white outline-none focus:border-amber-500 transition-colors"
                >
                  <option value="Informativo">💡 Informativo</option>
                  <option value="Promocional">🚀 Promocional</option>
                  <option value="Urgente">🚨 Urgente</option>
                  <option value="Normal">📌 Normal</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1">Público-Alvo</label>
                <select
                  value={announcementAudience}
                  onChange={(e) => setAnnouncementAudience(e.target.value as any)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-xs text-white outline-none focus:border-amber-500 transition-colors"
                >
                  <option value="all">👥 Todos os Clientes</option>
                  <option value="clients">💼 Apenas Portal Clientes</option>
                  <option value="admins">🛡️ Administradores</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-zinc-300 mb-1">
              Conteúdo do Anúncio <span className="text-rose-500">*</span>
            </label>
            <textarea
              required
              rows={3}
              placeholder="Descreva a mensagem que aparecerá na notificação push do browser dos clientes..."
              value={announcementBody}
              onChange={(e) => setAnnouncementBody(e.target.value)}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-xs text-white outline-none focus:border-amber-500 transition-colors resize-none"
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] text-zinc-500 font-mono">
              * O anúncio emitirá alerta sonoro e notificação desktop a todos os destinatários ativos.
            </span>

            <button
              type="submit"
              disabled={isSendingAnnouncement || !pushEnabled}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-zinc-950 font-sans text-xs font-bold transition-all shadow-lg shadow-amber-500/10 cursor-pointer flex items-center gap-2 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              <span>{isSendingAnnouncement ? "A Disparar Push..." : "Disparar Anúncio Push FCM"}</span>
            </button>
          </div>
        </form>
      </div>

      {/* HISTÓRICO DE ANÚNCIOS PUSH DISPARADOS */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
          <div className="flex items-center gap-2">
            <Radio className="h-4 w-4 text-amber-400" />
            <h4 className="text-sm font-bold text-white">Histórico de Anúncios Push Transmitidos</h4>
            <span className="text-xs font-mono text-zinc-400 bg-zinc-900 px-2 py-0.5 rounded border border-zinc-800">
              {announcements.length}
            </span>
          </div>
          <button
            type="button"
            onClick={loadAnnouncements}
            className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 text-xs transition-colors flex items-center gap-1 cursor-pointer"
            title="Atualizar histórico"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoadingAnnouncements ? "animate-spin" : ""}`} />
            <span>Atualizar</span>
          </button>
        </div>

        {announcements.length === 0 ? (
          <p className="text-xs text-zinc-500 text-center py-6 font-mono">
            Nenhum anúncio push foi transmitido recentemente. Use o formulário acima para disparar um comunicado.
          </p>
        ) : (
          <div className="space-y-2.5">
            {announcements.map((ann) => {
              const categoryColors = {
                Urgente: "bg-rose-500/10 text-rose-400 border-rose-500/20",
                Promocional: "bg-amber-500/10 text-amber-400 border-amber-500/20",
                Informativo: "bg-blue-500/10 text-blue-400 border-blue-500/20",
                Normal: "bg-zinc-800 text-zinc-300 border-zinc-700"
              };
              const badgeClass = categoryColors[ann.category] || categoryColors.Normal;

              return (
                <div
                  key={ann.id}
                  className="p-3.5 rounded-xl bg-zinc-900/80 border border-zinc-800/80 flex items-start justify-between gap-4 hover:border-zinc-700 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border ${badgeClass}`}>
                        {ann.category}
                      </span>
                      <span className="text-xs font-bold text-white">{ann.title}</span>
                      <span className="text-[10px] font-mono text-zinc-500">
                        • {new Date(ann.createdAt).toLocaleString("pt-AO")}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-300 leading-relaxed">{ann.body}</p>
                    <div className="flex items-center gap-3 text-[10px] font-mono text-zinc-400 pt-1">
                      <span className="flex items-center gap-1">
                        <Users className="h-3 w-3 text-amber-400" />
                        Público: {ann.targetAudience === "all" ? "Todos os Clientes" : ann.targetAudience}
                      </span>
                      {ann.deliveredCount && (
                        <span className="flex items-center gap-1 text-emerald-400">
                          <CheckCircle2 className="h-3 w-3" />
                          {ann.deliveredCount} Dispositivo(s) Notificado(s)
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDeleteAnnouncement(ann.id)}
                    className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition-colors cursor-pointer shrink-0"
                    title="Eliminar anúncio"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
