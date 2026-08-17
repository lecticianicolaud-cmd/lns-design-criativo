import React from "react";
import { AboutMe } from "../types";
import { MapPin, Instagram, Phone, Mail, Award, CheckCircle, Briefcase, Sparkles, User } from "lucide-react";
import ScrollReveal from "./ScrollReveal";
import { getAboutMeFromFirestore } from "../lib/firestore";

const defaultProfile: AboutMe = {
  id: "profile",
  name: "Lectícia Nicolau da Silva",
  title: "Diretora Criativa & Designer Gráfica",
  bio: "Especialista em Identidade Visual, Design de Logotipos, Merchandising Personalizado e Estratégia de Marca. Com paixão por transformar ideias em marcas memoráveis e de grande prestígio, combino rigor técnico, criatividade sem limites e visão de mercado para elevar empresas e artistas em Angola e internacionalmente.",
  avatarUrl: "/input_file_3.jpg",
  location: "Viana, Luanda, Angola",
  phone: "+244 945 915 082",
  email: "lecticianicolaud@gmail.com",
  instagramUrl: "https://instagram.com/lecticianicolaudasilva08",
  missionStatement: "Elevar marcas angolanas e internacionais através de um design autêntico, elegante, 100% original e focado em resultados reais.",
  skills: ["Identidade Visual", "Criação de Logotipos", "Merchandising & Estamparia", "Fardamentos Técnicos", "Design para Redes Sociais", "Flyers & Cartazes", "Cartões & Estacionário"],
  education: "Design Gráfico & Direção de Arte"
};

export default function AboutMeComponent() {
  const [data, setData] = React.useState<AboutMe | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);

  const loadData = React.useCallback(async () => {
    // 1. Instant local storage cache
    const saved = localStorage.getItem("lns_about_me");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setData({ ...defaultProfile, ...parsed });
      } catch (e) {
        setData(defaultProfile);
      }
    } else {
      setData(defaultProfile);
    }

    // 2. Fetch fresh remote data from Firestore
    try {
      const remote = await getAboutMeFromFirestore();
      if (remote && remote.name) {
        setData(remote);
        localStorage.setItem("lns_about_me", JSON.stringify(remote));
      }
    } catch (err) {
      console.warn("Using local cache for AboutMe section:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadData();

    const handleUpdate = () => {
      loadData();
    };

    window.addEventListener("lns_about_me_updated", handleUpdate);
    return () => {
      window.removeEventListener("lns_about_me_updated", handleUpdate);
    };
  }, [loadData]);

  const profile = data || defaultProfile;

  return (
    <section className="py-24 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-white px-6 border-y border-stone-200 dark:border-zinc-800/80 relative overflow-hidden transition-colors duration-300 snap-start" id="sobre">
      {/* Background glow effects */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-5xl mx-auto relative z-10">
        <ScrollReveal direction="up" duration={0.8}>
          <div className="text-center mb-12">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs font-mono font-bold uppercase tracking-wider border border-amber-500/20 mb-4">
              <Sparkles size={14} /> Conheça a Designer
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-stone-900 dark:text-white tracking-tight font-sans">
              Sobre Mim
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-center">
            {/* Left: Avatar Profile Photo */}
            <div className="md:col-span-5 flex flex-col items-center">
              <div className="relative group">
                <div className="absolute -inset-1 rounded-full bg-gradient-to-r from-amber-500 to-amber-600 opacity-30 blur group-hover:opacity-60 transition duration-500" />
                <div className="relative w-44 h-44 sm:w-52 sm:h-52 rounded-full overflow-hidden border-2 border-amber-500/40 bg-white dark:bg-zinc-900 shadow-xl flex items-center justify-center">
                  {profile.avatarUrl ? (
                    <img
                      src={profile.avatarUrl}
                      alt={profile.name || "Lectícia Nicolau"}
                      className="w-full h-full object-cover transition duration-500 group-hover:scale-105"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <User size={64} className="text-stone-400 dark:text-zinc-600" />
                  )}
                </div>

                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-white dark:bg-zinc-900 border border-amber-500/40 text-amber-600 dark:text-amber-400 px-3 py-1 rounded-full text-xs font-mono font-bold shadow-md flex items-center gap-1 whitespace-nowrap">
                  <Award size={13} /> {profile.title || "Designer Gráfica"}
                </div>
              </div>

              {/* Quick Contact Links */}
              <div className="flex flex-wrap justify-center gap-3 mt-8 text-stone-600 dark:text-zinc-400 text-xs font-mono">
                {profile.location && (
                  <div className="flex items-center gap-1.5 bg-white dark:bg-zinc-900/80 px-3 py-1.5 rounded-lg border border-stone-200 dark:border-zinc-800 shadow-sm">
                    <MapPin size={14} className="text-amber-600 dark:text-amber-500" />
                    <span>{profile.location}</span>
                  </div>
                )}
                {profile.phone && (
                  <a href={`tel:${profile.phone.replace(/\s+/g, "")}`} className="flex items-center gap-1.5 bg-white dark:bg-zinc-900/80 px-3 py-1.5 rounded-lg border border-stone-200 dark:border-zinc-800 hover:text-amber-600 dark:hover:text-amber-400 transition-colors shadow-sm">
                    <Phone size={14} className="text-amber-600 dark:text-amber-500" />
                    <span>{profile.phone}</span>
                  </a>
                )}
                {profile.email && (
                  <a href={`mailto:${profile.email}`} className="flex items-center gap-1.5 bg-white dark:bg-zinc-900/80 px-3 py-1.5 rounded-lg border border-stone-200 dark:border-zinc-800 hover:text-amber-600 dark:hover:text-amber-400 transition-colors shadow-sm">
                    <Mail size={14} className="text-amber-600 dark:text-amber-500" />
                    <span>{profile.email}</span>
                  </a>
                )}
                {profile.instagramUrl && (
                  <a href={profile.instagramUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 bg-white dark:bg-zinc-900/80 px-3 py-1.5 rounded-lg border border-stone-200 dark:border-zinc-800 hover:text-amber-600 dark:hover:text-amber-400 transition-colors text-amber-600 dark:text-amber-500 shadow-sm">
                    <Instagram size={14} />
                    <span>Instagram</span>
                  </a>
                )}
              </div>
            </div>

            {/* Right: Bio & Profile Info */}
            <div className="md:col-span-7 space-y-6 text-left">
              <div>
                <h3 className="text-2xl sm:text-3xl font-bold text-stone-900 dark:text-white font-sans">
                  {profile.name || "Lectícia Nicolau"}
                </h3>
                <p className="text-amber-600 dark:text-amber-500 font-mono tracking-widest uppercase text-xs font-bold mt-1">
                  {profile.title || "Diretora Criativa & Founder"}
                </p>
              </div>

              {profile.bio && (
                <p className="text-stone-700 dark:text-zinc-300 text-base leading-relaxed font-sans font-medium">
                  {profile.bio}
                </p>
              )}

              {profile.missionStatement && (
                <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900/80 border border-stone-200 dark:border-zinc-800/80 shadow-sm relative">
                  <span className="text-xs font-mono font-bold text-amber-600 dark:text-amber-500 uppercase tracking-wider block mb-1">
                    Missão & Filosofia
                  </span>
                  <p className="text-stone-700 dark:text-zinc-300 text-xs italic leading-relaxed">
                    "{profile.missionStatement}"
                  </p>
                </div>
              )}

              {/* Quality & Commitment Badges */}
              <div className="grid grid-cols-3 gap-3 pt-2">
                <div className="p-3 rounded-xl bg-white dark:bg-zinc-900/50 border border-stone-200 dark:border-zinc-800 text-center shadow-sm">
                  <span className="block text-base sm:text-lg font-black text-amber-600 dark:text-amber-400 font-sans">
                    100%
                  </span>
                  <span className="text-[10px] text-stone-600 dark:text-zinc-400 font-sans uppercase tracking-wider font-bold block mt-0.5">
                    Design Autoral
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-white dark:bg-zinc-900/50 border border-stone-200 dark:border-zinc-800 text-center shadow-sm">
                  <span className="block text-base sm:text-lg font-black text-amber-600 dark:text-amber-400 font-sans">
                    Total
                  </span>
                  <span className="text-[10px] text-stone-600 dark:text-zinc-400 font-sans uppercase tracking-wider font-bold block mt-0.5">
                    Dedicação
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-white dark:bg-zinc-900/50 border border-stone-200 dark:border-zinc-800 text-center shadow-sm">
                  <span className="block text-base sm:text-lg font-black text-amber-600 dark:text-amber-400 font-sans">
                    Direto
                  </span>
                  <span className="text-[10px] text-stone-600 dark:text-zinc-400 font-sans uppercase tracking-wider font-bold block mt-0.5">
                    Atendimento
                  </span>
                </div>
              </div>

              {/* Skills / Specialty Badges */}
              {profile.skills && profile.skills.length > 0 && (
                <div className="pt-2">
                  <span className="text-xs font-mono text-stone-600 dark:text-zinc-400 font-bold uppercase tracking-wider block mb-2.5">
                    Especialidades & Competências:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {profile.skills.map((skill, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-1 rounded-lg bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 text-stone-800 dark:text-zinc-300 text-xs font-sans font-semibold flex items-center gap-1.5 shadow-sm"
                      >
                        <CheckCircle size={12} className="text-amber-600 dark:text-amber-500 shrink-0" />
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}


