import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { apiErrorFields, apiErrorMessage } from "@/lib/api-client";

import { AdminChargement, AdminEnTete, AdminErreur, AdminVide } from "../components/AdminStates";
import { formatDate } from "../format";
import { useAdminArticles, useAdminFaqs, useCreateArticle, useCreateFaq } from "../hooks";
import {
  adminArticleFormSchema,
  adminFaqFormSchema,
  type AdminArticleFormValues,
  type AdminFaqFormValues,
} from "../schemas";

export function AdminContentPage() {
  return (
    <div className="admin-pile">
      <AdminEnTete
        titre="Contenu"
        intro="Articles du blog et questions fréquentes publiés sur le site LO Multimédia."
      />
      <BlocArticles />
      <BlocFaqs />
    </div>
  );
}

function BlocArticles() {
  const articles = useAdminArticles();
  const creation = useCreateArticle();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AdminArticleFormValues>({
    resolver: zodResolver(adminArticleFormSchema),
    defaultValues: { title: "", excerpt: "", category: "", readingMinutes: 4 },
  });

  const serveur = apiErrorFields(creation.error);
  const erreur = (champ: keyof AdminArticleFormValues) =>
    errors[champ]?.message ?? serveur?.[champ as string];

  return (
    <section className="carte-lo">
      <h2 className="admin-sous-titre">Articles du blog</h2>

      {articles.isPending && <AdminChargement />}
      {articles.isError && (
        <AdminErreur error={articles.error} onRetry={() => void articles.refetch()} />
      )}
      {articles.isSuccess && articles.data.length === 0 && (
        <AdminVide>Aucun article publié.</AdminVide>
      )}
      {articles.isSuccess && articles.data.length > 0 && (
        <div className="liste-lo">
          {articles.data.map((article) => (
            <article key={article.id} className="ligne-lo">
              <div className="principal">
                <b>{article.title}</b>
                <small>
                  {article.category} · {formatDate(article.publishedAt)} · {article.readingMinutes}{" "}
                  min de lecture
                </small>
              </div>
              <span className="etiquette bleu">Publié</span>
            </article>
          ))}
        </div>
      )}

      <h3 className="admin-sous-titre admin-sous-titre-mini">Nouvel article</h3>

      {creation.isSuccess && (
        <p className="msg succes" role="status">
          Article « {creation.data.title} » ajouté à la liste.
        </p>
      )}
      {creation.isError && (
        <p className="msg erreur" role="alert">
          {apiErrorMessage(creation.error, "La création a échoué.")}
        </p>
      )}

      <form
        noValidate
        onSubmit={handleSubmit((values) =>
          creation
            .mutateAsync(values)
            .then(() => reset())
            .catch(() => undefined),
        )}
      >
        <div className="form-grille-lo">
          <div className="champ pleine">
            <label htmlFor="art-title">Titre</label>
            <input id="art-title" {...register("title")} aria-invalid={Boolean(erreur("title"))} />
            {erreur("title") && <span className="champ-erreur">{erreur("title")}</span>}
          </div>
          <div className="champ">
            <label htmlFor="art-cat">Catégorie</label>
            <input
              id="art-cat"
              placeholder="Guides, Actualités…"
              {...register("category")}
              aria-invalid={Boolean(erreur("category"))}
            />
            {erreur("category") && <span className="champ-erreur">{erreur("category")}</span>}
          </div>
          <div className="champ">
            <label htmlFor="art-min">Temps de lecture (min)</label>
            <input
              id="art-min"
              type="number"
              min={1}
              max={60}
              {...register("readingMinutes")}
              aria-invalid={Boolean(erreur("readingMinutes"))}
            />
            {erreur("readingMinutes") && (
              <span className="champ-erreur">{erreur("readingMinutes")}</span>
            )}
          </div>
          <div className="champ pleine">
            <label htmlFor="art-exc">Résumé</label>
            <textarea
              id="art-exc"
              rows={3}
              {...register("excerpt")}
              aria-invalid={Boolean(erreur("excerpt"))}
            />
            {erreur("excerpt") && <span className="champ-erreur">{erreur("excerpt")}</span>}
          </div>
        </div>
        <button type="submit" className="btn-lo" disabled={creation.isPending}>
          {creation.isPending ? "Enregistrement…" : "Publier l'article"}
        </button>
      </form>
    </section>
  );
}

function BlocFaqs() {
  const faqs = useAdminFaqs();
  const creation = useCreateFaq();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AdminFaqFormValues>({
    resolver: zodResolver(adminFaqFormSchema),
    defaultValues: { category: "", question: "", answer: "" },
  });

  const serveur = apiErrorFields(creation.error);
  const erreur = (champ: keyof AdminFaqFormValues) =>
    errors[champ]?.message ?? serveur?.[champ as string];

  return (
    <section className="carte-lo">
      <h2 className="admin-sous-titre">Questions fréquentes</h2>

      {faqs.isPending && <AdminChargement />}
      {faqs.isError && <AdminErreur error={faqs.error} onRetry={() => void faqs.refetch()} />}
      {faqs.isSuccess && faqs.data.length === 0 && <AdminVide>Aucune question.</AdminVide>}
      {faqs.isSuccess && faqs.data.length > 0 && (
        <div className="liste-lo">
          {faqs.data.map((faq) => (
            <article key={faq.id} className="ligne-lo">
              <div className="principal">
                <b>{faq.question}</b>
                <small>{faq.category}</small>
              </div>
            </article>
          ))}
        </div>
      )}

      <h3 className="admin-sous-titre admin-sous-titre-mini">Nouvelle question</h3>

      {creation.isSuccess && (
        <p className="msg succes" role="status">
          Question ajoutée à la FAQ.
        </p>
      )}
      {creation.isError && (
        <p className="msg erreur" role="alert">
          {apiErrorMessage(creation.error, "La création a échoué.")}
        </p>
      )}

      <form
        noValidate
        onSubmit={handleSubmit((values) =>
          creation
            .mutateAsync(values)
            .then(() => reset())
            .catch(() => undefined),
        )}
      >
        <div className="form-grille-lo">
          <div className="champ">
            <label htmlFor="faq-cat">Catégorie</label>
            <input
              id="faq-cat"
              {...register("category")}
              aria-invalid={Boolean(erreur("category"))}
            />
            {erreur("category") && <span className="champ-erreur">{erreur("category")}</span>}
          </div>
          <div className="champ">
            <label htmlFor="faq-q">Question</label>
            <input
              id="faq-q"
              {...register("question")}
              aria-invalid={Boolean(erreur("question"))}
            />
            {erreur("question") && <span className="champ-erreur">{erreur("question")}</span>}
          </div>
          <div className="champ pleine">
            <label htmlFor="faq-a">Réponse</label>
            <textarea
              id="faq-a"
              rows={3}
              {...register("answer")}
              aria-invalid={Boolean(erreur("answer"))}
            />
            {erreur("answer") && <span className="champ-erreur">{erreur("answer")}</span>}
          </div>
        </div>
        <button type="submit" className="btn-lo" disabled={creation.isPending}>
          {creation.isPending ? "Enregistrement…" : "Ajouter la question"}
        </button>
      </form>
    </section>
  );
}
