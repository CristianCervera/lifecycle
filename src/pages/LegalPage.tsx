import { useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth/AuthProvider';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { Wordmark } from '../components/ui/Logo';
import { currentLanguage } from '../i18n';
import { formatDate } from '../lib/dates';
import { legalDoc, type LegalKind } from '../legal/content';
import { LEGAL_VERSION } from '../legal/owner';

/** Public legal page (privacy policy / terms), readable with or without a session. */
export function LegalPage({ kind }: { kind: LegalKind }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const doc = legalDoc(kind, currentLanguage());
  const other: LegalKind = kind === 'privacy' ? 'terms' : 'privacy';

  useEffect(() => {
    document.title = `${doc.title} · Lifecycle`;
    document.documentElement.scrollTop = 0;
    return () => {
      document.title = 'Lifecycle';
    };
  }, [doc.title]);

  return (
    <div className="min-h-dvh bg-aurora px-4 pb-16 pt-[max(env(safe-area-inset-top),1rem)] sm:px-8">
      <header className="mx-auto flex max-w-3xl items-center justify-between gap-3 py-3">
        <Link to="/" className="glass-clear inline-flex items-center rounded-full py-1.5 pl-1.5 pr-4" aria-label="Lifecycle">
          <Wordmark className="[&_svg]:size-8 [&_span]:text-lg" />
        </Link>
        <LanguageSwitcher />
      </header>

      <main className="mx-auto max-w-3xl">
        <button
          type="button"
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate(user ? '/' : '/login'))}
          className="-ml-2 mb-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm font-semibold text-muted hover:text-ink"
        >
          <ArrowLeft className="size-4" aria-hidden="true" /> {t('common.back')}
        </button>

        <article className="glass-card rounded-[2rem] p-6 sm:p-10">
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{doc.title}</h1>
          <p className="mt-2 text-sm text-muted">{t('legal.updated', { date: formatDate(LEGAL_VERSION, 'PPP', i18n.language) })}</p>
          <p className="mt-6 text-[15px] leading-relaxed">{doc.intro}</p>

          <nav aria-label={t('legal.contents')} className="mt-6 rounded-[1.25rem] bg-primary-soft p-4">
            <p className="mb-2 text-sm font-bold text-primary">{t('legal.contents')}</p>
            <ol className="grid gap-1 text-sm sm:grid-cols-2">
              {doc.sections.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="inline-flex min-h-8 items-center text-ink hover:text-primary hover:underline">
                    {s.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          {doc.sections.map((s) => (
            <section key={s.id} id={s.id} className="mt-8 scroll-mt-6">
              <h2 className="font-display text-xl font-bold">{s.title}</h2>
              {s.blocks.map((b, i) =>
                typeof b === 'string' ? (
                  <p key={i} className="mt-3 text-[15px] leading-relaxed text-ink/90">
                    {b}
                  </p>
                ) : (
                  <ul key={i} className="mt-3 flex list-disc flex-col gap-2 pl-5 text-[15px] leading-relaxed text-ink/90 marker:text-primary">
                    {b.list.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ),
              )}
            </section>
          ))}
        </article>

        <p className="mt-6 text-center text-sm">
          <Link to={`/${other}`} className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline">
            {t(`legal.${other}`)}
          </Link>
        </p>
      </main>
    </div>
  );
}

/** Links to the legal pages (footers, settings, sign-up). */
export function LegalLinks({ className }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <nav aria-label={t('legal.label')} className={className}>
      <Link to="/privacy" className="inline-flex min-h-11 items-center hover:text-ink hover:underline">
        {t('legal.privacy')}
      </Link>
      <span aria-hidden="true" className="px-2">
        ·
      </span>
      <Link to="/terms" className="inline-flex min-h-11 items-center hover:text-ink hover:underline">
        {t('legal.terms')}
      </Link>
    </nav>
  );
}
