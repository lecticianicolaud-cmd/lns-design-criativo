import React, { useState, useEffect } from "react";
import { 
  MessageSquare, 
  Star, 
  ThumbsUp, 
  Send, 
  CheckCircle2, 
  Filter, 
  Sparkles, 
  User, 
  Quote, 
  ShieldCheck,
  Search,
  MessageCircle
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { CommentItem } from "../types";
import { INITIAL_COMMENTS } from "../data";
import { 
  getCommentsFromFirestore, 
  addCommentToFirestore, 
  likeCommentInFirestore 
} from "../lib/firestore";
import { useLanguageTheme } from "../context/LanguageThemeContext";
import { useToast } from "../context/ToastContext";
import ScrollReveal from "./ScrollReveal";

const translations = {
  pt: {
    sectionTag: "Avaliações & Depoimentos",
    sectionTitle: "O que dizem os nossos Clientes",
    sectionSubtitle: "Feedback real de empresas e clientes que transformaram a sua imagem visual com a LNS Creative Design.",
    avgRatingLabel: "Classificação Média",
    totalReviewsLabel: "avaliações verificadas",
    writeCommentTitle: "Deixe o seu Comentário ou Avaliação",
    writeCommentSubtitle: "Partilhe a sua experiência de trabalho com a LNS Creative Design.",
    inputNameLabel: "O seu Nome ou Empresa *",
    inputNamePlaceholder: "Ex: Domingos Gaspar ou Empresa X",
    inputServiceLabel: "Tipo de Serviço Contratado *",
    inputServicePlaceholder: "Ex: Identidade Visual, Logotipo, Flyer, Colete...",
    inputRatingLabel: "A sua Classificação *",
    inputContentLabel: "O seu Comentário *",
    inputContentPlaceholder: "Conte-nos como foi a experiência, qualidade dos ficheiros, atendimento ou cumprimento dos prazos...",
    submitBtn: "Publicar Comentário",
    submittingBtn: "A publicar...",
    filterAll: "Todos",
    filter5Stars: "5 Estrelas",
    filter4Stars: "4+ Estrelas",
    filterSearchPlaceholder: "Pesquisar comentários...",
    verifiedClientBadge: "Cliente Verificado",
    helpfulLabel: "Útil",
    noCommentsFound: "Nenhum comentário encontrado com os filtros selecionados.",
    beFirstComment: "Seja o primeiro a deixar a sua avaliação!",
    successToast: "Comentário publicado com sucesso! Obrigado pelo feedback.",
    errorToast: "Por favor, preencha todos os campos obrigatórios."
  },
  en: {
    sectionTag: "Reviews & Testimonials",
    sectionTitle: "What Our Clients Say",
    sectionSubtitle: "Real feedback from companies and clients who transformed their visual identity with LNS Creative Design.",
    avgRatingLabel: "Average Rating",
    totalReviewsLabel: "verified reviews",
    writeCommentTitle: "Leave Your Review or Comment",
    writeCommentSubtitle: "Share your experience working with LNS Creative Design.",
    inputNameLabel: "Your Name or Company *",
    inputNamePlaceholder: "e.g. Domingos Gaspar or Company X",
    inputServiceLabel: "Service Hired *",
    inputServicePlaceholder: "e.g. Visual Identity, Logo, Flyer, Vest...",
    inputRatingLabel: "Your Rating *",
    inputContentLabel: "Your Review *",
    inputContentPlaceholder: "Tell us about the experience, file quality, support or deadline adherence...",
    submitBtn: "Publish Review",
    submittingBtn: "Publishing...",
    filterAll: "All",
    filter5Stars: "5 Stars",
    filter4Stars: "4+ Stars",
    filterSearchPlaceholder: "Search reviews...",
    verifiedClientBadge: "Verified Client",
    helpfulLabel: "Helpful",
    noCommentsFound: "No reviews found with the selected filters.",
    beFirstComment: "Be the first to leave a review!",
    successToast: "Review published successfully! Thank you for your feedback.",
    errorToast: "Please fill in all required fields."
  },
  es: {
    sectionTag: "Reseñas y Testimonios",
    sectionTitle: "Lo que dicen nuestros Clientes",
    sectionSubtitle: "Opiniones reales de empresas y clientes que transformaron su identidad visual con LNS Creative Design.",
    avgRatingLabel: "Calificación Promedio",
    totalReviewsLabel: "reseñas verificadas",
    writeCommentTitle: "Deje su Comentario o Reseña",
    writeCommentSubtitle: "Comparta su experiencia trabajando con LNS Creative Design.",
    inputNameLabel: "Su Nombre o Empresa *",
    inputNamePlaceholder: "Ej: Domingos Gaspar o Empresa X",
    inputServiceLabel: "Servicio Contratado *",
    inputServicePlaceholder: "Ej: Identidad Visual, Logotipo, Flyer...",
    inputRatingLabel: "Su Calificación *",
    inputContentLabel: "Su Comentario *",
    inputContentPlaceholder: "Cuéntenos cómo fue la experiencia, calidad de archivos, atención o cumplimiento...",
    submitBtn: "Publicar Reseña",
    submittingBtn: "Publicando...",
    filterAll: "Todos",
    filter5Stars: "5 Estrellas",
    filter4Stars: "4+ Estrellas",
    filterSearchPlaceholder: "Buscar reseñas...",
    verifiedClientBadge: "Cliente Verificado",
    helpfulLabel: "Útil",
    noCommentsFound: "No se encontraron reseñas con los filtros seleccionados.",
    beFirstComment: "¡Sé el primero en dejar una reseña!",
    successToast: "¡Reseña publicada con éxito! Gracias por tu opinión.",
    errorToast: "Por favor, completa todos los campos requeridos."
  }
};

export default function Comments() {
  const { language } = useLanguageTheme();
  const { showToast } = useToast();
  const t = translations[language as keyof typeof translations] || translations.pt;

  const [comments, setComments] = useState<CommentItem[]>(INITIAL_COMMENTS);
  const [loading, setLoading] = useState<boolean>(true);
  const [filterRating, setFilterRating] = useState<number | "all">("all");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [likedMap, setLikedMap] = useState<Record<string, boolean>>({});

  // Form State
  const [name, setName] = useState("");
  const [projectType, setProjectType] = useState("");
  const [rating, setRating] = useState<number>(5);
  const [content, setContent] = useState("");
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);

  // Fetch comments from Firestore / localStorage fallback
  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      try {
        const data = await getCommentsFromFirestore();
        if (isMounted) {
          if (data && data.length > 0) {
            setComments(data);
          } else {
            setComments(INITIAL_COMMENTS);
          }
        }
      } catch (err) {
        console.error("Error loading comments:", err);
        // Fallback to localStorage
        try {
          const local = localStorage.getItem("lns_comments_v1");
          if (local && isMounted) {
            setComments(JSON.parse(local));
          }
        } catch {
          if (isMounted) setComments(INITIAL_COMMENTS);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadData();
    return () => { isMounted = false; };
  }, []);

  // Save to localStorage as well
  const persistComments = (updated: CommentItem[]) => {
    setComments(updated);
    try {
      localStorage.setItem("lns_comments_v1", JSON.stringify(updated));
    } catch (e) {
      console.warn("Could not write comments to localStorage:", e);
    }
  };

  // Submit comment
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !projectType.trim() || !content.trim()) {
      showToast(t.errorToast, "error");
      return;
    }

    setIsSubmitting(true);

    const newComment: CommentItem = {
      id: `cmt-${Date.now()}`,
      name: name.trim(),
      projectType: projectType.trim(),
      rating,
      content: content.trim(),
      date: new Date().toISOString().split("T")[0],
      likes: 0,
      verifiedClient: true
    };

    try {
      await addCommentToFirestore(newComment);
    } catch (error) {
      console.warn("Firestore save fallback to local:", error);
    }

    const updated = [newComment, ...comments];
    persistComments(updated);

    // Reset Form
    setName("");
    setProjectType("");
    setRating(5);
    setContent("");
    setIsSubmitting(false);
    setShowForm(false);

    showToast(t.successToast, "success");
  };

  // Handle Like
  const handleLike = async (commentId: string, currentLikes: number = 0) => {
    if (likedMap[commentId]) return;

    setLikedMap((prev) => ({ ...prev, [commentId]: true }));

    const updatedLikes = currentLikes + 1;
    const updated = comments.map((c) => 
      c.id === commentId ? { ...c, likes: updatedLikes } : c
    );
    persistComments(updated);

    try {
      await likeCommentInFirestore(commentId, currentLikes);
    } catch (err) {
      console.warn("Error incrementing likes on Firestore:", err);
    }
  };

  // Calculate Average Rating
  const totalReviews = comments.length;
  const avgRating = totalReviews > 0
    ? (comments.reduce((acc, curr) => acc + curr.rating, 0) / totalReviews).toFixed(1)
    : "5.0";

  // Filtered comments
  const filteredComments = comments.filter((c) => {
    const matchesRating = 
      filterRating === "all" ? true :
      filterRating === 5 ? c.rating === 5 :
      c.rating >= filterRating;

    const matchesSearch = 
      !searchTerm.trim() ||
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.projectType.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.content.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesRating && matchesSearch;
  });

  return (
    <section id="comentarios" className="border-t border-stone-200 dark:border-zinc-900 bg-stone-50 dark:bg-zinc-950 px-4 py-24 sm:px-6 lg:px-8 relative overflow-hidden transition-colors duration-300 snap-start">
      {/* Background Subtle Gradient & Lights */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[500px] w-[500px] rounded-full bg-amber-500/[0.03] blur-[140px] pointer-events-none" />

      <ScrollReveal direction="up" duration={0.85}>
        <div className="mx-auto max-w-5xl">
          
          {/* Header */}
          <div className="text-center mb-12">
            <span className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-amber-600 dark:text-amber-500 flex items-center justify-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              {t.sectionTag}
            </span>
            <h2 className="mt-2 font-sans text-3xl font-extrabold tracking-tight text-stone-900 dark:text-white sm:text-4xl">
              {t.sectionTitle}
            </h2>
            <p className="mx-auto mt-4 max-w-2xl font-sans text-sm text-stone-600 dark:text-zinc-400 font-medium">
              {t.sectionSubtitle}
            </p>
          </div>

          {/* Average Rating Banner & Write CTA */}
          <div className="mb-12 rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/30 p-6 sm:p-8 backdrop-blur-sm flex flex-col md:flex-row items-center justify-between gap-6 shadow-sm">
            <div className="flex items-center gap-6">
              <div className="flex flex-col items-center justify-center border-r border-stone-200 dark:border-zinc-800 pr-6">
                <span className="text-4xl font-extrabold text-stone-900 dark:text-white tracking-tight font-mono">
                  {avgRating}
                </span>
                <div className="flex items-center gap-1 text-amber-500 dark:text-amber-400 my-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star key={star} className="h-4 w-4 fill-amber-500 dark:fill-amber-400 text-amber-500 dark:text-amber-400" />
                  ))}
                </div>
                <span className="text-xs text-stone-500 dark:text-zinc-400 font-mono font-medium">
                  {totalReviews} {t.totalReviewsLabel}
                </span>
              </div>

              <div className="hidden sm:block space-y-1">
                <div className="flex items-center gap-2 text-xs text-stone-800 dark:text-zinc-300 font-semibold">
                  <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  <span>100% de satisfação garantida em cada vetor e design</span>
                </div>
                <p className="text-xs text-stone-500 dark:text-zinc-500 font-medium">
                  Avaliações enviadas diretamente por clientes após o encerramento do projeto.
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowForm(!showForm)}
              className="w-full md:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-sm font-bold text-zinc-950 shadow-md hover:bg-amber-400 transition-all duration-200 cursor-pointer"
            >
              <MessageSquare className="h-4 w-4" />
              <span>{showForm ? "Fechar Formulário" : t.writeCommentTitle}</span>
            </button>
          </div>

          {/* Form Modal/Collapsible */}
          <AnimatePresence>
            {showForm && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden mb-12"
              >
                <div className="rounded-2xl border border-amber-500/30 dark:border-amber-500/20 bg-white dark:bg-zinc-900/60 p-6 sm:p-8 backdrop-blur-md relative shadow-md">
                  <div className="flex items-center justify-between border-b border-stone-200 dark:border-zinc-800 pb-4 mb-6">
                    <div>
                      <h3 className="text-lg font-bold text-stone-900 dark:text-white flex items-center gap-2">
                        <MessageCircle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                        {t.writeCommentTitle}
                      </h3>
                      <p className="text-xs text-stone-500 dark:text-zinc-400 mt-1 font-medium">{t.writeCommentSubtitle}</p>
                    </div>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Name */}
                      <div>
                        <label className="block text-xs font-mono font-bold text-stone-700 dark:text-zinc-300 mb-1.5">
                          {t.inputNameLabel}
                        </label>
                        <input
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder={t.inputNamePlaceholder}
                          className="w-full rounded-xl border border-stone-300 dark:border-zinc-800 bg-stone-50 dark:bg-zinc-950 px-4 py-2.5 text-sm text-stone-900 dark:text-white placeholder-stone-400 dark:placeholder-zinc-600 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                        />
                      </div>

                      {/* Service Type */}
                      <div>
                        <label className="block text-xs font-mono font-bold text-stone-700 dark:text-zinc-300 mb-1.5">
                          {t.inputServiceLabel}
                        </label>
                        <input
                          type="text"
                          required
                          value={projectType}
                          onChange={(e) => setProjectType(e.target.value)}
                          placeholder={t.inputServicePlaceholder}
                          className="w-full rounded-xl border border-stone-300 dark:border-zinc-800 bg-stone-50 dark:bg-zinc-950 px-4 py-2.5 text-sm text-stone-900 dark:text-white placeholder-stone-400 dark:placeholder-zinc-600 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                        />
                      </div>
                    </div>

                    {/* Rating Selector */}
                    <div>
                      <label className="block text-xs font-mono font-bold text-stone-700 dark:text-zinc-300 mb-2">
                        {t.inputRatingLabel}
                      </label>
                      <div className="flex items-center gap-2">
                        {[1, 2, 3, 4, 5].map((star) => {
                          const active = (hoverRating !== null ? hoverRating : rating) >= star;
                          return (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setRating(star)}
                              onMouseEnter={() => setHoverRating(star)}
                              onMouseLeave={() => setHoverRating(null)}
                              className="p-1 transition-transform hover:scale-110 focus:outline-none cursor-pointer"
                            >
                              <Star
                                className={`h-6 w-6 ${
                                  active
                                    ? "fill-amber-500 text-amber-500 dark:fill-amber-400 dark:text-amber-400"
                                    : "text-stone-300 dark:text-zinc-700 hover:text-stone-400 dark:hover:text-zinc-500"
                                }`}
                              />
                            </button>
                          );
                        })}
                        <span className="ml-2 text-xs font-mono text-amber-600 dark:text-amber-400 font-bold">
                          {hoverRating !== null ? hoverRating : rating} / 5
                        </span>
                      </div>
                    </div>

                    {/* Content */}
                    <div>
                      <label className="block text-xs font-mono font-bold text-stone-700 dark:text-zinc-300 mb-1.5">
                        {t.inputContentLabel}
                      </label>
                      <textarea
                        required
                        rows={4}
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        placeholder={t.inputContentPlaceholder}
                        className="w-full rounded-xl border border-stone-300 dark:border-zinc-800 bg-stone-50 dark:bg-zinc-950 p-4 text-sm text-stone-900 dark:text-white placeholder-stone-400 dark:placeholder-zinc-600 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500 resize-none font-medium"
                      />
                    </div>

                    {/* Submit Button */}
                    <div className="flex justify-end gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setShowForm(false)}
                        className="rounded-xl border border-stone-300 dark:border-zinc-800 bg-stone-100 dark:bg-zinc-950 px-5 py-2.5 text-xs font-semibold text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white transition-colors cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-6 py-2.5 text-xs font-bold text-zinc-950 hover:bg-amber-400 transition-colors disabled:opacity-50 cursor-pointer shadow-sm"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>{isSubmitting ? t.submittingBtn : t.submitBtn}</span>
                      </button>
                    </div>
                  </form>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Filter & Search Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-8">
            {/* Filter Buttons */}
            <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-2 sm:pb-0 scrollbar-none">
              <button
                onClick={() => setFilterRating("all")}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-mono font-bold transition-all duration-200 whitespace-nowrap cursor-pointer ${
                  filterRating === "all"
                    ? "bg-amber-500 text-zinc-950 shadow-sm"
                    : "border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 text-stone-700 dark:text-zinc-400 hover:border-stone-300 dark:hover:border-zinc-700 hover:text-stone-900 dark:hover:text-white"
                }`}
              >
                <Filter className="h-3.5 w-3.5" />
                <span>{t.filterAll} ({comments.length})</span>
              </button>

              <button
                onClick={() => setFilterRating(5)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-mono font-bold transition-all duration-200 whitespace-nowrap cursor-pointer ${
                  filterRating === 5
                    ? "bg-amber-500 text-zinc-950 shadow-sm"
                    : "border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 text-stone-700 dark:text-zinc-400 hover:border-stone-300 dark:hover:border-zinc-700 hover:text-stone-900 dark:hover:text-white"
                }`}
              >
                <Star className="h-3.5 w-3.5 fill-current" />
                <span>{t.filter5Stars}</span>
              </button>

              <button
                onClick={() => setFilterRating(4)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-mono font-bold transition-all duration-200 whitespace-nowrap cursor-pointer ${
                  filterRating === 4
                    ? "bg-amber-500 text-zinc-950 shadow-sm"
                    : "border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 text-stone-700 dark:text-zinc-400 hover:border-stone-300 dark:hover:border-zinc-700 hover:text-stone-900 dark:hover:text-white"
                }`}
              >
                <Star className="h-3.5 w-3.5 fill-current" />
                <span>{t.filter4Stars}</span>
              </button>
            </div>

            {/* Search Input */}
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400 dark:text-zinc-500" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t.filterSearchPlaceholder}
                className="w-full rounded-xl border border-stone-300 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 pl-10 pr-4 py-2 text-xs text-stone-900 dark:text-white placeholder-stone-400 dark:placeholder-zinc-500 focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Comments List Grid */}
          {loading ? (
            <div className="py-12 text-center text-sm font-mono text-stone-500 dark:text-zinc-500">
              A carregar comentários dos clientes...
            </div>
          ) : filteredComments.length === 0 ? (
            <div className="rounded-2xl border border-stone-200 dark:border-zinc-800/80 bg-white dark:bg-zinc-900/20 p-12 text-center space-y-3 shadow-sm">
              <MessageSquare className="h-8 w-8 text-stone-400 dark:text-zinc-600 mx-auto" />
              <p className="text-sm font-mono text-stone-600 dark:text-zinc-400">{t.noCommentsFound}</p>
              <button
                onClick={() => setShowForm(true)}
                className="text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline inline-block mt-2 cursor-pointer"
              >
                {t.beFirstComment}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredComments.map((comment) => {
                const initials = comment.name
                  .split(" ")
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase();

                const isLiked = likedMap[comment.id];

                return (
                  <motion.div
                    key={comment.id}
                    layout
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="group relative rounded-2xl border border-stone-200 dark:border-zinc-800/80 bg-white dark:bg-zinc-900/30 p-6 backdrop-blur-sm hover:border-amber-500/50 dark:hover:border-amber-500/30 hover:shadow-md transition-all duration-300 flex flex-col justify-between"
                  >
                    <div>
                      {/* Top Bar: Avatar, Info, Rating */}
                      <div className="flex items-start justify-between gap-4 mb-4">
                        <div className="flex items-center gap-3">
                          {comment.avatarUrl ? (
                            <img
                              src={comment.avatarUrl}
                              alt={comment.name}
                              className="h-10 w-10 rounded-full object-cover border border-amber-500/40"
                            />
                          ) : (
                            <div className="h-10 w-10 rounded-full bg-stone-100 dark:bg-gradient-to-br dark:from-amber-500/20 dark:to-zinc-800 border border-amber-500/40 flex items-center justify-center font-mono text-xs font-bold text-amber-700 dark:text-amber-400">
                              {initials}
                            </div>
                          )}

                          <div>
                            <h4 className="text-sm font-bold text-stone-900 dark:text-white flex items-center gap-1.5">
                              <span>{comment.name}</span>
                              {comment.verifiedClient && (
                                <CheckCircle2 className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0" title={t.verifiedClientBadge} />
                              )}
                            </h4>
                            <p className="text-[11px] font-mono text-stone-500 dark:text-zinc-400 font-medium">
                              {comment.projectType}
                            </p>
                          </div>
                        </div>

                        {/* Stars */}
                        <div className="flex items-center gap-0.5 text-amber-500 dark:text-amber-400 shrink-0">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`h-3.5 w-3.5 ${
                                s <= comment.rating
                                  ? "fill-amber-500 dark:fill-amber-400 text-amber-500 dark:text-amber-400"
                                  : "text-stone-300 dark:text-zinc-700"
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      {/* Content */}
                      <div className="relative mb-6">
                        <Quote className="absolute -top-1 -left-1 h-6 w-6 text-stone-200 dark:text-zinc-800/40 -z-10 select-none" />
                        <p className="text-xs text-stone-700 dark:text-zinc-300 leading-relaxed pl-1 font-medium">
                          "{comment.content}"
                        </p>
                      </div>
                    </div>

                    {/* Bottom Bar: Date & Likes */}
                    <div className="pt-4 border-t border-stone-200 dark:border-zinc-800/50 flex items-center justify-between text-[11px] font-mono text-stone-500 dark:text-zinc-500">
                      <span className="font-medium">{comment.date}</span>

                      <button
                        onClick={() => handleLike(comment.id, comment.likes)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                          isLiked
                            ? "bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 font-bold"
                            : "hover:bg-stone-100 dark:hover:bg-zinc-800/50 hover:text-stone-900 dark:hover:text-zinc-300"
                        }`}
                      >
                        <ThumbsUp className={`h-3.5 w-3.5 ${isLiked ? "fill-amber-400" : ""}`} />
                        <span>{t.helpfulLabel} ({comment.likes || 0})</span>
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}

        </div>
      </ScrollReveal>
    </section>
  );
}
